"""Normalize: 2 staging import → norm_import cu coloana `tip`."""
from _common import db_connect


CONFIGS = [
    (
        "aviz",
        "VOLUM IMPORT extra din aviz 2024.csv",
        """
        SELECT
            'aviz'::TEXT, nume_judet AS judet_destinatie, tara AS tara_origine,
            luna, grupa_specie, specie_aviz AS specie,
            sortiment_aviz AS sortiment, nume_subsortiment AS subsortiment,
            volum, id, 'staging_import_aviz'::TEXT, %s, 'raw_sumal'
        FROM staging_import_aviz
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "rulaj",
        "VOLUM IMPORT intra-extra din rulaj 2024.csv",
        """
        SELECT
            'rulaj'::TEXT, judet_destinatie, tara AS tara_origine,
            luna, nume_specie_grupa AS grupa_specie, nume_specie AS specie,
            nume_sortiment AS sortiment, nume_subsortiment AS subsortiment,
            volum, id, 'staging_import_rulaj'::TEXT, %s, 'raw_sumal'
        FROM staging_import_rulaj
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
]


INSERT_COLS = (
    "tip, judet_destinatie, tara_origine, luna, grupa_specie, specie, "
    "sortiment, subsortiment, volum_mc, staging_id, staging_table, "
    "source_file, source_type"
)


def main() -> None:
    conn = db_connect()
    try:
        for tip, source_file, select_sql in CONFIGS:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM norm_import WHERE source_file=%s", (source_file,))
                print(f"{tip}: deleted {cur.rowcount:,}")
                cur.execute(
                    f"INSERT INTO norm_import ({INSERT_COLS}) {select_sql}",
                    (source_file, source_file),
                )
                print(f"  inserted {cur.rowcount:,}")
            conn.commit()
        with conn.cursor() as cur:
            cur.execute(
                "SELECT tip, COUNT(*), ROUND(SUM(volum_mc)::numeric,2) "
                "FROM norm_import GROUP BY tip ORDER BY 1"
            )
            for t, r, v in cur.fetchall():
                print(f"{t:<10} rows={r:>10,}  Σ={v:>15,.2f}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
