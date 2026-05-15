"""Load 2 stoc CSVs → 2 staging tables.

stoc_apv (8 cols): nume_judet, luna(INT), nume_specie, nume_sortiment,
                   nume_subsortiment, nume_proprietate_tip,
                   nume_proprietar_categorie, volum.
stoc_depozit (6 cols): nume_judet, luna(INT), nume_specie, nume_sortiment,
                       nume_subsortiment, Unnamed:5 (volum).

Luna deja e INT 1-12 în ambele fișiere (NU text).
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


def load_apv(conn) -> None:
    source_file = "stoc apv 2024.csv"
    staging_table = "staging_stoc_apv"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path, number_format="ro")
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Nume Judet")
    vol_col = "volum" if "volum" in df.columns else df.columns[-1]
    df["_luna"] = df["Luna"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            _safe(r["Nume Judet"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Nume Specie"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["Nume Proprietar Categorie"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn, staging_table,
        "nume_judet, luna, nume_specie, nume_sortiment, nume_subsortiment, "
        "nume_proprietate_tip, nume_proprietar_categorie, volum, source_file",
        rows, source_file,
    )


def load_depozit(conn) -> None:
    source_file = "stoc depozit 2024 refacut.csv"
    staging_table = "staging_stoc_depozit"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path, number_format="ro")
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Nume Judet")
    vol_col = df.columns[-1]
    df["_luna"] = df["Luna"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol col: {vol_col!r}, Σ: {df['_vol'].sum():,.2f}")

    rows = [
        (
            _safe(r["Nume Judet"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Nume Specie"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn, staging_table,
        "nume_judet, luna, nume_specie, nume_sortiment, nume_subsortiment, "
        "volum, source_file",
        rows, source_file,
    )


def main() -> None:
    conn = db_connect()
    try:
        load_apv(conn)
        load_depozit(conn)
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
