/**
 * Export PostgreSQL views v_* → frontend/data/*.json.
 *
 * Datele 2024 sunt fixed → JSON static e suficient. Migrare viitoare la
 * API live se face fără atingerea componentelor (vezi lib/data/index.ts).
 *
 * Rulare:
 *   cd frontend && npm run export-data
 *
 * Citește credențialele din ../.env (rădăcina proiectului, gitignored).
 */
import { Client } from "pg";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as dotenvConfig } from "dotenv";

dotenvConfig({ path: resolve(process.cwd(), "../.env") });

const VIEWS = [
  "v_balanta_nationala",
  "v_autorizat_lunar",
  "v_autorizat_judet",
  "v_export_tara",
  "v_import_tara",
  "v_top_firme",
  "v_natura_produs",
] as const;

async function main() {
  const required = ["PG_HOST", "PG_PORT", "PG_DBNAME", "PG_USER", "PG_PASSWORD"] as const;
  for (const k of required) {
    if (!process.env[k]) {
      console.error(`Missing env var: ${k}. Verifică ../.env`);
      process.exit(1);
    }
  }

  const client = new Client({
    host: process.env.PG_HOST,
    port: Number(process.env.PG_PORT),
    database: process.env.PG_DBNAME,
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
  });

  const outDir = resolve(process.cwd(), "data");
  mkdirSync(outDir, { recursive: true });

  console.log(`→ Connecting to ${process.env.PG_HOST}:${process.env.PG_PORT}/${process.env.PG_DBNAME}`);
  await client.connect();

  for (const view of VIEWS) {
    try {
      const { rows } = await client.query(`SELECT * FROM ${view}`);
      // Postgres NUMERIC vine ca string în pg — convertim cele numerice la number.
      // Strategia simplă: parsează orice string care e valid Number.
      const cleaned = rows.map((r: Record<string, unknown>) => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(r)) {
          if (typeof v === "string" && v !== "" && !isNaN(Number(v))) {
            out[k] = Number(v);
          } else {
            out[k] = v;
          }
        }
        return out;
      });
      const file = `${outDir}/${view}.json`;
      writeFileSync(file, JSON.stringify(cleaned, null, 2));
      console.log(`✓ ${view.padEnd(24)} ${cleaned.length.toString().padStart(7)} rows → data/${view}.json`);
    } catch (err) {
      console.error(`✗ ${view}: ${(err as Error).message}`);
    }
  }

  // Meta — timestamp + lista view-urilor exportate
  writeFileSync(
    `${outDir}/_meta.json`,
    JSON.stringify(
      { generated_at: new Date().toISOString(), views: VIEWS },
      null,
      2,
    ),
  );

  await client.end();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
