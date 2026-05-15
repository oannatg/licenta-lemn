-- =====================================================================
-- Layer 2: Staging — 24 tabele, una per fișier canonic.
--
-- Convenții:
-- - Coloanele oglindesc CSV-ul (snake_case, fără whitespace).
-- - Volumele: NUMERIC(14,4); luna: SMALLINT 1-12 (parsat la ETL).
-- - Rânduri 'Total'/'Grand Total' EXCLUSE la încărcare.
-- - Pentru fișiere combinate 2023-2024, filtrare year=2024 la încărcare.
-- - raw_row_id BIGINT — FK opțional la raw_rows.id (nullable: încărcarea
--   poate veni direct din CSV fără să treacă prin raw_rows).
-- - source_file: numele original al fișierului CSV.
-- - ingested_at: timestamp ingestiei.
--
-- DDL idempotent: DROP IF EXISTS + CREATE.
-- Apply with: psql -d licenta_lemn -f db/schema/10-staging.sql
-- =====================================================================

BEGIN;

-- Drop all staging tables (independent of each other) and ref table
DROP TABLE IF EXISTS staging_autorizare                   CASCADE;
DROP TABLE IF EXISTS staging_expediere_apv_pf_pj          CASCADE;
DROP TABLE IF EXISTS staging_expediere_apv_depozit        CASCADE;
DROP TABLE IF EXISTS staging_expediere_apv_pp_depozit     CASCADE;
DROP TABLE IF EXISTS staging_expediere_pp_depozit         CASCADE;
DROP TABLE IF EXISTS staging_transformare_platforma_sortare CASCADE;
DROP TABLE IF EXISTS staging_transformare_platforma_tocare  CASCADE;
DROP TABLE IF EXISTS staging_transformare_depozit_sortare   CASCADE;
DROP TABLE IF EXISTS staging_transformare_depozit_tocare    CASCADE;
DROP TABLE IF EXISTS staging_produs_finit_inventar        CASCADE;
DROP TABLE IF EXISTS staging_procesare_rezultat           CASCADE;
DROP TABLE IF EXISTS staging_comercializare_apv_pf_pj     CASCADE;
DROP TABLE IF EXISTS staging_comercializare_platforma_blr CASCADE;
DROP TABLE IF EXISTS staging_comercializare_depozit_blr   CASCADE;
DROP TABLE IF EXISTS staging_comercializare_certificat_lr CASCADE;
DROP TABLE IF EXISTS staging_stoc_apv                     CASCADE;
DROP TABLE IF EXISTS staging_stoc_depozit                 CASCADE;
DROP TABLE IF EXISTS staging_pierderi                     CASCADE;
DROP TABLE IF EXISTS staging_consum_propriu               CASCADE;
DROP TABLE IF EXISTS staging_export_depozit               CASCADE;
DROP TABLE IF EXISTS staging_export_pp                    CASCADE;
DROP TABLE IF EXISTS staging_import_aviz                  CASCADE;
DROP TABLE IF EXISTS staging_import_rulaj                 CASCADE;
DROP TABLE IF EXISTS staging_miscare_inter_depozit        CASCADE;

-- =====================================================================
-- 1. AUTORIZARE
-- Source: volum autorizat 2024 cu natura produs.csv
-- =====================================================================
CREATE TABLE staging_autorizare (
    id                         BIGSERIAL PRIMARY KEY,
    raw_row_id                 BIGINT,
    nume_judet                 TEXT,
    luna                       SMALLINT,
    nume_proprietar_categorie  TEXT,
    nume_proprietate_tip       TEXT,
    natura_produs              TEXT,
    fel_taiere                 TEXT,
    nume_specie                TEXT,
    sortiment                  TEXT,
    volum_autorizat            NUMERIC(14,4),
    source_file                TEXT NOT NULL,
    ingested_at                TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 2a. EXPEDIERE APV → PF-PJ
-- Source: expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv (filtrat year=2024)
-- =====================================================================
CREATE TABLE staging_expediere_apv_pf_pj (
    id                         BIGSERIAL PRIMARY KEY,
    raw_row_id                 BIGINT,
    nume_proprietate_tip       TEXT,
    nume_proprietar_categorie  TEXT,
    judet_emitere              TEXT,
    judet_detinatie            TEXT,
    nume_delegatie             TEXT,
    nume_lucrari               TEXT,
    nume_tip_persoana          TEXT,
    luna                       SMALLINT,
    grupa_specie               TEXT,
    sortiment_aviz             TEXT,
    nume_subsortiment          TEXT,
    vol_2024                   NUMERIC(14,4),
    source_file                TEXT NOT NULL,
    ingested_at                TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 2b. EXPEDIERE APV → DEPOZIT (direct)
-- Source: expediat  APV - depozit CU NATURA si categorie proprietar 2023-2024.csv (filtrat year=2024)
-- =====================================================================
CREATE TABLE staging_expediere_apv_depozit (
    id                         BIGSERIAL PRIMARY KEY,
    raw_row_id                 BIGINT,
    nume_proprietate_tip       TEXT,
    nume_proprietar_categorie  TEXT,
    judet_emitere              TEXT,
    judet_detinatie            TEXT,
    nume_delegatie             TEXT,
    nume_lucrari               TEXT,
    nume_tip_persoana          TEXT,
    luna                       SMALLINT,
    grupa_specie               TEXT,
    sortiment_aviz             TEXT,
    nume_subsortiment          TEXT,
    vol_2024                   NUMERIC(14,4),
    source_file                TEXT NOT NULL,
    ingested_at                TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 2c. EXPEDIERE APV → PP → DEPOZIT
-- Source: EXPEDIAT DIN  APV CU NATURA PP-DEPOZT 2023-2024.csv (filtrat year=2024)
-- Notă: fără nume_proprietar_categorie (lipsește din CSV).
-- =====================================================================
CREATE TABLE staging_expediere_apv_pp_depozit (
    id                    BIGSERIAL PRIMARY KEY,
    raw_row_id            BIGINT,
    nume_proprietate_tip  TEXT,
    judet_emitere         TEXT,
    judet_detinatie       TEXT,
    nume_delegatie        TEXT,
    nume_lucrari          TEXT,
    nume_tip_persoana     TEXT,
    luna                  SMALLINT,
    grupa_specie          TEXT,
    sortiment_aviz        TEXT,
    nume_subsortiment     TEXT,
    vol_2024              NUMERIC(14,4),
    source_file           TEXT NOT NULL,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 2d. EXPEDIERE PP → DEPOZIT
-- Source: expediat pp - depozit 2024.csv
-- Schema diferită (year + tip_cumparator coloane separate, fără pivot).
-- =====================================================================
CREATE TABLE staging_expediere_pp_depozit (
    id                         BIGSERIAL PRIMARY KEY,
    raw_row_id                 BIGINT,
    year                       SMALLINT,
    tip_cumparator             TEXT,
    luna                       SMALLINT,
    specie_aviz                TEXT,
    sortiment_aviz             TEXT,
    nume_subsortiment          TEXT,
    judet_emitere              TEXT,
    judet_destinatar           TEXT,
    nume_proprietate_tip       TEXT,
    nume_proprietar_categorie  TEXT,
    volum                      NUMERIC(14,4),
    source_file                TEXT NOT NULL,
    ingested_at                TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 3a. TRANSFORMARE PLATFORMĂ SORTARE
-- Source: transformat platforma BLR 2024 SORTARE corect.csv
-- =====================================================================
CREATE TABLE staging_transformare_platforma_sortare (
    id                       BIGSERIAL PRIMARY KEY,
    raw_row_id               BIGINT,
    nume_proprietate_tip     TEXT,
    judet_depozit            TEXT,
    luna                     SMALLINT,
    nume_tip_operatiune      TEXT,
    nume_categorie_procesare TEXT,
    nume_specie              TEXT,
    nume_sortiment_input     TEXT,
    nume_subsortiment_input  TEXT,
    sortiment_output         TEXT,
    subsortiment_output      TEXT,
    volum                    NUMERIC(14,4),
    source_file              TEXT NOT NULL,
    ingested_at              TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 3b. TRANSFORMARE PLATFORMĂ TOCARE
-- Source: transformat platforma BLR 2024 tocare.csv (fără subsortiment_output)
-- =====================================================================
CREATE TABLE staging_transformare_platforma_tocare (
    id                       BIGSERIAL PRIMARY KEY,
    raw_row_id               BIGINT,
    nume_proprietate_tip     TEXT,
    judet_depozit            TEXT,
    luna                     SMALLINT,
    nume_tip_operatiune      TEXT,
    nume_categorie_procesare TEXT,
    nume_specie              TEXT,
    nume_sortiment_input     TEXT,
    nume_subsortiment_input  TEXT,
    sortiment_output         TEXT,
    volum                    NUMERIC(14,4),
    source_file              TEXT NOT NULL,
    ingested_at              TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 4a. TRANSFORMARE DEPOZIT SORTARE/DEBITARE
-- Source: transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv
-- =====================================================================
CREATE TABLE staging_transformare_depozit_sortare (
    id                       BIGSERIAL PRIMARY KEY,
    raw_row_id               BIGINT,
    nume_proprietate_tip     TEXT,
    judet_depozit            TEXT,
    luna                     SMALLINT,
    nume_tip_operatiune      TEXT,
    nume_categorie_procesare TEXT,
    nume_specie              TEXT,
    nume_sortiment_input     TEXT,
    nume_subsortiment_input  TEXT,
    sortiment_output         TEXT,
    subsortiment_output      TEXT,
    volum                    NUMERIC(14,4),
    source_file              TEXT NOT NULL,
    ingested_at              TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 4b. TRANSFORMARE DEPOZIT TOCARE
-- Source: transformat depozit BLR tocare 2024.csv
-- =====================================================================
CREATE TABLE staging_transformare_depozit_tocare (
    id                       BIGSERIAL PRIMARY KEY,
    raw_row_id               BIGINT,
    nume_proprietate_tip     TEXT,
    judet_depozit            TEXT,
    luna                     SMALLINT,
    nume_tip_operatiune      TEXT,
    nume_categorie_procesare TEXT,
    nume_specie              TEXT,
    nume_sortiment_input     TEXT,
    nume_subsortiment_input  TEXT,
    sortiment_output         TEXT,
    volum                    NUMERIC(14,4),
    source_file              TEXT NOT NULL,
    ingested_at              TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 5a. PRODUS FINIT INVENTAR (perspectiva firmei)
-- Source: PRODUS FINIT 2024.csv (luna în română)
-- =====================================================================
CREATE TABLE staging_produs_finit_inventar (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    luna                SMALLINT,
    cod_fiscal          TEXT,
    specie              TEXT,
    nume_sortiment      TEXT,
    nume_subsortiment   TEXT,
    judet_depozit       TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 5b. PROCESARE REZULTAT (jurnal primar + byproduct)
-- Source: rezultat din produs finit 2024.csv
-- Notă: două perechi sortiment/subsortiment (primar + secundar).
-- =====================================================================
CREATE TABLE staging_procesare_rezultat (
    id                          BIGSERIAL PRIMARY KEY,
    raw_row_id                  BIGINT,
    nume_proprietate_tip        TEXT,
    judet_depozit               TEXT,
    luna                        SMALLINT,
    nume_tip_operatiune         TEXT,
    nume_categorie_procesare    TEXT,
    nume_categorie_procesare_2  TEXT,
    nume_specie                 TEXT,
    sortiment_primar            TEXT,
    subsortiment_primar         TEXT,
    sortiment_secundar          TEXT,
    subsortiment_secundar       TEXT,
    volum                       NUMERIC(14,4),
    source_file                 TEXT NOT NULL,
    ingested_at                 TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 6a. COMERCIALIZARE APV → PF-PJ
-- Source: comercializat APV CU NATURA PF-PJ 2023-2024.csv (filtrat year=2024)
-- =====================================================================
CREATE TABLE staging_comercializare_apv_pf_pj (
    id                    BIGSERIAL PRIMARY KEY,
    raw_row_id            BIGINT,
    nume_proprietate_tip  TEXT,
    judet_emitere         TEXT,
    judet_detinatie       TEXT,
    nume_delegatie        TEXT,
    nume_lucrari          TEXT,
    nume_tip_persoana     TEXT,
    luna                  SMALLINT,
    grupa_specie          TEXT,
    sortiment_aviz        TEXT,
    nume_subsortiment     TEXT,
    vol_2024              NUMERIC(14,4),
    source_file           TEXT NOT NULL,
    ingested_at           TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 6b. COMERCIALIZARE PLATFORMĂ BLR
-- Source: comercializat PF-PJ platforma BLR 2024.csv
-- =====================================================================
CREATE TABLE staging_comercializare_platforma_blr (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    year                SMALLINT,
    tip_cumparator      TEXT,
    luna                SMALLINT,
    specie_aviz         TEXT,
    sortiment_aviz      TEXT,
    nume_subsortiment   TEXT,
    judet_emitere       TEXT,
    judet_destinatie    TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 6c. COMERCIALIZARE DEPOZIT BLR
-- Source: comercializat PF-PJ DEPOZITE BLR 2024.csv (schema identică cu 6b)
-- =====================================================================
CREATE TABLE staging_comercializare_depozit_blr (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    year                SMALLINT,
    tip_cumparator      TEXT,
    luna                SMALLINT,
    specie_aviz         TEXT,
    sortiment_aviz      TEXT,
    nume_subsortiment   TEXT,
    judet_emitere       TEXT,
    judet_destinatie    TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 6d. COMERCIALIZARE CERTIFICATĂ LR
-- Source: COMERCIALIZAT CU CERTIFICARE LR 2024.csv
-- =====================================================================
CREATE TABLE staging_comercializare_certificat_lr (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    year                SMALLINT,
    luna                SMALLINT,
    judet_emitere       TEXT,
    judet_detinatie     TEXT,
    tara                TEXT,
    nume_tip_persoana   TEXT,
    specie_aviz         TEXT,
    sortiment_aviz      TEXT,
    fsc                 TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 7a. STOC APV
-- Source: stoc apv 2024.csv (luna deja INT)
-- =====================================================================
CREATE TABLE staging_stoc_apv (
    id                         BIGSERIAL PRIMARY KEY,
    raw_row_id                 BIGINT,
    nume_judet                 TEXT,
    luna                       SMALLINT,
    nume_specie                TEXT,
    nume_sortiment             TEXT,
    nume_subsortiment          TEXT,
    nume_proprietate_tip       TEXT,
    nume_proprietar_categorie  TEXT,
    volum                      NUMERIC(14,4),
    source_file                TEXT NOT NULL,
    ingested_at                TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 7b. STOC DEPOZIT
-- Source: stoc depozit 2024 refacut.csv
-- =====================================================================
CREATE TABLE staging_stoc_depozit (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    nume_judet          TEXT,
    luna                SMALLINT,
    nume_specie         TEXT,
    nume_sortiment      TEXT,
    nume_subsortiment   TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 8. PIERDERI
-- Source: PIERDERI 2024.csv
-- =====================================================================
CREATE TABLE staging_pierderi (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    luna                SMALLINT,
    specie              TEXT,
    nume_sortiment      TEXT,
    nume_subsortiment   TEXT,
    judet_depozit       TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 9. CONSUM PROPRIU
-- Source: CONSUM PROPRIU 2024.csv
-- =====================================================================
CREATE TABLE staging_consum_propriu (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    luna                SMALLINT,
    specie              TEXT,
    nume_sortiment      TEXT,
    nume_subsortiment   TEXT,
    judet_depozit       TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 10a. EXPORT DEPOZIT
-- Source: expediat export 2024.csv
-- =====================================================================
CREATE TABLE staging_export_depozit (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    year                SMALLINT,
    tip_cumparator      TEXT,
    luna                SMALLINT,
    specie_aviz         TEXT,
    sortiment_aviz      TEXT,
    nume_subsortiment   TEXT,
    judet_emitere       TEXT,
    tara                TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 10b. EXPORT PP
-- Source: expediat pp export.csv (schema mai bogată cu proprietate_tip etc.)
-- =====================================================================
CREATE TABLE staging_export_pp (
    id                         BIGSERIAL PRIMARY KEY,
    raw_row_id                 BIGINT,
    year                       SMALLINT,
    tip_cumparator             TEXT,
    luna                       SMALLINT,
    specie_aviz                TEXT,
    sortiment_aviz             TEXT,
    nume_subsortiment          TEXT,
    judet_emitere              TEXT,
    judet_destinatar           TEXT,
    tara                       TEXT,
    nume_proprietate_tip       TEXT,
    nume_proprietar_categorie  TEXT,
    volum                      NUMERIC(14,4),
    source_file                TEXT NOT NULL,
    ingested_at                TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 11a. IMPORT AVIZ
-- Source: VOLUM IMPORT extra din aviz 2024.csv
-- =====================================================================
CREATE TABLE staging_import_aviz (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    nume_judet          TEXT,
    luna                SMALLINT,
    grupa_specie        TEXT,
    specie_aviz         TEXT,
    sortiment_aviz      TEXT,
    nume_subsortiment   TEXT,
    tara                TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 11b. IMPORT RULAJ
-- Source: VOLUM IMPORT intra-extra din rulaj 2024.csv
-- =====================================================================
CREATE TABLE staging_import_rulaj (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    luna                SMALLINT,
    nume_specie_grupa   TEXT,
    nume_specie         TEXT,
    nume_sortiment      TEXT,
    nume_subsortiment   TEXT,
    tara                TEXT,
    judet_destinatie    TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

-- =====================================================================
-- 12. MIȘCARE INTER-DEPOZIT
-- Source: expediat depozit spre depozit (sumal).csv
-- =====================================================================
CREATE TABLE staging_miscare_inter_depozit (
    id                  BIGSERIAL PRIMARY KEY,
    raw_row_id          BIGINT,
    year                SMALLINT,
    tip_cumparator      TEXT,
    luna                SMALLINT,
    specie_aviz         TEXT,
    sortiment_aviz      TEXT,
    nume_subsortiment   TEXT,
    judet_emitere       TEXT,
    judet_destinatar    TEXT,
    tara                TEXT,
    volum               NUMERIC(14,4),
    source_file         TEXT NOT NULL,
    ingested_at         TIMESTAMPTZ DEFAULT now()
);

COMMIT;

-- =====================================================================
-- Ref table coduri_fiscale — schema după inspectarea XLSX real.
-- Vezi norm_volum_autorizat-style: ref_cod_fiscal e în 20-normalized.sql.
-- =====================================================================
