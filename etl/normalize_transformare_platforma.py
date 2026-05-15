"""Normalize: staging_transformare_platforma_{sortare,tocare} → norm_transformare_platforma.

Mapping coloane staging → normalizat:
    nume_proprietate_tip      → proprietate_tip
    judet_depozit             → judet_depozit
    luna                      → luna
    nume_tip_operatiune       → tip_operatiune
    nume_categorie_procesare  → categorie_procesare
    nume_specie               → specie
    nume_sortiment_input      → sortiment_input
    nume_subsortiment_input   → subsortiment_input
    sortiment_output          → sortiment_output
    subsortiment_output       → subsortiment_output  (NULL pt tocare)
    volum                     → volum_mc

Idempotent: DELETE WHERE source_file=... + INSERT.

Source type: blr_processed (vezi 03-decisions/2026-05-15-blr-pp-clarifications).
"""
from _common import db_connect


CONFIGS = [
    (
        "transformat platforma BLR 2024 SORTARE corect.csv",
        "staging_transformare_platforma_sortare",
        """
        SELECT
            judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare,
            nume_proprietate_tip, nume_specie,
            nume_sortiment_input, nume_subsortiment_input,
            sortiment_output, subsortiment_output,
            volum, id,
            'staging_transformare_platforma_sortare'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_transformare_platforma_sortare
        WHERE source_file = %s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "transformat platforma BLR 2024 tocare.csv",
        "staging_transformare_platforma_tocare",
        """
        SELECT
            judet_depozit, luna, nume_tip_operatiune, nume_categorie_procesare,
            nume_proprietate_tip, nume_specie,
            nume_sortiment_input, nume_subsortiment_input,
            sortiment_output, NULL::TEXT AS subsortiment_output,
            volum, id,
            'staging_transformare_platforma_tocare'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_transformare_platforma_tocare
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
                    "DELETE FROM norm_transformare_platforma WHERE source_file = %s",
                    (source_file,),
                )
                print(f"  deleted {cur.rowcount:,} existing rows")
                insert_sql = (
                    f"INSERT INTO norm_transformare_platforma ({INSERT_COLS}) "
                    f"{select_sql}"
                )
                cur.execute(insert_sql, (source_file, "blr_processed", source_file))
                print(f"  inserted {cur.rowcount:,} rows")
            conn.commit()

        # Sanity check
        print("\n=== Sanity check norm_transformare_platforma ===")
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT tip_operatiune, COUNT(*) AS rows,
                       ROUND(SUM(volum_mc)::numeric, 2) AS vol
                FROM norm_transformare_platforma
                GROUP BY tip_operatiune
                ORDER BY 1
                """
            )
            for tip, rows, vol in cur.fetchall():
                print(f"  {tip:<15} rows={rows:>10,}  vol={vol:>15,.2f}")
            cur.execute(
                "SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) "
                "FROM norm_transformare_platforma"
            )
            tr, tv = cur.fetchone()
            print(f"  {'TOTAL':<15} rows={tr:>10,}  vol={tv:>15,.2f}")
    finally:
        conn.close()
    print("Done.")


if __name__ == "__main__":
    main()
