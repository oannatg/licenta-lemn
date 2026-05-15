"""Normalize: staging_autorizare → norm_volum_autorizat.

Citește din staging_autorizare (deja tipat și filtrat 2024) și inserează
în tabelul normalizat norm_volum_autorizat, cu mapping de coloane semantic.

Mapping coloane staging → normalizat:
    nume_judet                → judet
    luna                      → luna
    nume_proprietar_categorie → proprietar_categorie
    nume_proprietate_tip      → proprietate_tip
    natura_produs             → natura_produs (rename: păstrăm)
    fel_taiere                → fel_taiere
    nume_specie               → specie
    sortiment                 → sortiment
    volum_autorizat           → volum_mc

Idempotent: DELETE WHERE source_file=... + INSERT.

Rulare:
    source .venv/bin/activate
    python etl/normalize_autorizare.py
"""
from _common import db_connect


SOURCE_FILE = "volum autorizat 2024 cu natura produs.csv"
SOURCE_TYPE = "raw_sumal"
NORM_TABLE = "norm_volum_autorizat"
STAGING_TABLE = "staging_autorizare"


def main() -> None:
    conn = db_connect()
    try:
        with conn, conn.cursor() as cur:
            # 1. Idempotent: clear previous rows from this source file
            print(f"Delete existing {NORM_TABLE} rows for source_file={SOURCE_FILE!r}...")
            cur.execute(
                f"DELETE FROM {NORM_TABLE} WHERE source_file = %s",
                (SOURCE_FILE,),
            )
            print(f"  deleted {cur.rowcount:,} rows")

            # 2. INSERT ... SELECT direct din staging (eficient, fără round-trip Python)
            print(f"Insert from {STAGING_TABLE} into {NORM_TABLE}...")
            cur.execute(
                f"""
                INSERT INTO {NORM_TABLE} (
                    judet, luna, proprietar_categorie, proprietate_tip,
                    natura_produs, fel_taiere, specie, sortiment, volum_mc,
                    staging_id, source_file, source_type
                )
                SELECT
                    nume_judet,
                    luna,
                    nume_proprietar_categorie,
                    nume_proprietate_tip,
                    natura_produs,
                    fel_taiere,
                    nume_specie,
                    sortiment,
                    volum_autorizat,
                    id,
                    %s,
                    %s
                FROM {STAGING_TABLE}
                WHERE source_file = %s
                  AND luna IS NOT NULL
                  AND volum_autorizat IS NOT NULL
                """,
                (SOURCE_FILE, SOURCE_TYPE, SOURCE_FILE),
            )
            print(f"  inserted {cur.rowcount:,} rows")

            # 3. Sanity-check
            cur.execute(
                f"SELECT COUNT(*), SUM(volum_mc) FROM {NORM_TABLE} WHERE source_file=%s",
                (SOURCE_FILE,),
            )
            n, total = cur.fetchone()
            print(f"\nSanity check {NORM_TABLE}:")
            print(f"  rows: {n:,}")
            print(f"  Σ volum_mc: {total:,.2f} m³")

            # Cross-check cu rândurile filtrate din staging
            cur.execute(
                f"""
                SELECT COUNT(*), SUM(volum_autorizat)
                FROM {STAGING_TABLE}
                WHERE source_file=%s
                  AND luna IS NOT NULL
                  AND volum_autorizat IS NOT NULL
                """,
                (SOURCE_FILE,),
            )
            sn, st = cur.fetchone()
            if (n, total) != (sn, st):
                print(f"  ⚠ mismatch with staging: ({sn:,}, {st:,.2f})")
            else:
                print(f"  ✓ matches staging filtered total")
    finally:
        conn.close()

    print("Done.")


if __name__ == "__main__":
    main()
