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
        title: "Aproape tot lemnul din sistem provine din România",
        body: "≈92% din volum provine din exploatări interne. Importurile și achizițiile din UE au un rol mult mai redus.",
      },
    ],
    topHeading: "Intrările în sistem",
    topNote:
      "Lemnul care circulă prin sistem provine în principal din exploatările forestiere realizate în România. La acestea se adaugă volume mai mici provenite din achiziții și importuri externe, precum și diferențe de balanță afișate separat pentru transparență.",
    nodes: ["exploatat", "import_ue", "import_non_ue", "rezidual"],
    links: [],
  },
  {
    id: "sortare",
    kicker: "Etapa 2 · Sortare",
    insights: [
      {
        title: "Aproape 40% ajunge lemn de foc",
        body: "O parte importantă a lemnului este clasificată încă din primele etape ca lemn de foc. Aproape 40% din volumul exploatat urmează acest traseu și este utilizat în principal pentru încălzire.",
      },
    ],
    topHeading: "Sortare la platforma primară",
    // notă: formularea evită afirmația „lemnul ajunge într-o platformă primară"
    // (intrarea fizică în PP nu e demonstrabilă din date — docs/19) și mutarea
    // vânzărilor directe în aval de PP (benzile directe pleacă din exploatare).
    topNote:
      "Înainte de procesare, lemnul care intră în acest circuit trece prin etapa de sortare, raportată în platformele primare. De aici, drumul continuă către depozite; lemnul vândut direct din exploatare ocolește această etapă.",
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
        title: "Același lemn apare de mai multe ori",
        body: "La prima vedere, volumul procesat pare mai mare decât volumul care a intrat în sistem. În realitate, este același lemn urmărit în mai multe etape de prelucrare.",
      },
    ],
    topHeading: "Procesare la depozit",
    topNote:
      "Dacă platforma primară organizează lemnul, depozitul este locul unde acesta începe să fie transformat. De aici pornesc majoritatea traseelor care duc către produse finite, consum sau export.",
    nodes: [DEPOZIT],
    links: [linkKey(PP, DEPOZIT)],
  },
  {
    id: "iesiri",
    kicker: "Etapa 4 · Ieșiri",
    insights: [
      {
        title: "De la pădurile României la piețe din întreaga lume",
        body: "O parte din lemnul produs în România este exportată în întreaga lume, inclusiv către piețe din Orientul Mijlociu precum Emiratele Arabe Unite, Arabia Saudită sau Liban.",
      },
    ],
    topHeading: "Ieșirile din sistem",
    topNote:
      "La finalul fluxului, lemnul ajunge la utilizatorii săi finali sau este integrat în alte procese economice. Destinațiile diferă, de la consumul gospodăriilor până la export și utilizări industriale. Liniile care ocolesc procesarea reprezintă lemnul vândut direct din exploatare, fără a trece prin depozit.",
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
  heading: "Ai văzut imaginea de ansamblu.",
  body: "Explorează fluxul în detaliu — filtrează pe lună, specie și județ.",
  button: "Explorează fluxul tehnologic",
  href: "/flux-tehnologic?expand=transformare",
} as const;

/** Titlul mare de pe prima pagină (hero). */
export const HERO_TITLE = "Ce se întâmplă cu lemnul din pădurile României?";
