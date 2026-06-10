/**
 * Tipuri pentru secțiunea „Flux geografic" (hărți choropleth intern + extern).
 * Două fișiere de date, ca la Flux tehnologic:
 *  - geo_base.json  — dicționare + agregate de bază (randare instant, fără filtru
 *                     lună/specie/sortiment); slicing pe județ-focus + flux se
 *                     face direct din astea.
 *  - geo_facts.json — defalcarea pe (lună, specie, sortiment), lazy-loaded;
 *                     folosit doar când filtrele NU sunt „toate".
 * Vezi docs/21-flux-geografic.md.
 */

/** Tipurile de flux intern (mișcare comercială între județe). Ordinea = index. */
export const INTERN_TYPES = ["pf", "pj", "transfer"] as const;
export type InternType = (typeof INTERN_TYPES)[number];

/** Eticheta tipului de flux intern, pe direcție (intrare = achiziție, ieșire = vânzare). */
export const INTERN_LABEL: Record<InternType, { in: string; out: string }> = {
  pf: { in: "Achiziții ale PF", out: "Vânzări către PF" },
  pj: { in: "Achiziții ale PJ", out: "Vânzări către PJ" },
  transfer: { in: "Transferuri", out: "Transferuri" },
};

export interface GeoCounty {
  /** cod de join cu geometria (fold), ex. „arges". */
  cod: string;
  /** nume afișat (forma SUMAL, MAJUSCULE), ex. „ARGEȘ". */
  nume: string;
}

export interface GeoCountry {
  nume: string;
  /** ISO 3166-1 numeric pentru join cu world-atlas; null = nemapat (nedesenat). */
  iso: number | null;
  /** true = stat membru UE-27. */
  ue: boolean;
}

export interface GeoDicts {
  judete: GeoCounty[];
  tari: GeoCountry[];
  specii: string[];
  sortimente: string[];
  luni: number[];
}

export interface GeoBase {
  meta: { generated_at: string; an: number; unit: string; note: string };
  dicts: GeoDicts;
  /** intern domestic inter-județ: [typeIdx, emitereIdx, destIdx, value]. */
  intern: number[][];
  /** boxe externe per județ: [judetIdx, ueFlag(1=UE,0=nonUE), value]. */
  internForeign: { import: number[][]; export: number[][] };
  /** extern național: [taraIdx, value]. */
  extern: { import: number[][]; export: number[][] };
}

export interface GeoFacts {
  generated_at: string;
  /** [typeIdx, emitereIdx, destIdx, luna, specieIdx, sortimentIdx, value]. */
  intern: number[][];
  /** [judetIdx, ueFlag, luna, specieIdx, sortimentIdx, value]. */
  internForeign: { import: number[][]; export: number[][] };
  /** [taraIdx, luna, specieIdx, sortimentIdx, value]. */
  extern: { import: number[][]; export: number[][] };
}

/** Selecție de filtre (index-seturi, ca la lib/sankey/facts). */
export interface GeoFilterSel {
  luni: Set<number>;
  specii: Set<number>;
  sortimente: Set<number>;
}
