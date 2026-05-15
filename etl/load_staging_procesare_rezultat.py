"""Load: rezultat din produs finit 2024.csv → staging_procesare_rezultat.

Două perechi sortiment/subsortiment în source (Nume Sortiment + Sortiment).
Map la sortiment_primar + sortiment_secundar conform docs/05-semantic-analysis.
"""
import pandas as pd
from psycopg2.extras import execute_values

from _common import FOLDER_CSV, db_connect, drop_total_rows, parse_month, read_sumal_csv


SOURCE_FILE = "rezultat din produs finit 2024.csv"
STAGING_TABLE = "staging_procesare_rezultat"


def _safe(v):
    return None if pd.isna(v) else v


def main() -> None:
    path = FOLDER_CSV / SOURCE_FILE
    print(f"\n=== {SOURCE_FILE} → {STAGING_TABLE} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET DEPOZIT ")
    vol_col = df.columns[-1]
    df["_luna"] = df["Month of Data Rulaj"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["JUDET DEPOZIT "]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Nume Tip Operatiune"]),
            _safe(r["Nume Categorie Procesare"]),
            _safe(r["Nume Categorie Procesare.1"]),
            _safe(r["Nume Specie (Specie1)"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            _safe(r["Sortiment"]),
            _safe(r["Subsortiment"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            SOURCE_FILE,
        )
        for _, r in df.iterrows()
    ]

    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute(f"DELETE FROM {STAGING_TABLE} WHERE source_file=%s", (SOURCE_FILE,))
            print(f"  deleted {cur.rowcount:,}")
            execute_values(
                cur,
                f"INSERT INTO {STAGING_TABLE} "
                "(nume_proprietate_tip, judet_depozit, luna, nume_tip_operatiune, "
                "nume_categorie_procesare, nume_categorie_procesare_2, nume_specie, "
                "sortiment_primar, subsortiment_primar, sortiment_secundar, "
                "subsortiment_secundar, volum, source_file) VALUES %s",
                rows, page_size=1000,
            )
            print(f"  inserted {len(rows):,}")
        conn.commit()
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
