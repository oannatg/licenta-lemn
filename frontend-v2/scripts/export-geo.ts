/**
 * Export PostgreSQL → date pentru secțiunea „Flux geografic".
 *
 * Produce:
 *  - data/geo_base.json        dicționare + agregate de bază (randare instant)
 *  - data/geo_facts.json       defalcare (lună × specie × sortiment), lazy-loaded
 *  - data/ro-counties.topo.json TopoJSON județe (cod de join atașat)
 *  - data/world.topo.json      TopoJSON țări (world-atlas 50m, fără Antarctica)
 *
 * Modelul replică filtrul „Flux" al BLR (app.balantalemn.ro/map.php), mapat pe
 * tabelele noastre normalizate cu ACELEAȘI alegeri reconciliate ca Flux
 * tehnologic (comercializare doar pe contextele apv_pf_pj + depozit_blr, ca să
 * nu dublăm). Vezi docs/21-flux-geografic.md §C.
 *
 *   intern (județ→județ):  PF/PJ = norm_comercializare ; Transferuri = norm_miscare_inter_depozit
 *   extern (țară↔RO):      Import = norm_import (UE/non-UE) ; Export = norm_export (UE/non-UE)
 *
 * Valori în m³. Rulare:  cd frontend-v2 && npm run export-geo
 */
import { Client } from "pg";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { config as dotenvConfig } from "dotenv";
import { countyCode } from "../lib/geo/fold";
import { isoOf } from "../lib/geo/countries";
import type { GeoBase, GeoCountry, GeoFacts } from "../lib/geo/types";

dotenvConfig({ path: resolve(process.cwd(), "../.env") });

/** UE-27 cum apar în SUMAL (variante de diacritice/forme). Identic cu export-sankey. */
const UE_27 = [
  "Austria", "Belgia", "Bulgaria", "Cehia", "Cehă", "Republica Cehia",
  "Republica Cehă", "Cipru", "Croatia", "Croația", "Croaţia", "Danemarca",
  "Estonia", "Finlanda", "Franta", "Franţa", "Franța", "Germania", "Grecia",
  "Irlanda", "Italia", "Letonia", "Lituania", "Luxemburg", "Malta", "Olanda",
  "Țările de Jos", "Tarile de Jos", "Polonia", "Portugalia", "Slovacia",
  "Slovenia", "Spania", "Suedia", "Ungaria",
];
const UE_SET = new Set(UE_27);

const m3 = (n: number | string) => Math.round(Number(n));

/** Index incremental într-un dicționar (string → idx), creează la nevoie. */
function indexer() {
  const map = new Map<string, number>();
  const arr: string[] = [];
  const idx = (raw: unknown): number => {
    const name = raw == null || String(raw).trim() === "" ? "(necunoscut)" : String(raw).trim();
    let i = map.get(name);
    if (i === undefined) {
      i = arr.length;
      map.set(name, i);
      arr.push(name);
    }
    return i;
  };
  return { arr, idx, map };
}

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
  console.log(`→ Connecting to ${process.env.PG_HOST}:${process.env.PG_PORT}/${process.env.PG_DBNAME}`);
  await client.connect();
  const outDir = resolve(process.cwd(), "data");
  mkdirSync(outDir, { recursive: true });

  // ====================================================================
  // 1. GEOMETRII — universul canonic de județe vine din TopoJSON (42).
  // ====================================================================
  const roTopoPath = resolve(process.cwd(), "../frontend/lib/geo/romania-counties.topo.json");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const roTopo: any = JSON.parse(readFileSync(roTopoPath, "utf8"));
  const geoms = roTopo.objects.ROU_adm1.geometries as Array<{ properties: Record<string, unknown> }>;
  const canonCods = new Set<string>(geoms.map((g) => countyCode(String(g.properties.NAME_1))));

  // numele SUMAL (MAJUSCULE) per cod, din DB
  const dbNames = await client.query(
    `SELECT DISTINCT judet_emitere j FROM norm_comercializare WHERE judet_emitere IS NOT NULL
     UNION SELECT DISTINCT judet_destinatie FROM norm_comercializare WHERE judet_destinatie IS NOT NULL`,
  );
  const numeByCod = new Map<string, string>();
  for (const r of dbNames.rows as Array<{ j: string }>) {
    const cod = countyCode(r.j);
    if (canonCods.has(cod) && !numeByCod.has(cod)) numeByCod.set(cod, r.j.trim());
  }
  // dicționar județe: ordonat după nume, index stabil
  const judeteList = [...canonCods]
    .map((cod) => ({ cod, nume: numeByCod.get(cod) ?? cod.toUpperCase() }))
    .sort((a, b) => a.nume.localeCompare(b.nume, "ro"));
  const judetIdxByCod = new Map<string, number>(judeteList.map((c, i) => [c.cod, i]));
  const judetIdx = (rawName: unknown): number | null => {
    if (rawName == null) return null;
    const i = judetIdxByCod.get(countyCode(String(rawName)));
    return i === undefined ? null : i;
  };

  // TopoJSON județe slim (doar cod + nume) → data/
  for (const g of geoms) {
    const cod = countyCode(String(g.properties.NAME_1));
    g.properties = { cod, nume: numeByCod.get(cod) ?? String(g.properties.NAME_1) };
  }
  writeFileSync(`${outDir}/ro-counties.topo.json`, JSON.stringify(roTopo));

  // TopoJSON lume (world-atlas 50m), fără Antarctica (id 010) → data/
  const worldPath = resolve(process.cwd(), "node_modules/world-atlas/countries-50m.json");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const world: any = JSON.parse(readFileSync(worldPath, "utf8"));
  world.objects.countries.geometries = world.objects.countries.geometries.filter(
    (g: { id?: string }) => g.id !== "010",
  );
  delete world.objects.land; // nefolosit
  writeFileSync(`${outDir}/world.topo.json`, JSON.stringify(world));

  // ====================================================================
  // 2. DICȚIONARE partajate (specii, sortimente) — indici consistenți
  //    între base și facts.
  // ====================================================================
  const sp = indexer();
  const so = indexer();

  // ====================================================================
  // 3. INTERN domestic (inter-județ): [typeIdx, em, dest, luna, spIdx, soIdx, v]
  //    type 0=PF, 1=PJ (comercializare apv_pf_pj+depozit_blr), 2=Transfer.
  // ====================================================================
  const internFacts: number[][] = [];
  const pushDomestic = async (typ: number, sql: string) => {
    const { rows } = await client.query(sql);
    for (const r of rows as Array<{ em: string; dest: string; luna: number; sp: string; so: string; v: string }>) {
      const ei = judetIdx(r.em);
      const di = judetIdx(r.dest);
      const v = m3(r.v);
      if (ei == null || di == null || ei === di || v <= 0) continue;
      internFacts.push([typ, ei, di, r.luna, sp.idx(r.sp), so.idx(r.so), v]);
    }
  };
  await pushDomestic(
    0,
    `SELECT judet_emitere em, judet_destinatie dest, luna, COALESCE(specie,grupa_specie) sp, sortiment so, SUM(volum_mc) v
     FROM norm_comercializare WHERE context IN ('apv_pf_pj','depozit_blr') AND tip_cumparator='FIZICA'
       AND judet_destinatie IS NOT NULL AND judet_destinatie<>'' GROUP BY 1,2,3,4,5`,
  );
  await pushDomestic(
    1,
    `SELECT judet_emitere em, judet_destinatie dest, luna, COALESCE(specie,grupa_specie) sp, sortiment so, SUM(volum_mc) v
     FROM norm_comercializare WHERE context IN ('apv_pf_pj','depozit_blr') AND tip_cumparator='JURIDICA'
       AND judet_destinatie IS NOT NULL AND judet_destinatie<>'' GROUP BY 1,2,3,4,5`,
  );
  // Transferuri = mișcare depozit→depozit (norm_miscare_inter_depozit) + lemnul
  // expediat APV→depozit în alt județ (norm_expediere traseu='apv_depozit_direct').
  // BLR include AMBELE la „Transferuri"; fără a doua, ratam etapa dominantă
  // (ex. Suceava→BN: 79k miscare vs 115k expediere). Folosim apv_depozit_direct
  // — reprezentarea curată, ca Flux tehnologic (NU apv_pp_depozit/pp_depozit/
  // certificat_lr, care sunt aceeași marfă la alte etape → dublă-numărare).
  await pushDomestic(
    2,
    `SELECT em, dest, luna, sp, so, SUM(v) v FROM (
       SELECT judet_emitere em, judet_destinatar dest, luna, specie sp, sortiment so, volum_mc v
         FROM norm_miscare_inter_depozit WHERE judet_destinatar IS NOT NULL AND judet_destinatar<>''
       UNION ALL
       SELECT judet_emitere, judet_destinatie, luna, COALESCE(specie,grupa_specie), sortiment, volum_mc
         FROM norm_expediere WHERE traseu='apv_depozit_direct' AND judet_destinatie IS NOT NULL AND judet_destinatie<>''
     ) z GROUP BY 1,2,3,4,5`,
  );

  // ====================================================================
  // 4. INTERN extern (boxe UE/non-UE per județ):
  //    [judetIdx, ueFlag, luna, spIdx, soIdx, v]
  // ====================================================================
  const fImport: number[][] = [];
  const fExport: number[][] = [];
  {
    const { rows } = await client.query(
      `SELECT judet_destinatie j, (tara_origine = ANY($1)) ue, luna, COALESCE(specie,grupa_specie) sp, sortiment so, SUM(volum_mc) v
       FROM norm_import GROUP BY 1,2,3,4,5`,
      [UE_27],
    );
    for (const r of rows as Array<{ j: string; ue: boolean; luna: number; sp: string; so: string; v: string }>) {
      const ji = judetIdx(r.j);
      const v = m3(r.v);
      if (ji == null || v <= 0) continue;
      fImport.push([ji, r.ue ? 1 : 0, r.luna, sp.idx(r.sp), so.idx(r.so), v]);
    }
  }
  {
    const { rows } = await client.query(
      `SELECT judet_emitere j, (tara = ANY($1)) ue, luna, specie sp, sortiment so, SUM(volum_mc) v
       FROM norm_export WHERE tara IS NOT NULL AND tara NOT IN ('România','Romania') GROUP BY 1,2,3,4,5`,
      [UE_27],
    );
    for (const r of rows as Array<{ j: string; ue: boolean; luna: number; sp: string; so: string; v: string }>) {
      const ji = judetIdx(r.j);
      const v = m3(r.v);
      if (ji == null || v <= 0) continue;
      fExport.push([ji, r.ue ? 1 : 0, r.luna, sp.idx(r.sp), so.idx(r.so), v]);
    }
  }

  // ====================================================================
  // 5. EXTERN național (țară): [taraIdx, luna, spIdx, soIdx, v]
  //    dicționar țări cu iso (join world) + ue.
  // ====================================================================
  const tara = indexer();
  const taraUE: boolean[] = [];
  const taraIdx = (name: string, ue: boolean): number => {
    const i = tara.idx(name);
    taraUE[i] = ue;
    return i;
  };
  const eImport: number[][] = [];
  const eExport: number[][] = [];
  {
    const { rows } = await client.query(
      `SELECT tara_origine t, luna, COALESCE(specie,grupa_specie) sp, sortiment so, SUM(volum_mc) v
       FROM norm_import WHERE tara_origine IS NOT NULL AND tara_origine<>'' GROUP BY 1,2,3,4`,
    );
    for (const r of rows as Array<{ t: string; luna: number; sp: string; so: string; v: string }>) {
      const v = m3(r.v);
      if (v <= 0) continue;
      eImport.push([taraIdx(r.t, UE_SET.has(r.t.trim())), r.luna, sp.idx(r.sp), so.idx(r.so), v]);
    }
  }
  {
    const { rows } = await client.query(
      `SELECT tara t, luna, specie sp, sortiment so, SUM(volum_mc) v
       FROM norm_export WHERE tara IS NOT NULL AND tara NOT IN ('România','Romania') GROUP BY 1,2,3,4`,
    );
    for (const r of rows as Array<{ t: string; luna: number; sp: string; so: string; v: string }>) {
      const v = m3(r.v);
      if (v <= 0) continue;
      eExport.push([taraIdx(r.t, UE_SET.has(r.t.trim())), r.luna, sp.idx(r.sp), so.idx(r.so), v]);
    }
  }
  const tari: GeoCountry[] = tara.arr.map((nume, i) => ({ nume, iso: isoOf(nume), ue: !!taraUE[i] }));

  // ====================================================================
  // 6. AGREGATE DE BAZĂ (din facts, sumate peste lună/specie/sortiment)
  // ====================================================================
  const aggBy = (rows: number[][], keyIdx: number[], valIdx: number): number[][] => {
    const m = new Map<string, number[]>();
    for (const row of rows) {
      const key = keyIdx.map((k) => row[k]).join(",");
      let acc = m.get(key);
      if (!acc) {
        acc = [...keyIdx.map((k) => row[k]), 0];
        m.set(key, acc);
      }
      acc[acc.length - 1] += row[valIdx];
    }
    return [...m.values()];
  };
  const internBase = aggBy(internFacts, [0, 1, 2], 6); // [typ, em, dest, v]
  const fImportBase = aggBy(fImport, [0, 1], 5); // [judet, ue, v]
  const fExportBase = aggBy(fExport, [0, 1], 5);
  const eImportBase = aggBy(eImport, [0], 4); // [tara, v]
  const eExportBase = aggBy(eExport, [0], 4);

  const luni = Array.from({ length: 12 }, (_, i) => i + 1);
  const generated_at = new Date().toISOString();

  const base: GeoBase = {
    meta: {
      generated_at,
      an: 2024,
      unit: "m³",
      note: "Flux geografic 2024. Intern (județ→județ): vânzări PF/PJ + transferuri. Extern: import/export UE/non-UE. Vezi docs/21.",
    },
    dicts: { judete: judeteList, tari, specii: sp.arr, sortimente: so.arr, luni },
    intern: internBase,
    internForeign: { import: fImportBase, export: fExportBase },
    extern: { import: eImportBase, export: eExportBase },
  };
  const facts: GeoFacts = {
    generated_at,
    intern: internFacts,
    internForeign: { import: fImport, export: fExport },
    extern: { import: eImport, export: eExport },
  };
  writeFileSync(`${outDir}/geo_base.json`, JSON.stringify(base));
  writeFileSync(`${outDir}/geo_facts.json`, JSON.stringify(facts));

  await client.end();

  // ====================================================================
  // RAPORT
  // ====================================================================
  const sum = (rows: number[][], vi: number) => rows.reduce((a, r) => a + r[vi], 0);
  const fmt = (n: number) => n.toLocaleString("ro-RO");
  const unmapped = tari.filter((t) => t.iso == null);
  console.log("\n✓ data/geo_base.json + geo_facts.json (m³)");
  console.log(`  județe: ${judeteList.length} | specii: ${sp.arr.length} | sortimente: ${so.arr.length} | țări: ${tari.length}`);
  console.log("\n  INTERN domestic (inter-județ):");
  console.log(`    facts: ${fmt(internFacts.length)} rânduri | base: ${fmt(internBase.length)} perechi`);
  for (const [typ, label] of [[0, "PF"], [1, "PJ"], [2, "Transfer"]] as const) {
    console.log(`    ${label.padEnd(9)} = ${fmt(sum(internFacts.filter((r) => r[0] === typ), 6))} m³`);
  }
  console.log("\n  INTERN extern (boxe per județ):");
  console.log(`    import = ${fmt(sum(fImport, 5))} m³ | export = ${fmt(sum(fExport, 5))} m³`);
  console.log("\n  EXTERN național:");
  console.log(`    import = ${fmt(sum(eImport, 4))} m³ | export = ${fmt(sum(eExport, 4))} m³`);
  if (unmapped.length) {
    const um = sum(
      eImport.filter((r) => tari[r[0]].iso == null).concat(eExport.filter((r) => tari[r[0]].iso == null)),
      4,
    );
    console.log(`\n  ⚠ ${unmapped.length} țări nemapate la geometrie (${fmt(um)} m³, nedesenate): ${unmapped.map((t) => t.nume).join(", ")}`);
  } else {
    console.log("\n  ✓ toate țările mapate la geometrie");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
