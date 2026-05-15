-- =====================================================================
-- Layer 1: Raw — schema inferată din etl/import_raw_csv.py (script.py original).
--
-- Această schemă deja există în DB-ul `licenta_lemn` (a fost creată manual
-- înainte de a începe versioned schema). Fișierul aici e o reconstrucție
-- pe baza codului ETL — NU un dump pg_dump confirmat.
--
-- TODO: confirmă cu `pg_dump --schema-only -d licenta_lemn -U postgres`
-- dacă DB-ul real are coloane în plus.
--
-- DDL idempotent: DROP IF EXISTS + CREATE.
-- Apply with: psql -d licenta_lemn -f db/schema/00-raw.sql
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS raw_rows       CASCADE;
DROP TABLE IF EXISTS import_files   CASCADE;
DROP TABLE IF EXISTS import_batches CASCADE;

-- Un import_batch = o sesiune de ingestie (de ex. rulare `import_raw_csv.py`).
CREATE TABLE import_batches (
    id          SERIAL PRIMARY KEY,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

-- Un import_file = un CSV/XLSX procesat într-un batch.
CREATE TABLE import_files (
    id          SERIAL PRIMARY KEY,
    batch_id    INT REFERENCES import_batches(id) ON DELETE CASCADE,
    file_name   TEXT NOT NULL,
    file_path   TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

-- Un raw_row = un rând din CSV/XLSX, stocat ca JSON pentru fidelitate maximă.
CREATE TABLE raw_rows (
    id              BIGSERIAL PRIMARY KEY,
    import_file_id  INT REFERENCES import_files(id) ON DELETE CASCADE,
    row_number      INT,
    raw_data        JSONB
);

CREATE INDEX ix_raw_rows_file ON raw_rows(import_file_id);

COMMENT ON TABLE import_batches IS 'Sesiune de ingestie raw (un run ETL).';
COMMENT ON TABLE import_files   IS 'Fișier CSV/XLSX procesat într-un batch.';
COMMENT ON TABLE raw_rows       IS 'Rândurile brute, ca JSON. Safety net pentru reconstrucție.';

COMMIT;
