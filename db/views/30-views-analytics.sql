-- =====================================================================
-- Views analytice reutilizabile pentru frontend / queries ad-hoc.
--
-- Toate sunt VIEW-uri SIMPLE (nu materialized) — DB-ul e mic, refresh
-- automat la fiecare query e ok. Dacă apar probleme de performanță, le
-- promovăm la MATERIALIZED VIEW.
--
-- Filosofie:
-- - View-uri cu nume `v_<concept>`.
-- - Folosesc DOAR un singur traseu APV→DEPOZIT (apv_depozit_direct) ca
--   să evităm triple-counting.
-- - Filosofie raw-first: NU exclud date BLR-procesate, dar le marchez.
--
-- Aplicat cu: psql -d licenta_lemn -f db/views/30-views-analytics.sql
-- =====================================================================

BEGIN;

DROP VIEW IF EXISTS v_balanta_nationala CASCADE;
DROP VIEW IF EXISTS v_autorizat_lunar   CASCADE;
DROP VIEW IF EXISTS v_autorizat_judet   CASCADE;
DROP VIEW IF EXISTS v_export_tara       CASCADE;
DROP VIEW IF EXISTS v_import_tara       CASCADE;
DROP VIEW IF EXISTS v_top_firme         CASCADE;
DROP VIEW IF EXISTS v_natura_produs     CASCADE;

-- =====================================================================
-- BALANȚA NAȚIONALĂ — toate etapele într-un singur view (long format)
-- =====================================================================
CREATE VIEW v_balanta_nationala AS
SELECT 'autorizat'::TEXT AS etapa, 1 AS ord, SUM(volum_mc) AS volum_mc, COUNT(*) AS rows
FROM norm_volum_autorizat
UNION ALL
SELECT 'expediat_apv_pf_pj_direct', 2, SUM(volum_mc), COUNT(*)
FROM norm_expediere WHERE traseu='apv_pf_pj'
UNION ALL
SELECT 'expediat_apv_depozit', 3, SUM(volum_mc), COUNT(*)
FROM norm_expediere WHERE traseu='apv_depozit_direct'
UNION ALL
SELECT 'transformat_platforma', 4, SUM(volum_mc), COUNT(*)
FROM norm_transformare_platforma
UNION ALL
SELECT 'transformat_depozit', 5, SUM(volum_mc), COUNT(*)
FROM norm_transformare_depozit
UNION ALL
SELECT 'comercializat_apv_pf_pj', 6, SUM(volum_mc), COUNT(*)
FROM norm_comercializare WHERE context='apv_pf_pj'
UNION ALL
SELECT 'comercializat_platforma_blr', 7, SUM(volum_mc), COUNT(*)
FROM norm_comercializare WHERE context='platforma_blr'
UNION ALL
SELECT 'comercializat_depozit_blr', 8, SUM(volum_mc), COUNT(*)
FROM norm_comercializare WHERE context='depozit_blr'
UNION ALL
SELECT 'comercializat_certificat_lr', 9, SUM(volum_mc), COUNT(*)
FROM norm_comercializare WHERE context='certificat_lr'
UNION ALL
SELECT 'consum_propriu', 10, SUM(volum_mc), COUNT(*) FROM norm_consum_propriu
UNION ALL
SELECT 'pierderi', 11, SUM(volum_mc), COUNT(*) FROM norm_pierderi
UNION ALL
SELECT 'export_total', 12, SUM(volum_mc), COUNT(*) FROM norm_export
UNION ALL
SELECT 'import_total', 13, SUM(volum_mc), COUNT(*) FROM norm_import
UNION ALL
SELECT 'miscare_inter_depozit', 14, SUM(volum_mc), COUNT(*)
FROM norm_miscare_inter_depozit
UNION ALL
SELECT 'produs_finit_inventar', 15, SUM(volum_mc), COUNT(*)
FROM norm_produs_finit_inventar
UNION ALL
SELECT 'stoc_apv_sum_anual', 16, SUM(volum_mc), COUNT(*)
FROM norm_stoc WHERE nivel='apv'
UNION ALL
SELECT 'stoc_depozit_sum_anual', 17, SUM(volum_mc), COUNT(*)
FROM norm_stoc WHERE nivel='depozit';

COMMENT ON VIEW v_balanta_nationala IS
    'Σ pe fiecare etapă a fluxului forestier. Folosește un singur traseu APV→DEPOZIT (direct) pentru a evita triple-counting.';

-- =====================================================================
-- AUTORIZAT LUNAR — sezonalitate națională
-- =====================================================================
CREATE VIEW v_autorizat_lunar AS
SELECT
    luna,
    SUM(volum_mc)                                                AS volum_mc,
    COUNT(*)                                                     AS rows,
    SUM(volum_mc) FILTER (WHERE natura_produs='Principale codru') AS principale_codru,
    SUM(volum_mc) FILTER (WHERE natura_produs='Produse accidentale') AS accidentale,
    SUM(volum_mc) FILTER (WHERE natura_produs='Produse secundare') AS secundare
FROM norm_volum_autorizat
GROUP BY luna;

-- =====================================================================
-- AUTORIZAT PER JUDET — pentru hartă choropleth
-- =====================================================================
CREATE VIEW v_autorizat_judet AS
SELECT
    judet,
    SUM(volum_mc) AS volum_mc,
    COUNT(*)      AS rows,
    COUNT(DISTINCT specie)    AS specii,
    COUNT(DISTINCT sortiment) AS sortimente
FROM norm_volum_autorizat
GROUP BY judet;

-- =====================================================================
-- EXPORT PE TARI
-- =====================================================================
CREATE VIEW v_export_tara AS
SELECT
    tara,
    SUM(volum_mc) AS volum_mc,
    COUNT(*)      AS rows,
    SUM(volum_mc) FILTER (WHERE sursa='depozit') AS din_depozit,
    SUM(volum_mc) FILTER (WHERE sursa='pp')      AS din_pp
FROM norm_export
WHERE tara IS NOT NULL
GROUP BY tara;

-- =====================================================================
-- IMPORT PE TARI
-- =====================================================================
CREATE VIEW v_import_tara AS
SELECT
    tara_origine,
    SUM(volum_mc) AS volum_mc,
    COUNT(*)      AS rows,
    SUM(volum_mc) FILTER (WHERE tip='aviz')  AS prin_aviz,
    SUM(volum_mc) FILTER (WHERE tip='rulaj') AS prin_rulaj
FROM norm_import
WHERE tara_origine IS NOT NULL
GROUP BY tara_origine;

-- =====================================================================
-- TOP FIRME PRODUCATOARE (din produs_finit_inventar)
-- =====================================================================
CREATE VIEW v_top_firme AS
SELECT
    pf.cod_fiscal,
    CASE WHEN ref.cod_fiscal IS NOT NULL
         THEN TRUE ELSE FALSE END                   AS is_in_blr_list,
    SUM(pf.volum_mc)                                AS volum_mc,
    COUNT(*)                                        AS rows,
    COUNT(DISTINCT pf.judet_depozit)                AS judete,
    COUNT(DISTINCT pf.sortiment)                    AS sortimente_distinct,
    COUNT(DISTINCT pf.luna)                         AS luni_active
FROM norm_produs_finit_inventar pf
LEFT JOIN ref_cod_fiscal ref ON ref.cod_fiscal = pf.cod_fiscal
WHERE pf.cod_fiscal IS NOT NULL
GROUP BY pf.cod_fiscal, ref.cod_fiscal;

-- =====================================================================
-- DISTRIBUTIE NATURA PRODUS (autorizat)
-- =====================================================================
CREATE VIEW v_natura_produs AS
SELECT
    natura_produs,
    SUM(volum_mc) AS volum_mc,
    COUNT(*)      AS rows,
    ROUND((100.0 * SUM(volum_mc) / SUM(SUM(volum_mc)) OVER ())::numeric, 2)
        AS pct
FROM norm_volum_autorizat
WHERE natura_produs IS NOT NULL
GROUP BY natura_produs;

COMMIT;

-- =====================================================================
-- View-uri trigger pentru frontend:
-- - SELECT * FROM v_balanta_nationala ORDER BY ord;
-- - SELECT * FROM v_autorizat_judet ORDER BY volum_mc DESC LIMIT 20;
-- - SELECT * FROM v_top_firme ORDER BY volum_mc DESC LIMIT 20;
-- =====================================================================
