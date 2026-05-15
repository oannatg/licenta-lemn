"""Load: expediat depozit spre depozit (sumal).csv → staging_miscare_inter_depozit.

Filtru year=2024 (filename nu include anul, dar coloana Year of Data Emitere
există).
"""
import pandas as pd
from psycopg2.extras import execute_values

from _common import FOLDER_CSV, db_connect, drop_total_rows, parse_month, read_sumal_csv


SOURCE_FILE = "expediat depozit spre depozit (sumal).csv"
STAGING_TABLE = "staging_miscare_inter_depozit"


def _safe(v):
    return None if pd.isna(v) else v


def main() -> None:
    path = FOLDER_CSV / SOURCE_FILE
    print(f"\n=== {SOURCE_FILE} → {STAGING_TABLE} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Judet emitere")
    df["_year"] = pd.to_numeric(df["Year of Data Emitere"], errors="coerce")
    df = df[df["_year"] == 2024].copy()
    print(f"  after year=2024: {df.shape}")
    vol_col = df.columns[-2]  # before _year
    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            2024,
            _safe(r["Tip Cumparator"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["SECIE DIN AVIZ"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Nume Subsortiment (Subsortiment1)"]),
            _safe(r["Judet emitere"]),
            _safe(r["Judet destinatar"]),
            _safe(r["Tara"]),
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
                "(year, tip_cumparator, luna, specie_aviz, sortiment_aviz, "
                "nume_subsortiment, judet_emitere, judet_destinatar, tara, "
                "volum, source_file) VALUES %s",
                rows, page_size=1000,
            )
            print(f"  inserted {len(rows):,}")
        conn.commit()
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
