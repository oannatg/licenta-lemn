# 07 — Schema DB

> Data ultimei revizii: **2026-05-15**.
> Principii care guvernează: vezi
> [decizia 2026-05-15-architectural-principles](03-decisions/2026-05-15-architectural-principles.md).

## Arhitectura pe straturi

```
LAYER 1 (Raw):       raw_rows JSONB           ← exact ce-am primit
LAYER 2 (Staging):   22 tabele staging_*      ← tipizat, filtrat 2024
LAYER 3 (Normalizat):14 tabele norm_*         ← semantica curată per etapă
LAYER 4 (Analytics): nimic acum               ← doar dacă apare nevoie
```

## Convenții

- **Naming**: `snake_case`, prefixe `raw_`, `staging_`, `norm_`, `ref_`.
- **Tipuri**: `TEXT` pentru categoriale, `SMALLINT` pentru lună/an, `NUMERIC(14,4)`
  pentru volume (4 zecimale ca să nu pierdem precizia din date — am văzut
  valori ca `1.0044`).
- **Cheie primară**: `id BIGSERIAL` peste tot.
- **Trasabilitate**: fiecare rând normalizat are `staging_id BIGINT` (FK la rândul de
  staging), `source_file TEXT`, `source_type TEXT` (`raw_sumal` | `blr_processed`),
  `pipeline_run_id INT`.
- **NU FK inter-etape**: relațiile dintre etape (de ex. autorizare → expediere) NU
  sunt încheiate cu FK în DB. Conform principiului 3, fluxul rămâne ipoteză
  operațională validată prin queries, nu prin schema.
- **Dimensiuni inline**: județ, specie, sortiment, subsortiment, proprietar
  categorie, proprietate tip — toate `TEXT` direct. Fără `dim_*` tables. Valorile
  se normalizează la ETL (trim whitespace, capitalizare consistentă).

## Layer 1 — Raw

Schema existentă (DDL real se va dump-a din DB în `db/schema/00-raw.sql`):

```sql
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

## Layer 2 — Staging (22 tabele)

Una per fișier canonic. Schema reflectă coloanele CSV (snake_case, fără
whitespace), cu următoarele tratamente la ingestie:

- filtrare la `Year = 2024` pentru fișierele 2023-2024 combinate;
- excludere rânduri `Nume Judet = 'Grand Total' / 'Total'`;
- conversie tipuri (NUMERIC pentru volum, SMALLINT pentru lună);
- conversie luna text → SMALLINT (`January` → 1, `februarie` → 2 — atenție:
  unele fișiere au luna în engleză, altele în română — se normalizează aici).

Lista completă a coloanelor reale per fișier: vezi
[`reference/canonical-headers.txt`](reference/canonical-headers.txt).

**Tabele de staging** (în ordinea fluxului):

| # | Tabel staging                          | Fișier sursă                                                                | Coloane (după snake_case) |
|---|----------------------------------------|----------------------------------------------------------------------------|---------------------------|
|  1| `staging_autorizare`                   | volum autorizat 2024 cu natura produs.csv                                  | nume_judet, luna, nume_proprietar_categorie, nume_proprietate_tip, natura_produs, fel_taiere, nume_specie, sortiment, volum_autorizat |
|  2| `staging_expediere_apv_pf_pj`          | expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv       | nume_proprietate_tip, nume_proprietar_categorie, judet_emitere, judet_detinatie, nume_delegatie, nume_lucrari, nume_tip_persoana, luna, grupa_specie, sortiment_aviz, nume_subsortiment, vol_2024 |
|  3| `staging_expediere_apv_depozit`        | expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv     | ↑ identic |
|  4| `staging_expediere_apv_pp_depozit`    | EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv                         | fără nume_proprietar_categorie; restul similar |
|  5| `staging_expediere_pp_depozit`         | expediat pp - depozit 2024.csv                                             | year, tip_cumparator, luna, specie_aviz, sortiment_aviz, nume_subsortiment, judet_emitere, judet_destinatar, nume_proprietate_tip, nume_proprietar_categorie, volum |
|  6| `staging_transformare_platforma_sortare` | transformat platforma BLR 2024 SORTARE corect.csv                        | nume_proprietate_tip, judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare, nume_specie, nume_sortiment_in, nume_subsortiment_in, sortiment_out, subsortiment_out, volum |
|  7| `staging_transformare_platforma_tocare`  | transformat platforma BLR 2024 tocare.csv                                | ↑ similar, fără subsortiment_out |
|  8| `staging_transformare_depozit_sortare`   | transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv                        | ↑ similar |
|  9| `staging_transformare_depozit_tocare`    | transformat depozit BLR tocare 2024.csv                                  | ↑ similar |
| 10| `staging_produs_finit_inventar`        | PRODUS FINIT 2024.csv                                                       | luna, cod_fiscal, specie, nume_sortiment, nume_subsortiment, judet_depozit, volum |
| 11| `staging_procesare_rezultat`           | rezultat din produs finit 2024.csv                                          | nume_proprietate_tip, judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare, nume_categorie_procesare_2, nume_specie, nume_sortiment_in, nume_subsortiment_in, sortiment_out, subsortiment_out, volum |
| 12| `staging_comercializare_apv_pf_pj`     | comercializat APV CU NATURA PF-PJ 2023-2024.csv                            | nume_proprietate_tip, judet_emitere, judet_detinatie, nume_delegatie, nume_lucrari, nume_tip_persoana, luna, grupa_specie, sortiment_aviz, nume_subsortiment, vol_2024 |
| 13| `staging_comercializare_platforma_blr` | comercializat PF-PJ platforma BLR 2024.csv                                  | year, tip_cumparator, luna, specie_aviz, sortiment_aviz, nume_subsortiment, judet_emitere, judet_destinatie, volum |
| 14| `staging_comercializare_depozit_blr`   | comercializat PF-PJ DEPOZITE BLR 2024.csv                                   | ↑ identic |
| 15| `staging_comercializare_certificat_lr` | COMERCIALIZAT CU CERTIFICARE LR 2024.csv                                    | year, luna, judet_emitere, judet_detinatie, tara, nume_tip_persoana, specie_aviz, sortiment_aviz, fsc, volum |
| 16| `staging_stoc_apv`                     | stoc apv 2024.csv                                                           | nume_judet, luna, nume_specie, nume_sortiment, nume_subsortiment, nume_proprietate_tip, nume_proprietar_categorie, volum |
| 17| `staging_stoc_depozit`                 | stoc depozit 2024 refacut.csv                                               | nume_judet, luna, nume_specie, nume_sortiment, nume_subsortiment, volum |
| 18| `staging_pierderi`                     | PIERDERI 2024.csv                                                           | luna, specie, nume_sortiment, nume_subsortiment, judet_depozit, volum |
| 19| `staging_consum_propriu`               | CONSUM PROPRIU 2024.csv                                                     | luna, specie, nume_sortiment, nume_subsortiment, judet_depozit, volum |
| 20| `staging_export_depozit`               | expediat export 2024.csv                                                    | year, tip_cumparator, luna, specie_aviz, sortiment_aviz, nume_subsortiment, judet_emitere, tara, volum |
| 21| `staging_export_pp`                    | expediat pp export.csv                                                      | year, tip_cumparator, luna, specie_aviz, sortiment_aviz, nume_subsortiment, judet_emitere, judet_destinatar, tara, nume_proprietate_tip, nume_proprietar_categorie, volum |
| 22| `staging_import_aviz`                  | VOLUM IMPORT extra din aviz 2024.csv                                        | nume_judet, luna, grupa_specie, specie_aviz, sortiment_aviz, nume_subsortiment, tara, volum |
| 23| `staging_import_rulaj`                 | VOLUM IMPORT intra-extra din rulaj 2024.csv                                 | luna, nume_specie_grupa, nume_specie, nume_sortiment, nume_subsortiment, tara, judet_destinatie, volum |
| 24| `staging_miscare_inter_depozit`        | expediat depozit spre depozit (sumal).csv                                   | year, tip_cumparator, luna, specie_aviz, sortiment_aviz, nume_subsortiment, judet_emitere, judet_destinatar, tara, volum |
| 25| `ref_cod_fiscal`                       | coduri_fiscale.xlsx                                                         | cod_fiscal, denumire_firma (sau echivalent — de inspectat la ingestie) |

Notă: numele coloanelor pivot pe ani (`2023`, `2024`) se redenumesc `vol_2023`,
`vol_2024` la staging.

Fiecare tabel staging are în plus:
```sql
id           BIGSERIAL PRIMARY KEY,
raw_row_id   BIGINT REFERENCES raw_rows(id),
ingested_at  TIMESTAMPTZ DEFAULT now()
```

## Layer 3 — Normalizat (14 tabele)

Aici aplicăm harmonizarea: nume coloane unificate cross-etape (`judet`,
`luna`, `specie`, `sortiment`, `volum_mc`), un singur tabel pentru etape
similare (expediere, comercializare, stoc, import, export), tabele
separate pentru etape semantic distincte.

### 1. `norm_volum_autorizat`

Sursă: `staging_autorizare`. Etapa 1 a fluxului (volum aprobat).

```sql
CREATE TABLE norm_volum_autorizat (
    id                    BIGSERIAL PRIMARY KEY,
    judet                 TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    proprietar_categorie  TEXT,
    proprietate_tip       TEXT,
    natura_produs         TEXT,
    fel_taiere            TEXT,
    specie                TEXT,
    sortiment             TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    -- trasabilitate
    staging_id            BIGINT REFERENCES staging_autorizare(id),
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT
);
```

### 2. `norm_expediere` (unificat — 4 trasee)

Sursă: 4 fișiere expediere (`apv_pf_pj`, `apv_depozit`, `apv_pp_depozit`, `pp_depozit`).

Coloana `traseu` distinge fluxul logistic.

```sql
CREATE TABLE norm_expediere (
    id                    BIGSERIAL PRIMARY KEY,
    traseu                TEXT NOT NULL CHECK (traseu IN (
        'apv_pf_pj', 'apv_depozit_direct', 'apv_pp_depozit', 'pp_depozit'
    )),
    judet_emitere         TEXT,
    judet_destinatie      TEXT,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,   -- 'SUMAL' / 'FIZICA' / 'JURIDICA' / NULL
    proprietate_tip       TEXT,
    proprietar_categorie  TEXT,
    natura_produs         TEXT,   -- nume_delegatie / nume_lucrari în source
    fel_taiere            TEXT,
    grupa_specie          TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,  -- numele tabelei staging (pentru a regăsi sursa)
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT
);
CREATE INDEX ix_norm_expediere_traseu ON norm_expediere(traseu);
CREATE INDEX ix_norm_expediere_luna_judet ON norm_expediere(luna, judet_emitere);
```

### 3. `norm_transformare_platforma` (separat de depozit)

Sursă: 2 fișiere (`platforma_sortare`, `platforma_tocare`).

Coloana `tip_operatiune` distinge sortare vs tocare. Conform principiului
raw-first, păstrăm DOUA perechi sortiment/subsortiment (input + output)
ca două perechi de coloane distincte.

```sql
CREATE TABLE norm_transformare_platforma (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_operatiune        TEXT NOT NULL,  -- 'Sortare' | 'Tocare'
    categorie_procesare   TEXT,
    proprietate_tip       TEXT,
    specie                TEXT,
    sortiment_input       TEXT,
    subsortiment_input    TEXT,
    sortiment_output      TEXT,
    subsortiment_output   TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'blr_processed',
    pipeline_run_id       INT
);
```

### 4. `norm_transformare_depozit` (separat de platformă)

Sursă: 2 fișiere (`depozit_sortare`, `depozit_tocare`). Schema identică cu
`norm_transformare_platforma`.

```sql
CREATE TABLE norm_transformare_depozit (
    -- identic cu norm_transformare_platforma
    ...
);
```

### 5. `norm_produs_finit_inventar`

Sursă: `staging_produs_finit_inventar`. Inventar de produse finite per firmă.

```sql
CREATE TABLE norm_produs_finit_inventar (
    id                    BIGSERIAL PRIMARY KEY,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    cod_fiscal            TEXT,                    -- legabil cu ref_cod_fiscal
    judet_depozit         TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT REFERENCES staging_produs_finit_inventar(id),
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 6. `norm_procesare_rezultat` (separat de produs_finit)

Sursă: `staging_procesare_rezultat`. Jurnal operațiuni cu primar + byproduct.
**Tabel separat** de produs_finit conform principiului raw-first
(rezultatul procesării ≠ inventarul produsului finit).

```sql
CREATE TABLE norm_procesare_rezultat (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_operatiune        TEXT,
    categorie_procesare   TEXT,
    proprietate_tip       TEXT,
    specie                TEXT,
    sortiment_primar      TEXT,
    subsortiment_primar   TEXT,
    sortiment_secundar    TEXT,
    subsortiment_secundar TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT REFERENCES staging_procesare_rezultat(id),
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 7. `norm_comercializare` (unificat — 4 contexte)

Sursă: 4 fișiere comercializare.

```sql
CREATE TABLE norm_comercializare (
    id                    BIGSERIAL PRIMARY KEY,
    context               TEXT NOT NULL CHECK (context IN (
        'apv_pf_pj', 'platforma_blr', 'depozit_blr', 'certificat_lr'
    )),
    judet_emitere         TEXT,
    judet_destinatie      TEXT,
    tara                  TEXT,   -- doar pentru certificat_lr și unele variante
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,
    proprietate_tip       TEXT,
    proprietar_categorie  TEXT,
    natura_produs         TEXT,
    fel_taiere            TEXT,
    grupa_specie          TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    fsc                   TEXT,   -- doar pentru certificat_lr ('CERTIFICAT' / 'NECERTIFICAT')
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT
);
CREATE INDEX ix_norm_comercializare_context ON norm_comercializare(context);
```

### 8. `norm_stoc` (unificat — 2 niveluri)

Sursă: 2 fișiere stoc (`apv`, `depozit`).

```sql
CREATE TABLE norm_stoc (
    id                    BIGSERIAL PRIMARY KEY,
    nivel                 TEXT NOT NULL CHECK (nivel IN ('apv', 'depozit')),
    judet                 TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    proprietate_tip       TEXT,   -- doar pentru nivel='apv'
    proprietar_categorie  TEXT,   -- doar pentru nivel='apv'
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 9. `norm_pierderi`

```sql
CREATE TABLE norm_pierderi (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT REFERENCES staging_pierderi(id),
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 10. `norm_consum_propriu`

Schema identică cu `norm_pierderi` (același set de coloane).

### 11. `norm_export` (unificat — 2 surse)

Sursă: 2 fișiere (`export_depozit`, `export_pp`).

```sql
CREATE TABLE norm_export (
    id                    BIGSERIAL PRIMARY KEY,
    sursa                 TEXT NOT NULL CHECK (sursa IN ('depozit', 'pp')),
    judet_emitere         TEXT,
    judet_destinatar      TEXT,
    tara                  TEXT,   -- destinația (Ungaria, Bulgaria etc.)
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,
    proprietate_tip       TEXT,   -- doar pentru sursa='pp'
    proprietar_categorie  TEXT,   -- doar pentru sursa='pp'
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 12. `norm_import` (unificat — 2 tipuri)

Sursă: 2 fișiere (`import_aviz`, `import_rulaj`).

```sql
CREATE TABLE norm_import (
    id                    BIGSERIAL PRIMARY KEY,
    tip                   TEXT NOT NULL CHECK (tip IN ('aviz', 'rulaj')),
    judet_destinatie      TEXT,
    tara_origine          TEXT,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    grupa_specie          TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 13. `norm_miscare_inter_depozit`

```sql
CREATE TABLE norm_miscare_inter_depozit (
    id                    BIGSERIAL PRIMARY KEY,
    judet_emitere         TEXT,
    judet_destinatar      TEXT,
    tara                  TEXT,   -- de regulă România
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT REFERENCES staging_miscare_inter_depozit(id),
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal',
    pipeline_run_id       INT
);
```

### 14. `ref_cod_fiscal`

**Schema** (păstrată ca proiectată; surpriză: doar 1 coloană utilă din XLSX):

```sql
CREATE TABLE ref_cod_fiscal (
    cod_fiscal     TEXT PRIMARY KEY,
    denumire_firma TEXT,   -- NULL — XLSX-ul nu conține nume
    source_file    TEXT
);
```

**Descoperire 2026-05-15**: `coduri_fiscale.xlsx` are doar coloana `cod fiscal`
cu **386 valori distincte** — NU conține nume de firme. Este o **listă de
membership** (probabil firme abonate la platforma BLR, sau monitorizate
specific), NU un lookup universal.

**Coverage vs. norm_produs_finit_inventar**: PRODUS FINIT are **1,904 coduri
fiscale distincte** — doar **341 (17.9%) coincid cu ref**. Marii producători
(top 5 cu 1.7M / 1.3M / 0.5M m³) NU sunt în ref. Cu strip prefix RO, match
crește la 367 (~19.3%) — marginal.

**Concluzie**: `ref_cod_fiscal` se folosește ca **filter opțional** ("arată
doar firmele acreditate BLR"), NU ca JOIN universal pentru denumiri.
`denumire_firma` rămâne NULL — poate fi completată ulterior din ANAF sau
listing public dacă apare nevoia.

## Numărarea finală

- **Layer 1**: 3 tabele (raw_rows + 2 meta).
- **Layer 2 staging**: 24 tabele (22 staging_* + ref_cod_fiscal + retragere).
- **Layer 3 normalized**: 14 tabele.
- **Total**: ~41 tabele.

## Vizualizare ER (text simplificat)

```
raw_rows ─┬─► staging_autorizare ────────► norm_volum_autorizat
          ├─► staging_expediere_* (×4) ───► norm_expediere
          ├─► staging_transformare_pl_* ──► norm_transformare_platforma
          ├─► staging_transformare_dz_* ──► norm_transformare_depozit
          ├─► staging_produs_finit_inv ───► norm_produs_finit_inventar
          ├─► staging_procesare_rez ──────► norm_procesare_rezultat
          ├─► staging_comercializare_* ───► norm_comercializare
          ├─► staging_stoc_* (×2) ────────► norm_stoc
          ├─► staging_pierderi ───────────► norm_pierderi
          ├─► staging_consum_propriu ─────► norm_consum_propriu
          ├─► staging_export_* (×2) ──────► norm_export
          ├─► staging_import_* (×2) ──────► norm_import
          ├─► staging_miscare_inter_dz ───► norm_miscare_inter_depozit
          └─► ref_cod_fiscal
```

**FK inter-etape inexistente prin design** — relațiile fluxului se descoperă
prin queries, nu prin schema.

## Implementare SQL

DDL-ul concret se scrie în trei fișiere:

- `db/schema/00-raw.sql` — Layer 1 (existent în DB, dump-at).
- `db/schema/10-staging.sql` — Layer 2 (24 tabele).
- `db/schema/20-normalized.sql` — Layer 3 (14 tabele).

Vezi `db/schema/20-normalized.sql` pentru DDL-ul complet al Layer 3 (scris
acum). Layer 2 se generează după aprobarea Layer 3 (e mecanic — 24
CREATE TABLE-uri cu coloanele CSV mapate la snake_case).

## Open questions despre schema

- Coloana `Nume Tip Persoana` din fișierele expediere are valori variabile:
  `'SUMAL'`, `'FIZICA'`, `'JURIDICA'` — semantic e tip emitent (sursa
  avizului) sau tip cumpărător? De clarificat.
- `ref_cod_fiscal` — `coduri_fiscale.xlsx` nu a fost încă inspectat
  structural. Schema definitivă după ce o citim.
- Indecșii suplimentari (pe `luna`, `judet`, `specie`) se adaugă incremental
  când apar queries lente.
