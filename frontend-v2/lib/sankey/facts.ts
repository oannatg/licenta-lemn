/**
 * Re-agregare client-side pentru filtre (lună × specie × județ).
 * `flux_facts.json` conține defalcarea fiecărui link Etape pe aceste dimensiuni;
 * aici filtrăm și re-agregăm în valori de link → date Sankey filtrate.
 * Vezi docs/17 §F.
 */
import type {
  ExpandChild,
  ExpandDef,
  FluxSankeyData,
  SankeyLinkDef,
  SankeyNodeDef,
} from "./types";

export interface ExpandFactsData {
  specii: string[];
  judete: string[];
  luni: number[];
  /** node → { mode, note?, children, facts:[childIdx, luna, spIdx, jIdx, v] }. */
  expands: Record<
    string,
    { mode: string; note?: string; children: string[]; facts: number[][] }
  >;
}

/** Re-agregă defalcările de expand pentru filtru (top 6 + „Alte" la source/sink). */
export function buildFilteredExpand(
  ef: ExpandFactsData,
  sel: FilterSel,
): Record<string, ExpandDef> {
  const luniAll = sel.luni.size >= ef.luni.length;
  const spAll = sel.specii.size >= ef.specii.length;
  const jAll = sel.judete.size >= ef.judete.length;
  const inc = (l: number, sp: number, j: number) =>
    (luniAll || sel.luni.has(l)) && (spAll || sel.specii.has(sp)) && (jAll || sel.judete.has(j));

  const out: Record<string, ExpandDef> = {};
  for (const [node, e] of Object.entries(ef.expands)) {
    const vals = new Array<number>(e.children.length).fill(0);
    for (const [ci, l, sp, j, v] of e.facts) if (inc(l, sp, j)) vals[ci] += v;

    if (e.mode === "series") {
      const children: ExpandChild[] = e.children.map((label, i) => ({
        id: `${node}__${i === 0 ? "pp" : "depozit"}`,
        label,
        value: vals[i],
        note: i === e.children.length - 1 ? "include recirculare" : undefined,
      }));
      if (children.some((c) => c.value > 0)) out[node] = { mode: "series", note: e.note, children };
      continue;
    }
    const idx = e.children.map((_, i) => i).filter((i) => vals[i] > 0).sort((a, b) => vals[b] - vals[a]);
    if (idx.length === 0) continue;
    const children: ExpandChild[] = idx.slice(0, 6).map((i) => ({
      id: `${node}__${i}`,
      label: e.children[i],
      value: vals[i],
    }));
    const rest = idx.slice(6);
    const restSum = rest.reduce((a, i) => a + vals[i], 0);
    if (restSum > 0) children.push({ id: `${node}__alte`, label: `Alte (${rest.length})`, value: restSum });
    out[node] = { mode: e.mode as ExpandDef["mode"], children };
  }
  return out;
}

export interface FactsData {
  generated_at: string;
  /** linkIdx → {source, target} (linkurile Etape Nivel 0, fără rezidual). */
  links: Array<{ source: string; target: string }>;
  specii: string[];
  judete: string[];
  luni: number[];
  /** fiecare = [linkIdx, luna, specieIdx, judetIdx, value_m3]. */
  facts: number[][];
}

export interface FilterSel {
  luni: Set<number>;
  specii: Set<number>;
  judete: Set<number>;
}

export interface SortFactsData {
  specii: string[];
  judete: string[];
  luni: number[];
  tier1: string[];
  uses: string[];
  useLabels: string[];
  sortimente: string[];
  /** sortimentIdx (produs) → [propTier1_0, propTier1_1] (atribuire). */
  prodAttr: Record<number, number[]>;
  /** [tier1Idx, luna, specieIdx, judetIdx, value]. */
  exploTier1: number[][];
  /** [sortimentIdx, useIdx, luna, specieIdx, judetIdx, value]. */
  sortUse: number[][];
}

const sid = (p: string, name: string) => `${p}__${name.replace(/[^a-zA-Z0-9]+/g, "_")}`;

/**
 * Reconstruiește structura modului Sortimente (noduri+linkuri) pentru filtrul
 * dat. FĂRĂ nod rezidual „stoc" (artefact de reconciliere național — vezi
 * applyFilter); nodurile tier1 pot fi ușor dezechilibrate la filtrare.
 */
export function applySortFilter(
  sf: SortFactsData,
  sel: FilterSel,
): { nodes: SankeyNodeDef[]; links: SankeyLinkDef[] } {
  const luniAll = sel.luni.size >= sf.luni.length;
  const spAll = sel.specii.size >= sf.specii.length;
  const jAll = sel.judete.size >= sf.judete.length;
  const inc = (luna: number, sp: number, j: number) =>
    (luniAll || sel.luni.has(luna)) && (spAll || sel.specii.has(sp)) && (jAll || sel.judete.has(j));

  const tier1Vol = new Array<number>(sf.tier1.length).fill(0);
  for (const [ti, luna, sp, j, v] of sf.exploTier1) if (inc(luna, sp, j)) tier1Vol[ti] += v;

  const sortUses: Record<number, number[]> = {};
  for (const [si, ui, luna, sp, j, v] of sf.sortUse) {
    if (!inc(luna, sp, j)) continue;
    (sortUses[si] ??= new Array(sf.uses.length).fill(0))[ui] += v;
  }

  const TIER1set = new Set(sf.tier1);
  const nodes: SankeyNodeDef[] = [
    { id: "exploatat", label: "Lemn exploatat", kind: "intrare", value: tier1Vol.reduce((a, b) => a + b, 0) },
  ];
  const links: SankeyLinkDef[] = [];
  sf.tier1.forEach((t1, ti) => {
    nodes.push({ id: sid("s1", t1), label: t1, kind: "transformare", value: tier1Vol[ti] });
    if (tier1Vol[ti] > 0) links.push({ source: "exploatat", target: sid("s1", t1), value: tier1Vol[ti] });
  });

  const useVol = new Array<number>(sf.uses.length).fill(0);
  const addUse = (sourceId: string, ui: number, v: number) => {
    if (v <= 0) return;
    useVol[ui] += v;
    links.push({ source: sourceId, target: `su__${sf.uses[ui]}`, value: v });
  };

  for (const [siStr, uses] of Object.entries(sortUses)) {
    const si = Number(siStr);
    const name = sf.sortimente[si];
    if (TIER1set.has(name)) {
      // tier1 vândut direct
      uses.forEach((v, ui) => addUse(sid("s1", name), ui, v));
    } else {
      // produs: tier1→produs (atribuit) + produs→utilizare
      const pTotal = uses.reduce((a, b) => a + b, 0);
      if (pTotal <= 0) continue;
      const pid = sid("s2", name);
      nodes.push({ id: pid, label: name, kind: "utilizare", value: pTotal });
      const attr = sf.prodAttr[si];
      sf.tier1.forEach((t1, ti) => {
        const share = attr ? attr[ti] : t1 === "Lemn rotund" ? 1 : 0;
        if (share > 0) links.push({ source: sid("s1", t1), target: pid, value: Math.round(pTotal * share) });
      });
      uses.forEach((v, ui) => addUse(pid, ui, v));
    }
  }
  useVol.forEach((v, ui) => {
    if (v > 0) nodes.push({ id: `su__${sf.uses[ui]}`, label: sf.useLabels[ui], kind: "utilizare", value: v });
  });
  return { nodes, links };
}

export function allSelected(sel: FilterSel, facts: FactsData): boolean {
  return (
    sel.luni.size >= facts.luni.length &&
    sel.specii.size >= facts.specii.length &&
    sel.judete.size >= facts.judete.length
  );
}

/**
 * Datele Etape re-agregate pentru filtrul dat. Dacă `expandFacts` e dat,
 * defalcările de expand sunt și ele re-agregate (top 6 + „Alte") → nodurile
 * rămân expandabile sub filtru; altfel `expand:{}`.
 */
export function applyFilter(
  data: FluxSankeyData,
  facts: FactsData,
  sel: FilterSel,
  expandFacts?: ExpandFactsData,
): FluxSankeyData {
  const luniAll = sel.luni.size >= facts.luni.length;
  const spAll = sel.specii.size >= facts.specii.length;
  const jAll = sel.judete.size >= facts.judete.length;

  const linkVals = new Array<number>(facts.links.length).fill(0);
  for (let i = 0; i < facts.facts.length; i++) {
    const f = facts.facts[i];
    if (!luniAll && !sel.luni.has(f[1])) continue;
    if (!spAll && !sel.specii.has(f[2])) continue;
    if (!jAll && !sel.judete.has(f[3])) continue;
    linkVals[f[0]] += f[4];
  }
  const byKey = new Map<string, number>();
  facts.links.forEach((l, i) => byKey.set(`${l.source}|${l.target}`, linkVals[i]));

  // linkuri Nivel 0 cu valori re-agregate (exclude rezidualul; valoare > 0).
  // NU recalculăm rezidualul per-filtru: e un artefact de reconciliere NAȚIONAL
  // (0,56%). Per specie/județ, intrarea (expediere) și ieșirile (vânzări/produse)
  // au clasificări diferite → gap-uri mari care se anulează abia la nivel
  // național (ex. Pin silvestru: out 628 din in 48). A-l arăta per-filtru ar fi
  // înșelător (creștea când deselectai specii). Vezi docs/17 §F. → nod
  // `transformare` poate fi ușor dezechilibrat la filtrare; e onest.
  const links: SankeyLinkDef[] = data.links
    .filter((l) => l.source !== "rezidual" && l.target !== "rezidual")
    .map((l) => ({ ...l, value: byKey.get(`${l.source}|${l.target}`) ?? 0 }))
    .filter((l) => l.value > 0);

  // valori noduri = max(intrare, ieșire); păstrăm doar nodurile cu linkuri
  const inV: Record<string, number> = {};
  const outV: Record<string, number> = {};
  for (const l of links) {
    outV[l.source] = (outV[l.source] ?? 0) + l.value;
    inV[l.target] = (inV[l.target] ?? 0) + l.value;
  }
  const present = new Set<string>([...Object.keys(inV), ...Object.keys(outV)]);
  const nodes: SankeyNodeDef[] = data.nodes
    .filter((n) => present.has(n.id))
    .map((n) => ({ ...n, value: Math.max(inV[n.id] ?? 0, outV[n.id] ?? 0) }));

  const expand = expandFacts ? buildFilteredExpand(expandFacts, sel) : {};
  return { ...data, nodes, links, expand };
}
