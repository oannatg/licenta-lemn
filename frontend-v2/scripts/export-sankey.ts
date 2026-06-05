/**
 * Export PostgreSQL → frontend-v2/data/flux_sankey.json.
 *
 * Generează structura Sankey (noduri Nivel 0 + linkuri + breakdown-uri de
 * expand) pentru secțiunea „Flux tehnologic". Contabilizarea (ce traseu /
 * ce context, cum evităm triple-counting) e documentată în
 * docs/17-sankey-flux-tehnologic.md §C. Comparația numerică cu BLR 2024 e
 * în docs/18-validare-numerica-blr-2024.md.
 *
 * Valorile sunt în m³ (nu mii m³).
 *
 * Rulare:  cd frontend-v2 && npm run export-sankey
 * Citește credențialele din ../.env (rădăcina proiectului, gitignored).
 */
import { Client } from "pg";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as dotenvConfig } from "dotenv";
import type {
  ExpandChild,
  ExpandDef,
  FluxSankeyData,
  SankeyLinkDef,
  SankeyNodeDef,
} from "../lib/sankey/types";

dotenvConfig({ path: resolve(process.cwd(), "../.env") });

/** UE-27, numele cum apar în SUMAL (cu variante de diacritice/forme). */
const UE_27 = [
  "Austria", "Belgia", "Bulgaria", "Cehia", "Cehă", "Republica Cehia",
  "Republica Cehă", "Cipru", "Croatia", "Croația", "Croaţia", "Danemarca",
  "Estonia", "Finlanda", "Franta", "Franţa", "Franța", "Germania", "Grecia",
  "Irlanda", "Italia", "Letonia", "Lituania", "Luxemburg", "Malta", "Olanda",
  "Țările de Jos", "Tarile de Jos", "Polonia", "Portugalia", "Slovacia",
  "Slovenia", "Spania", "Suedia", "Ungaria",
];

const m3 = (n: number) => Math.round(n);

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

  /** Sumă în m³. */
  const sumQ = async (sql: string, params: unknown[] = []): Promise<number> => {
    const { rows } = await client.query(sql, params);
    return m3(Number(rows[0]?.vol ?? 0));
  };
  /**
   * Breakdown „top N + Alte": întoarce primele `limit` rânduri + un rest
   * agregat astfel încât suma copiilor = `parentTotal` (m³). Reduce
   * aglomerarea de noduri la expand.
   */
  const topOther = async (
    sql: string,
    idPrefix: string,
    parentTotal: number,
    limit: number,
    params: unknown[] = [],
  ): Promise<ExpandChild[]> => {
    const { rows } = await client.query(sql, params);
    const top: ExpandChild[] = rows.slice(0, limit).map((r: Record<string, unknown>, i: number) => ({
      id: `${idPrefix}__${i}`,
      label: String(r.label),
      value: m3(Number(r.vol)),
    }));
    const rest = m3(parentTotal - top.reduce((s, c) => s + c.value, 0));
    const restCount = rows.length - top.length;
    if (rest > 0 && restCount > 0) {
      top.push({ id: `${idPrefix}__alte`, label: `Alte (${restCount})`, value: rest });
    }
    return top;
  };

  // ---- INTRĂRI -----------------------------------------------------------
  // Lemn exploatat = un singur traseu APV→depozit (evită triple-counting) +
  // direct la PF/PJ. Vezi doc 17 §C.
  const exploatatDirect = await sumQ(
    `SELECT SUM(volum_mc) vol FROM norm_expediere WHERE traseu = 'apv_pf_pj'`,
  );
  const exploatatDepozit = await sumQ(
    `SELECT SUM(volum_mc) vol FROM norm_expediere WHERE traseu = 'apv_depozit_direct'`,
  );
  const lemnExploatat = exploatatDirect + exploatatDepozit;

  const importTotal = await sumQ(`SELECT SUM(volum_mc) vol FROM norm_import`);
  const importUE = await sumQ(
    `SELECT SUM(volum_mc) vol FROM norm_import WHERE tara_origine = ANY($1)`,
    [UE_27],
  );
  // non-UE = tot ce nu e UE, INCLUSIV origine necunoscută (ca BLR — vezi doc 18).
  const importNonUE = importTotal - importUE;

  // ---- UTILIZARE FINALĂ --------------------------------------------------
  // Consum PF/PJ împărțit pe PROVENIENȚĂ: direct din APV (ocolește procesarea)
  // vs din depozit (procesat). Ambele ramuri sunt linkuri REALE în graf, nu
  // expand — vezi docs/17 §B (expand doar pentru structură internă).
  const cm = (tip: string, ctx: string) =>
    sumQ(
      `SELECT SUM(volum_mc) vol FROM norm_comercializare WHERE tip_cumparator=$1 AND context=$2`,
      [tip, ctx],
    );
  const consumPF_apv = await cm("FIZICA", "apv_pf_pj");
  const consumPF_depozit = await cm("FIZICA", "depozit_blr");
  const consumPJ_apv = await cm("JURIDICA", "apv_pf_pj");
  const consumPJ_depozit = await cm("JURIDICA", "depozit_blr");
  const consumPF = consumPF_apv + consumPF_depozit;
  const consumPJ = consumPJ_apv + consumPJ_depozit;
  const produseFinite = await sumQ(`SELECT SUM(volum_mc) vol FROM norm_produs_finit_inventar`);
  const consumTehnologic = await sumQ(`SELECT SUM(volum_mc) vol FROM norm_consum_propriu`);
  const pierderi = await sumQ(`SELECT SUM(volum_mc) vol FROM norm_pierderi`);
  const exportNonUE = await sumQ(
    `SELECT SUM(volum_mc) vol FROM norm_export
     WHERE tara IS NOT NULL AND tara NOT IN ('România','Romania') AND NOT (tara = ANY($1))`,
    [UE_27],
  );
  const exportUE = await sumQ(
    `SELECT SUM(volum_mc) vol FROM norm_export WHERE tara = ANY($1)`,
    [UE_27],
  );

  // ---- ETAPE REALE (pt. expand meta) -------------------------------------
  const transfPlatforma = await sumQ(`SELECT SUM(volum_mc) vol FROM norm_transformare_platforma`);
  const transfDepozit = await sumQ(`SELECT SUM(volum_mc) vol FROM norm_transformare_depozit`);

  // ---- BALANȚĂ + REZIDUAL ------------------------------------------------
  const intrari = lemnExploatat + importUE + importNonUE;
  const utilizare =
    consumPF + consumPJ + produseFinite + consumTehnologic + pierderi + exportNonUE + exportUE;
  const gap = utilizare - intrari; // >0 → lipsește pe partea de intrare

  // ---- RUTARE: direct din APV vs. procesat -------------------------------
  // Lemnul vândut direct din APV către PF/PJ NU trece prin Transformare.
  const directPF = consumPF_apv; // exploatat → consum_pf (direct)
  const directPJ = consumPJ_apv; // exploatat → consum_pj (direct)
  const exploatatToTransf = lemnExploatat - directPF - directPJ; // = apv_depozit_direct
  // Transformare = DOAR fluxul procesat (exclude vânzările directe). Prin
  // construcție, in == out, deci nodul se conservă. Vezi docs/17 §C.
  const transfValue =
    consumPF_depozit + consumPJ_depozit + produseFinite + consumTehnologic +
    exportNonUE + exportUE + pierderi;

  // ---- NODURI NIVEL 0 ----------------------------------------------------
  const nodes: SankeyNodeDef[] = [
    {
      id: "exploatat", label: "Lemn exploatat", kind: "intrare", value: lemnExploatat,
      desc: "Volum expediat din APV (direct la PF/PJ + către depozit). Proxy pentru lemnul efectiv recoltat.",
    },
    { id: "import_ue", label: "Achiziții UE", kind: "intrare", value: importUE,
      desc: "Import din state UE-27." },
    { id: "import_non_ue", label: "Import din afara UE", kind: "intrare", value: importNonUE,
      desc: "Import din afara UE, inclusiv origine necunoscută (convenție BLR)." },
    { id: "transformare", label: "Transformare & sortare", kind: "transformare", value: transfValue,
      desc: "DOAR lemnul care trece prin procesare (depozit). Lemnul vândut direct din APV ocolește acest nod. La expand: etapele reale (sortare PP → procesare depozit)." },
    { id: "consum_pf", label: "Consum persoane fizice", kind: "utilizare", value: consumPF,
      desc: "Vânzări către persoane fizice. Două ramuri vizibile: direct din APV + din depozit (procesat)." },
    { id: "consum_pj", label: "Consum persoane juridice", kind: "utilizare", value: consumPJ,
      desc: "Vânzări către persoane juridice. Două ramuri vizibile: direct din APV + din depozit (procesat)." },
    { id: "produse_finite", label: "Produse finite", kind: "utilizare", value: produseFinite,
      desc: "Inventar de produse finite declarate (cherestea, tocătură, furnir, mangal…)." },
    { id: "consum_tehnologic", label: "Consum tehnologic", kind: "utilizare", value: consumTehnologic,
      desc: "Consum propriu / tehnologic intern al firmelor." },
    { id: "export_non_ue", label: "Export în afara UE", kind: "utilizare", value: exportNonUE,
      desc: "Export către state din afara UE." },
    { id: "export_ue", label: "Vânzări UE", kind: "utilizare", value: exportUE,
      desc: "Livrări către state UE-27." },
    { id: "pierderi", label: "Pierderi", kind: "utilizare", value: pierderi,
      desc: "Pierderi tehnologice (lemn ieșit fără valorificare)." },
  ];
  if (Math.abs(gap) >= 1) {
    nodes.push({
      id: "rezidual",
      label: gap > 0 ? "Stoc inițial / nereconciliat" : "Surplus nereconciliat",
      kind: "rezidual",
      value: Math.abs(gap),
      desc: "Diferența de reconciliere intrări↔utilizare, afișată explicit, nu ascunsă.",
    });
  }

  // ---- LINKURI NIVEL 0 ---------------------------------------------------
  const links: SankeyLinkDef[] = [
    // ramuri DIRECTE din APV (ocolesc procesarea)
    { source: "exploatat", target: "consum_pf", value: directPF },
    { source: "exploatat", target: "consum_pj", value: directPJ },
    // restul lemnului intră în procesare
    { source: "exploatat", target: "transformare", value: exploatatToTransf },
    { source: "import_ue", target: "transformare", value: importUE },
    { source: "import_non_ue", target: "transformare", value: importNonUE },
    // ieșiri din procesare
    { source: "transformare", target: "consum_pf", value: consumPF_depozit },
    { source: "transformare", target: "consum_pj", value: consumPJ_depozit },
    { source: "transformare", target: "produse_finite", value: produseFinite },
    { source: "transformare", target: "consum_tehnologic", value: consumTehnologic },
    { source: "transformare", target: "export_non_ue", value: exportNonUE },
    { source: "transformare", target: "export_ue", value: exportUE },
    { source: "transformare", target: "pierderi", value: pierderi },
  ];
  if (Math.abs(gap) >= 1) {
    if (gap > 0) links.unshift({ source: "rezidual", target: "transformare", value: gap });
    else links.push({ source: "transformare", target: "rezidual", value: -gap });
  }

  // ---- BREAKDOWN-URI EXPAND (sume directe, confidence HIGH) ---------------
  const expand: Record<string, ExpandDef> = {};

  // NOTĂ: `exploatat`, `consum_pf`, `consum_pj` NU sunt expandabile — ramurile
  // lor (direct vs. procesat) sunt acum linkuri reale în graf, nu structură
  // internă. Regula: expand doar pentru structura internă a nodului (docs/17 §B).

  // NOTĂ: vânzările de la platformă (PF/PJ/Export) NU sunt ramuri separate aici.
  // Sunt deja reprezentate ca linkurile directe Lemn exploatat → Consum PF/PJ
  // (apv_pf_pj ≈ platforma_blr — același flux de vânzare directă). Vezi docs/19.
  expand.transformare = {
    mode: "series",
    note: "Etape reale. Throughput-ul de etapă (etichetă) depășește fluxul de balanță fiindcă lemnul trece de mai multe ori prin sortare/debitare/tocare. Lățimea benzii = flux de balanță, nu throughput.",
    children: [
      { id: "transformare__pp", label: "Sortare platformă primară", value: transfPlatforma, note: "sortare + tocare (~50k m³)" },
      { id: "transformare__depozit", label: "Procesare depozit", value: transfDepozit, note: "throughput cumulat" },
    ],
  };

  expand.produse_finite = {
    mode: "sink",
    children: await topOther(
      `SELECT sortiment AS label, SUM(volum_mc) vol FROM norm_produs_finit_inventar
       WHERE sortiment IS NOT NULL GROUP BY sortiment ORDER BY vol DESC`,
      "produse_finite", produseFinite, 6,
    ),
  };

  expand.export_non_ue = {
    mode: "sink",
    children: await topOther(
      `SELECT tara AS label, SUM(volum_mc) vol FROM norm_export
       WHERE tara IS NOT NULL AND tara NOT IN ('România','Romania') AND NOT (tara = ANY($1))
       GROUP BY tara ORDER BY vol DESC`,
      "export_non_ue", exportNonUE, 6, [UE_27],
    ),
  };
  expand.export_ue = {
    mode: "sink",
    children: await topOther(
      `SELECT tara AS label, SUM(volum_mc) vol FROM norm_export
       WHERE tara = ANY($1) GROUP BY tara ORDER BY vol DESC`,
      "export_ue", exportUE, 6, [UE_27],
    ),
  };

  expand.import_ue = {
    mode: "source",
    children: await topOther(
      `SELECT tara_origine AS label, SUM(volum_mc) vol FROM norm_import
       WHERE tara_origine = ANY($1) GROUP BY tara_origine ORDER BY vol DESC`,
      "import_ue", importUE, 6, [UE_27],
    ),
  };
  expand.import_non_ue = {
    mode: "source",
    children: await topOther(
      `SELECT COALESCE(NULLIF(tara_origine,''),'Origine necunoscută') AS label, SUM(volum_mc) vol
       FROM norm_import
       WHERE tara_origine IS NULL OR tara_origine='' OR NOT (tara_origine = ANY($1))
       GROUP BY 1 ORDER BY vol DESC`,
      "import_non_ue", importNonUE, 6, [UE_27],
    ),
  };

  const out: FluxSankeyData = {
    meta: {
      generated_at: new Date().toISOString(),
      an: 2024,
      unit: "m³",
      note: "Vedere națională 2024 din etapele reale SUMAL. Lemnul vândut direct din APV ocolește procesarea (linkuri directe exploatat→PF/PJ). Vezi docs/17 (model) + docs/18 (comparație BLR).",
    },
    nodes,
    links,
    expand,
  };

  const outDir = resolve(process.cwd(), "data");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/flux_sankey.json`, JSON.stringify(out, null, 2));

  await client.end();

  const mii = (n: number) => (n / 1000).toLocaleString("ro-RO", { maximumFractionDigits: 2 });
  console.log("✓ data/flux_sankey.json (valori în m³)");
  console.log(`  intrări      = ${intrari.toLocaleString()} m³ (${mii(intrari)} mii)`);
  console.log(`  utilizare    = ${utilizare.toLocaleString()} m³ (${mii(utilizare)} mii)`);
  console.log(`  gap (rezid.) = ${gap.toLocaleString()} m³ (${m3((Math.abs(gap) / intrari) * 10000) / 100}%)`);
  console.log(`  transformare = ${transfValue.toLocaleString()} m³ (doar procesat; exclude ${(directPF + directPJ).toLocaleString()} m³ vânduți direct din APV)`);

  // ---- VALIDARE: conservare per nod --------------------------------------
  const inSum: Record<string, number> = {};
  const outSum: Record<string, number> = {};
  for (const l of links) {
    outSum[l.source] = (outSum[l.source] ?? 0) + l.value;
    inSum[l.target] = (inSum[l.target] ?? 0) + l.value;
  }
  console.log("\n  VALIDARE conservare (m³):");
  console.log(`  ${"nod".padEnd(26)}${"intrare".padStart(12)}${"ieșire".padStart(12)}  status`);
  let allOk = true;
  for (const n of nodes) {
    const i = inSum[n.id] ?? 0;
    const o = outSum[n.id] ?? 0;
    let status: string;
    if (n.kind === "intrare" || n.kind === "rezidual") status = Math.abs(o - n.value) < 2 ? "sursă ✓" : "sursă ✗";
    else if (n.kind === "utilizare") status = Math.abs(i - n.value) < 2 ? "sink ✓" : "sink ✗";
    else status = Math.abs(i - o) < 2 ? "balans ✓" : "balans ✗";
    if (status.includes("✗")) allOk = false;
    console.log(`  ${n.label.padEnd(26)}${i.toLocaleString().padStart(12)}${o.toLocaleString().padStart(12)}  ${status}`);
  }
  console.log(allOk ? "  ✓ conservare OK pe toate nodurile" : "  ✗ DEZECHILIBRU — verifică rutarea");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
