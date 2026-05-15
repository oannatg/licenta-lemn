"""Load 4 transformare CSVs → 4 staging tables.

| Fișier sursă                                          | Staging table                            | Operațiune    |
|-------------------------------------------------------|------------------------------------------|---------------|
| transformat platforma BLR 2024 SORTARE corect.csv     | staging_transformare_platforma_sortare   | Sortare       |
| transformat platforma BLR 2024 tocare.csv             | staging_transformare_platforma_tocare    | Tocare        |
| transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv     | staging_transformare_depozit_sortare     | Sortare/Debit |
| transformat depozit BLR tocare 2024.csv               | staging_transformare_depozit_tocare      | Tocare        |

Diferențe între sortare și tocare: sortare are coloană `Subsortiment` (output),
tocare nu o are. Volumul e în coloana finală (uneori 'Unnamed: 9'/'Unnamed: 10'
în loc de 'volum').

NOTĂ: fișierele transformare sunt BLR-PROCESATE — vezi
docs/03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md.

Rulare:
    source .venv/bin/activate
    python etl/load_staging_transformare.py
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


def _safe(v):
    return None if pd.isna(v) else v


def _insert(conn, table, cols, rows, source_file):
    with conn.cursor() as cur:
        cur.execute(f"DELETE FROM {table} WHERE source_file = %s", (source_file,))
        print(f"  deleted {cur.rowcount:,} existing rows")
        execute_values(
            cur, f"INSERT INTO {table} ({cols}) VALUES %s", rows, page_size=1000
        )
        print(f"  inserted {len(rows):,} rows")
    conn.commit()


def _find_volume_col(df: pd.DataFrame) -> str:
    """Localizează coloana de volum (poate fi 'volum' sau 'Unnamed: N')."""
    for c in df.columns:
        if c.lower().strip() == "volum":
            return c
    # Fallback: ultima coloană
    return df.columns[-1]


def load_sortare(conn, source_file: str, staging_table: str) -> None:
    """Pentru fișierele SORTARE (au coloană subsortiment_output)."""
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET DEPOZIT ")  # note trailing space in CSV
    print(f"  after drop totals: {df.shape}")

    vol_col = _find_volume_col(df)  # detect BEFORE adding helper columns
    df["_luna"] = df["Month of Data Rulaj"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol column: {vol_col!r}, Σ volum: {df['_vol'].sum():,.2f}")

    rows = [
        (
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["JUDET DEPOZIT "]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Nume Tip Operatiune"]),
            _safe(r["Nume Categorie Procesare"]),
            _safe(r["Nume Specie (Specie1)"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            _safe(r["Sortiment"]),
            _safe(r["Subsortiment"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn,
        staging_table,
        "nume_proprietate_tip, judet_depozit, luna, nume_tip_operatiune, "
        "nume_categorie_procesare, nume_specie, nume_sortiment_input, "
        "nume_subsortiment_input, sortiment_output, subsortiment_output, "
        "volum, source_file",
        rows,
        source_file,
    )


def load_tocare(conn, source_file: str, staging_table: str) -> None:
    """Pentru fișierele TOCARE (fără subsortiment_output)."""
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET DEPOZIT ")
    print(f"  after drop totals: {df.shape}")

    vol_col = _find_volume_col(df)  # detect BEFORE adding helper columns
    df["_luna"] = df["Month of Data Rulaj"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol column: {vol_col!r}, Σ volum: {df['_vol'].sum():,.2f}")

    rows = [
        (
            _safe(r["Nume Proprietate Tip"]),
            _safe(r["JUDET DEPOZIT "]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["Nume Tip Operatiune"]),
            _safe(r["Nume Categorie Procesare"]),
            _safe(r["Nume Specie (Specie1)"]),
            _safe(r["Nume Sortiment"]),
            _safe(r["Nume Subsortiment"]),
            _safe(r["Sortiment"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn,
        staging_table,
        "nume_proprietate_tip, judet_depozit, luna, nume_tip_operatiune, "
        "nume_categorie_procesare, nume_specie, nume_sortiment_input, "
        "nume_subsortiment_input, sortiment_output, volum, source_file",
        rows,
        source_file,
    )


def main() -> None:
    conn = db_connect()
    try:
        load_sortare(
            conn,
            "transformat platforma BLR 2024 SORTARE corect.csv",
            "staging_transformare_platforma_sortare",
        )
        load_tocare(
            conn,
            "transformat platforma BLR 2024 tocare.csv",
            "staging_transformare_platforma_tocare",
        )
        load_sortare(
            conn,
            "transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv",
            "staging_transformare_depozit_sortare",
        )
        load_tocare(
            conn,
            "transformat depozit BLR tocare 2024.csv",
            "staging_transformare_depozit_tocare",
        )
    finally:
        conn.close()
    print("\nDone.")


if __name__ == "__main__":
    main()
