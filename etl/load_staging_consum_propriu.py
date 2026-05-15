"""Load: CONSUM PROPRIU 2024.csv → staging_consum_propriu.

Schema identică cu pierderi: luna(en), specie, sortiment, subsortiment,
judet_depozit, volum.
"""
import pandas as pd
from psycopg2.extras import execute_values

from _common import FOLDER_CSV, db_connect, drop_total_rows, parse_month, read_sumal_csv


SOURCE_FILE = "CONSUM PROPRIU 2024.csv"
STAGING_TABLE = "staging_consum_propriu"


def _safe(v):
    return None if pd.isna(v) else v


def main() -> None:
    path = FOLDER_CSV / SOURCE_FILE
    print(f"\n=== {SOURCE_FILE} → {STAGING_TABLE} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET DEPOZIT ")
    vol_col = "volum" if "volum" in df.columns else df.columns[-1]
    df["_luna"] = df["Month of Data Rulaj"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["SPECIE"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            _safe(r["JUDET DEPOZIT "]),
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
                "(luna, specie, nume_sortiment, nume_subsortiment, judet_depozit, "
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
