# 15 — Frontend pivot: de la scrollytelling editorial la platformă de analiză

> **Data deciziei**: 2026-06-01.
> **Statut**: schimbare de direcție majoră pentru frontend. NU este o
> respingere a muncii anterioare — scrollytelling-ul a fost validatorul
> ideal pentru arhitectura tehnică (sticky layout, cross-fade, charts
> cards, navigation). Acum reașezăm produsul.

## A. Context — de ce pivotăm

Frontendul construit între `Pas 1 → Pas 7` (vezi
[`14-frontend-status.md`](14-frontend-status.md)) este un scrollytelling
editorial în 7 secțiuni (Prolog + 5 Acte + Epilog). Validat tehnic,
funcționează end-to-end, build clean.

**Feedback extern** și auto-evaluare după ce am văzut aplicația în uz:
- Aspectul actual transmite **„articol / investigație / reportaj / revistă"**,
  nu „instrument analitic".
- Combinația „**font serif editorial + spațiu alb generos + ton de
  publicație + accente storytelling**" produce o senzație de **website
  generat de AI**, nu de produs.
- Utilizatorul țintă (academic + posibil instituțional) trebuie să
  perceapă aplicația ca **platformă de analiză**, NU ca eseu interactiv.

## B. Reașezarea identității

| Vechi (până la 2026-06-01) | Nou (de la 2026-06-01) |
|---|---|
| Articol / investigație / reportaj | Platformă de analiză |
| Experiență editorială | Instrument de lucru, dashboard narativ |
| „Urmărești o poveste" | „Explorezi și înțelegi un sistem" |
| 7 secțiuni: Prolog + 5 Acte + Epilog | 6 secțiuni: Overview + 5 module analitice |
| Scrollytelling = identitatea principală | Scrollytelling = doar secțiunea Overview |
| Limbaj teatral („Actul 4", „Ce ascund cifrele") | Limbaj analitic, descriptiv, neutru |

## C. Ce rămâne din munca anterioară

**Confirmat util și păstrat**:
- Arhitectura pe straturi (`lib/data/` decuplat, JSON static din view-uri)
- Toate cele **7 chart components** existente (BalantaChart, JudetMap,
  RecirculareChart, NaturaProdusChart, CommertChart, PrologCard, EpilogCard)
- Pattern-ul **sticky chart + cross-fade** între chart-uri
- **Dark mode** (data-theme attribute, tokens warm)
- **LeftRail ca idee** (indicator secțiune activă, theme toggle jos)
- Tokens design (paletă stone-* + accent unic)
- Font Inter (deja switch-uit la Pas 7)

**Confirmat de înlocuit**:
- Limbajul „Prolog / Actul 1 / ... / Epilog" — dispare complet din UI și
  navigație.
- Senzația de revistă — prin layout mai dens, mai puțin whitespace,
  mai puține accente narative.
- LeftRail cu dot-uri numerotate „01 → 05 + E" — devine sidebar cu
  **route-based nav** (text labels vizibile, mai dashboard-like).
- Tonul subtitle-urilor și hero-urilor — analitic, nu retoric.

## D. Noua arhitectură informațională

### Structură top-level (6 secțiuni)

1. **Overview** — `/`
   Landing page. Păstrează scrollytelling-ul. Sintetizează povestea fluxului
   forestier 2024 într-o experiență de citit-cu-derulare. Aici trăiește
   experiența editorială *contraindirsă*, dar fără identificatori teatrali.

2. **Flux tehnologic** — `/flux-tehnologic`
   Exploration view. Cum trece lemnul prin etape: autorizare → expediere →
   transformare → produs finit → comercializare. Charts cantitative,
   filtrabile.

3. **Fluxuri geografice** — `/fluxuri-geografice`
   Centrat pe hartă. Distribuții per județ, mișcări inter-județene, evoluția
   geografică în timp.

4. **Tendințe și evoluții** — `/tendinte`
   Time-series și comparații. Sezonalitate, lună-cu-lună, an-cu-an
   (cât putem). Categorii (NATURA PRODUS, sortimente).

5. **Metodologie** — `/metodologie`
   Cum a fost construit pipeline-ul, ce decizii, ce limitări, ce s-a
   păstrat raw vs. ce s-a procesat. Aici e diferențiatorul față de BLR.

6. **Despre date** — `/despre-date`
   Sursele SUMAL, fișierele canonice, ipotezele de interpretare, citările.

### Înăuntrul Overview (sub-structură re-denumită)

Cele 7 „moments" existente rămân ca mecanică (text + sticky chart), dar
**fără nume teatrale**:

| Vechi | Nou |
|---|---|
| Prolog | Introducere (sau hero direct, fără label) |
| Actul 1 · Fluxul lemnului 2024 | Balanța națională |
| Actul 2 · Geografia lemnului | Geografie |
| Actul 3 · Transformare și industrie | Transformare |
| Actul 4 · Interpretarea datelor | Categorii și interpretare |
| Actul 5 · Comerț, export, certificare | Comerț internațional |
| Epilog · Concluzii și incertitudini | Sinteză |

ID-urile interne pentru sticky chart switching:
- `prolog` → `intro`
- `act-1` → `balanta`
- `act-2` → `geografie`
- `act-3` → `transformare`
- `act-4` → `interpretare`
- `act-5` → `comert`
- `epilog` → `sinteza`

### LeftRail — schimbat

**Înainte**: 64px wide, dot-uri pe litere („P · 1 · 2 · 3 · 4 · 5 · E"),
indicator activ derivat din scroll position în Overview.

**Acum**:
- Mai lat (~200-220px), text labels vizibile.
- Item-uri = rute (`/`, `/flux-tehnologic`, etc.).
- Activ derivat din `usePathname()`, NU din scroll.
- Theme toggle rămâne jos.
- Brand „Balanța lemnului" vizibil sus.

Acest design e mai apropiat de **dashboard-uri moderne** (Linear, Vercel,
Stripe etc.) și mai puțin de „table of contents de revistă".

## E. Layout & densitate

**Probleme cu layout-ul curent**:
- `max-w-7xl mx-auto` (80rem ≈ 1280px) → multă bandă goală pe ecrane
  1440px+.
- `min-h-[80vh]` per secțiune → scroll lent, senzație de „aer de revistă".
- Coloana text îngustă, coloana grafic îngustă, mult spațiu inutil.

**Plan**:
- Extinde container-ul principal la `max-w-[1600px]` (sau full width minus
  rail).
- Reduce `min-h-[80vh]` la `min-h-[60vh]` sau natural height pentru
  Overview.
- Padding intern redus.
- Chart panel mai larg și mai înalt — graficele primesc spațiu real.
- Sub-pagini (Flux/Geografie/Tendințe/Metodologie/Despre date) folosesc
  pattern-uri proprii — vor putea avea grid-uri cu multiple paneluri, nu
  doar text+sticky.

## F. Plan de implementare (fără charts noi încă)

**Faza 1 — Scaffold structural** (livrabil astăzi):
1. ✅ Doc 15 (acest doc) + marcare doc 14 cu pivot notice
2. Refactor `LeftRail` — wider, route-based, text labels
3. Mută conținut existent în `app/page.tsx` (Overview rămâne landing-ul) cu
   sub-secțiuni redenumite
4. Creează stub pages pentru cele 5 module analitice
   (`/flux-tehnologic`, `/fluxuri-geografice`, `/tendinte`,
   `/metodologie`, `/despre-date`) — header + descriere + zonă goală
5. Ajustează layout-ul pentru densitate (max-width, padding, min-h)
6. Build verify

**Faza 2 — Implementare module analitice** (după ce confirmi structura):
- 3 familii de chart-uri menționate (tehnologic / geografic / tendințe)
- Conținut concret în Metodologie + Despre date

## G. Open questions de stabilit împreună după Faza 1

- Title-ul aplicației: păstrăm „Balanța lemnului" simplu? Sau ceva mai
  descriptiv?
- LeftRail: doar text labels, sau icon + text (Lucide icons)?
- Filtre globale (specie / lună / județ) în top bar, sau locale per
  secțiune?
- Ruta `/` = Overview, sau redirect la `/overview`?

## H. Ce NU schimbăm acum

- Charts existente — funcționează, rămân; refolosite în Overview.
- Dark mode — păstrat ca atare.
- Pipeline-ul de date (ETL + view-uri + JSON export) — neatins.
- Documentația analizei (docs 00-13) — neatinsă.

## I. Vizibilitate decizie

Doc 14 (`14-frontend-status.md`) primește un header de **pivot notice**
care leagă spre acest doc — păstrăm istoric (pași 1-7), dar marcăm clar
că starea respectivă e *superseded by* această reașezare.
