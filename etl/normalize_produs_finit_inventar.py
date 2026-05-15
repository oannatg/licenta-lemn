"""Normalize: staging_produs_finit_inventar → norm_produs_finit_inventar."""
from _common import db_connect

SOURCE_FILE = "PRODUS FINIT 2024.csv"


def main() -> None:
    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM norm_produs_finit_inventar WHERE source_file=%s",
                (SOURCE_FILE,),
            )
            print(f"deleted {cur.rowcount:,}")
            cur.execute(
                """
                INSERT INTO norm_produs_finit_inventar (
                    luna, cod_fiscal, judet_depozit, specie, sortiment, subsortiment,
                    volum_mc, staging_id, source_file, source_type
                )
                SELECT luna, cod_fiscal, judet_depozit, specie, nume_sortiment,
                       nume_subsortiment, volum, id, %s, 'raw_sumal'
                FROM staging_produs_finit_inventar
                WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
                """,
                (SOURCE_FILE, SOURCE_FILE),
            )
            print(f"inserted {cur.rowcount:,}")
            cur.execute(
                "SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) "
                "FROM norm_produs_finit_inventar"
            )
            n, s = cur.fetchone()
            print(f"Total: rows={n:,}, Σ={s:,.2f}")
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
