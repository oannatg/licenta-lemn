// Verificare headless a plumbing-ului geografic: join-uri (județ/țară),
// proiecție d3-geo (path-uri non-goale) și agregare (internValues/externValues
// pe base). Rulează: node scripts/verify-geo.mjs
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { feature } from "topojson-client";
import { geoMercator, geoNaturalEarth1, geoPath } from "d3-geo";

const d = (p) => JSON.parse(readFileSync(resolve("data", p), "utf8"));
const base = d("geo_base.json");
const roTopo = d("ro-counties.topo.json");
const worldTopo = d("world.topo.json");

let ok = true;
const fail = (m) => { ok = false; console.log("  ✗ " + m); };
const pass = (m) => console.log("  ✓ " + m);
const check = (cond, okMsg, failMsg) => { if (cond) pass(okMsg); else fail(failMsg); };

// ---- 1. JOIN JUDEȚE ----
console.log("\n[1] Join județe (TopoJSON ↔ dicționar)");
const roFC = feature(roTopo, roTopo.objects.ROU_adm1);
const dictCods = new Set(base.dicts.judete.map((j) => j.cod));
const topoCods = roFC.features.map((f) => f.properties.cod);
const missTopo = topoCods.filter((c) => !dictCods.has(c));
const missDict = [...dictCods].filter((c) => !new Set(topoCods).has(c));
if (roFC.features.length === 42 && missTopo.length === 0 && missDict.length === 0)
  pass(`42/42 județe se potrivesc (cod)`);
else fail(`join: ${roFC.features.length} feats, topo lipsă ${JSON.stringify(missTopo)}, dict lipsă ${JSON.stringify(missDict)}`);

// ---- 2. JOIN ȚĂRI ----
console.log("\n[2] Join țări (iso mapate ↔ geometrie)");
const worldFC = feature(worldTopo, worldTopo.objects.countries);
const geoIso = new Set(worldFC.features.map((f) => (f.id != null ? Number(f.id) : null)));
const mapped = base.dicts.tari.filter((t) => t.iso != null);
const noGeom = mapped.filter((t) => !geoIso.has(t.iso));
if (noGeom.length === 0) pass(`${mapped.length} țări mapate au geometrie; România(642)=${geoIso.has(642)}`);
else fail(`fără geometrie: ${noGeom.map((t) => t.nume + "/" + t.iso).join(", ")}`);

// ---- 3. PROIECȚIE ----
console.log("\n[3] Proiecție d3-geo (path-uri non-goale)");
const roPath = geoPath(geoMercator().fitSize([1000, 600], roFC));
const roEmpty = roFC.features.filter((f) => !roPath(f)).length;
const roBadC = roFC.features.filter((f) => { const c = roPath.centroid(f); return !Number.isFinite(c[0]); }).length;
check(roEmpty === 0 && roBadC === 0, "RO: toate 42 path + centroid valide", `RO: ${roEmpty} path goale, ${roBadC} centroid invalide`);
const wPath = geoPath(geoNaturalEarth1().fitSize([1000, 500], { type: "Sphere" }));
const wEmpty = worldFC.features.filter((f) => !wPath(f)).length;
const roFeat = worldFC.features.find((f) => Number(f.id) === 642);
check(wEmpty === 0 && !!roFeat && !!wPath(roFeat), "Lume: toate path + România desenată", `Lume: ${wEmpty} path goale, RO feat=${!!roFeat}`);

// ---- 4. AGREGARE INTERN (base, top county, intrări total) ----
console.log("\n[4] Agregare intern — top county, Total intrări");
const tot = new Map();
for (const [, em, dest, v] of base.intern) { tot.set(em, (tot.get(em) ?? 0) + v); tot.set(dest, (tot.get(dest) ?? 0) + v); }
let focus = 0, fv = -1; for (const [i, v] of tot) if (v > fv) { fv = v; focus = i; }
const byCounty = new Map();
for (const [, em, dest, v] of base.intern) if (dest === focus) byCounty.set(em, (byCounty.get(em) ?? 0) + v);
const fImp = base.internForeign.import.filter((r) => r[0] === focus);
const boxUE = fImp.filter((r) => r[1] === 1).reduce((a, r) => a + r[2], 0);
const boxNon = fImp.filter((r) => r[1] === 0).reduce((a, r) => a + r[2], 0);
const top5 = [...byCounty.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  .map(([i, v]) => `${base.dicts.judete[i].nume} ${v.toLocaleString("ro-RO")}`);
console.log(`  focus=${base.dicts.judete[focus].nume} | surse colorate=${byCounty.size} | UE=${boxUE.toLocaleString("ro-RO")} non-UE=${boxNon.toLocaleString("ro-RO")}`);
console.log(`  top surse: ${top5.join(" · ")}`);
check(byCounty.size > 0, "intern: surse colorate > 0", "intern: nicio sursă colorată");

// ---- 5. AGREGARE EXTERN (base, import total) ----
console.log("\n[5] Agregare extern — Total intrări (import)");
const byIso = new Map(); let unmapped = 0;
for (const [ti, v] of base.extern.import) { const t = base.dicts.tari[ti]; if (t.iso == null) unmapped += v; else byIso.set(t.iso, (byIso.get(t.iso) ?? 0) + v); }
const isoName = new Map(base.dicts.tari.filter((t) => t.iso != null).map((t) => [t.iso, t.nume]));
const top5e = [...byIso.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([iso, v]) => `${isoName.get(iso)} ${v.toLocaleString("ro-RO")}`);
console.log(`  țări colorate=${byIso.size} | nedesenat=${unmapped.toLocaleString("ro-RO")}`);
console.log(`  top surse import: ${top5e.join(" · ")}`);
check(byIso.size > 0, "extern: țări colorate > 0", "extern: nicio țară colorată");

console.log("\n" + (ok ? "✓ TOATE VERIFICĂRILE TREC" : "✗ EXISTĂ EȘECURI"));
process.exit(ok ? 0 : 1);
