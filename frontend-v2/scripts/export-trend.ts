/**
 * Export PostgreSQL → date pentru secțiunea „Tendințe" (evoluție lunară).
 *
 * Produce:
 *  - data/trend_base.json   dicționare + serie lunară națională per flux atomic (instant)
 *  - data/trend_facts.json  fluxuri+transformări [fluxIdx,judetIdx,luna,spIdx,soIdx,v] (lazy)
 *  - data/trend_stoc.json   stocuri [fluxIdx,judetIdx,luna,spIdx,soIdx,v] (lazy, doar la nevoie)
 *
 * Replică filtrul „Flux" al BLR (chart.php): Stocuri / Intrări / Ieșiri /
 * Transformări. Mapăm pe tabelele noastre cu aceleași alegeri reconciliate ca
 * Flux tehnologic. Avem doar 2024 → o singură serie. Vezi docs/22.
 *
 * Fluxuri atomice (index): selectorul „Flux" le combină (ex. Total intrări =
 * exploatat+import_ue+import_nonue). Vezi lib/trend/facts.ts.
 *   0 exploatat 1 import_ue 2 import_nonue 3 vanzari_pf 4 vanzari_pj
 *   5 export_ue 6 export_nonue 7 produse_finite 8 consum_propriu 9 pierderi
 *   10 sortare 11 debitare 12 tocare 13 procesare | 14 stoc_depozit 15 stoc_apv
 *
 * Valori în m³. Rulare:  cd frontend-v2 && npm run export-trend
 */
import { Client } from "pg";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { config as dotenvConfig } from "dotenv";
import { countyCode } from "../lib/geo/fold";
import type { GeoBase } from "../lib/geo/types";

dotenvConfig({ path: resolve(process.cwd(), "../.env") });

const UE_27 = [
  "Austria", "Belgia", "Bulgaria", "Cehia", "Cehă", "Republica Cehia",
  "Republica Cehă", "Cipru", "Croatia", "Croația", "Croaţia", "Danemarca",
  "Estonia", "Finlanda", "Franta", "Franţa", "Franța", "Germania", "Grecia",
  "Irlanda", "Italia", "Letonia", "Lituania", "Luxemburg", "Malta", "Olanda",
  "Țările de Jos", "Tarile de Jos", "Polonia", "Portugalia", "Slovacia",
  "Slovenia", "Spania", "Suedia", "Ungaria",
];
const m3 = (n: number | string) => Math.round(Number(n));

function indexer() {
  const map = new Map<string, number>();
  const arr: string[] = [];
  const idx = (raw: unknown): number => {
    const name = raw == null || String(raw).trim() === "" ? "(necunoscut)" : String(raw).trim();
    let i = map.get(name);
    if (i === undefined) { i = arr.length; map.set(name, i); arr.push(name); }
    return i;
  };
  return { arr, idx };
}

interface FluxQuery { flux: number; group: "flow" | "stoc"; sql: string; params: unknown[] }

async function main() {
  for (const k of ["PG_HOST", "PG_PORT", "PG_DBNAME", "PG_USER", "PG_PASSWORD"]) {
    if (!process.env[k]) { console.error(`Missing env var: ${k}`); process.exit(1); }
  }
  const client = new Client({
    host: process.env.PG_HOST, port: Number(process.env.PG_PORT), database: process.env.PG_DBNAME,
    user: process.env.PG_USER, password: process.env.PG_PASSWORD,
  });
  await client.connect();
  const outDir = resolve(process.cwd(), "data");
  mkdirSync(outDir, { recursive: true });

  // dicționar județe REFOLOSIT din geo_base.json (consistent cu harta)
  const geo = JSON.parse(readFileSync(resolve(outDir, "geo_base.json"), "utf8")) as GeoBase;
  const judete = geo.dicts.judete;
  const judetIdxByCod = new Map(judete.map((c, i) => [c.cod, i]));
  /** cod → index, sau -1 dacă nu e județ valid (contează doar la nivel național). */
  const judetIdx = (raw: unknown): number => {
    if (raw == null) return -1;
    const i = judetIdxByCod.get(countyCode(String(raw)));
    return i === undefined ? -1 : i;
  };

  const sp = indexer();
  const so = indexer();

  // ---- definiția fluxurilor atomice (col-uri: j, luna, sp, so, v) ----
  const SP = "COALESCE(specie,grupa_specie)";
  const Q: FluxQuery[] = [
    { flux: 0, group: "flow", params: [],
      sql: `SELECT judet_emitere j, luna, ${SP} sp, sortiment so, SUM(volum_mc) v FROM norm_expediere WHERE traseu IN ('apv_pf_pj','apv_depozit_direct') GROUP BY 1,2,3,4` },
    { flux: 1, group: "flow", params: [UE_27],
      sql: `SELECT judet_destinatie j, luna, ${SP} sp, sortiment so, SUM(volum_mc) v FROM norm_import WHERE tara_origine = ANY($1) GROUP BY 1,2,3,4` },
    { flux: 2, group: "flow", params: [UE_27],
      sql: `SELECT judet_destinatie j, luna, ${SP} sp, sortiment so, SUM(volum_mc) v FROM norm_import WHERE tara_origine IS NULL OR NOT (tara_origine = ANY($1)) GROUP BY 1,2,3,4` },
    { flux: 3, group: "flow", params: [],
      sql: `SELECT judet_emitere j, luna, ${SP} sp, sortiment so, SUM(volum_mc) v FROM norm_comercializare WHERE tip_cumparator='FIZICA' AND context IN ('apv_pf_pj','depozit_blr') GROUP BY 1,2,3,4` },
    { flux: 4, group: "flow", params: [],
      sql: `SELECT judet_emitere j, luna, ${SP} sp, sortiment so, SUM(volum_mc) v FROM norm_comercializare WHERE tip_cumparator='JURIDICA' AND context IN ('apv_pf_pj','depozit_blr') GROUP BY 1,2,3,4` },
    { flux: 5, group: "flow", params: [UE_27],
      sql: `SELECT judet_emitere j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_export WHERE tara = ANY($1) GROUP BY 1,2,3,4` },
    { flux: 6, group: "flow", params: [UE_27],
      sql: `SELECT judet_emitere j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_export WHERE tara IS NOT NULL AND tara NOT IN ('România','Romania') AND NOT (tara = ANY($1)) GROUP BY 1,2,3,4` },
    { flux: 7, group: "flow", params: [],
      sql: `SELECT judet_depozit j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_produs_finit_inventar GROUP BY 1,2,3,4` },
    { flux: 8, group: "flow", params: [],
      sql: `SELECT judet_depozit j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_consum_propriu GROUP BY 1,2,3,4` },
    { flux: 9, group: "flow", params: [],
      sql: `SELECT judet_depozit j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_pierderi GROUP BY 1,2,3,4` },
    { flux: 10, group: "flow", params: [],
      sql: `SELECT j, luna, specie sp, so, SUM(v) v FROM (
              SELECT judet_depozit j, luna, specie, sortiment_input so, volum_mc v FROM norm_transformare_platforma WHERE tip_operatiune='Sortare'
              UNION ALL SELECT judet_depozit, luna, specie, sortiment_input, volum_mc FROM norm_transformare_depozit WHERE tip_operatiune='Sortare'
            ) z GROUP BY 1,2,3,4` },
    { flux: 11, group: "flow", params: [],
      sql: `SELECT judet_depozit j, luna, specie sp, sortiment_input so, SUM(volum_mc) v FROM norm_transformare_depozit WHERE tip_operatiune='Debitare' GROUP BY 1,2,3,4` },
    { flux: 12, group: "flow", params: [],
      sql: `SELECT j, luna, specie sp, so, SUM(v) v FROM (
              SELECT judet_depozit j, luna, specie, sortiment_input so, volum_mc v FROM norm_transformare_platforma WHERE tip_operatiune='Tocare'
              UNION ALL SELECT judet_depozit, luna, specie, sortiment_input, volum_mc FROM norm_transformare_depozit WHERE tip_operatiune='Tocare'
            ) z GROUP BY 1,2,3,4` },
    { flux: 13, group: "flow", params: [],
      sql: `SELECT judet_depozit j, luna, specie sp, sortiment_primar so, SUM(volum_mc) v FROM norm_procesare_rezultat GROUP BY 1,2,3,4` },
    // STOCURI — snapshot lunar. Exclude eroarea IALOMIȚA nov/dec (total național
    // mis-stampat: 5,53M vs ~36k restul anului; vezi docs/22 §finding).
    { flux: 14, group: "stoc", params: [],
      sql: `SELECT judet j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_stoc
            WHERE nivel='depozit' AND NOT (judet='IALOMIȚA' AND luna IN (11,12)) GROUP BY 1,2,3,4` },
    { flux: 15, group: "stoc", params: [],
      sql: `SELECT judet j, luna, specie sp, sortiment so, SUM(volum_mc) v FROM norm_stoc WHERE nivel='apv' GROUP BY 1,2,3,4` },
  ];

  const factsFlow: number[][] = [];
  const factsStoc: number[][] = [];
  // serie națională: nat[flux][luna-1]
  const nat: number[][] = Array.from({ length: Q.length }, () => new Array(12).fill(0));

  for (const q of Q) {
    const { rows } = await client.query(q.sql, q.params);
    const target = q.group === "stoc" ? factsStoc : factsFlow;
    for (const r of rows as Array<{ j: string; luna: number; sp: string; so: string; v: string }>) {
      const v = m3(r.v);
      // Stocurile au corecții NEGATIVE (ex. BN luna3: -98k); le păstrăm ca să
      // obținem NETUL (= ce arată BLR). Dropăm doar exact 0 / lună lipsă.
      // Fluxurile n-au negative semnificative, dar tratăm la fel pentru corectitudine.
      if (v === 0 || !r.luna) continue;
      target.push([q.flux, judetIdx(r.j), r.luna, sp.idx(r.sp), so.idx(r.so), v]);
      nat[q.flux][r.luna - 1] += v;
    }
  }
  const generated_at = new Date().toISOString();
  const base = {
    meta: { generated_at, an: 2024, unit: "m³",
      note: "Evoluție lunară 2024 per flux. Stocuri = snapshot lunar; restul = sume lunare. Exclude eroarea IALOMIȚA stoc nov/dec. Vezi docs/22." },
    dicts: { judete, specii: sp.arr, sortimente: so.arr },
    nat, // nat[fluxIdx][luna-1]
  };
  writeFileSync(`${outDir}/trend_base.json`, JSON.stringify(base));
  writeFileSync(`${outDir}/trend_facts.json`, JSON.stringify({ generated_at, facts: factsFlow }));
  writeFileSync(`${outDir}/trend_stoc.json`, JSON.stringify({ generated_at, facts: factsStoc }));

  await client.end();

  const fmt = (n: number) => n.toLocaleString("ro-RO");
  const FLUX_NAME = ["exploatat", "import_ue", "import_nonue", "vanzari_pf", "vanzari_pj",
    "export_ue", "export_nonue", "produse_finite", "consum_propriu", "pierderi",
    "sortare", "debitare", "tocare", "procesare", "stoc_depozit", "stoc_apv"];
  console.log("\n✓ trend_base/trend_facts/trend_stoc (m³)");
  console.log(`  flow facts: ${fmt(factsFlow.length)} | stoc facts: ${fmt(factsStoc.length)} | specii ${sp.arr.length} | sortimente ${so.arr.length}`);
  console.log("\n  total anual per flux (m³):");
  for (let f = 0; f < Q.length; f++) {
    console.log(`    ${FLUX_NAME[f].padEnd(15)} = ${fmt(nat[f].reduce((a, b) => a + b, 0))}`);
  }
  console.log("\n  stoc_depozit lunar (vs BLR: ian≈5.360 mii, apr≈6.065, nov≈5.715, dec≈5.600):");
  console.log("    " + nat[14].map((v, i) => `${i + 1}:${Math.round(v / 1000)}`).join(" "));
}

main().catch((err) => { console.error(err); process.exit(1); });
