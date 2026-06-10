/**
 * Re-agregare client-side pentru hărțile geografice + configurarea filtrului
 * „Flux" (paritate cu BLR). Când toate filtrele (lună/specie/sortiment) sunt
 * „toate", citim din `base` (instant); altfel din `facts` (lazy) cu filtrare.
 * Vezi docs/21 §C/§D.
 */
import type { GeoBase, GeoCountry, GeoFacts, GeoFilterSel } from "./types";

// ---- configurarea filtrului „Flux" ------------------------------------------

export type FluxDir = "in" | "out";
export type ForeignMode = "both" | "ue" | "nonue" | "none";

export interface InternFlux {
  key: string;
  label: string;
  group: FluxDir; // „Intrări" / „Ieșiri"
  dir: FluxDir;
  /** tipuri domestice afișate pe hartă (0=PF,1=PJ,2=Transfer); [] = doar extern. */
  domestic: number[];
  /** ce boxe externe (UE/non-UE) sunt active. */
  foreign: ForeignMode;
}

export const FLUX_INTERN: InternFlux[] = [
  { key: "in_total", label: "Total intrări", group: "in", dir: "in", domestic: [0, 1, 2], foreign: "both" },
  { key: "in_pf", label: "Achiziții ale PF", group: "in", dir: "in", domestic: [0], foreign: "none" },
  { key: "in_pj", label: "Achiziții ale PJ", group: "in", dir: "in", domestic: [1], foreign: "none" },
  { key: "in_transfer", label: "Transferuri", group: "in", dir: "in", domestic: [2], foreign: "none" },
  { key: "in_ue", label: "Achiziții UE", group: "in", dir: "in", domestic: [], foreign: "ue" },
  { key: "in_import", label: "Importuri", group: "in", dir: "in", domestic: [], foreign: "nonue" },
  { key: "out_total", label: "Total ieșiri", group: "out", dir: "out", domestic: [0, 1, 2], foreign: "both" },
  { key: "out_pf", label: "Vânzări către PF", group: "out", dir: "out", domestic: [0], foreign: "none" },
  { key: "out_pj", label: "Vânzări către PJ", group: "out", dir: "out", domestic: [1], foreign: "none" },
  { key: "out_transfer", label: "Transferuri", group: "out", dir: "out", domestic: [2], foreign: "none" },
  { key: "out_ue", label: "Vânzări în UE", group: "out", dir: "out", domestic: [], foreign: "ue" },
  { key: "out_export", label: "Exporturi", group: "out", dir: "out", domestic: [], foreign: "nonue" },
];

export type UeMode = "all" | "ue" | "nonue";
export interface ExternFlux {
  key: string;
  label: string;
  group: FluxDir;
  dir: FluxDir;
  ueMode: UeMode;
}

export const FLUX_EXTERN: ExternFlux[] = [
  { key: "in_total", label: "Total intrări", group: "in", dir: "in", ueMode: "all" },
  { key: "in_ue", label: "Achiziții UE", group: "in", dir: "in", ueMode: "ue" },
  { key: "in_import", label: "Importuri", group: "in", dir: "in", ueMode: "nonue" },
  { key: "out_total", label: "Total ieșiri", group: "out", dir: "out", ueMode: "all" },
  { key: "out_ue", label: "Vânzări în UE", group: "out", dir: "out", ueMode: "ue" },
  { key: "out_export", label: "Exporturi", group: "out", dir: "out", ueMode: "nonue" },
];

// ---- filtrare ---------------------------------------------------------------

interface Filter {
  allSel: boolean;
  pass: (luna: number, sp: number, so: number) => boolean;
}

export function makeFilter(sel: GeoFilterSel, base: GeoBase): Filter {
  const luniAll = sel.luni.size >= base.dicts.luni.length;
  const spAll = sel.specii.size >= base.dicts.specii.length;
  const soAll = sel.sortimente.size >= base.dicts.sortimente.length;
  return {
    allSel: luniAll && spAll && soAll,
    pass: (luna, sp, so) =>
      (luniAll || sel.luni.has(luna)) && (spAll || sel.specii.has(sp)) && (soAll || sel.sortimente.has(so)),
  };
}

// ---- intern (județ→județ) ---------------------------------------------------

export interface InternResult {
  /** county index → volum (doar județe „celelalte", pentru choropleth). */
  byCounty: Map<number, number>;
  boxUE: number;
  boxNon: number;
  total: number;
  maxOther: number;
}

export function internValues(
  base: GeoBase,
  facts: GeoFacts | null,
  sel: GeoFilterSel,
  focusIdx: number,
  flux: InternFlux,
): InternResult {
  const f = makeFilter(sel, base);
  const useBase = f.allSel || !facts;
  const byCounty = new Map<number, number>();
  let boxUE = 0;
  let boxNon = 0;

  if (flux.domestic.length) {
    const rows = useBase ? base.intern : facts!.intern;
    const vIdx = useBase ? 3 : 6;
    for (const r of rows) {
      if (!flux.domestic.includes(r[0])) continue;
      if (!useBase && !f.pass(r[3], r[4], r[5])) continue;
      const focusEnd = flux.dir === "in" ? r[2] : r[1];
      if (focusEnd !== focusIdx) continue;
      const other = flux.dir === "in" ? r[1] : r[2];
      byCounty.set(other, (byCounty.get(other) ?? 0) + r[vIdx]);
    }
  }

  if (flux.foreign !== "none") {
    const rows = flux.dir === "in"
      ? useBase ? base.internForeign.import : facts!.internForeign.import
      : useBase ? base.internForeign.export : facts!.internForeign.export;
    const vIdx = useBase ? 2 : 5;
    for (const r of rows) {
      if (r[0] !== focusIdx) continue;
      if (!useBase && !f.pass(r[2], r[3], r[4])) continue;
      if (r[1] === 1) boxUE += r[vIdx];
      else boxNon += r[vIdx];
    }
    if (flux.foreign === "ue") boxNon = 0;
    if (flux.foreign === "nonue") boxUE = 0;
  }

  let domesticTotal = 0;
  let maxOther = 0;
  for (const v of byCounty.values()) {
    domesticTotal += v;
    if (v > maxOther) maxOther = v;
  }
  return { byCounty, boxUE, boxNon, total: domesticTotal + boxUE + boxNon, maxOther };
}

// ---- extern (țară↔RO) -------------------------------------------------------

export interface ExternResult {
  /** ISO numeric → volum. */
  byIso: Map<number, number>;
  total: number;
  maxIso: number;
  /** volum din țări nemapate la geometrie (nedesenate). */
  unmapped: number;
  unmappedCount: number;
}

export function externValues(
  base: GeoBase,
  facts: GeoFacts | null,
  sel: GeoFilterSel,
  flux: ExternFlux,
  tari: GeoCountry[],
): ExternResult {
  const f = makeFilter(sel, base);
  const useBase = f.allSel || !facts;
  const rows = flux.dir === "in"
    ? useBase ? base.extern.import : facts!.extern.import
    : useBase ? base.extern.export : facts!.extern.export;
  const vIdx = useBase ? 1 : 4;
  const byIso = new Map<number, number>();
  let unmapped = 0;
  const unmappedSet = new Set<number>();
  for (const r of rows) {
    if (!useBase && !f.pass(r[1], r[2], r[3])) continue;
    const t = tari[r[0]];
    if (flux.ueMode === "ue" && !t.ue) continue;
    if (flux.ueMode === "nonue" && t.ue) continue;
    if (t.iso == null) {
      unmapped += r[vIdx];
      unmappedSet.add(r[0]);
      continue;
    }
    byIso.set(t.iso, (byIso.get(t.iso) ?? 0) + r[vIdx]);
  }
  let total = unmapped;
  let maxIso = 0;
  for (const v of byIso.values()) {
    total += v;
    if (v > maxIso) maxIso = v;
  }
  return { byIso, total, maxIso, unmapped, unmappedCount: unmappedSet.size };
}
