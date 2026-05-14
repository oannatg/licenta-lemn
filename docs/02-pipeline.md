# 02 — Pipeline ETL

## Stare la 2026-05-14

Există un singur script funcțional, `etl/import_raw_csv.py` (mutat din
rădăcină, original păstrat ca `script.py` până la prima rulare confirmată).
Scriptul face ingestia *raw* în Postgres.

## Ce face scriptul de ingestie

1. **Deschide conexiunea** la `licenta_lemn` pe `localhost:5432`,
   user `postgres`. Credentialele sunt acum citite din `.env`
   (anterior erau hardcodate).
2. **Creează un batch** în `import_batches` (tabel meta).
3. **Iterează** prin fișiere din `data/raw/folder_csv/` (anterior:
   `folder csv/` în rădăcină).
4. Pentru fiecare CSV:
   - citește binar, șterge `\x00`, decodează `latin1`,
   - lasă pandas să detecteze separatorul (`sep=None`),
   - redenumește coloanele goale / `Unnamed: N` în `empty_col_N`.
5. Pentru fiecare XLSX: `pd.read_excel`.
6. **Salvează metadate fișier** în `import_files` (numele original, path).
7. **Salvează fiecare rând** în `raw_rows` ca JSON (`raw_data jsonb`).

Rezultatul: o copie integrală a fișierelor brute, regăsibilă în Postgres,
fără presupuneri asupra schemei.

## Schema Postgres (staging)

```sql
-- exemplificat; DDL exact va fi în db/schema/ după prima dump
CREATE TABLE import_batches (
    id          SERIAL PRIMARY KEY,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE import_files (
    id          SERIAL PRIMARY KEY,
    batch_id    INT REFERENCES import_batches(id),
    file_name   TEXT,
    file_path   TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE raw_rows (
    id              BIGSERIAL PRIMARY KEY,
    import_file_id  INT REFERENCES import_files(id),
    row_number      INT,
    raw_data        JSONB
);
```

> DDL-ul de mai sus reflectă inferența din `script.py`. **DDL-ul real din
> baza de date trebuie dump-at** cu `pg_dump --schema-only` și pus în
> `db/schema/`.

## Ce **nu** face încă

- Nu există *transformări tipate*: nu se citește din `raw_rows` într-un tabel
  `volum_autorizat` cu coloane tipizate (`luna SMALLINT`, `judet TEXT`,
  `specie TEXT`, `volum_mc NUMERIC` etc.).
- Nu există *validare*: nicio constrângere că `luna` ∈ 1..12, că `volum_mc >= 0`,
  că speciile sunt din enum cunoscut.
- Nu există *idempotență*: rerularea creează un batch nou și duplică datele.
  Pentru reimport curat: `TRUNCATE` manual.
- Nu există *teste*.

## Planul minim de evoluție

1. **Dump schemă reală** din DB → `db/schema/00-staging.sql`.
2. Adaugă **un singur** tabel tipat (de ex. `volum_autorizat_2024`) și un
   script `etl/normalize_autorizare.py` care îl populează din `raw_rows`.
   Aceasta este prima oară când *interpretăm* datele, nu doar le copiem.
3. Documentează în `03-decisions/` mappingul coloană CSV → coloană tipată.
4. Repetă pentru etapele 2 și 3.
5. Adaugă comparații cantitative (autorizat vs. sortat vs. procesat).

## Avertismente tehnice

- **Encoding (BUG IDENTIFICAT 2026-05-14)**: fișierele SUMAL sunt
  **UTF-16 LE**, nu latin1. Toate încep cu BOM `0xFF 0xFE` și au
  caracterele pe 2 bytes (un `\x00` între bytes pentru ASCII).

  Scriptul actual face `content.replace(b"\x00", b"")` apoi
  `decode("latin1")`. Asta merge accidental pentru ASCII pur (numele de
  coloane, codurile, cifrele), dar **corupe diacriticele românești**
  (ă, â, î, ș, ț — fiecare 2 bytes în UTF-16 LE → după strip `\x00`
  rămâne 1 byte invalid în latin1).

  **Fix**: înlocuiește pașii cu:
  ```python
  df = pd.read_csv(
      path,
      encoding="utf-16",
      sep=None,
      engine="python",
      thousands=",",   # vezi nota următoare
  )
  ```
  De aplicat înainte de orice import serios. Re-ingestia datelor deja
  încărcate este necesară (vezi `04-open-questions.md`).

- **Format numeric US English (BUG GĂSIT 2026-05-14)**: valorile numerice
  sunt scrise în format US (`1,064.72` = 1064.72), nu românesc (`1.064,72`).
  Fără `thousands=","`, `pd.to_numeric(errors="coerce")` aruncă silent
  toate valorile >= 1000 ca NaN. În `BLR autorizat 2024.csv` asta însemna
  pierderea a 3,027 valori (volumele mari) → totalul calculat era 4.2M
  în loc de 18.2M (factor ~4.3x). Vezi
  `docs/03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md`
  pentru detalii.
- **Memorie**: `pd.read_csv` încarcă tot în RAM. Pentru fișiere >1 GB,
  trecem la `chunksize`.
- **Sensibilitate**: datele provin de la o firmă reală. Nu se urcă pe GitHub,
  nu se postează în servicii cloud terțe fără acord explicit.
