# 02 — Pipeline ETL

> **Reconciliat 2026-05-21**. Versiunea inițială (2026-05-14) descria doar
> scriptul de ingestie raw și marca normalizarea ca „neînceput". Între timp
> pipeline-ul e complet (24/24 fișiere). Vezi
> [`08-pipeline-validation.md`](08-pipeline-validation.md) pentru rezultate.

## Arhitectura pe straturi (curentă)

```
data/raw/folder_csv/*.csv
        │  etl/load_staging_<etapa>.py   (UTF-16, format US/RO, filtru 2024,
        ▼                                 drop Total, parse luna)
   staging_<etapa>  (24 tabele tipate)
        │  etl/normalize_<etapa>.py      (INSERT...SELECT, mapping semantic)
        ▼
   norm_<etapa>     (14 tabele normalizate, ~2.7M rânduri)
        │  db/views/30-views-analytics.sql
        ▼
   v_*  (7 view-uri analitice pentru frontend)
```

Detalii schemă: [`07-schema.md`](07-schema.md). Principii:
[`03-decisions/2026-05-15-architectural-principles.md`](03-decisions/2026-05-15-architectural-principles.md).

## Scripturi ETL

Per etapă semantică, două scripturi (pattern validat, vezi `etl/README.md`):
- `etl/load_staging_<etapa>.py` — CSV → staging.
- `etl/normalize_<etapa>.py` — staging → normalizat.

Helpers comune în `etl/_common.py`: conexiune DB, `parse_month` (engleză +
română + int), `read_sumal_csv(path, number_format)`.

Toate scripturile sunt **idempotente** (`DELETE WHERE source_file=...` +
INSERT) — rerularea produce același rezultat.

### Stratul raw (opțional)

`etl/import_raw_csv.py` (migrat din `script.py` original) încarcă fișierele
ca JSON în `raw_rows`. Este o **plasă de siguranță**, NU obligatoriu —
pipeline-ul staging→normalized citește direct din CSV. Există ~5.6M rânduri
reziduale dintr-o rulare veche cu encoding buggy (vezi `04-open-questions.md`).

## Probleme tehnice de formatare (toate confirmate și rezolvate)

Trei bug-uri de formatare au fost descoperite iterativ. Lecția transversală:
**datele SUMAL au inconsistențe de formatare invizibile la prima vedere**
(vezi [`10-reconciliation-audit.md`](10-reconciliation-audit.md) secțiunea D).

### 1. Encoding UTF-16 LE (nu latin1)

Toate `.csv` încep cu BOM `0xFF 0xFE` = UTF-16 LE. Scriptul original făcea
strip `\x00` + decode latin1 — mergea pentru ASCII, dar **corupea
diacriticele** (ă â î ș ț). Fix: `pd.read_csv(encoding="utf-16")`.

### 2. Format numeric mixt US / RO

- **22 din 24 fișiere** = format US English: `1,064.72` = 1064.72.
- **2 fișiere** (`stoc apv 2024.csv`, `stoc depozit 2024 refacut.csv`) =
  format românesc: `1.064,72` = 1064.72, `39,00` = 39.00.

Citirea uniformă cu `thousands=","` a produs:
- pe BLR autorizat: aruncarea valorilor >1000 ca NaN (Σ 4.2M în loc de 18.2M);
- pe stoc: inflație ×17 (Σ 1.4B în loc de 80M m³).

Fix: `read_sumal_csv(path, number_format="ro")` pentru fișierele de stoc.
Vezi [`03-decisions/2026-05-15-stoc-anomaly-romanian-format.md`](03-decisions/2026-05-15-stoc-anomaly-romanian-format.md).

### 3. Coloane de volum „Unnamed: N"

Multe fișiere au coloana de volum fără nume. ETL-ul o localizează (uneori
explicit, uneori ca ultima coloană înainte de coloanele helper).

## Schema staging raw (Layer 1)

```sql
CREATE TABLE import_batches ( id SERIAL PRIMARY KEY, description TEXT, created_at TIMESTAMPTZ DEFAULT now() );
CREATE TABLE import_files   ( id SERIAL PRIMARY KEY, batch_id INT REFERENCES import_batches(id), file_name TEXT, file_path TEXT, created_at TIMESTAMPTZ DEFAULT now() );
CREATE TABLE raw_rows       ( id BIGSERIAL PRIMARY KEY, import_file_id INT REFERENCES import_files(id), row_number INT, raw_data JSONB );
```

DDL complet versionat: `db/schema/00-raw.sql`, `10-staging.sql`,
`20-normalized.sql`.

## Validare

- Filtru `Year = 2024` pentru fișierele combinate 2023-2024.
- Excludere rânduri `Grand Total` / `Total`.
- Conversie luna text→SMALLINT (engleză + română).
- Sanity check: Σ normalizat = Σ staging filtrat; comparare cu rândul
  Grand Total din fișier unde există.

## Ce NU face (limitări asumate)

- Nu există teste automate (doar validări de date la rulare).
- Nu există orchestration (scripturi rulate manual — vezi principiul
  „fără optimizare prematură").
- `raw_rows` vechi (5.6M rânduri) nu a fost curățat — decizie amânată.

## Avertisment de confidențialitate

Datele sunt naționale SUMAL (nu o singură firmă), dar conțin informații
comerciale (coduri fiscale, volume per firmă). Nu se urcă pe GitHub
(gitignored), nu se postează în servicii cloud terțe fără acord.
