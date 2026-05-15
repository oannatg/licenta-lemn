# ETL scripts

Pipeline simplu, fără orchestrare. Ruleazi scripturile manual, în ordinea
de mai jos.

## Ordine de rulare (one-time setup)

1. **Creează schema DB** (idempotent — DROP + CREATE):
   ```bash
   psql -d licenta_lemn -U postgres -f db/schema/00-raw.sql
   psql -d licenta_lemn -U postgres -f db/schema/10-staging.sql
   psql -d licenta_lemn -U postgres -f db/schema/20-normalized.sql
   ```

2. **Activează venv-ul**:
   ```bash
   source .venv/bin/activate
   ```

## Pipeline per etapă

Pentru fiecare etapă semantică (autorizare, expediere, etc.), două scripturi:

- `load_staging_<etapa>.py` — CSV → staging (tipare, filtru 2024, drop totals).
- `normalize_<etapa>.py` — staging → normalized (mapping coloane, idempotent).

### AUTORIZARE (pilot — implementat 2026-05-15)

```bash
python etl/load_staging_autorizare.py
python etl/normalize_autorizare.py
```

Output așteptat:
- ~220k rânduri în `staging_autorizare`
- ~220k rânduri în `norm_volum_autorizat`
- Σ volum_mc ≈ 18,536,180 m³

### Etape ulterioare (de implementat)

- expediere (4 trasee)
- transformare_platforma (sortare + tocare)
- transformare_depozit (sortare/debitare + tocare)
- produs_finit_inventar
- procesare_rezultat
- comercializare (4 contexte)
- stoc (apv + depozit)
- pierderi
- consum_propriu
- export (depozit + pp)
- import (aviz + rulaj)
- miscare_inter_depozit
- ref_cod_fiscal

Pattern-ul e identic: load_staging_X.py + normalize_X.py.

## Existing legacy scripts

- `import_raw_csv.py` — încarcă din CSV în `raw_rows` (JSONB). **Optional**:
  se rulează doar dacă vrem să avem copia raw ca safety net. Pipeline-ul
  staging→normalized funcționează și fără raw_rows populat.
- `diagnose_blr.py` — diagnostic ad-hoc pentru semantica BLR (referință,
  nu parte din pipeline-ul de producție).

## Idempotența

Toate scripturile `load_*` și `normalize_*` sunt idempotente:
- `DELETE WHERE source_file = ...` înainte de fiecare insert;
- rerularea aceluiași script produce același rezultat.

Așa că poți itera pe ETL fără să strici nimic.
