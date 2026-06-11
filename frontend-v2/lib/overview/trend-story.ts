/**
 * Datele + textele pentru capitolul „Tendințe" de pe Overview (al treilea și
 * ultimul). FĂRĂ filtre — seria e EXACT presetul implicit al paginii dedicate
 * /flux-tendinte: „Stocuri depozite", România, toate speciile/sortimentele
 * (citită direct din `trend_base.json`, ca pe pagina dedicată înainte de orice
 * filtrare). Cifrele insight-urilor sunt cele verificate în docs/23 §C.4 și
 * docs/22 §C (eroarea IALOMIȚA).
 */
import { FLUX_TREND, trendSeries } from "@/lib/trend/facts";
import type { StoryInsight } from "@/lib/overview/story";
import type { TrendBase, TrendFilterSel } from "@/lib/trend/types";

/** Titlul paginii de tranziție (hero-like) care introduce capitolul. */
export const TREND_TRANSITION_TITLE = "Cum evoluează lemnul în timp?";

export interface TrendScene {
  id: string;
  kicker: string;
  insights: StoryInsight[];
  topHeading: string;
  topNote?: string;
}

export const TREND_SCENE: TrendScene = {
  id: "trend",
  kicker: "Tendințe · Stocuri",
  insights: [
    {
      title: "Stocul „respiră” sezonier",
      body: "Depozitele se umplu din ianuarie (5,4 mil. m³) spre vârful de primăvară-vară (≈6,1 mil. în mai), apoi coboară spre toamnă.",
    },
    {
      title: "Datele au cusururi — le arătăm",
      body: "Noiembrie și decembrie exclud o eroare din SUMAL (stocul național întreg, ștampilat pe Ialomița). Restul lunilor coincid exact cu balanța oficială.",
    },
  ],
  topHeading: "Stocurile din depozite, lună de lună",
  topNote:
    "Nivelul de stoc la finalul fiecărei luni (snapshot, nu flux) — presetul implicit al paginii dedicate.",
};

/** CTA-ul de la finalul capitolului (și al întregii pagini). */
export const TREND_CTA = {
  heading: "Aceasta e doar o serie.",
  body: "Explorează evoluția oricărui flux — stocuri, intrări, ieșiri, transformări — pe județ, specie și sortiment.",
  button: "Explorează tendințele",
  href: "/flux-tendinte",
} as const;

/** Seria presetului implicit: Stocuri depozite, România, fără filtre (12 luni). */
export function trendDefaultSeries(base: TrendBase): number[] {
  const flux = FLUX_TREND.find((f) => f.key === "stoc_depozit")!;
  const sel: TrendFilterSel = {
    judet: null,
    specii: new Set(base.dicts.specii.map((_, i) => i)),
    sortimente: new Set(base.dicts.sortimente.map((_, i) => i)),
  };
  return trendSeries(base, null, sel, flux);
}
