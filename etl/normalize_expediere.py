"""Normalize: 4 staging expediere → norm_expediere (un singur tabel, cu coloana `traseu`).

Mapping coloane staging → normalizat per traseu:

apv_pf_pj / apv_depozit_direct (staging_expediere_apv_pf_pj / _apv_depozit):
    nume_proprietate_tip      → proprietate_tip
    nume_proprietar_categorie → proprietar_categorie
    judet_emitere             → judet_emitere
    judet_detinatie           → judet_destinatie
    nume_delegatie            → natura_produs
    nume_lucrari              → fel_taiere
    nume_tip_persoana         → tip_cumparator
    luna                      → luna
    grupa_specie              → specie    (conținut = nume specie ex. Fag, Molid)
    sortiment_aviz            → sortiment
    nume_subsortiment         → subsortiment
    vol_2024                  → volum_mc

apv_pp_depozit (staging_expediere_apv_pp_depozit):
    similar dar proprietar_categorie = NULL (lipsește din staging).

pp_depozit (staging_expediere_pp_depozit):
    nume_proprietate_tip      → proprietate_tip
    nume_proprietar_categorie → proprietar_categorie
    judet_emitere             → judet_emitere
    judet_destinatar          → judet_destinatie
    luna                      → luna
    tip_cumparator            → tip_cumparator
    specie_aviz               → grupa_specie  (conținut = grupa ex. "Alte foioase moi")
    sortiment_aviz            → sortiment
    nume_subsortiment         → subsortiment
    volum                     → volum_mc

NOTĂ: în APV files coloana se cheamă "grupa_specie" dar conține specie-level
data; în pp_depozit coloana "specie_aviz" conține grupa-level data. Mapăm
fiecare la coloana semantică corectă din norm_expediere (confidence MEDIUM —
verificat empiric pe sample, dar nu confirmat oficial). Vezi
`docs/04-open-questions.md`.

Idempotent: DELETE WHERE source_file=... + INSERT.

Rulare:
    source .venv/bin/activate
    python etl/normalize_expediere.py
"""
from _common import db_connect


# (traseu, source_file, staging_table, source_type, insert_select_sql)
CONFIGS = [
    (
        "apv_pf_pj",
        "expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv",
        "staging_expediere_apv_pf_pj",
        "raw_sumal",
        """
        SELECT
            'apv_pf_pj'::TEXT       AS traseu,
            judet_emitere,
            judet_detinatie         AS judet_destinatie,
            luna,
            nume_tip_persoana       AS tip_cumparator,
            nume_proprietate_tip    AS proprietate_tip,
            nume_proprietar_categorie AS proprietar_categorie,
            nume_delegatie          AS natura_produs,
            nume_lucrari            AS fel_taiere,
            NULL::TEXT              AS grupa_specie,
            grupa_specie            AS specie,
            sortiment_aviz          AS sortiment,
            nume_subsortiment       AS subsortiment,
            vol_2024                AS volum_mc,
            id                      AS staging_id,
            'staging_expediere_apv_pf_pj'::TEXT AS staging_table,
            %s::TEXT                AS source_file,
            %s::TEXT                AS source_type
        FROM staging_expediere_apv_pf_pj
        WHERE source_file = %s
          AND luna IS NOT NULL
          AND vol_2024 IS NOT NULL
        """,
    ),
    (
        "apv_depozit_direct",
        "expediat  APV - depozit CU NATURA si categorie proprietar 2023-2024.csv",
        "staging_expediere_apv_depozit",
        "raw_sumal",
        """
        SELECT
            'apv_depozit_direct'::TEXT AS traseu,
            judet_emitere,
            judet_detinatie         AS judet_destinatie,
            luna,
            nume_tip_persoana       AS tip_cumparator,
            nume_proprietate_tip    AS proprietate_tip,
            nume_proprietar_categorie AS proprietar_categorie,
            nume_delegatie          AS natura_produs,
            nume_lucrari            AS fel_taiere,
            NULL::TEXT              AS grupa_specie,
            grupa_specie            AS specie,
            sortiment_aviz          AS sortiment,
            nume_subsortiment       AS subsortiment,
            vol_2024                AS volum_mc,
            id                      AS staging_id,
            'staging_expediere_apv_depozit'::TEXT AS staging_table,
            %s::TEXT                AS source_file,
            %s::TEXT                AS source_type
        FROM staging_expediere_apv_depozit
        WHERE source_file = %s
          AND luna IS NOT NULL
          AND vol_2024 IS NOT NULL
        """,
    ),
    (
        "apv_pp_depozit",
        "EXPEDIAT DIN  APV CU NATURA PP-DEPOZT 2023-2024.csv",
        "staging_expediere_apv_pp_depozit",
        "raw_sumal",
        """
        SELECT
            'apv_pp_depozit'::TEXT  AS traseu,
            judet_emitere,
            judet_detinatie         AS judet_destinatie,
            luna,
            nume_tip_persoana       AS tip_cumparator,
            nume_proprietate_tip    AS proprietate_tip,
            NULL::TEXT              AS proprietar_categorie,
            nume_delegatie          AS natura_produs,
            nume_lucrari            AS fel_taiere,
            NULL::TEXT              AS grupa_specie,
            grupa_specie            AS specie,
            sortiment_aviz          AS sortiment,
            nume_subsortiment       AS subsortiment,
            vol_2024                AS volum_mc,
            id                      AS staging_id,
            'staging_expediere_apv_pp_depozit'::TEXT AS staging_table,
            %s::TEXT                AS source_file,
            %s::TEXT                AS source_type
        FROM staging_expediere_apv_pp_depozit
        WHERE source_file = %s
          AND luna IS NOT NULL
          AND vol_2024 IS NOT NULL
        """,
    ),
    (
        "pp_depozit",
        "expediat pp - depozit 2024.csv",
        "staging_expediere_pp_depozit",
        "raw_sumal",
        """
        SELECT
            'pp_depozit'::TEXT      AS traseu,
            judet_emitere,
            judet_destinatar        AS judet_destinatie,
            luna,
            tip_cumparator,
            nume_proprietate_tip    AS proprietate_tip,
            nume_proprietar_categorie AS proprietar_categorie,
            NULL::TEXT              AS natura_produs,
            NULL::TEXT              AS fel_taiere,
            specie_aviz             AS grupa_specie,
            NULL::TEXT              AS specie,
            sortiment_aviz          AS sortiment,
            nume_subsortiment       AS subsortiment,
            volum                   AS volum_mc,
            id                      AS staging_id,
            'staging_expediere_pp_depozit'::TEXT AS staging_table,
            %s::TEXT                AS source_file,
            %s::TEXT                AS source_type
        FROM staging_expediere_pp_depozit
        WHERE source_file = %s
          AND luna IS NOT NULL
          AND volum IS NOT NULL
        """,
    ),
]


INSERT_COLS = (
    "traseu, judet_emitere, judet_destinatie, luna, tip_cumparator, "
    "proprietate_tip, proprietar_categorie, natura_produs, fel_taiere, "
    "grupa_specie, specie, sortiment, subsortiment, volum_mc, "
    "staging_id, staging_table, source_file, source_type"
)


def main() -> None:
    conn = db_connect()
    try:
        total_inserted = 0
        for traseu, source_file, staging_table, source_type, select_sql in CONFIGS:
            with conn.cursor() as cur:
                print(f"\n=== traseu={traseu} ({source_file}) ===")
                cur.execute(
                    "DELETE FROM norm_expediere WHERE source_file = %s",
                    (source_file,),
                )
                print(f"  deleted {cur.rowcount:,} existing rows from norm_expediere")

                insert_sql = f"INSERT INTO norm_expediere ({INSERT_COLS}) {select_sql}"
                cur.execute(insert_sql, (source_file, source_type, source_file))
                print(f"  inserted {cur.rowcount:,} rows")
                total_inserted += cur.rowcount
            conn.commit()

        # Sanity check per traseu
        print("\n=== Sanity check norm_expediere ===")
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT traseu, COUNT(*) AS rows, ROUND(SUM(volum_mc)::numeric, 2) AS vol
                FROM norm_expediere
                GROUP BY traseu
                ORDER BY 1
                """
            )
            print(f"  {'traseu':<24} {'rows':>10}  {'volum_mc':>18}")
            for traseu, rows, vol in cur.fetchall():
                print(f"  {traseu:<24} {rows:>10,}  {vol:>18,.2f}")
            cur.execute(
                "SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric, 2) FROM norm_expediere"
            )
            total_rows, total_vol = cur.fetchone()
            print(f"  {'TOTAL':<24} {total_rows:>10,}  {total_vol:>18,.2f}")
    finally:
        conn.close()
    print("\nDone.")


if __name__ == "__main__":
    main()
