"""Load 2 export CSVs → 2 staging tables.

export_depozit (9 cols): year, tip_cumparator, luna, specie_aviz,
    sortiment_aviz, subsortiment, judet_emitere, tara, volum (Unnamed:8).

export_pp (12 cols): + judet_destinatar, proprietate_tip, proprietar_categorie.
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


def load_depozit(conn) -> None:
    source_file = "expediat export 2024.csv"
    staging_table = "staging_export_depozit"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Judet emitere")
    df["_year"] = pd.to_numeric(df["Year of Data Emitere"], errors="coerce")
    df = df[df["_year"] == 2024].copy()
    vol_col = df.columns[-2]  # before _year
    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  shape after year=2024: {df.shape}, vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            2024,
            _safe(r["Tip Cumparator"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["SECIE DIN AVIZ"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Nume Subsortiment (Subsortiment1)"]),
            _safe(r["Judet emitere"]),
            _safe(r["Tara"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn, staging_table,
        "year, tip_cumparator, luna, specie_aviz, sortiment_aviz, "
        "nume_subsortiment, judet_emitere, tara, volum, source_file",
        rows, source_file,
    )


def load_pp(conn) -> None:
    source_file = "expediat pp export.csv"
    staging_table = "staging_export_pp"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Judet emitere")
    df["_year"] = pd.to_numeric(df["Year of Data Emitere"], errors="coerce")
    df = df[df["_year"] == 2024].copy()
    vol_col = df.columns[-2]
    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  shape after year=2024: {df.shape}, vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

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
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["Nume Proprietar Categorie"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn, staging_table,
        "year, tip_cumparator, luna, specie_aviz, sortiment_aviz, "
        "nume_subsortiment, judet_emitere, judet_destinatar, tara, "
        "nume_proprietate_tip, nume_proprietar_categorie, volum, source_file",
        rows, source_file,
    )


def main() -> None:
    conn = db_connect()
    try:
        load_depozit(conn)
        load_pp(conn)
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
