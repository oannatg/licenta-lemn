/**
 * Configurarea filtrului „Flux" (paritate cu BLR chart.php) + re-agregare
 * client-side a seriei lunare. Selectorul combină fluxuri ATOMICE (ex. Total
 * intrări = exploatat+import). Când nu-s filtre, citim seria națională din
 * `base.nat` (instant); altfel re-agregăm din facts. Vezi docs/22.
 */
import type { TrendBase, TrendFactsData, TrendFilterSel } from "./types";

export type TrendGroup = "Stocuri" | "Intrări" | "Ieșiri" | "Transformări";

export interface TrendFlux {
  key: string;
  label: string;
  group: TrendGroup;
  /** indici de flux atomic de sumat (vezi export-trend.ts). */
  atoms: number[];
  /** true → datele sunt în trend_stoc.json (altfel trend_facts.json). */
  stoc: boolean;
}

export const FLUX_TREND: TrendFlux[] = [
  { key: "stoc_depozit", label: "Stocuri depozite", group: "Stocuri", atoms: [14], stoc: true },
  { key: "stoc_parchete", label: "Stocuri în parchete", group: "Stocuri", atoms: [15], stoc: true },

  { key: "in_total", label: "Total intrări", group: "Intrări", atoms: [0, 1, 2], stoc: false },
  { key: "in_ue", label: "Achiziții UE", group: "Intrări", atoms: [1], stoc: false },
  { key: "in_import", label: "Importuri", group: "Intrări", atoms: [2], stoc: false },

  { key: "out_total", label: "Total ieșiri", group: "Ieșiri", atoms: [3, 4, 5, 6, 7, 8, 9], stoc: false },
  { key: "out_pf", label: "Vânzări către PF", group: "Ieșiri", atoms: [3], stoc: false },
  { key: "out_pj", label: "Vânzări către PJ", group: "Ieșiri", atoms: [4], stoc: false },
  { key: "out_ue", label: "Vânzări în UE", group: "Ieșiri", atoms: [5], stoc: false },
  { key: "out_export", label: "Exporturi", group: "Ieșiri", atoms: [6], stoc: false },
  { key: "produse", label: "Produse finite", group: "Ieșiri", atoms: [7], stoc: false },
  { key: "consum", label: "Consum propriu", group: "Ieșiri", atoms: [8], stoc: false },
  { key: "pierderi", label: "Pierderi", group: "Ieșiri", atoms: [9], stoc: false },

  { key: "sortare", label: "Sortare", group: "Transformări", atoms: [10], stoc: false },
  { key: "debitare", label: "Debitare", group: "Transformări", atoms: [11], stoc: false },
  { key: "tocare", label: "Tocare", group: "Transformări", atoms: [12], stoc: false },
  { key: "procesare", label: "Procesare", group: "Transformări", atoms: [13], stoc: false },
];

export const TREND_GROUPS: TrendGroup[] = ["Stocuri", "Intrări", "Ieșiri", "Transformări"];

/**
 * Seria lunară (12 valori) pentru fluxul + filtrele date. `facts` = arrayul
 * potrivit (flow sau stoc) sau null dacă nu e încărcat încă (→ fallback la
 * seria națională din base).
 */
export function trendSeries(
  base: TrendBase,
  facts: TrendFactsData | null,
  sel: TrendFilterSel,
  flux: TrendFlux,
): number[] {
  const spAll = sel.specii.size >= base.dicts.specii.length;
  const soAll = sel.sortimente.size >= base.dicts.sortimente.length;
  const noFilter = sel.judet === null && spAll && soAll;
  const out = new Array<number>(12).fill(0);

  if (noFilter || !facts) {
    for (const a of flux.atoms) {
      const row = base.nat[a];
      if (row) for (let m = 0; m < 12; m++) out[m] += row[m];
    }
    return out;
  }

  const atoms = new Set(flux.atoms);
  for (const r of facts.facts) {
    if (!atoms.has(r[0])) continue;
    if (sel.judet !== null && r[1] !== sel.judet) continue;
    if (!spAll && !sel.specii.has(r[3])) continue;
    if (!soAll && !sel.sortimente.has(r[4])) continue;
    out[r[2] - 1] += r[5];
  }
  return out;
}

/** true dacă vreun filtru e activ (deci avem nevoie de facts). */
export function trendFilterActive(base: TrendBase, sel: TrendFilterSel): boolean {
  return (
    sel.judet !== null ||
    sel.specii.size < base.dicts.specii.length ||
    sel.sortimente.size < base.dicts.sortimente.length
  );
}
