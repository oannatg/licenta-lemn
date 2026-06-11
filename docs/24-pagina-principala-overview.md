# 24 — Pagina principală (Overview): scrollytelling care întregește fluxul

> **Data**: 2026-06-10 (cap. tehnologic), 2026-06-11 (cap. geografic + cap.
> tendințe + optimizare performanță + fundal video).
> **Statut**: implementat în `frontend-v2` (ruta `/`).
> **Scop**: pagina de intrare pentru publicul larg (inclusiv persoane fizice,
> nespecializate). Povestește fluxul lemnului 2024 **întregind pe scroll** trei
> capitole, în continuare: (1) **Flux tehnologic** — diagrama Sankey; (2) **Flux
> geografic** — harta lumii (exporturi) → crossfade → harta României; (3)
> **Tendințe** — linia stocurilor din depozite se desenează lună cu lună. La
> finalul fiecărui capitol, un CTA către pagina interactivă dedicată. Overview =
> doar sneak-peek; filtrarea/explorarea rămân pe paginile din meniu.

## A. Decizia de direcție (de ce NU `13-scrollytelling-research.md`)

Scrollytelling-ul editorial din `12`/`13` (două coloane text+grafic sticky,
serif, progress bar, „prolog + 5 acte + epilog") a produs **frontend v1**, care
a fost **respins** — transmitea senzație de „articol / revistă / site generat de
AI", nu de produs (vezi și `15-frontend-pivot...`).

Overview v2 e un **scrollytelling cinematic minimalist**, după o specificație
proprie a utilizatorului, NU după ghidul din `13`. Concret:

- **fără progress bar**, ton sobru, cât mai puține elemente pe ecran;
- o **singură poveste verticală** care construiește graficul, nu o serie de
  grafice diferite;
- toate deciziile vin din specificația utilizatorului; nu adăugăm pattern-uri
  din research fără cerere explicită.

## B. Structura vizuală

**Shell global (identic pe toate paginile)** — `app/layout.tsx`:

- Fundal video cu pădurea, **faded**, fix (`-z-10`), același peste tot.
- Bară sus: logo (iconiță copac + „Balanța lemnului") stânga + meniu orizontal
  cu diacritice dreapta (*Overview · Flux Tehnologic · Flux Geografic · Tendințe
  și evoluții · Metodologie*), item activ din `usePathname()`.
- **Temă forțată dark** (`ThemeProvider forcedTheme="dark"`) — experiență
  imersivă peste fundal; `body` transparent ca fundalul să se vadă site-wide.

**Pagina principală** — `app/page.tsx` → `<OverviewStory>`:

1. **Hero**: un singur titlu centrat („Ce se întâmplă cu lemnul din pădurile
   României?") + **săgeată animată** (doar săgeata rămâne cât derulezi; fără
   text „Derulează").
2. **Scenă**: graficul **full-width la bază**, **direct pe fundal** (fără card în
   spate — doar un scrim-degrade jos pentru contrast); descriere sus (centrată,
   nu full-width); **legendă fix stânga-sus** (aliniată exact ca logoul: `2024 ·
   m³ · sursă SUMAL 2.0`); **card de insight pe dreapta** care urcă de jos; CTA final.

**Descriere vs. insight (rol separat).** Sus, centrat = **descrierea** (ce sunt
nodurile). Dreapta = **card de insight** (iconiță discretă de bec, 1–2 observații
scurte care *interpretează* ce vede userul, NU repetă descrierea). Conținutul
insight-urilor e ales din `23-insighturi-pagina-principala.md`, reformulat pentru
publicul larg (ex. Intrări → „≈92% din lemn vine din pădurile României"; Sortare →
„aproape 40% ajunge lemn de foc"; Depozit → „iese cu ~12% mai mult decât a intrat";
Ieșiri → „lemnul de valoare se exportă tocmai în Orientul Mijlociu"). Pattern-ul
(insight pe dreapta + bec) se aplică pe toată pagina Overview, inclusiv secțiunile
geografice. Config în `lib/overview/story.ts` (`StoryInsight[]` per etapă).

## C. Narațiunea pe 4 etape

Graficul e **exact** cel din Flux tehnologic, dar cu meta-nodul *Transformare &
sortare* deja expandat — reutilizăm `buildGraph(data, {transformare})` din
`lib/sankey/graph.ts` și aceiași parametri `d3-sankey` ca `FluxSankey.tsx`
(`nodeWidth 16`, `nodePadding 32`, `sankeyJustify`), deci arată **identic cu
referința**, doar mai lat (full-width). Fără `+`, fără drag, fără filtre: static
vizual, animat doar la întregire.

Secvența (config în `lib/overview/story.ts`, `STAGES`):

| # | Etapă | Noduri (apar pe rând) | Legături (se desenează pe rând) |
|---|---|---|---|
| 1 | **Intrări** | Lemn exploatat, Achiziții UE, Import din afara UE, Stoc inițial/nereconciliat | — |
| 2 | **Sortare platformă primară** | Sortare PP | cele 4 intrări → Sortare PP |
| 3 | **Procesare depozit** | Procesare depozit | Sortare PP → Procesare depozit |
| 4 | **Ieșiri** | Consum PF, Produse finite, Consum PJ, Consum tehnologic, Export non-UE, Vânzări UE, Pierderi | Depozit → fiecare ieșire + 2 legături directe (Lemn exploatat → Consum PF/PJ, care ocolesc procesarea) |

La final, un buton lângă graficul întregit → `/flux-tehnologic?expand=transformare`
(se deschide chiar în vederea expandată).

## D. Arhitectura tehnică: „pânză fixă, condusă de scroll"

Tot vizualul stă într-un strat `fixed` (`OverviewStory`), iar un **spacer
invizibil** înalt creează doar lungimea de scroll. Totul e o funcție de poziția
scroll-ului `S = scrollY / vh`. Motiv: control exact pe coregrafie (intro,
handoff, reversibilitate) **fără librării de animație** (nu e instalat
framer-motion/gsap) — doar React + CSS + `requestAnimationFrame`.

Performanță: pozițiile/opacitățile **continue** (titlu, săgeată, legendă,
carduri) se scriu **direct pe DOM** prin refs, fără re-render; doar starea
**discretă** (`committed`, seturile de noduri/legături dezvăluite, `done`) trece
prin React state.

Geometria scroll-ului (constante în unități de viewport, `useStoryEngine.ts`):

| Const | Val | Rol |
|---|---|---|
| `INTRO_END` | 1.0 | finalul zonei de intro (titlu→legendă) |
| `STAGE_LEN` | 1.5 | scroll per etapă (în viewport-uri) |
| `OVERLAP` | 0.28 | suprapunerea cardurilor la handoff |
| `U_COMMIT` | 0.62 | fracția din traseul cardului la care etapa se „angajează" (card sus, deasupra graficului) |
| `RESET_S` | 0.7 | sub acest `S`, graficul se golește instant |
| `cardEnter(k)` | `INTRO_END + k·(STAGE_LEN−OVERLAP)` | unde începe să urce cardul etapei `k` |
| `commitS(k)` | `cardEnter(k) + U_COMMIT·STAGE_LEN` | unde se angajează etapa `k` |
| `landS(k)` | `cardEnter(k) + (U_COMMIT+0.01)·STAGE_LEN` | ținta butoanelor „Înainte/Înapoi" (card sus) |

## E. Întregirea graficului — timeline reversibil, în ritm propriu

Întregirea e separată de scroll, intenționat. Evenimentele (apariție nod /
desenare legătură) sunt o **listă plată** pe etape; `builtCount` e animat spre
`target(committed)`:

- **Înainte**: nodurile apar (fade + ușoară urcare), apoi legăturile se
  **desenează** (`stroke-dashoffset`, „wipe" de la sursă spre destinație) — pe
  rând, în **ritmul lor**, decuplat de viteza scroll-ului. Dacă userul derulează
  ultra-rapid și angajează toate etapele deodată, timeline-ul **tot le joacă
  secvențial** (cerință explicită — legăturile nu se desenează instant doar
  fiindcă s-a dat scroll repede).
- **Înapoi**: aceleași evenimente, **invers** (mirror), puțin mai rapid (rewind).
  Aceleași tranziții CSS fac și animația de dispariție (opacitate 1→0, dash 0→1).

Cadențe (ms): `FWD_NODE=150`, `FWD_LINK=340`, `REV_NODE=90`, `REV_LINK=150`.

## F. Coregrafia (intrare / card / handoff)

- **Intro** (scroll în jos): titlul + săgeata se estompează → apare **legenda**
  stânga-sus → abia apoi urcă primul card. E ok un scroll „în gol" scurt cât
  titlul dispare, atâta timp cât săgeata rămâne vizibilă. Reversul respectă
  ordinea (nodurile+descrierea dispar → cardul → legenda → titlul) — pragurile
  pe `S` sunt distanțate ca să iasă natural.
- **Card**: **opac mereu** (niciodată transparent). Urcă de jos; la commit
  (`U_COMMIT`) apar descrierea (sus) + întregirea etapei; apoi cardul iese în
  sus și **dezvelește** descrierea. Userul înțelege că derulează ca să-l ridice.
- **Handoff**: cardul următor intră de jos exact când mai e foarte puțin din cel
  curent sus (`OVERLAP`), ca să nu ocupe spațiul prea mult timp.
- **Butoane „Înainte/Înapoi"**: derulează lin la `landS(k)` → cardul aterizează
  **sus, deasupra graficului** (fără suprapunere).
- **Paginile de tranziție (geo + trend) — două jumătăți curate, fără amestec**
  (fix 2026-06-11, două iterații): (1) elementele scenei vechi ies COMPLET
  (descriere + grafic + legendă, până la ~T+0.5) → un moment de ecran gol, doar
  degrade; (2) intră video-ul + titlul + săgeata (`T_TITLE_IN`/`T_ARROW_IN`),
  plateau, apoi aceeași ordine ca intro-ul hero: titlul iese → săgeata iese →
  legenda intră → scheletul vizualului (harta necolorată / axele) intră →
  cardul. Inițial titlul (și videoul) intrau PESTE elementele care încă ieșeau
  („prea multe elemente vizual" — respins). Ferestrele sunt offset-uri RELATIVE
  (la T = startul tranziției pentru intrări, la E = startul scenei pentru
  ieșiri), comune celor două tranziții; lungimea tranziției: 1.3 → 1.6 →
  **2.4** ecrane.
- **Commit-ul scenelor geo/trend = ACEEAȘI strategie ca la etapele tehnice**
  (fix 2026-06-11): inițial `U_COMMIT` geo/trend era 0.28 (descrierea +
  colorarea porneau cu cardul abia ridicat un sfert) — respins; acum 0.62, ca
  la tehnic: cardul ajunge SUS și abia atunci apar deodată descrierea +
  colorarea/desenarea. Tot atunci se face și **crossfade-ul lume → RO**, care
  rulează **în timp** (CSS ~600ms, pe un strat interior condus de scena geo),
  NU pe scroll: varianta scroll (fereastră ±0.2 centrată pe commit) lăsa harta
  lumii „faded" sub descrierea internă până împingeai cardul de tot în sus —
  respins. În timp = consistent cu descrierea (fade în timp) și colorarea
  (timeline în timp); wrapperele exterioare ale ambelor hărți rămân pe
  programul de scroll (intrarea în scenă / ieșirea spre trend).

## G. Comportamente de robustețe

- **Reset la titlu**: sub `RESET_S` graficul se golește instant. Dacă userul
  derulează rapid în sus până pe pagina cu titlul, întregirea inversă (ritm
  propriu) n-ar apuca să termine → graficul nu trebuie să rămână **peste titlu**.
  Reluarea în jos reconstruiește **de la 0**.
- **Pornire mereu de la titlu**: la (re)încărcarea paginii principale dezactivăm
  restaurarea de scroll a browserului (`history.scrollRestoration = "manual"` +
  `scrollTo(0,0)`), doar cât e montată (revenim la `"auto"` la ieșire, ca să nu
  afectăm celelalte pagini).
- **`prefers-reduced-motion`**: fără animații; nodurile/legăturile etapelor
  angajate apar instant. Fundalul nu redă video.
- **Apariția graficului (fix 2026-06-11)**: bug intermitent „textul apărea, dar
  graficul nu". Două cauze independente:
  (a) `StorySankey` se baza DOAR pe `ResizeObserver` pentru dimensiuni — uneori
  primul callback nu „ateriza" la montare (observe înainte de layout / dublu-mount
  StrictMode) → rămânea `0×0` → `layout = null` → SVG nerandat. Acum măsurăm sincron
  cu `getBoundingClientRect()` la montare, cu fallback pe rAF, nu doar pe RO.
  (b) Handler-ul de scroll avea un throttle pe un flag + un singur `rAF`; dacă acel
  cadru nu se declanșa (tab în fundal la încărcare), flag-ul rămânea „blocat" și
  `committed` nu se mai actualiza. Acum throttle „cancel + reschedule" rAF, fără
  stare care se poate bloca. Verificat pe 16 reload-uri consecutive (toate OK).

## H1. Capitolul geografic (flux extern → intern)

După CTA-ul tehnologic, o **pagină de tranziție** (hero-like: titlul „De unde vine
și unde ajunge lemnul?" + săgeată) introduce capitolul geografic, apoi, pe scroll:

- **Flux extern — harta lumii** (`StoryMap`, proiecție NaturalEarth): țările se
  colorează **pe rând** (mare → mic) după volumul de **export** al României
  (preset `out_total`). România = maro (referință).
- **Tranziție lume → RO**: simplu **crossfade** (harta lumii se estompează, apare
  harta României) — fără zoom (scos intenționat, nu arăta bine la scroll).
- **Flux intern — harta României** (proiecție Mercator): **exact presetul
  implicit al paginii dedicate** — județul cu cea mai mare activitate
  (**Suceava**, ales dinamic ca `topCounty`) e destinație (maro), celelalte se
  colorează pe rând după cât lemn trimit către el (fluxul `in_total`, fără
  filtre). Insight-urile cardului: Suceava = 12,9% din autorizatul național
  (verificat, docs/23 #4a) + sursa principală Neamț; păstrat și „≈77% rămâne în
  județ" (docs/23 §C.2). *Inițial era activitatea inter-județeană totală, fără
  focus; înlocuit (2026-06-11, cerință) ca Overview-ul să arate fix ce găsește
  userul după click pe CTA.*
- **CTA geografic** → `/flux-geografic`.

**Date** (`lib/overview/geo-story.ts`): **fără filtre** —
`externValues`/`internValues` cu `facts = null` (citesc direct din
`geo_base.json`), exact preset-ul paginii dedicate. `order` = cheile sortate desc
(ordinea colorării). Nu inventăm date noi; filtrele rămân pe pagina dedicată.

**Mecanica** (extensie a `useStoryEngine`): aceeași „pânză fixă", cu **3 vizualuri
suprapuse la bază** (Sankey / hartă lume / hartă RO), fiecare cu opacitate condusă
de scroll (cross-fade). **Colorarea hărților are timeline propriu** (rAF, ~45 ms
între regiuni — exact ca desenarea legăturilor la Sankey), declanșat de scenă și
**decuplat de scroll** (reversibil). `fill`-ul are o tranziție CSS scurtă, iar
colorarea se scrie imperativ pe DOM, nu prin state React — vezi §H2 (inițial era
`fill 550ms` + `setState` per pas, ceea ce făcea scroll-ul sacadat).
`StoryMap` memorează path-urile d3 (scumpe) o singură dată per dimensiune.

> **Perf** (fix 2026-06-11): am scos `backdrop-blur` de pe elementele care se
> mișcă/peste care derulezi (carduri, bară, CTA) — se recalcula la fiecare cadru,
> peste hărți = sacadări. Și colorarea pe timeline (nu pe scroll) elimină valul de
> `setState` per cadru de scroll. Fără zoom = fără re-rasterizare SVG la fiecare cadru.

**Paleta hărților** (`lib/geo/colors.ts`, `greenFill`): reașezată pentru **fundal
închis** — verde dim-dar-clar (valori mici) → verde aprins (valori mari), invers
față de rampa light→dark de tip BLR care, pe întuneric, făcea regiunile mici să
pară aproape albe. Se aplică **și** pe pagina dedicată `/flux-geografic`.

## H2. Optimizarea performanței colorării progresive (2026-06-11)

**Simptom**: după adăugarea capitolului geografic, scroll-ul pe Overview a
devenit sacadat — cel mai vizibil în timpul colorării hărților (lume + RO), mai
puțin dar perceptibil și la fluxul tehnologic, exact când cardul ajunge sus
(momentul de commit, când pornește timeline-ul de întregire).

**Diagnostic** — trei cauze care se compun:

1. **Geometria lumii era inutil de detaliată.** `world.topo.json` avea 240 de
   țări cu **80.617 puncte** (742 KB) — față de doar 5.114 puncte la harta RO.
   La 60svh pe toată lățimea, orice repaint al acestui SVG e scump; tot ce
   urmează plătește acest cost de bază.
2. **Re-render React per pas de timeline.** Colorarea avansa prin
   `setState(count)` la fiecare ~45 ms → re-render al întregului `OverviewStory`
   (Sankey + ambele hărți + carduri) de ~22 ori/secundă, câteva secunde la rând
   (90 țări + 42 județe). Memo-urile limitau recalculul, dar reconcilierea
   arborelui la frecvența asta, peste handler-ul de scroll, satura main
   thread-ul. Același mecanism, la 150–340 ms per eveniment, explica sacadarea
   de la commit-ul etapelor tehnologice.
3. **Tranziții CSS de `fill` lungi și suprapuse.** Fiecare regiune se aprindea
   cu `fill 550ms`; la cadența de 45 ms rulau permanent ~12 tranziții simultan.
   `fill` **nu e animabil pe compositor** (spre deosebire de
   `transform`/`opacity`) — fiecare cadru al fiecărei tranziții re-pictează
   stratul SVG → repaint continuu pe toată durata colorării.

**Ce am făcut** (variantele A+B+C din analiza; D = colorare instant rămâne
fallback dacă pe hardware slab tot se simte):

- **A — simplificarea topojson-ului lumii.** ⚠️ Prima încercare —
  `mapshaper -simplify visvalingam 12% keep-shapes` (80.617 → 11.076 puncte) —
  **respinsă după test vizual**: mapshaper a inversat orientarea inelelor
  (winding order) la Rusia (643) și Fiji (242), țările care traversează
  antimeridianul. d3-geo interpretează poligoanele **sferic**, deci un inel
  inversat înseamnă „tot globul minus țara" → Rusia se desena ca un blob gri
  peste toată harta, acoperind orice țară pictată după ea în SVG (inclusiv
  România cea maro, focus) — harta părea „incompletă". Diagnostic:
  `d3.geoArea(feature) > π` (mai mult de jumătate de sferă = inel inversat);
  originalul avea 0 astfel de poligoane, ieșirea mapshaper avea 2.
  Varianta finală: **`toposimplify -s 1e-5`** (pachetul `topojson-simplify`,
  ecosistemul d3) — operează direct pe arcele topologiei, fără conversie prin
  GeoJSON, deci winding-ul nu se poate schimba: 80.617 → **12.976 puncte**,
  742 KB → **174 KB**. Verificat: toate cele 240 de geometrii și id-urile ISO
  (inclusiv România 642), **zero poligoane cu winding invers**, zero path-uri
  goale, țările mici (Malta, Cipru, Liban, Israel, EAU — destinații de export)
  încă desenabile. La dimensiunea de randare nu se vede diferența. Afectează în
  bine și pagina dedicată `/flux-geografic` (același fișier). Originalul rămâne
  în istoria git.
- **B — întregirea progresivă a ieșit din React.** `StoryMap` și `StorySankey`
  expun acum un handle imperativ `setRevealed(count)` (prin `forwardRef`):
  timeline-urile rAF din `useStoryEngine` scriu stilurile (fill / opacity /
  stroke-dashoffset) **direct pe elementele SVG**, exact cum scrie deja
  handler-ul de scroll pozițiile cardurilor. React randează o singură dată
  scheletul static (path-uri cu fill-ul de bază, noduri ascunse) și mai vede
  doar starea discretă rară: `committed`/`geoScene` (textele) și
  `done`/`geoDone` (CTA-urile). Zero re-render-uri pe durata colorării.
  Detalii de mecanică:
  - timeline-ul plat al Sankey-ului (`STORY_EVENTS` + `STAGE_EVENT_END`) s-a
    mutat din motor în `lib/overview/story.ts`, ca și componenta să-l poată
    mapa pe elemente; ambele părți vorbesc într-un singur index `count`;
  - handle-ul ține intern `appliedRef` și aplică doar **diferența** (înainte /
    înapoi — rewind-ul reversibil funcționează neschimbat); apelurile fără
    schimbare sunt no-op;
  - robustețe: după un re-render care reconstruiește SVG-ul (topo-ul vine lazy,
    resize) un `useLayoutEffect` re-aplică idempotent starea deja întregită,
    iar `OverviewStory` cheamă `syncReveals()` la montarea târzie a hărților —
    altfel un reveal pornit înainte ca topo-ul să sosească s-ar pierde.
- **C — tranziția de `fill` scurtată: 550 → 180 ms.** Pașii vin la 45 ms;
  la 180 ms se suprapun doar ~4 tranziții, iar repaint-ul devine un eveniment
  scurt per regiune, nu un flux continuu. Vizual, „aprinderea" pe rând se
  păstrează — fiecare regiune doar se aprinde puțin mai ferm.

**Tradeoff-uri și variante respinse**: colorarea instant a hărții (propusă ca
acceptabilă) nu a fost necesară — narativa colorării pe rând se păstrează;
canvas în loc de SVG ar fi rezolvat și el, dar însemna rescrierea `StoryMap` și
pierderea tranzițiilor CSS (de reconsiderat doar dacă apar probleme pe ecrane
4K). `will-change: opacity` pe wrapperele vizualurilor (cross-fade-uri
compozitate) rămâne o rezervă ieftină dacă mai e nevoie.

**Verificare**: `next build` + typecheck trec; de confirmat fluiditatea pe
mașina reală (Chrome DevTools → Performance, cu CPU throttling 4×, în zonele de
colorare și la commit-ul etapelor).

## H3. Capitolul tendințe (2026-06-11)

Al treilea și ultimul capitol, în continuarea celui geografic, cu aceeași
coregrafie (pagină de tranziție → schelet → card → commit → desenare → CTA):

- **Pagina de tranziție** (hero-like): „Cum evoluează lemnul în timp?" + săgeată.
- **Scheletul graficului** apare întâi: doar axele — gridul, valorile pe Y,
  lunile pe X (`StoryTrend` randează scheletul de la început; linia stă la
  `stroke-dashoffset: 1`, invizibilă).
- **Cardul** urcă de jos; la commit (`TREND_U_COMMIT = U_COMMIT`, ca la toate
  scenele — cardul sus) apar
  descrierea sus + **desenarea liniei, lună cu lună** (timeline propriu rAF,
  ~450 ms/punct → ~5,5 s pentru 12 luni; rewind mai rapid; reversibil; la
  `prefers-reduced-motion` instant — exact mecanica din §E/§H1).
- **CTA tendințe** → `/flux-tendinte`.

**Date**: EXACT presetul implicit al paginii dedicate — „Stocuri depozite",
România, fără filtre (`trendDefaultSeries` în `lib/overview/trend-story.ts`
refolosește `trendSeries`/`FLUX_TREND` din `lib/trend/facts.ts`, citind din
`trend_base.json`). Nu inventăm serii noi.

**Desenarea liniei** (`StoryTrend`, handle imperativ ca în §H2): dashoffset-ul
e normalizat la **fracția de lungime reală** a poliliniei până la punctul
curent (segmentele NU au lungimi egale — cu `count/11` linia s-ar desena cu
viteze vizibil inegale). Tranziția CSS `stroke-dashoffset 460ms linear` +
dwell-ul de 450 ms fac desenarea să pară continuă, nu în salturi. Punctele
apar pe măsură ce linia le atinge; aria de sub linie (fill 7%) apare doar cu
linia completă. Fără hover/tooltip (sneak-peek; interactivitatea e pe pagina
dedicată). Matematica axelor (ticks, axă „zoom-ată" pentru stoc) e importată
din `LineChart` (exporturi noi: `MONTHS`, `compact`, `niceTicks`), nu
duplicată.

**Insight-urile cardului** (cifre verificate): „Stocul «respiră» sezonier" —
5,36M ian → vârf ≈6,07M mai → coboară spre toamnă (docs/23 §C.4, docs/22) +
„Datele au cusururi — le arătăm" — nov/dec exclud eroarea IALOMIȚA, lunile
1–10 coincid exact cu BLR (docs/22 §C; povestea „transparență ca experiență").

**Navigare**: „Înainte" de pe cardul intern (geo) duce la tranziția trend (nu
la CTA-ul geo); cardul trend e ULTIMUL — are doar „Înapoi" (→ scena internă),
fără „Înainte". Scroll-ul paginii se termină exact când cardul trend iese de
tot (`OVERVIEW_END = TREND_START + TREND_SCENE_LEN`, fără coadă): pe ecranul
final rămân graficul desenat + CTA-ul, și nu se mai poate derula mai jos.

## H. Fundalul video

Cerut: video cu pădurea, faded, pe tot site-ul. Fișierul brut
(`AdobeStock_…​.mov`) era **~1 GB** — inutilizabil ca atare pe web; până la
comprimare a rulat un **fallback**: degrade verde-pădure atmosferic + fade +
vignette, în `components/layout/VideoBackground.tsx`.

**Activat 2026-06-11**: `public/forest-bg.mp4` = varianta **720p** exportată din
Adobe Stock (5,7 MB, H.264, fără audio, loop 12,3 s). Am ales 720p, nu 1080p
(17 MB): videoul stă sub un fade întunecat de 55–80% + vignetă, deci diferența
de rezoluție e invizibilă, iar pagina nu cară de 3× mai mulți bytes (480p =
1,8 MB ar fi fost vizibil moale la upscale pe desktop). Degrade-ul rămâne
**dedesubt** ca fallback: se vede până se încarcă videoul, care apare apoi cu un
fade-in scurt (`onCanPlay` → opacity, 900 ms) — fără poster, nu e nevoie.
`prefers-reduced-motion` → videoul nu se redă deloc (rămâne degrade-ul static).
Decodarea H.264 e hardware/compozitată — nu atinge main thread-ul, deci nu
re-introduce problema de scroll din §H2.

## I. Fișiere

| Fișier | Rol |
|---|---|
| `lib/overview/story.ts` | config tehnologic: cele 4 etape (noduri/legături), **insight-uri** (`StoryInsight[]`), descrieri, CTA, titlu hero |
| `lib/overview/geo-story.ts` | config + date geografic: world (export) / RO (preset Suceava) fără filtre, scene, insight-uri, titlu tranziție, CTA |
| `lib/overview/trend-story.ts` | config + date tendințe: seria presetului implicit (stoc depozite), insight-uri, titlu tranziție, CTA |
| `components/overview/useStoryEngine.ts` | motorul: scroll → poziții/committed + cross-fade-uri + cele 3 timeline-uri reversibile (Sankey / hărți / linie) |
| `components/overview/OverviewStory.tsx` | pânza fixă: hero, 2 tranziții, descrieri, legendă, 4 vizualuri (Sankey + 2 hărți + linie), carduri, 3 CTA |
| `components/overview/StorySankey.tsx` | Sankey-ul dezvăluit progresiv (reutilizează `buildGraph` + `d3-sankey`) |
| `components/overview/StoryMap.tsx` | hartă choropleth dezvăluită progresiv (reutilizează proiecția d3-geo + `greenFill`) |
| `components/overview/StoryTrend.tsx` | line chart-ul desenat progresiv (reutilizează axele/formatul din `LineChart`) |
| `components/overview/StoryCard.tsx` | **card de insight** (dreapta): bec + 1–2 observații + navigare |
| `components/overview/Legend.tsx` | legenda minimală (etichete) |
| `lib/geo/colors.ts` | `greenFill` reașezat pentru fundal închis (afectează și pagina dedicată) |
| `components/layout/VideoBackground.tsx` | fundalul faded (fallback degrade acum; gata pentru video) |
| `components/layout/SiteHeader.tsx` | bara de sus (logo + meniu) |
| `app/page.tsx` | pasează `flux_sankey.json` + `geo_base.json` + `trend_base.json` către `OverviewStory` |
| `app/layout.tsx` | montează fundalul + bara, forțează dark, `body` transparent |
| `app/globals.css` | `body` transparent + keyframe `storyArrow` |
| `app/metodologie/page.tsx` | stub (ca meniul să nu dea 404) |

## J. Ce rămâne / pași următori

- ~~Comprimarea videoului de fundal și conectarea lui~~ — făcut 2026-06-11 (§H).
- Reglaje fine de timing (constantele din §D/§E + cele geo din `useStoryEngine`)
  după testare pe mai multe ecrane.
