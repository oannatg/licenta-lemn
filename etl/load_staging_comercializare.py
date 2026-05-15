"""Load 4 comercializare CSVs → 4 staging tables.

| Fișier sursă                                            | Staging table                             | Schema |
|---------------------------------------------------------|-------------------------------------------|--------|
| comercializat APV CU NATURA PF-PJ 2023-2024.csv         | staging_comercializare_apv_pf_pj          | pivot 2023/2024 |
| comercializat PF-PJ platforma BLR 2024.csv              | staging_comercializare_platforma_blr      | year+volum     |
| comercializat PF-PJ DEPOZITE BLR 2024.csv               | staging_comercializare_depozit_blr        | year+volum (identic cu platforma_blr) |
| COMERCIALIZAT CU CERTIFICARE LR 2024.csv                | staging_comercializare_certificat_lr      | year+volum+tara+fsc |

apv_pf_pj e raw_sumal; celelalte 3 sunt blr_processed (au prefix BLR
sau certificare LR specific platformei BLR).

Rulare:
    source .venv/bin/activate
    python etl/load_staging_comercializare.py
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


def _find_volume_col(df):
    """Localizează coloana volum — uneori e 'Unnamed: N', uneori 'volum' / 'VOLUM'."""
    for c in df.columns:
        if c.lower().strip() in ("volum", "volum autorizat"):
            return c
    # Fallback: last column (apelat înainte de adăugarea helper cols!)
    return df.columns[-1]


def load_apv_pf_pj(conn) -> None:
    """comercializat APV CU NATURA PF-PJ 2023-2024.csv (pivot 2023/2024)."""
    source_file = "comercializat APV CU NATURA PF-PJ 2023-2024.csv"
    staging_table = "staging_comercializare_apv_pf_pj"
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
            _safe(r["Nume Subsortiment"]),
            float(r["_vol_2024"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn,
        staging_table,
        "nume_proprietate_tip, judet_emitere, judet_detinatie, nume_delegatie, "
        "nume_lucrari, nume_tip_persoana, luna, grupa_specie, sortiment_aviz, "
        "nume_subsortiment, vol_2024, source_file",
        rows,
        source_file,
    )


def load_year_volum_blr(conn, source_file: str, staging_table: str) -> None:
    """Pentru platforma_blr și depozit_blr (schema identică: year + volum)."""
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET EMITERE")

    vol_col = _find_volume_col(df)
    df["_year"] = pd.to_numeric(df["Year of Data Emitere"], errors="coerce")
    df = df[df["_year"] == 2024].copy()
    print(f"  after year=2024: {df.shape}")

    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol column: {vol_col!r}, Σ volum: {df['_vol'].sum():,.2f}")

    rows = [
        (
            2024,
            _safe(r["TIP CUMPARATOR"]),
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["SECIE DIN AVIZ"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Nume Subsortiment (Subsortiment1)"]),
            _safe(r["JUDET EMITERE"]),
            _safe(r["JUDET DESTINATIE"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn,
        staging_table,
        "year, tip_cumparator, luna, specie_aviz, sortiment_aviz, "
        "nume_subsortiment, judet_emitere, judet_destinatie, volum, source_file",
        rows,
        source_file,
    )


def load_certificat_lr(conn) -> None:
    """COMERCIALIZAT CU CERTIFICARE LR 2024.csv (cu Fsc + Tara + Nume Tip Persoana)."""
    source_file = "COMERCIALIZAT CU CERTIFICARE LR 2024.csv"
    staging_table = "staging_comercializare_certificat_lr"
    path = FOLDER_CSV / source_file
    print(f"\n=== {source_file} → {staging_table} ===")
    df = read_sumal_csv(path)
    print(f"  raw shape: {df.shape}")
    df = drop_total_rows(df, "JUDET EMITERE")

    vol_col = _find_volume_col(df)
    df["_year"] = pd.to_numeric(df["Year of Data Emitere"], errors="coerce")
    df = df[df["_year"] == 2024].copy()
    print(f"  after year=2024: {df.shape}")

    df["_luna"] = df["Month of Data Emitere"].apply(parse_month)
    df["_vol"] = pd.to_numeric(df[vol_col], errors="coerce")
    print(f"  vol column: {vol_col!r}, Σ volum: {df['_vol'].sum():,.2f}")

    rows = [
        (
            2024,
            None if pd.isna(r["_luna"]) else int(r["_luna"]),
            _safe(r["JUDET EMITERE"]),
            _safe(r["JUDET DETINATIE"]),
            _safe(r["Tara"]),
            _safe(r["Nume Tip Persoana"]),
            _safe(r["SPECIE DIN AVIZ"]),
            _safe(r["SORTIMENT DIN AVIZ"]),
            _safe(r["Fsc"]),
            None if pd.isna(r["_vol"]) else float(r["_vol"]),
            source_file,
        )
        for _, r in df.iterrows()
    ]
    _insert(
        conn,
        staging_table,
        "year, luna, judet_emitere, judet_detinatie, tara, nume_tip_persoana, "
        "specie_aviz, sortiment_aviz, fsc, volum, source_file",
        rows,
        source_file,
    )


def main() -> None:
    conn = db_connect()
    try:
        load_apv_pf_pj(conn)
        load_year_volum_blr(
            conn,
            "comercializat PF-PJ platforma BLR 2024.csv",
            "staging_comercializare_platforma_blr",
        )
        load_year_volum_blr(
            conn,
            "comercializat PF-PJ DEPOZITE BLR 2024.csv",
            "staging_comercializare_depozit_blr",
        )
        load_certificat_lr(conn)
    finally:
        conn.close()
    print("\nDone.")


if __name__ == "__main__":
    main()
