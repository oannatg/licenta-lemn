"""Normalize: staging_transformare_depozit_{sortare,tocare} → norm_transformare_depozit.

Same pattern as normalize_transformare_platforma.py but for depozit level
(separate table, per user's architectural decision in 03-decisions/
2026-05-15-architectural-principles.md — platformă vs depozit kept separate).
"""
from _common import db_connect


CONFIGS = [
    (
        "transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv",
        "staging_transformare_depozit_sortare",
        """
        SELECT
            judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare,
            nume_proprietate_tip, nume_specie,
            nume_sortiment_input, nume_subsortiment_input,
            sortiment_output, subsortiment_output,
            volum, id,
            'staging_transformare_depozit_sortare'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_transformare_depozit_sortare
        WHERE source_file = %s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "transformat depozit BLR tocare 2024.csv",
        "staging_transformare_depozit_tocare",
        """
        SELECT
            judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare,
            nume_proprietate_tip, nume_specie,
            nume_sortiment_input, nume_subsortiment_input,
            sortiment_output, NULL::TEXT AS subsortiment_output,
            volum, id,
            'staging_transformare_depozit_tocare'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_transformare_depozit_tocare
        WHERE source_file = %s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
]


INSERT_COLS = (
    "judet_depozit, luna, tip_operatiune, categorie_procesare, "
    "proprietate_tip, specie, sortiment_input, subsortiment_input, "
    "sortiment_output, subsortiment_output, volum_mc, "
    "staging_id, staging_table, source_file, source_type"
)


def main() -> None:
    conn = db_connect()
    try:
        for source_file, staging_table, select_sql in CONFIGS:
            with conn.cursor() as cur:
                print(f"\n=== {source_file} ===")
                cur.execute(
                    "DELETE FROM norm_transformare_depozit WHERE source_file = %s",
                    (source_file,),
                )
                print(f"  deleted {cur.rowcount:,} existing rows")
                insert_sql = (
                    f"INSERT INTO norm_transformare_depozit ({INSERT_COLS}) "
                    f"{select_sql}"
                )
                cur.execute(insert_sql, (source_file, "blr_processed", source_file))
                print(f"  inserted {cur.rowcount:,} rows")
            conn.commit()

        # Sanity check
        print("\n=== Sanity check norm_transformare_depozit ===")
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT tip_operatiune, COUNT(*) AS rows,
                       ROUND(SUM(volum_mc)::numeric, 2) AS vol
                FROM norm_transformare_depozit
                GROUP BY tip_operatiune
                ORDER BY 1
                """
            )
            for tip, rows, vol in cur.fetchall():
                print(f"  {tip:<15} rows={rows:>10,}  vol={vol:>15,.2f}")
            cur.execute(
                "SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) "
                "FROM norm_transformare_depozit"
            )
            tr, tv = cur.fetchone()
            print(f"  {'TOTAL':<15} rows={tr:>10,}  vol={tv:>15,.2f}")
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
