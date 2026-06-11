/**
 * Configurația scrollytelling-ului de pe pagina principală (Overview).
 *
 * Povestea „întregește" diagrama Sankey din Flux tehnologic, cu meta-nodul
 * „Transformare & sortare" deja expandat (Sortare platformă primară →
 * Procesare depozit). Graficul e construit pe etape, pe măsură ce userul
 * derulează — vezi components/overview/OverviewStory.tsx.
 *
 * Ordinea nodurilor/legăturilor din fiecare etapă = ordinea în care apar
 * (animat). Timing-ul concret (stagger, viteza de desenare) e în hook-ul
 * useStoryEngine — aici ținem doar SECVENȚA + textul narativ.
 */

/** Nodul care se expandează în serie (la fel ca în Flux tehnologic). */
export const EXPANDED_NODES = ["transformare"] as const;

/** id-uri ale sub-nodurilor rezultate din expand (vezi data/flux_sankey.json). */
const PP = "transformare__pp"; // Sortare platformă primară
const DEPOZIT = "transformare__depozit"; // Procesare depozit

/** Cheia unei legături în grafic. */
export const linkKey = (source: string, target: string) => `${source}|${target}`;

/** Un insight de pe card: interpretează ce vede userul, nu repetă descrierea. */
export interface StoryInsight {
  /** Concluzia „aha", scurtă. */
  title: string;
  /** O singură frază de explicație, pe înțelesul oricui. */
  body: string;
}

export interface StoryStageDef {
  id: string;
  /** Etichetă mică („Etapa 1 · Intrări"). */
  kicker: string;
  /** Insight-uri pe card (1–2). Interpretează ce se vede; NU repetă descrierea. */
  insights: StoryInsight[];
  /** Titlul descrierii de sus (centrată, nu full-width). */
  topHeading: string;
  /** Descrieri scurte per nod, afișate sus când etapa e activă. */
  topItems?: { label: string; text: string }[];
  /** Notă suplimentară sub descriere (opțional). */
  topNote?: string;
  /** Nodurile care apar în această etapă, în ordine. */
  nodes: string[];
  /** Legăturile care se desenează în această etapă, în ordine. */
  links: string[];
}

export const STAGES: StoryStageDef[] = [
  {
    id: "intrari",
    kicker: "Etapa 1 · Intrări",
    insights: [
      {
        title: "Aproape tot e din pădurile noastre",
        body: "≈92% din lemn vine din pădurile României. Importăm foarte puțin — doar ~7%.",
      },
    ],
    topHeading: "Intrările în sistem",
    topItems: [
      {
        label: "Lemn exploatat",
        text: "volumul expediat din autorizațiile de tăiere — proxy pentru lemnul recoltat (≈18,0 mil. m³).",
      },
      { label: "Achiziții UE", text: "lemn adus din state ale Uniunii Europene (≈0,70 mil. m³)." },
      {
        label: "Import din afara UE",
        text: "restul importurilor, din afara Uniunii Europene (≈0,74 mil. m³).",
      },
      {
        label: "Stoc inițial / nereconciliat",
        text: "diferența de balanță, afișată separat în loc să fie netezită (≈0,11 mil. m³).",
      },
    ],
    nodes: ["exploatat", "import_ue", "import_non_ue", "rezidual"],
    links: [],
  },
  {
    id: "sortare",
    kicker: "Etapa 2 · Sortare",
    insights: [
      {
        title: "Aproape 40% ajunge lemn de foc",
        body: "La sortare, lemnul se desparte în lemn de lucru și lemn de foc — aproape 40% din tot lemnul tăiat ajunge lemn de foc, pentru încălzit.",
      },
    ],
    topHeading: "Sortare la platforma primară",
    topNote:
      "Toate intrările — lemn exploatat, importuri și stoc — se adună aici pentru sortare. Lățimea fiecărei benzi = volumul, în m³.",
    nodes: [PP],
    links: [
      linkKey("exploatat", PP),
      linkKey("import_ue", PP),
      linkKey("import_non_ue", PP),
      linkKey("rezidual", PP),
    ],
  },
  {
    id: "depozit",
    kicker: "Etapa 3 · Procesare",
    insights: [
      {
        title: "Iese mai mult decât a intrat",
        body: "Același lemn e prelucrat în mai multe treceri (debitat, tocat), așa că la final pare cu ~12% mai mult decât a intrat.",
      },
    ],
    topHeading: "Procesare la depozit",
    topNote:
      "≈20,8 mil. m³ throughput cumulat — peste intrarea netă, fiindcă același lemn e procesat în mai multe treceri (sortare, debitare, tocare).",
    nodes: [DEPOZIT],
    links: [linkKey(PP, DEPOZIT)],
  },
  {
    id: "iesiri",
    kicker: "Etapa 4 · Ieșiri",
    insights: [
      {
        title: "Lemn românesc tocmai în deșert",
        body: "Lemnul de valoare (stejar, fag) se exportă până în Orientul Mijlociu — Emirate, Arabia Saudită, Liban.",
      },
    ],
    topHeading: "Ieșirile din sistem",
    topItems: [
      {
        label: "Consum persoane fizice",
        text: "cea mai mare ieșire — lemn de foc și material pentru gospodării (≈7,8 mil. m³).",
      },
      { label: "Produse finite", text: "cherestea, tocătură, furnir, rumeguș ș.a. (≈6,0 mil. m³)." },
      { label: "Consum persoane juridice", text: "vânzări către firme (≈2,2 mil. m³)." },
      { label: "Consum tehnologic", text: "consumul propriu, intern al firmelor (≈1,7 mil. m³)." },
      { label: "Export", text: "în afara UE (≈1,3 mil. m³) și în UE (≈0,48 mil. m³)." },
      { label: "Pierderi", text: "lemn ieșit din sistem fără valorificare (≈0,06 mil. m³)." },
    ],
    topNote: "Liniile care ocolesc procesarea = lemn vândut direct din exploatare, fără depozit.",
    nodes: [
      "consum_pf",
      "produse_finite",
      "consum_pj",
      "consum_tehnologic",
      "export_non_ue",
      "export_ue",
      "pierderi",
    ],
    links: [
      linkKey(DEPOZIT, "consum_pf"),
      linkKey(DEPOZIT, "produse_finite"),
      linkKey(DEPOZIT, "consum_pj"),
      linkKey(DEPOZIT, "consum_tehnologic"),
      linkKey(DEPOZIT, "export_non_ue"),
      linkKey(DEPOZIT, "export_ue"),
      linkKey(DEPOZIT, "pierderi"),
      linkKey("exploatat", "consum_pf"),
      linkKey("exploatat", "consum_pj"),
    ],
  },
];

/**
 * Timeline-ul plat al întregirii: toate evenimentele (nod apare / legătură se
 * desenează) în ordinea din STAGES. Motorul (useStoryEngine) avansează un
 * simplu index în această listă, iar StorySankey aplică imperativ stilurile —
 * fără re-render React per pas (vezi §H2 din docs/24).
 */
export type StoryEvent = { type: "node" | "link"; id: string };
export const STORY_EVENTS: StoryEvent[] = [];
/** Indexul (exclusiv) în STORY_EVENTS până la care e întregită fiecare etapă. */
export const STAGE_EVENT_END: number[] = [];
for (const s of STAGES) {
  for (const id of s.nodes) STORY_EVENTS.push({ type: "node", id });
  for (const id of s.links) STORY_EVENTS.push({ type: "link", id });
  STAGE_EVENT_END.push(STORY_EVENTS.length);
}

/** Textul pentru apelul la acțiune de la finalul poveștii. */
export const STORY_CTA = {
  heading: "Asta e imaginea de ansamblu.",
  body: "Explorează fluxul în detaliu — filtrează pe lună, specie și județ, desfă fiecare etapă.",
  button: "Explorează fluxul tehnologic",
  href: "/flux-tehnologic?expand=transformare",
} as const;

/** Titlul mare de pe prima pagină (hero). */
export const HERO_TITLE = "Ce se întâmplă cu lemnul din pădurile României?";
