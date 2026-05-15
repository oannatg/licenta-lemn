"""Normalize: 2 staging export → norm_export cu coloana `sursa`."""
from _common import db_connect


CONFIGS = [
    (
        "depozit",
        "expediat export 2024.csv",
        """
        SELECT
            'depozit'::TEXT, judet_emitere, NULL::TEXT AS judet_destinatar,
            tara, luna, tip_cumparator,
            NULL::TEXT AS proprietate_tip, NULL::TEXT AS proprietar_categorie,
            specie_aviz, sortiment_aviz, nume_subsortiment,
            volum, id, 'staging_export_depozit'::TEXT, %s, 'raw_sumal'
        FROM staging_export_depozit
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "pp",
        "expediat pp export.csv",
        """
        SELECT
            'pp'::TEXT, judet_emitere, judet_destinatar,
            tara, luna, tip_cumparator,
            nume_proprietate_tip, nume_proprietar_categorie,
            specie_aviz, sortiment_aviz, nume_subsortiment,
            volum, id, 'staging_export_pp'::TEXT, %s, 'raw_sumal'
        FROM staging_export_pp
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
]


INSERT_COLS = (
    "sursa, judet_emitere, judet_destinatar, tara, luna, tip_cumparator, "
    "proprietate_tip, proprietar_categorie, specie, sortiment, subsortiment, "
    "volum_mc, staging_id, staging_table, source_file, source_type"
)


def main() -> None:
    conn = db_connect()
    try:
        for sursa, source_file, select_sql in CONFIGS:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM norm_export WHERE source_file=%s", (source_file,))
                print(f"{sursa}: deleted {cur.rowcount:,}")
                cur.execute(
                    f"INSERT INTO norm_export ({INSERT_COLS}) {select_sql}",
                    (source_file, source_file),
                )
                print(f"  inserted {cur.rowcount:,}")
            conn.commit()
        with conn.cursor() as cur:
            cur.execute(
                "SELECT sursa, COUNT(*), ROUND(SUM(volum_mc)::numeric,2) "
                "FROM norm_export GROUP BY sursa ORDER BY 1"
            )
            for s, r, v in cur.fetchall():
                print(f"{s:<10} rows={r:>10,}  Σ={v:>15,.2f}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
