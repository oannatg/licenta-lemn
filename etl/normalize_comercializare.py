"""Normalize: 4 staging comercializare → norm_comercializare (cu coloana `context`).

Mapping per context:

apv_pf_pj (raw_sumal):
    nume_proprietate_tip      → proprietate_tip
    judet_emitere/detinatie   → judet_emitere/destinatie
    nume_delegatie            → natura_produs
    nume_lucrari              → fel_taiere
    nume_tip_persoana         → tip_cumparator
    grupa_specie              → specie     (conținut = nume specie)
    sortiment_aviz            → sortiment
    nume_subsortiment         → subsortiment
    vol_2024                  → volum_mc

platforma_blr, depozit_blr (blr_processed):
    tip_cumparator            → tip_cumparator
    specie_aviz               → grupa_specie  (conținut = grupa)
    sortiment_aviz            → sortiment
    nume_subsortiment         → subsortiment
    judet_emitere/destinatie  → judet_emitere/destinatie
    volum                     → volum_mc

certificat_lr (raw_sumal — fișierul nu are prefix BLR):
    judet_emitere/detinatie   → judet_emitere/destinatie
    tara                      → tara
    nume_tip_persoana         → tip_cumparator
    specie_aviz               → specie     (conținut = nume specie)
    sortiment_aviz            → sortiment
    fsc                       → fsc
    volum                     → volum_mc
"""
from _common import db_connect


CONFIGS = [
    (
        "apv_pf_pj",
        "comercializat APV CU NATURA PF-PJ 2023-2024.csv",
        "raw_sumal",
        """
        SELECT
            'apv_pf_pj'::TEXT       AS context,
            judet_emitere,
            judet_detinatie         AS judet_destinatie,
            NULL::TEXT              AS tara,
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
            NULL::TEXT              AS fsc,
            vol_2024                AS volum_mc,
            id, 'staging_comercializare_apv_pf_pj'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_comercializare_apv_pf_pj
        WHERE source_file=%s AND luna IS NOT NULL AND vol_2024 IS NOT NULL
        """,
    ),
    (
        "platforma_blr",
        "comercializat PF-PJ platforma BLR 2024.csv",
        "blr_processed",
        """
        SELECT
            'platforma_blr'::TEXT,
            judet_emitere, judet_destinatie, NULL::TEXT,
            luna, tip_cumparator,
            NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::TEXT,
            specie_aviz AS grupa_specie, NULL::TEXT AS specie,
            sortiment_aviz, nume_subsortiment,
            NULL::TEXT AS fsc,
            volum,
            id, 'staging_comercializare_platforma_blr'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_comercializare_platforma_blr
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "depozit_blr",
        "comercializat PF-PJ DEPOZITE BLR 2024.csv",
        "blr_processed",
        """
        SELECT
            'depozit_blr'::TEXT,
            judet_emitere, judet_destinatie, NULL::TEXT,
            luna, tip_cumparator,
            NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::TEXT,
            specie_aviz AS grupa_specie, NULL::TEXT AS specie,
            sortiment_aviz, nume_subsortiment,
            NULL::TEXT AS fsc,
            volum,
            id, 'staging_comercializare_depozit_blr'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_comercializare_depozit_blr
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
    (
        "certificat_lr",
        "COMERCIALIZAT CU CERTIFICARE LR 2024.csv",
        "raw_sumal",
        """
        SELECT
            'certificat_lr'::TEXT,
            judet_emitere, judet_detinatie AS judet_destinatie,
            tara, luna,
            nume_tip_persoana AS tip_cumparator,
            NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::TEXT,
            NULL::TEXT AS grupa_specie, specie_aviz AS specie,
            sortiment_aviz, NULL::TEXT AS subsortiment,
            fsc, volum,
            id, 'staging_comercializare_certificat_lr'::TEXT, %s::TEXT, %s::TEXT
        FROM staging_comercializare_certificat_lr
        WHERE source_file=%s AND luna IS NOT NULL AND volum IS NOT NULL
        """,
    ),
]


INSERT_COLS = (
    "context, judet_emitere, judet_destinatie, tara, luna, tip_cumparator, "
    "proprietate_tip, proprietar_categorie, natura_produs, fel_taiere, "
    "grupa_specie, specie, sortiment, subsortiment, fsc, volum_mc, "
    "staging_id, staging_table, source_file, source_type"
)


def main() -> None:
    conn = db_connect()
    try:
        for context, source_file, source_type, select_sql in CONFIGS:
            with conn.cursor() as cur:
                print(f"\n=== context={context} ({source_file}) ===")
                cur.execute(
                    "DELETE FROM norm_comercializare WHERE source_file = %s",
                    (source_file,),
                )
                print(f"  deleted {cur.rowcount:,} existing rows")
                cur.execute(
                    f"INSERT INTO norm_comercializare ({INSERT_COLS}) {select_sql}",
                    (source_file, source_type, source_file),
                )
                print(f"  inserted {cur.rowcount:,} rows")
            conn.commit()

        # Sanity check
        print("\n=== Sanity check norm_comercializare ===")
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT context, COUNT(*) AS rows,
                       ROUND(SUM(volum_mc)::numeric, 2) AS vol
                FROM norm_comercializare
                GROUP BY context
                ORDER BY 1
                """
            )
            print(f"  {'context':<16} {'rows':>10}  {'volum_mc':>18}")
            for ctx, rows, vol in cur.fetchall():
                print(f"  {ctx:<16} {rows:>10,}  {vol:>18,.2f}")
            cur.execute("SELECT COUNT(*), ROUND(SUM(volum_mc)::numeric,2) FROM norm_comercializare")
            tr, tv = cur.fetchone()
            print(f"  {'TOTAL':<16} {tr:>10,}  {tv:>18,.2f}")
    finally:
        conn.close()
    print("\nDone.")


if __name__ == "__main__":
    main()
