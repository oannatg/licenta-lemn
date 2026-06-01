# 14 — Frontend status (living)

> ⚠️ **PIVOT NOTICE (2026-06-01)** — direcția frontend a fost reașezată:
> de la scrollytelling editorial ca identitate principală → spre **platformă
> de analiză** cu 6 secțiuni top-level, în care scrollytelling-ul rămâne
> doar ca Overview. Pașii 1–7 din acest doc reflectă **starea istorică**
> (pre-pivot). Sunt păstrate ca discovery trail (cf.
> [`10-reconciliation-audit.md`](10-reconciliation-audit.md) §C):
> arhitectura tehnică, componentele de chart, sticky pattern, dark mode,
> font Inter — TOATE sunt valide și reutilizate. Ce se schimbă: limbajul
> teatral, navigația, layout-ul, densitatea. Vezi
> [`15-frontend-pivot-2026-06-01.md`](15-frontend-pivot-2026-06-01.md)
> pentru decizia completă.

> **Doc viu**. Reflectă starea curentă a `frontend/` la **2026-05-28**.
> Se actualizează la fiecare iterație importantă. Pentru deciziile care
> definesc direcția, vezi `12-frontend-architecture-proposal.md` și
> `13-scrollytelling-research.md`.

## Pas 9 — UI polish v2: brand color, ChatGPT dark, sticky structural (2026-06-01)

User feedback iterativ: TreeIcon avea stroke vizual mai gros, dark mode încă
părea maro, accentul portocaliu rămăsese în text (procente, volume), sticky
chart cu spațiu mort, hero cu label inutil.

**Schimbat**:

🎨 **Tokens reorganizați în globals.css cu comentarii cheie**:
- Adăugat `--brand` (verdele copacului-logo) — separat de `--accent`.
  Comentariu prominent în CSS arată exact unde se ajustează nuanța.
- Adăugat `--rail-bg` (sidebar bg) — în dark mode = `#171717`, mai întunecat
  decât body `#212121` (stil ChatGPT two-tone).
- Dark mode rescris la valori ChatGPT-validated:
  bg `#212121`, surface `#2a2a2a`, rule `#2e2e2e`, fg `#ececec`,
  muted `#8d8d8d`, accent+brand `#10b981` (emerald-500, fără tente yellow).

🖼 **Icons uniformizate**:
- Default size = 18, stroke = 1.5 pentru toate trei (Tree, Sun, Moon).
- TreeIcon: `className="text-brand"` → preia automat `--brand` (verde).

📑 **LeftRail**:
- Theme toggle reinstaurate textele „Mod luminos / Mod întunecat" lângă
  iconițe — clarificate intenția pentru utilizator.
- Bg: `bg-rail-bg` (în dark = mai întunecat decât body, stil ChatGPT).

📐 **Overview — hero curat**:
- Dropped label „Overview · 2024" deasupra titlului. Pagina începe direct
  cu hero-ul.
- Footer mai mic (`py-5`, fără `mt-10`).

🚫 **Eliminat `text-accent` din narațiune**:
- Toate cifrele evidențiate (18,5 mil. m³, 96,9%, 112%, 28,4%, 40%, etc.)
  acum folosesc `<strong className="font-semibold">` — culoare normală +
  bold. NU mai apare portocaliu/verde în text.

🔧 **Sticky chart restructurat** (per cauza structurală):
- Era: `sticky top-4 items-start py-4 h-[calc(100vh-3rem)] max-h-[680px]`
  → chart blocat sus, mult gol vizibil dedesubt.
- Acum: `sticky top-0 h-screen items-center py-6` cu inner card
  `h-full max-h-[760px]` → card centrat vertical în viewport. Pe ecrane
  înalte, spațiul rămas e împărțit egal sus și jos (mai estetic).
- ScrollSection: `min-h-[60vh] py-10 first:pt-8 last:pb-4` —
  `last:pb-4` rezolvă spațiul gol la sfârșitul Overview-ului.

**Verificat**:
- ✅ `npm run build` (după `rm -rf .next`) — CSS-ul compilat conține
  `:root[data-theme=dark]` cu valorile noi (bg #212121, accent #10b981).
- ✅ 7 rute prerendered static.

**Tip pt user** (dacă vede încă maro în dark mode): cache browser. Hard
refresh după restart dev server (Cmd+Shift+R).

## Pas 8 — UI polish: paletă neutră + emerald + iconițe + densitate (2026-06-01)

User feedback: aplicația arăta încă editorial-revistă în dark mode (tonuri
maro), accent portocaliu nepotrivit, sidebar prea verbal, prea mult spațiu
gol. Direcție către „produs software modern", nu „publicație editorială".

**Schimbat**:

🎨 **Paleta de culori — refăcută complet**:
- Light: `neutral-*` (NU stone) — fără tentă caldă.
  bg `#ffffff`, fg `neutral-900`, surface `neutral-50`, rule `neutral-200`.
- Dark: aproape ChatGPT — `bg #1a1a1a`, fg `#ededed`, NU mai e maro.
- **Accent emerald** (verde discret): light = `emerald-700 #047857`,
  dark = `emerald-400 #34d399`. Înlocuiește amber.
- Nou token `--hover` pentru stare hover sidebar (între transparent și rule).

🖼 **Iconițe SVG inline** (`components/icons.tsx`):
- `TreeIcon` — copac minimalist (logo).
- `MoonIcon` / `SunIcon` — stil Lucide, stroke 1.6, currentColor.
- Toate gri (preiau culoarea de la parent), consistente vizual. NU galben.

📑 **LeftRail simplificat**:
- Brand: copac SVG + „Balanța lemnului". Drop subtitle „Date SUMAL 2024".
- Nav: doar nume de pagini (drop hint-uri sub).
- Active state: `bg-rule` (gri închis) + `text-foreground`. NU accent.
- Hover: `bg-hover` (gri foarte subtil) + transition la `text-foreground`.
- Theme toggle: SVG icon centrat, gri, fără text label.

📐 **Overview — hero centrat + densitate**:
- Hero header centrat orizontal deasupra grilei scrollytelling (introducere
  pentru Overview).
- Drop secțiunea „intro" — rolul ei = hero static. Scrollytelling-ul
  pornește direct cu „balanta".
- Density tweaks:
  - `ScrollSection`: `min-h-[50vh]` (era 80vh), `py-12` (era py-24).
  - `StickyChart`: `h-[calc(100vh-3rem)] max-h-[680px]` (era h-[88vh]) —
    chart-urile nu mai sunt artificial înalte.
  - Text size scade subtil: body `text-[15px]` (era text-lg).
  - Grid mai larg pentru chart: `1fr/1.5fr` (era 1fr/1.4fr).

**Verificat**: `npm run build` OK, 7 rute prerendered static.

**Ce NU am atins**:
- Componentele chart (BalantaChart, JudetMap etc.) — folosesc deja
  `var(--accent)`, vor prelua noul emerald automat. Padding intern lăsat
  cum era; vom revedea după ce user-ul vede noua densitate.
- PrologCard rămâne în StickyChart layers, dar nu se afișează (initial
  activeId = "balanta", iar hero-ul preia rolul).

## Pas 7 — Switch font la Inter + un singur font global (2026-06-01)

User feedback: Lora arăta „de ziar/revistă". Vrea ceva mai simplu.

**Schimbat**:
- **Inter** ca singur font global (înainte: Lora pt narațiune + Inter pt date).
- Variabila CSS unică `--font-app` (înainte: `--font-inter` + `--font-lora`).
- `font-sans` și `font-serif` apointează amândouă la `var(--font-app)` —
  clasele rămân funcționale (alias) pentru flexibilitate viitoare.
- `body` cu fallback stack: `var(--font-app), -apple-system, ..., sans-serif`.

**🔧 UNDE se modifică fontul pe viitor**:
- Fișier: **`frontend/app/layout.tsx`** (linia ~10)
- Block comment mare la început explică pas-cu-pas:
  - cum se înlocuiește cu alt Google Font (Roboto, Manrope, IBM Plex etc.)
  - cum se folosește **system stack** fără network
  - ce NU trebuie schimbat (`variable: "--font-app"`)

## Pas 6 — PrologCard (visual prolog) (2026-05-28, sesiunea 6)

Completare: prologul nu avea layer dedicat în StickyChart, cădea pe
placeholder. Adăugat **`PrologCard`**:
- Număr-erou: `18,5` `mil. m³` în Lora 5.5rem, foarte tipografic.
- Detaliu sub: caption explicativ + 3 stats compacte (județe, fișiere, tabele).
- Table of contents: **5 acte** cu numerotare, titlu scurt, notă în italic.
- Closing: invitație la derulare („Graficul se schimbă pe măsură ce treci de
  fiecare secțiune").
- Ton: editorial-analitic, sobru, NU dramatic. Setează miza fără hype.

StickyChart are acum **7 layer-e**: prolog + balanta + judete + recirculare
+ natura + commert + epilog. Placeholder-ul nu mai se mai afișează în
parcurs normal.

## Pas 5 — Acte 4, 5 și Epilog (experiență end-to-end) (2026-05-28, sesiunea 5)

Toate actele și epilog-ul au acum vizualuri reale. Following user feedback:
- ton mai calm/analitic, mai puțin „investigație editorială";
- direcție spre **platformă modernă de analiză** (subtil, integrat, evolvabil
  spre exploration/dashboard).

**Actul 4 — NaturaProdusChart**:
- Două panouri: bare orizontale pentru NATURA PRODUS (top 6 + „Alte"),
  cu „Produse accidentale" evidențiate în accent. Sub: strip sezonalitate
  (12 mini-bare) pentru accidentale.
- Pure Tailwind + divs. Date din `v_natura_produs` + `v_autorizat_lunar`.
- Text refinat — tonul „interpretare", nu „investigare de erori":
  - accidentalele = stare reală a pădurilor, sezonalitate justificată
  - 3 fișiere expediere = proiecții diferite ale acelorași tranzacții
  - gap 3,1% = parte din interpretare, nu obstacol

**Actul 5 — CommertChart**:
- Două panouri: top 6 țări export + top 6 țări import (bare orizontale
  cu volum + %). Footer cu 2 KPIs: FSC 32,5% + concentrare 50%/2 firme.
- Date din `v_export_tara` + `v_import_tara`.
- Tonal: rezumă, nu dramatizează.

**Epilog — EpilogCard**:
- NU un chart — un panou „carte de sfârșit" cu cifrele cheie ale poveștii
  (5 numere: autorizat, coverage, județe, tabele, insighturi) și 4
  deschideri rămase (open threads).
- Sobru, tipografic. Sumarul experienței.

**Subtitul Actului 4** schimbat din `text-accent` în `text-subtle` —
consistent cu restul (înainte era „evidențiat" ca să marcheze cheia
narativă; acum tonul e nivelat).

**StickyChart** are acum 6 layer-e: balanta (1) + judete (2) + recirculare
(3) + natura (4) + commert (5) + epilog. Cross-fade între toate.

**Verificări**:
- ✅ `npm run build` — compilat în 0.3s, ruta `/` prerendered static.

**Următorii pași propuși**:
- Pacing pass — citim povestea cap-coadă, ajustăm ritm, tranziții, lungimi.
- UX/UI pass — consistență vizuală globală, naming, microcopy.
- Mobile (versiune simplificată) — ultim.

## Pas 4 — Actul 3 (RecirculareChart) + diagnostic dark mode cache (2026-05-28, sesiunea 4)

**Dark mode — diagnostic + soluție**:
- Sursa (`globals.css`) este corectă, conține `:root[data-theme="dark"]`.
- Build-ul de producție (`npm run build`) conține și el ambele selectoare:
  `:root{...}` + `:root[data-theme=dark]{...}` — verificat în CSS-ul compilat.
- **Cauza vizuală**: Turbopack păstra în `.next/dev/` CSS-ul vechi cu
  selector `.dark` (pre-fix). Soluție: `rm -rf .next` + restart `npm run dev`
  + hard refresh în browser (Cmd+Shift+R).
- Cache șters; build-ul nou e curat.

**Actul 3 — RecirculareChart**:
- Decizie: NU bare side-by-side standard „sortare/debitare/tocare" (prea
  BI-like, per feedback utilizator).
- În schimb: vizual **narativ-didactic** care confruntă autorizatul
  (referință) cu suma operațiunilor (>100%), apoi defalcare ca minimal
  rows + un quote editorial.
- Stack: pure Tailwind + divs (fără Recharts) — control complet pe layout
  editorial. Tranziție `width` 700ms pe bare.
- Valori hardcodate din `docs/09-insights.md` (verificate, fixe) — nu
  justifică încă view DB dedicat.
- Quote editorial cu bordură accent stânga: „Cifrele s-ar însuma doar
  dacă lemnul s-ar înmulți."

**Actul 3 text refinat** — introduce vizualul, explică cei 12% ca
combinație de „dubla contabilizare" + fragmentare reală în byproducts.

**Verificări**:
- ✅ `npm run build` — compilat în 0.3s, ruta `/` prerendered static.

## Pas 3 — fix dark mode + harta județe (Actul 2) (2026-05-28, sesiunea 3)

**Dark mode FIX**:
- Switch `attribute="class"` → `attribute="data-theme"` în providers.tsx.
  Motivație: cu `class="dark"` selectorul `.dark { --background: ... }` avea
  specificitate egală cu `:root`, fragil în cascade. Cu `data-theme="dark"`
  folosim `:root[data-theme="dark"]` care are specificitate clar mai mare.
- Eliminat `@custom-variant dark` (nu folosim `dark:` utilities, doar CSS
  vars switch via selector).
- Adăugat `enableColorScheme` — setează `color-scheme: dark|light` pentru
  scrollbar/form-controls native.

**Verificare pentru utilizator**: deschide DevTools, inspectează `<html>`.
Click pe ☾/☀ trebuie să schimbe `data-theme="light"` ↔ `"dark"`. Background +
text + accent + chart-uri se actualizează imediat.

**Actul 2 — harta județelor**:
- ✅ `lib/geo/romania-counties.topo.json` (56 KB, 42 features) — sursă
  open-source (looker_map_layers).
- ✅ `components/charts/JudetMap.tsx` — SVG direct cu `d3-geo` (geoMercator
  + geoPath) + `topojson-client`. **NU** react-simple-maps (peer-deps fragile
  cu React 19).
- ✅ Choropleth: fill = `var(--accent)` cu opacity proporțională cu volumul
  (0.12 → 0.95). Adaptiv la dark mode (accent switches culoarea automat).
- ✅ Hover: outline mai gros + panel detail jos cu nume + m³ + % național.
- ✅ Normalizare nume DB ↔ TopoJSON: uppercase + map special pentru
  `Bucharest → BUCUREȘTI`.
- ✅ `StickyChart` refactorizat ca listă de layer-e: ușor de extins pentru
  Acturile 3-5.
- ✅ Actul 2 text refinat — invită cititorul la harta din dreapta.

**Verificări**:
- ✅ `npm run build` — compilat în 1.9s, ruta `/` prerendered static.

## Pas 2 — dark mode + LeftRail + primul grafic real (2026-05-28, sesiunea 2)

**Adăugat**:
- ✅ **Dark mode** prin `next-themes` (`attribute="class"`, default = `system`).
  Tokens pentru dark sunt warm (stone-900 NU pur negru). Tranziție 220ms pe
  body bg + text.
- ✅ **`app/providers.tsx`** — client wrapper pentru `ThemeProvider`;
  `suppressHydrationWarning` pe `<html>`.
- ✅ **`components/LeftRail.tsx`** — coloană fixă stânga (64px), subtilă:
  brand „BL" sus + dot-uri minimaliste pentru 7 secțiuni (cu tooltip pe hover)
  + theme toggle jos. **Înlocuiește header-ul top** și rezolvă problema de
  alignment între text și chart container.
- ✅ **`components/charts/BalantaChart.tsx`** — **primul grafic real**:
  bare orizontale (Recharts), 8 etape narative (selecție, nu toate 17), %
  din autorizat. Autorizat highlighted în accent. Label `%` la dreapta
  barei, notă sub grafic despre etapele >100%.
- ✅ **`StickyChart` cross-fade** — switch între `BalantaChart` (la Actul 1)
  și placeholder (restul) cu `fade-layer` opacity transition 500ms.
- ✅ **Micro-interactions**: secțiunile inactive se dim la `opacity: 0.55`
  (transition 350ms linear, fără easing flashy). Respectă `prefers-reduced-motion`.
- ✅ **Actul 1 text refinat** — în loc de „placeholder grafic", text care
  introduce graficul din dreapta și explică narativ cifrele cheie (96.9%,
  „transformat depozit" > 100%, contexte non-cumulative).
- ✅ **Cleanup** — fișiere `package.json`/`package-lock.json` la rădăcina
  repo-ului eliminate (artefact accidental de la un npm install greșit
  poziționat).

**Verificări**:
- ✅ `npm run build` — compilat în 2.0s, fără warnings, ruta `/` prerendered.
- ✅ TypeScript strict trece (după upgrade `next-themes@0.4.6` care fixează
  tipuri pentru React 19).

**Filosofie aplicată din feedback**:
- Editorial > dashboard ✓ — LeftRail subtil, nu sidebar BI.
- Micro-interactions calme ✓ — fade liniar, nu parallax/Apple landing.
- Dark mode warm, NU pur negru ✓ — citit Lora serif e plăcut pe stone-900.
- Geometrie text ↔ chart coerentă ✓ — totul curge într-un singur container
  după left rail.

## Stare curentă (pas 1 — scaffold + schelet narativ)

**Ce e gata și verificat**:
- ✅ Scaffold `create-next-app`: Next 16.2.6, React 19.2, TypeScript, App Router, Tailwind v4, Turbopack.
- ✅ Typography editorial: **Lora** (serif, narațiune) + **Inter** (sans, date/etichete).
- ✅ Tokens design (`globals.css`): paletă caldă stone-* + un singur accent (`amber-700`).
- ✅ Lang `ro`, metadata RO.
- ✅ Componente: `ScrollSection` (IntersectionObserver), `StickyChart` (placeholder).
- ✅ Pagina principală (`app/page.tsx`): **schelet narativ în 7 secțiuni** —
  prolog + 5 acte + epilog, fiecare cu text editorial draft.
- ✅ Strat date `lib/data/` (decuplat de componente):
    - `types.ts` (forme TS pentru toate 7 view-uri)
    - `source-json.ts` (implementare curentă: import dynamic din `data/*.json`)
    - `index.ts` (API public)
- ✅ Script export: `scripts/export-views-to-json.ts` + `npm run export-data` →
  generează `data/*.json` din view-urile PostgreSQL. Verificat cu DB local
  (7 view-uri, 368 KB total).
- ✅ Build: `npm run build` trece curat, ruta `/` prerendered static.

**Ce NU am atins încă** (intenționat — la pas 2+):
- Grafice reale (Recharts) — sticky chart e încă placeholder care arată id-ul secțiunii.
- Harta României (react-simple-maps) — nu instalată, vine la Actul 2.
- Mobile responsive — sticky e ascuns sub `md:` (cf. desktop-first decision).
- Animații/tranziții — restraint per `docs/13` §D.
- Polish vizual — pacing pass vine ultim.

## Structură actuală `frontend/`

```
frontend/
├── app/
│   ├── layout.tsx           ← fonturi + metadata RO
│   ├── page.tsx             ← scrollytelling în 7 secțiuni
│   └── globals.css          ← editorial tokens
├── components/
│   ├── ScrollSection.tsx    ← wrapper IntersectionObserver
│   └── StickyChart.tsx      ← placeholder (urmează grafice)
├── lib/data/                ← STRAT ABSTRACT (decuplat)
│   ├── types.ts
│   ├── source-json.ts
│   └── index.ts
├── scripts/
│   └── export-views-to-json.ts  ← Postgres → data/*.json
├── data/                    ← JSON generat (commitat acum, regenerabil)
│   ├── _meta.json
│   ├── v_balanta_nationala.json
│   ├── v_autorizat_lunar.json
│   ├── v_autorizat_judet.json
│   ├── v_export_tara.json
│   ├── v_import_tara.json
│   ├── v_top_firme.json
│   └── v_natura_produs.json
└── public/                  ← (TopoJSON pt hartă urmează)
```

## Cum se rulează local

```bash
cd frontend
npm install                  # doar prima dată
npm run export-data          # regenerează data/*.json din DB (opțional)
npm run dev                  # http://localhost:3000
```

## Decizii capturate în această fază

| Decizie | Status |
|---|---|
| Stack: Next 16 + Tailwind v4 + Recharts + intersection-observer | ✅ confirmat |
| Date: JSON static cu strat de date decuplat (`lib/data/`) | ✅ implementat |
| Desktop-first (sticky ascuns sub `md:`) | ✅ aplicat |
| Typography editorial: Lora + Inter | ✅ aplicat |
| Structura: prolog + 5 acte + epilog | ✅ implementată ca schelet |
| Sankey în Actul 4 | ⏳ decizie la pasul când construim Actul 4 |
| Mobile (versiune simplificată) | ⏳ ultim |

## Open questions frontend

- Comitem `data/*.json`? **Da, momentan** — reproductibile via `npm run export-data`,
  necesare pentru build Vercel fără DB în cloud. ~370 KB, acceptabil.
- TopoJSON pentru harta județe (Actul 2): de unde-l luăm? Repos
  publice (gov.ro? sau geocoding cu match pe nume cu diacritice). De rezolvat la pas 4-5.
- Pacing pass: rulăm dev și citim povestea cap-coadă **înainte de a adăuga
  grafice**, sau o iterație după primul grafic real? De decis după ce vezi
  scheletul.

## Pași următori propuși (după pas 2)

1. **Tu rulezi `npm run dev`** și vezi noul layout (rail + chart Actul 1 + dark mode).
2. **Feedback** pe: dark mode (tokens), LeftRail (subtil?), BalantaChart (claritate, etichete), micro-interactions (fade prea agresiv? prea subtil?).
3. **Al doilea grafic** — propun **harta județe (Actul 2)**. Decidem librărie:
   - `react-simple-maps` (declarativ, dar peer deps cu React 19 incertain)
   - SVG direct cu `topojson-client` + `d3-geo` (mai control, fără peer deps)
4. **Apoi iterativ**: Actul 3 (transformare/byproducts), 4 (anomalii — momentul deciziei Sankey), 5 (export/import/firme).
5. **Pacing pass** după ce avem 3-4 acte cu grafice — citim cap-coadă, ajustăm ritmul.
6. **Mobile** — versiune simplificată (ultim).
