-- =====================================================================
-- Layer 3: Normalized semantic tables — 14 tables, one per flow stage.
--
-- Design principles (see docs/03-decisions/2026-05-15-architectural-principles.md):
-- - raw-first: data kept close to original SUMAL form;
-- - no FK constraints between stages (flow relations validated by queries);
-- - TEXT inline for dimensions (no dim_judet/dim_specie etc.);
-- - 4 decimals for volumes (preserves SUMAL precision);
-- - source_file + source_type per row for traceability.
--
-- DDL idempotent: DROP IF EXISTS + CREATE.
-- Apply with: psql -d licenta_lemn -f db/schema/20-normalized.sql
-- =====================================================================

BEGIN;

-- ----- Drop in reverse-dependency order ---------------------------------
DROP TABLE IF EXISTS ref_cod_fiscal             CASCADE;
DROP TABLE IF EXISTS norm_miscare_inter_depozit CASCADE;
DROP TABLE IF EXISTS norm_import                CASCADE;
DROP TABLE IF EXISTS norm_export                CASCADE;
DROP TABLE IF EXISTS norm_consum_propriu        CASCADE;
DROP TABLE IF EXISTS norm_pierderi              CASCADE;
DROP TABLE IF EXISTS norm_stoc                  CASCADE;
DROP TABLE IF EXISTS norm_comercializare        CASCADE;
DROP TABLE IF EXISTS norm_procesare_rezultat    CASCADE;
DROP TABLE IF EXISTS norm_produs_finit_inventar CASCADE;
DROP TABLE IF EXISTS norm_transformare_depozit  CASCADE;
DROP TABLE IF EXISTS norm_transformare_platforma CASCADE;
DROP TABLE IF EXISTS norm_expediere             CASCADE;
DROP TABLE IF EXISTS norm_volum_autorizat       CASCADE;

-- =====================================================================
-- 1. AUTORIZARE
-- =====================================================================
CREATE TABLE norm_volum_autorizat (
    id                    BIGSERIAL PRIMARY KEY,
    judet                 TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    proprietar_categorie  TEXT,
    proprietate_tip       TEXT,
    natura_produs         TEXT,
    fel_taiere            TEXT,
    specie                TEXT,
    sortiment             TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    -- trasabilitate
    staging_id            BIGINT,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_va_judet_luna  ON norm_volum_autorizat(judet, luna);
CREATE INDEX ix_va_specie      ON norm_volum_autorizat(specie);
CREATE INDEX ix_va_sortiment   ON norm_volum_autorizat(sortiment);

COMMENT ON TABLE norm_volum_autorizat IS
    'Etapa 1: volum aprobat pentru exploatare (APV). Source: volum autorizat 2024 cu natura produs.csv';


-- =====================================================================
-- 2. EXPEDIERE (unificat — 4 trasee logistice)
-- =====================================================================
CREATE TABLE norm_expediere (
    id                    BIGSERIAL PRIMARY KEY,
    traseu                TEXT NOT NULL CHECK (traseu IN (
        'apv_pf_pj', 'apv_depozit_direct', 'apv_pp_depozit', 'pp_depozit'
    )),
    judet_emitere         TEXT,
    judet_destinatie      TEXT,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,  -- 'SUMAL' / 'FIZICA' / 'JURIDICA' / NULL
    proprietate_tip       TEXT,
    proprietar_categorie  TEXT,
    natura_produs         TEXT,
    fel_taiere            TEXT,
    grupa_specie          TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_exp_traseu        ON norm_expediere(traseu);
CREATE INDEX ix_exp_luna_judet    ON norm_expediere(luna, judet_emitere);
CREATE INDEX ix_exp_specie        ON norm_expediere(specie);

COMMENT ON TABLE norm_expediere IS
    'Etapa 2: expedieri logistice. Coloana traseu = (apv_pf_pj | apv_depozit_direct | apv_pp_depozit | pp_depozit)';


-- =====================================================================
-- 3. TRANSFORMARE PLATFORMĂ (separat — operațiuni la PP)
-- =====================================================================
CREATE TABLE norm_transformare_platforma (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,  -- nume coloană păstrat din source (JUDET DEPOZIT)
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_operatiune        TEXT NOT NULL CHECK (tip_operatiune IN ('Sortare', 'Tocare', 'Debitare')),
    categorie_procesare   TEXT,
    proprietate_tip       TEXT,
    specie                TEXT,
    sortiment_input       TEXT,
    subsortiment_input    TEXT,
    sortiment_output      TEXT,
    subsortiment_output   TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'blr_processed'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_tpl_luna_judet  ON norm_transformare_platforma(luna, judet_depozit);
CREATE INDEX ix_tpl_tip_op      ON norm_transformare_platforma(tip_operatiune);

COMMENT ON TABLE norm_transformare_platforma IS
    'Etapa 3: transformări la Platforma Primară (sortare + tocare). Date BLR-procesate.';


-- =====================================================================
-- 4. TRANSFORMARE DEPOZIT (separat — operațiuni industriale)
-- =====================================================================
CREATE TABLE norm_transformare_depozit (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_operatiune        TEXT NOT NULL,  -- 'Sortare' / 'Debitare' / 'Tocare' (validate la ETL)
    categorie_procesare   TEXT,
    proprietate_tip       TEXT,
    specie                TEXT,
    sortiment_input       TEXT,
    subsortiment_input    TEXT,
    sortiment_output      TEXT,
    subsortiment_output   TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'blr_processed'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_tdz_luna_judet  ON norm_transformare_depozit(luna, judet_depozit);
CREATE INDEX ix_tdz_tip_op      ON norm_transformare_depozit(tip_operatiune);

COMMENT ON TABLE norm_transformare_depozit IS
    'Etapa 4: transformări la depozit (sortare/debitare/tocare). Date BLR-procesate.';


-- =====================================================================
-- 5. PRODUS FINIT INVENTAR (per firmă)
-- =====================================================================
CREATE TABLE norm_produs_finit_inventar (
    id                    BIGSERIAL PRIMARY KEY,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    cod_fiscal            TEXT,                    -- FK conceptual la ref_cod_fiscal
    judet_depozit         TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_pf_luna           ON norm_produs_finit_inventar(luna);
CREATE INDEX ix_pf_cod_fiscal     ON norm_produs_finit_inventar(cod_fiscal);

COMMENT ON TABLE norm_produs_finit_inventar IS
    'Etapa 5a: inventar produse finite declarate per firmă (COD FISCAL).';


-- =====================================================================
-- 6. PROCESARE REZULTAT (separat — jurnal operațiuni cu byproduct)
-- =====================================================================
CREATE TABLE norm_procesare_rezultat (
    id                     BIGSERIAL PRIMARY KEY,
    judet_depozit          TEXT NOT NULL,
    luna                   SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_operatiune         TEXT,                  -- de regulă 'Procesare'
    categorie_procesare    TEXT,                  -- de regulă 'Produs finit'
    proprietate_tip        TEXT,
    specie                 TEXT,
    sortiment_primar       TEXT,
    subsortiment_primar    TEXT,
    sortiment_secundar     TEXT,                  -- byproduct (rumeguș, lăturoaie, resturi)
    subsortiment_secundar  TEXT,
    volum_mc               NUMERIC(14,4) NOT NULL,
    staging_id             BIGINT,
    source_file            TEXT NOT NULL,
    source_type            TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id        INT,
    ingested_at            TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_pr_luna_judet   ON norm_procesare_rezultat(luna, judet_depozit);
CREATE INDEX ix_pr_sort_secund  ON norm_procesare_rezultat(sortiment_secundar);

COMMENT ON TABLE norm_procesare_rezultat IS
    'Etapa 5b: jurnal operațiuni procesare cu pereche primar + byproduct. Distinct semantic de norm_produs_finit_inventar.';


-- =====================================================================
-- 7. COMERCIALIZARE (unificat — 4 contexte)
-- =====================================================================
CREATE TABLE norm_comercializare (
    id                    BIGSERIAL PRIMARY KEY,
    context               TEXT NOT NULL CHECK (context IN (
        'apv_pf_pj', 'platforma_blr', 'depozit_blr', 'certificat_lr'
    )),
    judet_emitere         TEXT,
    judet_destinatie      TEXT,
    tara                  TEXT,           -- doar pentru certificat_lr
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,
    proprietate_tip       TEXT,
    proprietar_categorie  TEXT,
    natura_produs         TEXT,
    fel_taiere            TEXT,
    grupa_specie          TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    fsc                   TEXT,           -- doar pentru certificat_lr ('CERTIFICAT' / 'NECERTIFICAT')
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_com_context        ON norm_comercializare(context);
CREATE INDEX ix_com_luna_judet     ON norm_comercializare(luna, judet_emitere);
CREATE INDEX ix_com_specie         ON norm_comercializare(specie);

COMMENT ON TABLE norm_comercializare IS
    'Etapa 6: comercializare. context = (apv_pf_pj | platforma_blr | depozit_blr | certificat_lr).';


-- =====================================================================
-- 8. STOC (unificat — 2 niveluri)
-- =====================================================================
CREATE TABLE norm_stoc (
    id                    BIGSERIAL PRIMARY KEY,
    nivel                 TEXT NOT NULL CHECK (nivel IN ('apv', 'depozit')),
    judet                 TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    proprietate_tip       TEXT,        -- doar pt nivel='apv'
    proprietar_categorie  TEXT,        -- doar pt nivel='apv'
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_st_nivel_luna  ON norm_stoc(nivel, luna);
CREATE INDEX ix_st_judet       ON norm_stoc(judet);

COMMENT ON TABLE norm_stoc IS
    'Etapa 7: stocuri (snapshots temporale). nivel = (apv | depozit).';


-- =====================================================================
-- 9. PIERDERI
-- =====================================================================
CREATE TABLE norm_pierderi (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_pierderi_luna_judet ON norm_pierderi(luna, judet_depozit);

COMMENT ON TABLE norm_pierderi IS
    'Etapa 8: pierderi tehnologice (lemn ieșit fără valorificare).';


-- =====================================================================
-- 10. CONSUM PROPRIU
-- =====================================================================
CREATE TABLE norm_consum_propriu (
    id                    BIGSERIAL PRIMARY KEY,
    judet_depozit         TEXT NOT NULL,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_cp_luna_judet ON norm_consum_propriu(luna, judet_depozit);

COMMENT ON TABLE norm_consum_propriu IS
    'Etapa 9: consum propriu (lemn folosit intern de firmă).';


-- =====================================================================
-- 11. EXPORT (unificat — 2 surse)
-- =====================================================================
CREATE TABLE norm_export (
    id                    BIGSERIAL PRIMARY KEY,
    sursa                 TEXT NOT NULL CHECK (sursa IN ('depozit', 'pp')),
    judet_emitere         TEXT,
    judet_destinatar      TEXT,            -- destinația internă (rar)
    tara                  TEXT,            -- destinația externă (Ungaria, Bulgaria, ...)
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,
    proprietate_tip       TEXT,            -- doar pt sursa='pp'
    proprietar_categorie  TEXT,            -- doar pt sursa='pp'
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_exp_out_sursa  ON norm_export(sursa);
CREATE INDEX ix_exp_out_tara   ON norm_export(tara);

COMMENT ON TABLE norm_export IS
    'Etapa 10: export peste granițe. sursa = (depozit | pp).';


-- =====================================================================
-- 12. IMPORT (unificat — 2 tipuri)
-- =====================================================================
CREATE TABLE norm_import (
    id                    BIGSERIAL PRIMARY KEY,
    tip                   TEXT NOT NULL CHECK (tip IN ('aviz', 'rulaj')),
    judet_destinatie      TEXT,
    tara_origine          TEXT,
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    grupa_specie          TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    staging_table         TEXT NOT NULL,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_imp_tip   ON norm_import(tip);
CREATE INDEX ix_imp_tara  ON norm_import(tara_origine);

COMMENT ON TABLE norm_import IS
    'Etapa 11: import. tip = (aviz | rulaj).';


-- =====================================================================
-- 13. MIȘCARE INTER-DEPOZIT
-- =====================================================================
CREATE TABLE norm_miscare_inter_depozit (
    id                    BIGSERIAL PRIMARY KEY,
    judet_emitere         TEXT,
    judet_destinatar      TEXT,
    tara                  TEXT,    -- de regulă România
    luna                  SMALLINT NOT NULL CHECK (luna BETWEEN 1 AND 12),
    tip_cumparator        TEXT,
    specie                TEXT,
    sortiment             TEXT,
    subsortiment          TEXT,
    volum_mc              NUMERIC(14,4) NOT NULL,
    staging_id            BIGINT,
    source_file           TEXT NOT NULL,
    source_type           TEXT NOT NULL DEFAULT 'raw_sumal'
        CHECK (source_type IN ('raw_sumal', 'blr_processed')),
    pipeline_run_id       INT,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ix_mid_luna ON norm_miscare_inter_depozit(luna);

COMMENT ON TABLE norm_miscare_inter_depozit IS
    'Etapa 12: mișcări intre depozite (depozit -> depozit, intern național).';


-- =====================================================================
-- 14. REF COD FISCAL (lookup table)
-- =====================================================================
CREATE TABLE ref_cod_fiscal (
    cod_fiscal     TEXT PRIMARY KEY,
    denumire_firma TEXT,
    -- alte coloane (judet sediu, etc.) după inspecția fișierului real
    source_file    TEXT,
    ingested_at    TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE ref_cod_fiscal IS
    'Lookup table COD FISCAL → nume firmă, pentru join cu norm_produs_finit_inventar.';

COMMIT;

-- =====================================================================
-- Notă: FK-uri inter-etape NU sunt declarate intenționat. Conform
-- principiului 3 (vezi docs/03-decisions/2026-05-15-architectural-principles.md),
-- relațiile fluxului forestier (autorizare → expediere → ...) sunt ipoteze
-- care se validează prin queries, nu prin schema DB.
-- =====================================================================
