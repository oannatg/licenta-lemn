/**
 * Datele pentru sneak-peek-ul geografic de pe Overview. FĂRĂ filtre (filtrele
 * rămân pe pagina dedicată) — folosim `externValues`/`internValues` cu
 * `facts = null`, deci se citește direct din `base` (preset implicit).
 *
 *  - Flux extern (harta lumii): EXPORTURILE României pe țări (out_total) — „unde
 *    ajunge" lemnul în lume (lumea se aprinde mai mult decât la import).
 *  - Flux intern (harta României): EXACT presetul implicit al paginii dedicate —
 *    județul cu cea mai mare activitate (Suceava) ca destinație (maro), restul
 *    colorate după cât lemn trimit către el (`in_total`). Inițial era
 *    activitatea totală per județ, fără focus; înlocuit ca Overview-ul să arate
 *    fix ce găsește userul când dă click pe CTA → /flux-geografic.
 *
 * `order` = cheile sortate desc după volum → ordinea de colorare progresivă.
 */
import { externValues, internValues, FLUX_EXTERN, FLUX_INTERN } from "@/lib/geo/facts";
import { ROMANIA_ISO } from "@/lib/geo/countries";
import type { StoryInsight } from "@/lib/overview/story";
import type { GeoBase, GeoFilterSel } from "@/lib/geo/types";

export const GEO_ROMANIA_ISO = ROMANIA_ISO;

/** Titlul paginii de tranziție (hero-like) care introduce fluxul geografic. */
export const GEO_TRANSITION_TITLE = "De unde vine și unde ajunge lemnul?";

export interface GeoScene {
  id: "extern" | "intern";
  kicker: string;
  insights: StoryInsight[];
  topHeading: string;
  topNote?: string;
}

export const GEO_SCENES: GeoScene[] = [
  {
    id: "extern",
    kicker: "Geografic · Extern",
    insights: [
      {
        title: "Drumul nu se oprește la graniță",
        body: "O parte din lemnul produs în România ajunge în zeci de țări, de la statele membre ale Uniunii Europene până la piețe din Asia și Orientul Mijlociu.",
      },
    ],
    topHeading: "Unde ajunge lemnul în lume",
    topNote:
      "Harta evidențiază țările către care România exportă lemn. Intensitatea culorii reflectă volumul exportat către fiecare destinație.",
  },
  {
    id: "intern",
    kicker: "Geografic · Intern",
    insights: [
      {
        title: "Majoritatea lemnului nu pleacă foarte departe",
        body: "Aproximativ trei sferturi din volumul exploatat rămâne în același județ. Harta evidențiază doar partea care circulă între județe.",
      },
      {
        // „are ca punct de plecare sau destinație", nu „trece prin": tranzitul
        // prin Suceava nu e demonstrabil din date — știm doar capetele fluxurilor
        title: "Suceava concentrează cea mai mare activitate",
        body: "Suceava este județul cu cel mai mare volum de lemn din sistem. O parte importantă a fluxurilor inter-județene are Suceava ca punct de plecare sau ca destinație.",
      },
    ],
    topHeading: "Cum se mișcă lemnul între județe",
    topNote:
      "Harta evidențiază fluxurile de lemn dintre județele României. În acest exemplu, Suceava este județul selectat, iar intensitatea culorii arată volumul transportat către această destinație.",
  },
];

/** CTA-ul de la finalul secțiunii geografice. */
export const GEO_CTA = {
  heading: "Ai văzut imaginea de ansamblu.",
  body: "Explorează fluxul în detaliu — filtrează pe județ, direcție, lună, specie.",
  button: "Explorează fluxul geografic",
  href: "/flux-geografic",
} as const;

export interface GeoMapData {
  /** cheie (ISO numeric pt. lume / cod județ pt. RO) → volum. */
  values: Map<string | number, number>;
  max: number;
  /** cheile în ordinea colorării (mare → mic). */
  order: (string | number)[];
}

function allSelected(base: GeoBase): GeoFilterSel {
  return {
    luni: new Set(base.dicts.luni),
    specii: new Set(base.dicts.specii.map((_, i) => i)),
    sortimente: new Set(base.dicts.sortimente.map((_, i) => i)),
  };
}

/** Harta lumii: exporturile României pe țări (preset out_total, fără filtre). */
export function worldExportData(base: GeoBase): GeoMapData {
  const flux = FLUX_EXTERN.find((f) => f.key === "out_total")!;
  const res = externValues(base, null, allSelected(base), flux, base.dicts.tari);
  const values = new Map<string | number, number>(res.byIso);
  const order = [...res.byIso.entries()].sort((a, b) => b[1] - a[1]).map(([iso]) => iso);
  return { values, max: res.maxIso, order };
}

/**
 * Harta României: presetul implicit al paginii dedicate — județul cu cea mai
 * mare activitate inter-județeană (Suceava, ca `topCounty` din FluxGeografic)
 * e focus/destinație (maro), celelalte se colorează după cât lemn trimit către
 * el (fluxul `in_total`, fără filtre).
 */
export function countyFocusData(base: GeoBase): GeoMapData & { focusCod: string } {
  // județul-top, identic cu topCounty() de pe pagina dedicată
  const tot = new Map<number, number>();
  for (const [, em, dest, v] of base.intern) {
    tot.set(em, (tot.get(em) ?? 0) + v);
    tot.set(dest, (tot.get(dest) ?? 0) + v);
  }
  let focusIdx = 0;
  let bestV = -1;
  for (const [i, v] of tot) {
    if (v > bestV) {
      bestV = v;
      focusIdx = i;
    }
  }

  const flux = FLUX_INTERN.find((f) => f.key === "in_total")!;
  const res = internValues(base, null, allSelected(base), focusIdx, flux);
  const values = new Map<string | number, number>();
  for (const [idx, v] of res.byCounty) values.set(base.dicts.judete[idx].cod, v);
  const order = [...values.entries()].sort((a, b) => b[1] - a[1]).map(([cod]) => cod);
  return { values, max: res.maxOther, order, focusCod: base.dicts.judete[focusIdx].cod };
}
