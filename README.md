# Licență 2026 — Forestry Data Pipeline

Lucrare de licență: ingineria și vizualizarea datelor din industria forestieră
românească (autorizare → platformă forestieră → depozit / procesare).

## Stack

- **ETL & analiză**: Python 3 + pandas
- **Bază de date**: PostgreSQL local (`licenta_lemn`)
- **Vizualizare**: Next.js (planificat, neînceput)
- **Versionare**: Git + GitHub

## Setup local

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # apoi completează parolele reale
```

## Structură

Pe scurt:

| Folder        | Rol                                                        |
|---------------|------------------------------------------------------------|
| `data/raw/`   | CSV/XLSX originale, **gitignored** (volum mare, sensibil)  |
| `data/processed/` | rezultate intermediare după ETL, **gitignored**        |
| `data/reference/` | lookup tables mici (specii, județe etc.), commitabile  |
| `etl/`        | scripturi Python pentru ingestie și transformări           |
| `db/schema/`  | DDL Postgres (`CREATE TABLE`, indici)                      |
| `db/migrations/` | schimbări incrementale de schemă                        |
| `docs/`       | documentația proiectului — sursă pentru lucrarea de licență |
| `outputs/`    | rapoarte, exporturi, figuri (**gitignored**)               |
| `notebooks/`  | exploration Jupyter (opțional)                             |
| `frontend/`   | Next.js (placeholder; va fi adăugat ulterior)              |

Detalii: [docs/00-overview.md](docs/00-overview.md).

## Documentație

`docs/` este sursa principală pentru lucrarea finală. Conține:
- ce face proiectul și de ce,
- decizii tehnice și motivația lor,
- întrebări încă deschise.

Lucrarea va fi rescrisă manual pe baza acestor documente.
