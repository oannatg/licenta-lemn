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
      title: "Stocurile cresc și scad odată cu sezonul",
      body: "Volumul de lemn aflat în stoc nu rămâne constant. Depozitele se umplu treptat în prima parte a anului, apoi volumele încep să scadă spre toamnă.",
    },
    {
      title: "Transparența este parte din analiză",
      body: "Unele valori au necesitat corecții sau excluderi pentru a evita rezultate înșelătoare. Atunci când identificăm astfel de situații, le documentăm și le explicăm explicit în pagina de Metodologie.",
    },
  ],
  topHeading: "Stocurile din depozite, lună de lună",
  topNote:
    "Nu tot lemnul pleacă imediat mai departe. O parte rămâne temporar în depozite, iar acest grafic arată cum se modifică aceste stocuri pe parcursul anului.",
};

/** CTA-ul de la finalul capitolului (și al întregii pagini). */
export const TREND_CTA = {
  heading: "Ai văzut imaginea de ansamblu.",
  body: "Explorează evoluția oricărui flux în detaliu — filtrează pe județ, specie și sortiment.",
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
