"""Normalize: staging_procesare_rezultat → norm_procesare_rezultat."""
from _common import db_connect

SOURCE_FILE = "rezultat din produs finit 2024.csv"


def main() -> None:
    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM norm_procesare_rezultat WHERE source_file=%s",
                (SOURCE_FILE,),
            )
            print(f"deleted {cur.rowcount:,}")
            cur.execute(
                """
                INSERT INTO norm_procesare_rezultat (
                    judet_depozit, luna, tip_operatiune, categorie_procesare,
                    proprietate_tip, specie,
                    sortiment_primar, subsortiment_primar,
                    sortiment_secundar, subsortiment_secundar,
                    volum_mc, staging_id, source_file, source_type
                )
                SELECT
                    judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare,
                    nume_proprietate_tip, nume_specie,
                    sortiment_primar, subsortiment_primar,
                    sortiment_secundar, subsortiment_secundar,
                    volum, id, %s, 'raw_sumal'
                FROM staging_procesare_rezultat
                WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
                """,
                (SOURCE_FILE, SOURCE_FILE),
            )
            print(f"inserted {cur.rowcount:,}")
            cur.execute(
                "SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) FROM norm_procesare_rezultat"
            )
            n, s = cur.fetchone()
            print(f"Total: rows={n:,}, Σ={s:,.2f}")
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
