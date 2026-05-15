"""Load: CSV → staging_autorizare.

Citește fișierul canonic AUTORIZARE 2024 și încarcă rândurile tipate
în tabela staging_autorizare.

Pași:
1. Read CSV cu encoding UTF-16 LE și thousands=','.
2. Drop rânduri Grand Total / Total / blank.
3. Parsează `Month of Data Autorizarii` (engleză) → SMALLINT.
4. Coerce `volum autorizat` la NUMERIC.
5. Idempotent: DELETE existing rows WHERE source_file=... + INSERT.

Rulare:
    source .venv/bin/activate
    python etl/load_staging_autorizare.py
"""
import pandas as pd
from psycopg2.extras import execute_values

from _common import (
    FOLDER_CSV,
    db_connect,
    drop_total_rows,
    parse_month,
    read_sumal_csv,
)


SOURCE_FILE = "volum autorizat 2024 cu natura produs.csv"
STAGING_TABLE = "staging_autorizare"


def main() -> None:
    path = FOLDER_CSV / SOURCE_FILE
    if not path.exists():
        raise SystemExit(f"Source file missing: {path}")

    print(f"Reading {SOURCE_FILE}...")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")

    df = drop_total_rows(df, "Nume Judet")
    print(f"  after drop totals: {df.shape}")

    # Parse luna
    df["_luna_int"] = df["Month of Data Autorizarii"].apply(parse_month)
    nulls = df["_luna_int"].isna().sum()
    if nulls:
        print(f"  warning: {nulls:,} rows with unparseable luna — vor fi NULL în staging")

    # Coerce volum
    df["_volum_num"] = pd.to_numeric(df["volum autorizat"], errors="coerce")
    vol_nulls = df["_volum_num"].isna().sum()
    if vol_nulls:
        print(f"  warning: {vol_nulls:,} rows with non-numeric volum — vor fi NULL")
    print(f"  Σ volum: {df['_volum_num'].sum():,.2f} m³")

    # Build rows (Python tuples) for bulk insert
    rows = [
        (
            r["Nume Judet"],
            None if pd.isna(r["_luna_int"]) else int(r["_luna_int"]),
            r["Nume Proprietar Categorie"] if pd.notna(r["Nume Proprietar Categorie"]) else None,
            r["Nume Proprietate Tip"] if pd.notna(r["Nume Proprietate Tip"]) else None,
            r["NATURA PRODUS"] if pd.notna(r["NATURA PRODUS"]) else None,
            r["FEL TAIERE"] if pd.notna(r["FEL TAIERE"]) else None,
            r["Nume Specie (Specie1)"] if pd.notna(r["Nume Specie (Specie1)"]) else None,
            r["sortiment"] if pd.notna(r["sortiment"]) else None,
            None if pd.isna(r["_volum_num"]) else float(r["_volum_num"]),
            SOURCE_FILE,
        )
        for _, r in df.iterrows()
    ]

    conn = db_connect()
    try:
        with conn, conn.cursor() as cur:
            print(f"Idempotent delete from {STAGING_TABLE} WHERE source_file=...")
            cur.execute(
                f"DELETE FROM {STAGING_TABLE} WHERE source_file = %s",
                (SOURCE_FILE,),
            )
            deleted = cur.rowcount
            print(f"  deleted {deleted:,} existing rows")

            print(f"Inserting {len(rows):,} rows into {STAGING_TABLE}...")
            execute_values(
                cur,
                f"""
                INSERT INTO {STAGING_TABLE}
                  (nume_judet, luna, nume_proprietar_categorie, nume_proprietate_tip,
                   natura_produs, fel_taiere, nume_specie, sortiment, volum_autorizat,
                   source_file)
                VALUES %s
                """,
                rows,
                page_size=1000,
            )
            print(f"  inserted {len(rows):,} rows")
    finally:
        conn.close()

    print("Done.")


if __name__ == "__main__":
    main()
