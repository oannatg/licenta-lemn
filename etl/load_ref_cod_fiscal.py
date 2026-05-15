"""Load: coduri_fiscale.xlsx → ref_cod_fiscal.

Surpriză descoperită 2026-05-15: fișierul XLSX are doar 1 coloană
(`cod fiscal`) cu 386 valori. NU conține nume de firme.

Reinterpretare: ref_cod_fiscal este o **listă de membership** —
codurile fiscale relevante pentru proiect (probabil firme forestiere
înregistrate în sistemul respectiv). NU este un lookup pentru
denumire firmă.

Coloana `denumire_firma` din schema norm rămâne NULL — poate fi
populată ulterior dintr-o sursă externă (ANAF, listing public, etc.)
dacă apare nevoia.

Idempotent: TRUNCATE + INSERT (tabel mic, 386 rânduri).

Rulare:
    source .venv/bin/activate
    python etl/load_ref_cod_fiscal.py
"""
import pandas as pd
from psycopg2.extras import execute_values

from _common import FOLDER_CSV, db_connect


SOURCE_FILE = "coduri_fiscale.xlsx"


def main() -> None:
    path = FOLDER_CSV / SOURCE_FILE
    print(f"=== {SOURCE_FILE} → ref_cod_fiscal ===")
    df = pd.read_excel(path)
    print(f"  shape: {df.shape}")
    print(f"  columns: {list(df.columns)}")

    # Coloana "cod fiscal" (cu spațiu)
    df["_cif"] = df["cod fiscal"].astype(str).str.strip()
    df = df.dropna(subset=["_cif"]).copy()
    df = df[df["_cif"] != ""]
    print(f"  after dropna: {df.shape}")
    print(f"  distinct cod_fiscal: {df['_cif'].nunique()}")

    rows = [(cif, None, SOURCE_FILE) for cif in df["_cif"].unique()]

    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute("TRUNCATE ref_cod_fiscal")
            print(f"  truncated ref_cod_fiscal")
            execute_values(
                cur,
                "INSERT INTO ref_cod_fiscal (cod_fiscal, denumire_firma, source_file) "
                "VALUES %s",
                rows,
                page_size=500,
            )
            print(f"  inserted {len(rows):,} rows")
        conn.commit()
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
