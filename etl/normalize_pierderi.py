"""Normalize: staging_pierderi → norm_pierderi."""
from _common import db_connect

SOURCE_FILE = "PIERDERI 2024.csv"


def main() -> None:
    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM norm_pierderi WHERE source_file=%s", (SOURCE_FILE,))
            print(f"deleted {cur.rowcount:,}")
            cur.execute(
                """
                INSERT INTO norm_pierderi (
                    judet_depozit, luna, specie, sortiment, subsortiment,
                    volum_mc, staging_id, source_file, source_type
                )
                SELECT
                    judet_depozit, luna, specie, nume_sortiment, nume_subsortiment,
                    volum, id, %s, 'raw_sumal'
                FROM staging_pierderi
                WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
                """,
                (SOURCE_FILE, SOURCE_FILE),
            )
            print(f"inserted {cur.rowcount:,}")
            cur.execute("SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) FROM norm_pierderi")
            print(f"norm_pierderi: rows={cur.fetchone()[0]:,}, Σ={cur.fetchone() if False else ''}")
            cur.execute("SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) FROM norm_pierderi")
            n, s = cur.fetchone()
            print(f"Total: rows={n:,}, Σ={s:,.2f}")
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
