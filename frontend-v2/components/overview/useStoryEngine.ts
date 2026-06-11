"use client";

/**
 * Motorul scrollytelling-ului de pe pagina principală — model „pânză fixă".
 *
 * Tot vizualul (titlu, săgeată, legendă, descriere, grafic, carduri, CTA) stă
 * într-un strat `fixed` care acoperă viewport-ul; un spacer înalt creează doar
 * lungimea de scroll. TOTUL e o funcție de poziția scroll-ului `S = scrollY/vh`:
 *
 *  - Intro (S 0→~1): titlul + săgeata se estompează, apoi apare legenda
 *    (stânga-sus, rămâne fixă), apoi intră primul card de jos.
 *  - 4 etape: fiecare card urcă de jos până sus (mereu OPAC — dispare doar
 *    ieșind în sus); când e aproape de sus etapa se „angajează" (commit) →
 *    descrierea sus + întregirea graficului. Cardul următor intră de jos exact
 *    când cel curent aproape a ieșit (handoff, fără gol).
 *
 * Pozițiile/opacitățile continue se scriu DIRECT pe DOM (refs), fără re-render.
 * La fel și ÎNTREGIREA progresivă (Sankey + hărți): timeline-urile rAF apelează
 * handle-urile imperative `setRevealed(count)` ale vizualurilor, care scriu
 * stilurile pe elementele SVG — fără re-render React per pas (§H2, docs/24).
 * În React rămâne doar starea discretă, rară: committed / geoScene (schimbă
 * textele) și done / geoDone (arată CTA-urile).
 *
 * Întregirea (timeline) e REVERSIBILĂ și în ritm propriu: înainte construiește
 * (noduri apar, legături se desenează), înapoi desface (mirror), independent de
 * viteza scroll-ului. `prefers-reduced-motion` → instant.
 */
import * as React from "react";

import { STAGES, STAGE_EVENT_END, STORY_EVENTS } from "@/lib/overview/story";
import type { StorySankeyHandle } from "@/components/overview/StorySankey";
import type { StoryMapHandle } from "@/components/overview/StoryMap";
import type { StoryTrendHandle } from "@/components/overview/StoryTrend";

// --- geometria scroll-ului (S în unități de viewport) ---
const TITLE_FADE: [number, number] = [0.12, 0.5];
const ARROW_FADE: [number, number] = [0.6, 0.95];
const LEGEND_FADE: [number, number] = [0.82, 1.02];
const INTRO_END = 1.0;
const STAGE_LEN = 1.5; // scroll (în viewport-uri) per etapă
const OVERLAP = 0.28; // cât se suprapun cardurile la handoff
const STAGE_STEP = STAGE_LEN - OVERLAP;
const U_COMMIT = 0.62; // fracția din traseul cardului la care se angajează etapa (card sus, deasupra graficului)
const TAIL = 0.85;
// sub acest S (zona titlului) graficul e golit instant — dacă userul derulează
// rapid în sus, întregirea inversă nu apucă să termine, iar graficul nu trebuie
// să rămână peste titlu; reluarea în jos pornește de la 0.
const RESET_S = 0.7;
const CARD_OFF_BOTTOM = 110; // vh (sub fold)
const CARD_OFF_TOP = -42; // vh (peste fold)
const CARD_SPAN = CARD_OFF_BOTTOM - CARD_OFF_TOP;

const N = STAGES.length;
const cardEnter = (k: number) => INTRO_END + k * STAGE_STEP;
const commitS = (k: number) => cardEnter(k) + U_COMMIT * STAGE_LEN;
// la navigarea cu butoanele, aterizăm cardul la commit (sus, fără să atingă graficul)
const landS = (k: number) => cardEnter(k) + (U_COMMIT + 0.01) * STAGE_LEN;
const S_MAX = cardEnter(N - 1) + STAGE_LEN + TAIL; // sfârșitul părții tehnologice

// --- partea geografică (după fluxul tehnologic) ---
const GEO_TRANS_LEN = 2.4; // pagina de tranziție „De unde vine și unde ajunge…"

// Coregrafia paginilor de tranziție (geo + trend), în două jumătăți CURATE,
// fără amestec de elemente (cerință explicită):
//  1) elementele scenei vechi ies COMPLET (ferestrele lor de fade se termină la
//     ~T+0.5) → un moment de ecran gol, doar degrade;
//  2) intră video-ul + titlul + săgeata (T_TITLE_IN/T_ARROW_IN, relative la
//     începutul tranziției T), plateau, apoi aceeași ordine ca intro-ul hero:
//     titlul iese → săgeata iese → legenda intră → scheletul vizualului intră →
//     cardul (offset-urile *_OUT/*_IN de mai jos, relative la startul scenei
//     următoare E = T + TRANS_LEN). Ferestrele NU se suprapun.
const T_TITLE_IN = [0.55, 0.95] as const;
const T_ARROW_IN = [0.65, 0.95] as const;
const T_TITLE_OUT = [-1.0, -0.7] as const;
const T_ARROW_OUT = [-0.65, -0.4] as const;
const T_LEGEND_IN = [-0.45, -0.25] as const;
const T_VISUAL_IN = [-0.3, -0.05] as const;
const GEO_SCENE_LEN = 3.0; // per scenă geo (extern / intern)
const GEO_TAIL = 1.0;
// colorarea hărților: cadență proprie (ca desenarea legăturilor la Sankey)
const GEO_DWELL_FWD = 45; // ms între regiuni (înainte)
const GEO_DWELL_REV = 24; // ms (rewind)
// ACEEAȘI strategie ca la etapele tehnice: scena se angajează când cardul
// ajunge sus — abia atunci apar deodată descrierea + colorarea hărții
// (colorarea rulează oricum în ritm propriu, decuplată de scroll).
const GEO_U_COMMIT = U_COMMIT;
const TRANS_START = S_MAX;
const EXT_START = TRANS_START + GEO_TRANS_LEN;
const INT_START = EXT_START + GEO_SCENE_LEN;
const GEO_END = INT_START + GEO_SCENE_LEN;
const geoCardEnter = (k: number) => (k === 0 ? EXT_START : INT_START);
const geoCommitS = (k: number) => geoCardEnter(k) + GEO_U_COMMIT * GEO_SCENE_LEN;
const geoLandS = (k: number) => geoCardEnter(k) + (GEO_U_COMMIT + 0.04) * GEO_SCENE_LEN;

// --- partea de tendințe (al treilea și ultimul capitol, după geo) ---
const TREND_TRANS_LEN = 2.4; // pagina de tranziție „Cum evoluează lemnul în timp?"
const TREND_SCENE_LEN = 3.0;
const TREND_U_COMMIT = U_COMMIT; // ca la tehnic: commit când cardul ajunge sus
// desenarea liniei: cadență proprie, LENTĂ (un punct/lună odată) — ca la hărți
const TREND_DWELL_FWD = 450; // ms între puncte (înainte)
const TREND_DWELL_REV = 140; // ms (rewind)
const TREND_TRANS_START = GEO_END + GEO_TAIL; // geo își păstrează coada (CTA vizibil)
const TREND_START = TREND_TRANS_START + TREND_TRANS_LEN;
// tendințele = ULTIMUL pas: scroll-ul se termină exact când cardul iese de tot
// (fără coadă după) — rămân pe ecran graficul desenat + CTA-ul final.
const OVERVIEW_END = TREND_START + TREND_SCENE_LEN;
const trendCommitS = TREND_START + TREND_U_COMMIT * TREND_SCENE_LEN;
const trendLandS = TREND_START + (TREND_U_COMMIT + 0.04) * TREND_SCENE_LEN;

const SPACER_VH = Math.round((OVERVIEW_END + 1) * 100);

// --- timeline-ul de întregire (listă plată de evenimente, din story.ts) ---
const targetFor = (committed: number) => (committed < 0 ? 0 : STAGE_EVENT_END[committed]);
// cadența: înainte mai lent (se savurează), înapoi mai rapid (rewind)
const FWD_NODE = 150,
  FWD_LINK = 340,
  REV_NODE = 90,
  REV_LINK = 150;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lin = (a: number, b: number, s: number) => clamp((s - a) / (b - a), 0, 1);

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

export function useStoryEngine({
  worldLen,
  roLen,
  trendLen,
  sankeyRef,
  worldMapRef,
  roMapRef,
  trendRef,
}: {
  worldLen: number;
  roLen: number;
  trendLen: number;
  /** handle-urile imperative ale vizualurilor — primesc setRevealed(count). */
  sankeyRef: React.RefObject<StorySankeyHandle | null>;
  worldMapRef: React.RefObject<StoryMapHandle | null>;
  roMapRef: React.RefObject<StoryMapHandle | null>;
  trendRef: React.RefObject<StoryTrendHandle | null>;
}) {
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const arrowRef = React.useRef<HTMLButtonElement>(null);
  const legendRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useMemo(
    () => Array.from({ length: N }, () => React.createRef<HTMLDivElement>()),
    [],
  );
  // geo: titlu de tranziție + săgeată; wrappere de opacitate pt. cele 3 vizualuri
  // (Sankey / hartă lume / hartă RO); carduri pt. cele 2 scene geo.
  const transTitleRef = React.useRef<HTMLHeadingElement>(null);
  const transArrowRef = React.useRef<HTMLButtonElement>(null);
  const sankeyWrapRef = React.useRef<HTMLDivElement>(null);
  const worldWrapRef = React.useRef<HTMLDivElement>(null);
  const roWrapRef = React.useRef<HTMLDivElement>(null);
  const geoCardRefs = React.useMemo(
    () => Array.from({ length: 2 }, () => React.createRef<HTMLDivElement>()),
    [],
  );
  const techDescRef = React.useRef<HTMLDivElement>(null);
  const geoDescRef = React.useRef<HTMLDivElement>(null);

  // trend: titlu de tranziție + săgeată; wrapper vizual; card; descriere sus
  const trendTitleRef = React.useRef<HTMLHeadingElement>(null);
  const trendArrowRef = React.useRef<HTMLButtonElement>(null);
  const trendWrapRef = React.useRef<HTMLDivElement>(null);
  const trendCardRef = React.useRef<HTMLDivElement>(null);
  const trendDescRef = React.useRef<HTMLDivElement>(null);

  const [committed, setCommitted] = React.useState(-1);
  const [done, setDone] = React.useState(false);
  const doneRef = React.useRef(false);

  // geo state (scenă geo + done) — colorarea hărților nu mai trece prin React
  const [geoScene, setGeoScene] = React.useState(-1);
  const [geoDone, setGeoDone] = React.useState(false);
  const geoSceneRef = React.useRef(-1);
  const geoDoneRef = React.useRef(false);

  // trend state (scenă unică + done) — desenarea liniei nu trece prin React
  const [trendScene, setTrendScene] = React.useState(-1);
  const [trendDone, setTrendDone] = React.useState(false);
  const trendSceneRef = React.useRef(-1);
  const trendDoneRef = React.useRef(false);

  // slotul videoului de fundal (#bg-video-slot, în VideoBackground/layout) —
  // opacitatea lui = max(opacitățile titlurilor-hero), scrisă pe scroll.
  const videoSlotRef = React.useRef<HTMLElement | null>(null);

  const reducedMotion = useReducedMotion();
  const committedRef = React.useRef(committed);
  const reducedRef = React.useRef(reducedMotion);
  React.useEffect(() => {
    committedRef.current = committed;
  }, [committed]);
  React.useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  // La (re)încărcarea paginii principale pornim mereu de la titlu (de la 0),
  // nu de unde era scroll-ul. Dezactivăm restaurarea browserului cât e montată
  // (o readucem la „auto" la ieșire, ca să nu afectăm celelalte pagini).
  React.useEffect(() => {
    const hasSR = typeof history !== "undefined" && "scrollRestoration" in history;
    const prev = hasSR ? history.scrollRestoration : "auto";
    if (hasSR) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    return () => {
      if (hasSR) history.scrollRestoration = prev;
    };
  }, []);

  // ---------- SCROLL → poziții/opacități + committed ----------
  // Throttle prin „cancel + reschedule" rAF (NU un flag care poate rămâne blocat
  // pe „true" dacă rAF-ul nu se declanșează — ex. tab în fundal la încărcare /
  // dublu-mount). Fiecare scroll anulează cadrul anterior și-l reprogramează, deci
  // nu există stare blocată; la revenirea în prim-plan se procesează ultima poziție.
  React.useEffect(() => {
    let rafId = 0;
    const compute = () => {
      const vh = window.innerHeight || 1;
      const S = window.scrollY / vh;

      const heroTitleO = 1 - lin(TITLE_FADE[0], TITLE_FADE[1], S);
      if (titleRef.current) titleRef.current.style.opacity = String(heroTitleO);
      if (arrowRef.current) {
        const ao = 1 - lin(ARROW_FADE[0], ARROW_FADE[1], S);
        arrowRef.current.style.opacity = String(ao);
        arrowRef.current.style.pointerEvents = ao > 0.1 ? "auto" : "none";
      }
      // legendă: vizibilă în scenele cu grafic; dispare la titluri (hero + tranziții)
      const techLegend =
        lin(LEGEND_FADE[0], LEGEND_FADE[1], S) * (1 - lin(TRANS_START - 0.1, TRANS_START + 0.5, S));
      const geoLegend =
        lin(EXT_START + T_LEGEND_IN[0], EXT_START + T_LEGEND_IN[1], S) *
        (1 - lin(TREND_TRANS_START - 0.1, TREND_TRANS_START + 0.5, S));
      const trendLegend = lin(TREND_START + T_LEGEND_IN[0], TREND_START + T_LEGEND_IN[1], S);
      if (legendRef.current)
        legendRef.current.style.opacity = String(Math.max(techLegend, geoLegend, trendLegend));
      // descrierile de sus fad cu scena lor
      if (techDescRef.current)
        techDescRef.current.style.opacity = String(1 - lin(TRANS_START, TRANS_START + 0.5, S));
      if (geoDescRef.current)
        geoDescRef.current.style.opacity = String(
          lin(EXT_START + T_LEGEND_IN[0], EXT_START + T_LEGEND_IN[1], S) *
            (1 - lin(TREND_TRANS_START, TREND_TRANS_START + 0.5, S)),
        );
      if (trendDescRef.current)
        trendDescRef.current.style.opacity = String(
          lin(TREND_START + T_LEGEND_IN[0], TREND_START + T_LEGEND_IN[1], S),
        );

      let nextCommitted = -1;
      for (let k = 0; k < N; k++) {
        const u = (S - cardEnter(k)) / STAGE_LEN;
        const y = CARD_OFF_BOTTOM - CARD_SPAN * clamp(u, 0, 1);
        const card = cardRefs[k].current;
        if (card) card.style.transform = `translateY(${y.toFixed(2)}vh)`;
        if (S >= commitS(k)) nextCommitted = k;
      }
      if (nextCommitted !== committedRef.current) setCommitted(nextCommitted);

      // ---------- GEO ----------
      // cross-fade între cele 3 vizualuri de la bază (Sankey dispare repede ca să
      // rămână un moment curat doar cu titlul de tranziție)
      if (sankeyWrapRef.current)
        sankeyWrapRef.current.style.opacity = String(1 - lin(TRANS_START + 0.1, TRANS_START + 0.5, S));
      // wrapperele AMBELOR hărți urmează același program de scroll (intrare în
      // scena geo, ieșire spre tranziția trend); crossfade-ul lume ↔ RO se face
      // ÎN TIMP (CSS, ~600ms), pe un strat INTERIOR condus de scena geo — vezi
      // OverviewStory. Așa, la commit harta lumii dispare complet singură (nu
      // rămâne „faded" până împingi cardul de tot în sus), exact ca descrierea
      // (fade în timp) și colorarea (timeline în timp).
      const geoVisual =
        lin(EXT_START + T_VISUAL_IN[0], EXT_START + T_VISUAL_IN[1], S) *
        (1 - lin(TREND_TRANS_START + 0.1, TREND_TRANS_START + 0.5, S));
      if (worldWrapRef.current) worldWrapRef.current.style.opacity = String(geoVisual);
      if (roWrapRef.current) roWrapRef.current.style.opacity = String(geoVisual);
      if (trendWrapRef.current)
        trendWrapRef.current.style.opacity = String(
          lin(TREND_START + T_VISUAL_IN[0], TREND_START + T_VISUAL_IN[1], S),
        );

      // titlul paginii de tranziție geo + săgeata (titlul iese, apoi săgeata,
      // abia apoi intră legenda/vizualul — vezi T_*)
      const geoTitleO =
        lin(TRANS_START + T_TITLE_IN[0], TRANS_START + T_TITLE_IN[1], S) *
        (1 - lin(EXT_START + T_TITLE_OUT[0], EXT_START + T_TITLE_OUT[1], S));
      if (transTitleRef.current) transTitleRef.current.style.opacity = String(geoTitleO);
      if (transArrowRef.current) {
        const tao =
          lin(TRANS_START + T_ARROW_IN[0], TRANS_START + T_ARROW_IN[1], S) *
          (1 - lin(EXT_START + T_ARROW_OUT[0], EXT_START + T_ARROW_OUT[1], S));
        transArrowRef.current.style.opacity = String(tao);
        transArrowRef.current.style.pointerEvents = tao > 0.1 ? "auto" : "none";
      }

      // titlul paginii de tranziție trend + săgeata
      const trendTitleO =
        lin(TREND_TRANS_START + T_TITLE_IN[0], TREND_TRANS_START + T_TITLE_IN[1], S) *
        (1 - lin(TREND_START + T_TITLE_OUT[0], TREND_START + T_TITLE_OUT[1], S));
      if (trendTitleRef.current) trendTitleRef.current.style.opacity = String(trendTitleO);
      if (trendArrowRef.current) {
        const tao =
          lin(TREND_TRANS_START + T_ARROW_IN[0], TREND_TRANS_START + T_ARROW_IN[1], S) *
          (1 - lin(TREND_START + T_ARROW_OUT[0], TREND_START + T_ARROW_OUT[1], S));
        trendArrowRef.current.style.opacity = String(tao);
        trendArrowRef.current.style.pointerEvents = tao > 0.1 ? "auto" : "none";
      }

      // fundalul VIDEO (experiment): vizibil DOAR pe ecranele-titlu — opacitatea
      // urmează titlurile (hero + cele 2 tranziții); în scenele cu grafice și pe
      // celelalte pagini rămâne degrade-ul static (slot global, vezi VideoBackground)
      if (!videoSlotRef.current)
        videoSlotRef.current = document.getElementById("bg-video-slot");
      if (videoSlotRef.current)
        videoSlotRef.current.style.opacity = String(Math.max(heroTitleO, geoTitleO, trendTitleO));

      // cardurile geo (2) + scena geo angajată
      let nextGeo = -1;
      for (let k = 0; k < 2; k++) {
        const u = (S - geoCardEnter(k)) / GEO_SCENE_LEN;
        const y = CARD_OFF_BOTTOM - CARD_SPAN * clamp(u, 0, 1);
        const card = geoCardRefs[k].current;
        if (card) card.style.transform = `translateY(${y.toFixed(2)}vh)`;
        if (S >= geoCommitS(k)) nextGeo = k;
      }
      if (nextGeo !== geoSceneRef.current) {
        geoSceneRef.current = nextGeo;
        setGeoScene(nextGeo);
      }

      // ---------- TREND ----------
      // cardul (unic) + scena trend angajată; desenarea liniei = timeline propriu
      {
        const u = (S - TREND_START) / TREND_SCENE_LEN;
        const y = CARD_OFF_BOTTOM - CARD_SPAN * clamp(u, 0, 1);
        if (trendCardRef.current)
          trendCardRef.current.style.transform = `translateY(${y.toFixed(2)}vh)`;
        const nextTrend = S >= trendCommitS ? 0 : -1;
        if (nextTrend !== trendSceneRef.current) {
          trendSceneRef.current = nextTrend;
          setTrendScene(nextTrend);
        }
      }
      // colorarea hărților / desenarea liniei NU sunt legate de scroll — au
      // timeline-uri proprii (vezi mai jos), declanșate de schimbarea scenei.
    };
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      // slotul video e global (layout) — la părăsirea Overview-ului îl stingem,
      // altfel videoul ar rămâne vizibil pe celelalte pagini
      if (videoSlotRef.current) videoSlotRef.current.style.opacity = "0";
    };
  }, [cardRefs, geoCardRefs, worldLen, roLen]);

  // ---------- TIMELINE: întregire reversibilă, ritm propriu ----------
  const builtRef = React.useRef(0);
  const lastStepRef = React.useRef(0);
  const nextDwellRef = React.useRef(0);
  const rafRef = React.useRef<number | null>(null);
  const startRef = React.useRef<() => void>(() => {});

  const commitSets = React.useCallback(() => {
    sankeyRef.current?.setRevealed(builtRef.current);
    const d = committedRef.current === N - 1 && builtRef.current === STORY_EVENTS.length;
    if (d !== doneRef.current) {
      doneRef.current = d;
      setDone(d);
    }
  }, [sankeyRef]);

  React.useEffect(() => {
    function loop(now: number) {
      rafRef.current = null;

      // în zona titlului: golește instant (nu lăsa graficul peste titlu) și
      // oprește bucla; reluarea în jos reconstruiește de la 0. reset() = fără
      // tranziții CSS — altfel graficul s-ar „destrăma" vizibil peste titlu
      // (ex. salt instant sus prin click pe logo).
      const S = window.scrollY / (window.innerHeight || 1);
      if (S < RESET_S) {
        if (builtRef.current !== 0) {
          builtRef.current = 0;
          lastStepRef.current = 0;
          nextDwellRef.current = 0;
          sankeyRef.current?.reset();
          commitSets();
        }
        return;
      }

      const target = targetFor(committedRef.current);

      if (reducedRef.current) {
        if (builtRef.current !== target) {
          builtRef.current = target;
          commitSets();
        }
        return;
      }

      if (builtRef.current !== target && now - lastStepRef.current >= nextDwellRef.current) {
        if (target > builtRef.current) {
          const ev = STORY_EVENTS[builtRef.current];
          builtRef.current += 1;
          nextDwellRef.current = ev.type === "node" ? FWD_NODE : FWD_LINK;
        } else {
          builtRef.current -= 1;
          const ev = STORY_EVENTS[builtRef.current];
          nextDwellRef.current = ev.type === "node" ? REV_NODE : REV_LINK;
        }
        lastStepRef.current = now;
        commitSets();
      }

      if (builtRef.current !== target) rafRef.current = requestAnimationFrame(loop);
    }
    startRef.current = () => {
      if (rafRef.current == null) {
        lastStepRef.current = 0; // permite primul pas imediat
        rafRef.current = requestAnimationFrame(loop);
      }
    };
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null; // altfel rămâne un id „mort" non-null și startRef() nu mai pornește bucla (dublu-mount StrictMode)
    };
  }, [commitSets, sankeyRef]);

  React.useEffect(() => {
    startRef.current();
  }, [committed, reducedMotion]);

  // ---------- TIMELINE GEO: colorarea hărților, ritm propriu (NU pe scroll) ----------
  // țările (extern), apoi județele (intern) se aprind pe rând, la GEO_DWELL ms
  // distanță — ca desenarea legăturilor la Sankey; reversibil. Declanșat de scenă.
  const geoTotal = worldLen + roLen;
  const geoBuiltRef = React.useRef(0);
  const geoLastRef = React.useRef(0);
  const geoDwellRef = React.useRef(0);
  const geoRafRef = React.useRef<number | null>(null);
  const geoStartRef = React.useRef<() => void>(() => {});

  const commitGeoSets = React.useCallback(() => {
    const gb = geoBuiltRef.current;
    // imperativ, direct pe DOM-ul hărților (handle-ul ignoră apelurile fără schimbare)
    worldMapRef.current?.setRevealed(Math.min(gb, worldLen));
    roMapRef.current?.setRevealed(Math.max(0, gb - worldLen));
    const gd = geoSceneRef.current === 1 && gb >= geoTotal;
    if (gd !== geoDoneRef.current) {
      geoDoneRef.current = gd;
      setGeoDone(gd);
    }
  }, [worldLen, geoTotal, worldMapRef, roMapRef]);

  React.useEffect(() => {
    function loop(now: number) {
      geoRafRef.current = null;
      const gs = geoSceneRef.current;
      const target = gs < 0 ? 0 : gs === 0 ? worldLen : geoTotal;
      if (reducedRef.current) {
        if (geoBuiltRef.current !== target) {
          geoBuiltRef.current = target;
          commitGeoSets();
        }
        return;
      }
      if (geoBuiltRef.current !== target && now - geoLastRef.current >= geoDwellRef.current) {
        if (target > geoBuiltRef.current) {
          geoBuiltRef.current += 1;
          geoDwellRef.current = GEO_DWELL_FWD;
        } else {
          geoBuiltRef.current -= 1;
          geoDwellRef.current = GEO_DWELL_REV;
        }
        geoLastRef.current = now;
        commitGeoSets();
      }
      if (geoBuiltRef.current !== target) geoRafRef.current = requestAnimationFrame(loop);
    }
    geoStartRef.current = () => {
      if (geoRafRef.current == null) {
        geoLastRef.current = 0;
        geoRafRef.current = requestAnimationFrame(loop);
      }
    };
    return () => {
      if (geoRafRef.current != null) cancelAnimationFrame(geoRafRef.current);
      geoRafRef.current = null;
    };
  }, [commitGeoSets, worldLen, geoTotal]);

  React.useEffect(() => {
    geoStartRef.current();
  }, [geoScene, reducedMotion]);

  // ---------- TIMELINE TREND: desenarea liniei, ritm propriu (NU pe scroll) ----------
  // punctele (lunile) se desenează pe rând, lent, la TREND_DWELL ms; reversibil.
  const trendBuiltRef = React.useRef(0);
  const trendLastRef = React.useRef(0);
  const trendDwellRef = React.useRef(0);
  const trendRafRef = React.useRef<number | null>(null);
  const trendStartRef = React.useRef<() => void>(() => {});

  const commitTrendSets = React.useCallback(() => {
    trendRef.current?.setRevealed(trendBuiltRef.current);
    const td = trendSceneRef.current === 0 && trendBuiltRef.current >= trendLen;
    if (td !== trendDoneRef.current) {
      trendDoneRef.current = td;
      setTrendDone(td);
    }
  }, [trendLen, trendRef]);

  React.useEffect(() => {
    function loop(now: number) {
      trendRafRef.current = null;
      const target = trendSceneRef.current === 0 ? trendLen : 0;
      if (reducedRef.current) {
        if (trendBuiltRef.current !== target) {
          trendBuiltRef.current = target;
          commitTrendSets();
        }
        return;
      }
      if (trendBuiltRef.current !== target && now - trendLastRef.current >= trendDwellRef.current) {
        if (target > trendBuiltRef.current) {
          trendBuiltRef.current += 1;
          trendDwellRef.current = TREND_DWELL_FWD;
        } else {
          trendBuiltRef.current -= 1;
          trendDwellRef.current = TREND_DWELL_REV;
        }
        trendLastRef.current = now;
        commitTrendSets();
      }
      if (trendBuiltRef.current !== target) trendRafRef.current = requestAnimationFrame(loop);
    }
    trendStartRef.current = () => {
      if (trendRafRef.current == null) {
        trendLastRef.current = 0;
        trendRafRef.current = requestAnimationFrame(loop);
      }
    };
    return () => {
      if (trendRafRef.current != null) cancelAnimationFrame(trendRafRef.current);
      trendRafRef.current = null;
    };
  }, [commitTrendSets, trendLen]);

  React.useEffect(() => {
    trendStartRef.current();
  }, [trendScene, reducedMotion]);

  // Vizualurile se pot monta DUPĂ ce timeline-urile au avansat (topo-ul vine
  // lazy) — OverviewStory apelează asta la montare ca să împingă starea curentă
  // a întregirii în handle-uri (idempotent).
  const syncReveals = React.useCallback(() => {
    commitSets();
    commitGeoSets();
    commitTrendSets();
  }, [commitSets, commitGeoSets, commitTrendSets]);

  // ---------- helpers ----------
  const scrollToStage = React.useCallback((k: number) => {
    const vh = window.innerHeight || 1;
    let s: number;
    if (k < 0) s = 0;
    else if (k >= N) s = TRANS_START + 1.1; // de la ultima etapă tehnică → tranziție (titlu vizibil)
    else s = landS(k);
    window.scrollTo({ top: s * vh, behavior: "smooth" });
  }, []);

  const geoScrollToScene = React.useCallback((k: number) => {
    const vh = window.innerHeight || 1;
    let s: number;
    if (k < 0) s = TRANS_START + 1.1; // înapoi din extern → tranziție geo (titlu vizibil)
    else if (k >= 2) s = TREND_TRANS_START + 1.1; // „Înainte" din intern → tranziție trend
    else s = geoLandS(k);
    window.scrollTo({ top: s * vh, behavior: "smooth" });
  }, []);

  // săgeata tranziției trend → aterizează pe scena trend (cardul sus, la commit);
  // ultimul card nu are „Înainte" — povestea se termină aici.
  const trendScrollTo = React.useCallback(() => {
    const vh = window.innerHeight || 1;
    window.scrollTo({ top: trendLandS * vh, behavior: "smooth" });
  }, []);

  return {
    titleRef,
    arrowRef,
    legendRef,
    cardRefs,
    committed,
    done,
    reducedMotion,
    scrollToStage,
    spacerVh: SPACER_VH,
    syncReveals,
    // geo
    transTitleRef,
    transArrowRef,
    sankeyWrapRef,
    worldWrapRef,
    roWrapRef,
    geoCardRefs,
    techDescRef,
    geoDescRef,
    geoScene,
    geoDone,
    geoScrollToScene,
    // trend
    trendTitleRef,
    trendArrowRef,
    trendWrapRef,
    trendCardRef,
    trendDescRef,
    trendScene,
    trendDone,
    trendScrollTo,
  };
}
