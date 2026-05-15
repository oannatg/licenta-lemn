"""Normalize: staging_miscare_inter_depozit → norm_miscare_inter_depozit."""
from _common import db_connect

SOURCE_FILE = "expediat depozit spre depozit (sumal).csv"


def main() -> None:
    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM norm_miscare_inter_depozit WHERE source_file=%s",
                (SOURCE_FILE,),
            )
            print(f"deleted {cur.rowcount:,}")
            cur.execute(
                """
                INSERT INTO norm_miscare_inter_depozit (
                    judet_emitere, judet_destinatar, tara, luna, tip_cumparator,
                    specie, sortiment, subsortiment, volum_mc, staging_id,
                    source_file, source_type
                )
                SELECT
                    judet_emitere, judet_destinatar, tara, luna, tip_cumparator,
                    specie_aviz, sortiment_aviz, nume_subsortiment,
                    volum, id, %s, 'raw_sumal'
                FROM staging_miscare_inter_depozit
                WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
                """,
                (SOURCE_FILE, SOURCE_FILE),
            )
            print(f"inserted {cur.rowcount:,}")
            cur.execute(
                "SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) FROM norm_miscare_inter_depozit"
            )
            n, s = cur.fetchone()
            print(f"Total: rows={n:,}, Σ={s:,.2f}")
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
