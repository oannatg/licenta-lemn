"""Ingestie raw CSV/XLSX -> Postgres (staging JSON).

Migrat din /script.py la 2026-05-14. Schimbări față de original:
- credențialele DB se citesc din .env (python-dotenv);
- path-ul datelor se citește din .env (default: data/raw/folder_csv);
- **Encoding fix (2026-05-14)**: fișierele SUMAL sunt UTF-16 LE, nu latin1.
  Pandas gestionează direct cu encoding="utf-16".

Rulare:
    source .venv/bin/activate
    python etl/import_raw_csv.py
"""

import json
import os
from pathlib import Path

import pandas as pd
import psycopg2
from dotenv import load_dotenv


REPO_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(REPO_ROOT / ".env")

DB_CONFIG = {
    "host": os.environ["PG_HOST"],
    "port": int(os.environ["PG_PORT"]),
    "dbname": os.environ["PG_DBNAME"],
    "user": os.environ["PG_USER"],
    "password": os.environ["PG_PASSWORD"],
}

FOLDER_PATH = REPO_ROOT / os.environ.get("DATA_RAW_DIR", "data/raw") / "folder_csv"


def read_csv_resilient(path: Path) -> pd.DataFrame:
    """Citește un CSV SUMAL.

    Particularități descoperite (vezi docs/02-pipeline.md):
    - encoding = UTF-16 LE (BOM 0xFF 0xFE);
    - separator auto-detectat (uneori `,`, uneori `;`);
    - numere în format US English: `1,064.72` = 1064.72 (virgula = thousands).
      Fără `thousands=','`, valorile >1000 sunt aruncate silent ca NaN
      la `pd.to_numeric` → pierdere masivă de volum.
    """
    return pd.read_csv(
        path, encoding="utf-16", sep=None, engine="python", thousands=","
    )


def clean_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Înlocuiește coloanele goale / Unnamed cu empty_col_N."""
    new_columns = []
    empty_count = 0
    for col in df.columns:
        if str(col).strip() == "" or "Unnamed" in str(col):
            empty_count += 1
            new_columns.append(f"empty_col_{empty_count}")
        else:
            new_columns.append(col)
    df.columns = new_columns
    return df


def main() -> None:
    if not FOLDER_PATH.exists():
        raise SystemExit(f"FOLDER_PATH nu există: {FOLDER_PATH}")

    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    cur.execute(
        "INSERT INTO import_batches (description) VALUES (%s) RETURNING id",
        ("Import initial CSV/XLSX",),
    )
    batch_id = cur.fetchone()[0]
    conn.commit()
    print(f"Batch creat cu id: {batch_id}")

    for file_name in sorted(os.listdir(FOLDER_PATH)):
        if not (file_name.endswith(".csv") or file_name.endswith(".xlsx")):
            continue

        file_path = FOLDER_PATH / file_name
        print(f"Procesez: {file_name}")

        try:
            if file_name.endswith(".csv"):
                df = read_csv_resilient(file_path)
            else:
                df = pd.read_excel(file_path)
        except Exception as e:
            print(f"Eroare la citire {file_name}: {e}")
            continue

        df = clean_columns(df)

        cur.execute(
            "INSERT INTO import_files (batch_id, file_name, file_path) "
            "VALUES (%s, %s, %s) RETURNING id",
            (batch_id, file_name, str(file_path)),
        )
        file_id = cur.fetchone()[0]
        conn.commit()

        for idx, row in df.iterrows():
            data = row.where(pd.notnull(row), None).to_dict()
            cur.execute(
                "INSERT INTO raw_rows (import_file_id, row_number, raw_data) "
                "VALUES (%s, %s, %s)",
                (file_id, idx, json.dumps(data)),
            )

        conn.commit()
        print(f"Importat {file_name}")

    cur.close()
    conn.close()
    print("Gata!")


if __name__ == "__main__":
    main()
