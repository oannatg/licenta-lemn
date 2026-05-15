"""Load 4 expediere CSVs → 4 staging tables.

Cele 4 fișiere au scheme diferite:

- 3 fișiere APV-* au coloane pivot `2023` și `2024` (volum per an în coloane
  separate). Folosim doar coloana `2024`, filtrăm rândurile cu `2024 IS NULL`.
- 1 fișier (`expediat pp - depozit 2024.csv`) are coloana `Year of Data
  Emitere` + coloana `volum` (single). Filtrăm `Year = 2024`.

Cele 4 staging tables au scheme ușor diferite (vezi `db/schema/10-staging.sql`):

| Tabel                                  | proprietar_categorie? | format vol |
|----------------------------------------|----------------------|------------|
| staging_expediere_apv_pf_pj            | DA                   | vol_2024   |
| staging_expediere_apv_depozit          | DA                   | vol_2024   |
| staging_expediere_apv_pp_depozit       | NU                   | vol_2024   |
| staging_expediere_pp_depozit           | DA                   | volum      |

Idempotent: DELETE WHERE source_file=... + INSERT.

Rulare:
    source .venv/bin/activate
    python etl/load_staging_expediere.py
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


def _safe(value):
    """Return None for NaN values, otherwise the value."""
    if pd.isna(value):
        return None
    return value


def _insert_rows(conn, table: str, columns: str, rows: list, source_file: str) -> None:
    """Idempotent insert: DELETE by source_file + bulk INSERT."""
    with conn.cursor() as cur:
        cur.execute(f"DELETE FROM {table} WHERE source_file = %s", (source_file,))
        print(f"  deleted {cur.rowcount:,} existing rows")
        execute_values(
            cur, f"INSERT INTO {table} ({columns}) VALUES %s", rows, page_size=1000
        )
        print(f"  inserted {len(rows):,} rows")
    conn.commit()


def load_apv_with_proprietar(conn, source_file: str, staging_table: str) -> None:
    """Pentru fișierele APV-PF-PJ și APV-depozit (cu Nume Proprietar Categorie)."""
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET EMITERE")

    df["_vol_2024"] = pd.to_numeric(df["2024"], errors="coerce")
    df = df[df["_vol_2024"].notna()].copy()
    print(f"  after 2024-filter: {df.shape}, Σ vol_2024 = {df['_vol_2024'].sum():,.2f}")

    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)

    rows = [
        (
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["Nume Proprietar Categorie"]),
            _safe(r["JUDET EMITERE"]),
            _safe(r["JUDET DETINATIE"]),
            _safe(r["Nume Delegatie Proprietate Natura Produs"]),
            _safe(r["Nume Lucrari Propuse"]),
            _safe(r["Nume Tip Persoana"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["GRUPA SECIE DIN AVIZ"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Nume Subsortiment (Subsortiment1)"]),
            float(r["_vol_2024"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert_rows(
        conn,
        staging_table,
        "nume_proprietate_tip, nume_proprietar_categorie, judet_emitere, "
        "judet_detinatie, nume_delegatie, nume_lucrari, nume_tip_persoana, "
        "luna, grupa_specie, sortiment_aviz, nume_subsortiment, vol_2024, "
        "source_file",
        rows,
        source_file,
    )


def load_apv_pp_depozit(conn) -> None:
    """Pentru EXPEDIAT DIN APV PP-DEPOZT (fără Nume Proprietar Categorie)."""
    source_file = "EXPEDIAT DIN  APV CU NATURA PP-DEPOZT 2023-2024.csv"
    staging_table = "staging_expediere_apv_pp_depozit"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET EMITERE")

    df["_vol_2024"] = pd.to_numeric(df["2024"], errors="coerce")
    df = df[df["_vol_2024"].notna()].copy()
    print(f"  after 2024-filter: {df.shape}, Σ vol_2024 = {df['_vol_2024'].sum():,.2f}")

    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)

    rows = [
        (
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["JUDET EMITERE"]),
            _safe(r["JUDET DETINATIE"]),
            _safe(r["Nume Delegatie Proprietate Natura Produs"]),
            _safe(r["Nume Lucrari Propuse"]),
            _safe(r["Nume Tip Persoana"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["GRUPA SECIE DIN AVIZ"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Nume Subsortiment (Subsortiment1)"]),
            float(r["_vol_2024"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert_rows(
        conn,
        staging_table,
        "nume_proprietate_tip, judet_emitere, judet_detinatie, nume_delegatie, "
        "nume_lucrari, nume_tip_persoana, luna, grupa_specie, sortiment_aviz, "
        "nume_subsortiment, vol_2024, source_file",
        rows,
        source_file,
    )


def load_pp_depozit(conn) -> None:
    """expediat pp - depozit 2024.csv — schema diferită (no pivot)."""
    source_file = "expediat pp - depozit 2024.csv"
    staging_table = "staging_expediere_pp_depozit"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "Judet emitere")

    df["_year"] = pd.to_numeric(df["Year of Data Emitere"], errors="coerce")
    df = df[df["_year"] == 2024].copy()
    print(f"  after year=2024 filter: {df.shape}")

    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df["volum"], errors="coerce")
    print(f"  Σ volum: {df['_vol'].sum():,.2f}")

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
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["Nume Proprietar Categorie"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert_rows(
        conn,
        staging_table,
        "year, tip_cumparator, luna, specie_aviz, sortiment_aviz, "
        "nume_subsortiment, judet_emitere, judet_destinatar, "
        "nume_proprietate_tip, nume_proprietar_categorie, volum, source_file",
        rows,
        source_file,
    )


def main() -> None:
    conn = db_connect()
    try:
        load_apv_with_proprietar(
            conn,
            "expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv",
            "staging_expediere_apv_pf_pj",
        )
        load_apv_with_proprietar(
            conn,
            # double space in filename — present in folder_csv/
            "expediat  APV - depozit CU NATURA si categorie proprietar 2023-2024.csv",
            "staging_expediere_apv_depozit",
        )
        load_apv_pp_depozit(conn)
        load_pp_depozit(conn)
    finally:
        conn.close()
    print("\nDone.")


if __name__ == "__main__":
    main()
