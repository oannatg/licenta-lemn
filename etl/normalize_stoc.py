"""Normalize: 2 staging stoc → norm_stoc cu coloana `nivel`."""
from _common import db_connect


CONFIGS = [
    (
        "apv",
        "stoc apv 2024.csv",
        """
        SELECT
            'apv'::TEXT, nume_judet, luna, nume_specie, nume_sortiment,
            nume_subsortiment, nume_proprietate_tip, nume_proprietar_categorie,
            volum, id, 'staging_stoc_apv'::TEXT, %s, 'raw_sumal'
        FROM staging_stoc_apv
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "depozit",
        "stoc depozit 2024 refacut.csv",
        """
        SELECT
            'depozit'::TEXT, nume_judet, luna, nume_specie, nume_sortiment,
            nume_subsortiment, NULL::TEXT, NULL::TEXT,
            volum, id, 'staging_stoc_depozit'::TEXT, %s, 'raw_sumal'
        FROM staging_stoc_depozit
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
]


INSERT_COLS = (
    "nivel, judet, luna, specie, sortiment, subsortiment, "
    "proprietate_tip, proprietar_categorie, volum_mc, staging_id, "
    "staging_table, source_file, source_type"
)


def main() -> None:
    conn = db_connect()
    try:
        for nivel, source_file, select_sql in CONFIGS:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM norm_stoc WHERE source_file=%s", (source_file,))
                print(f"{nivel}: deleted {cur.rowcount:,}")
                cur.execute(
                    f"INSERT INTO norm_stoc ({INSERT_COLS}) {select_sql}",
                    (source_file, source_file),
                )
                print(f"  inserted {cur.rowcount:,}")
            conn.commit()
        with conn.cursor() as cur:
            cur.execute(
                "SELECT nivel, COUNT(*), ROUND(SUM(volum_mc)::numeric,2) "
                "FROM norm_stoc GROUP BY nivel ORDER BY 1"
            )
            for n, r, s in cur.fetchall():
                print(f"{n:<10} rows={r:>10,}  Σ={s:>18,.2f}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
