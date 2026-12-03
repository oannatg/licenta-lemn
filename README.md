# Romanian Timber Flow Analytics Platform

Bachelor's thesis project (2026) focused on data engineering
and visualization within the Romanian forestry industry
(harvesting authorization → forest landing → storage / processing).

A dual-purpose analytics platform designed to make complex
forestry data accessible to the general public through guided
scrollytelling, while enabling specialists and government
stakeholders to explore data in depth through interactive
visualizations and analytical insights.

The project processes 1.2 GB of source data provided by
Romania's Ministry of Environment.

The application is presented in Romanian, as it is designed
for a Romanian audience.

## Live Demo

[Explore the application]([YOUR_VERCEL_URL](https://licenta-lemn.vercel.app/))

## Tech Stack

- **ETL & Data Analysis**: Python 3 + pandas
- **Database**: PostgreSQL (`licenta_lemn`)
- **Frontend**: Next.js, React, TypeScript
- **Data Visualization**: D3.js
- **Version Control**: Git + GitHub
- **Deployment**: Vercel

## Local Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then configure your actual credentials
```

## Project Structure

| Directory | Description |
|-----------|-------------|
| `data/raw/` | Original CSV/XLSX files, **gitignored** (large and sensitive datasets) |
| `data/processed/` | Intermediate ETL outputs, **gitignored** |
| `data/reference/` | Small lookup tables (tree species, counties, etc.), suitable for version control |
| `etl/` | Python scripts for data ingestion and transformation |
| `db/schema/` | PostgreSQL DDL (`CREATE TABLE`, indexes) |
| `db/migrations/` | Incremental database schema changes |
| `docs/` | Project documentation and supporting material for the bachelor's thesis |
| `outputs/` | Reports, exports, and figures (**gitignored**) |
| `notebooks/` | Exploratory Jupyter notebooks (optional) |
| `frontend/` | Next.js web application and interactive data visualizations |

For more details, see [docs/00-overview.md](docs/00-overview.md).

## Documentation

The `docs/` directory serves as the primary documentation
source for the bachelor's thesis. It covers:

- Project objectives and functionality.
- Technical decisions and their rationale.
- Open questions and areas for further investigation.
