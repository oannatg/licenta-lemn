"""Load 2 import CSVs → 2 staging tables.

import_aviz (8 cols): nume_judet, luna, grupa_specie, specie_aviz,
    sortiment_aviz, nume_subsortiment, tara, volum (Unnamed:7).

import_rulaj (8 cols): luna, nume_specie_grupa, nume_specie, nume_sortiment,
    nume_subsortiment, tara, judet_destinatie, volum (Unnamed:7).
"""
import pandas as pd
from psycopg2.extras import execute_values

from _common import FOLDER_CSV, db_connect, drop_total_rows, parse_month, read_sumal_csv


def _safe(v):
    return None if pd.isna(v) else v


def _insert(conn, table, cols, rows, source_file):
    with conn.cursor() as cur:
        cur.execute(f"DELETE FROM {table} WHERE source_file=%s", (source_file,))
        print(f"  deleted {cur.rowcount:,}")
        execute_values(cur, f"INSERT INTO {table} ({cols}) VALUES %s", rows, page_size=1000)
        print(f"  inserted {len(rows):,}")
    conn.commit()


def load_aviz(conn) -> None:
    source_file = "VOLUM IMPORT extra din aviz 2024.csv"
    staging_table = "staging_import_aviz"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Nume Judet (Judet1)")
    vol_col = df.columns[-1]
    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            _safe(r["Nume Judet (Judet1)"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Grupa specie aviz"]),
            _safe(r["specie aviz"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Nume Subsortiment (Subsortiment1)"]),
            _safe(r["Nume Tara"]) if "Nume Tara" in df.columns else None,
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn, staging_table,
        "nume_judet, luna, grupa_specie, specie_aviz, sortiment_aviz, "
        "nume_subsortiment, tara, volum, source_file",
        rows, source_file,
    )


def load_rulaj(conn) -> None:
    source_file = "VOLUM IMPORT intra-extra din rulaj 2024.csv"
    staging_table = "staging_import_rulaj"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    # Use Judet destinatie for total filter
    df = drop_total_rows(df, "Judet destinatie")
    vol_col = df.columns[-1]
    df["_luna"] = df["Month of Data Rulaj"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Nume Specie"]),
            _safe(r["Nume Specie (Specie1)"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            _safe(r["Nume Tara"]),
            _safe(r["Judet destinatie"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn, staging_table,
        "luna, nume_specie_grupa, nume_specie, nume_sortiment, "
        "nume_subsortiment, tara, judet_destinatie, volum, source_file",
        rows, source_file,
    )


def main() -> None:
    conn = db_connect()
    try:
        load_aviz(conn)
        load_rulaj(conn)
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
