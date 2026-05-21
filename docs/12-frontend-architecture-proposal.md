# 12 — Propunere arhitectură frontend + structură scrollytelling

> **Status**: propunere (2026-05-21). NU implementare. Acesta e ultimul pas
> de design înainte de a scrie cod frontend (săpt. 4-5).
>
> Principii moștenite: raw-first, fără over-engineering, scrollytelling >
> Sankey (vezi `11-balr-conceptual-analysis.md` §I), grafice simple și clare.

## A. Obiectivul vizualizării

NU un dashboard instituțional rece (ca BLR), ci o **narațiune ghidată** care:
- duce cititorul prin fluxul forestier 2024, pas cu pas;
- arată **onest** complexitatea și anomaliile (nu le netezește);
- transformă cele 10 insighturi din `09-insights.md` în secțiuni narative;
- e suficient de bună pentru o lucrare de licență, nu pentru producție.

## B. Arhitectura tehnică (minimă, pragmatică)

```
PostgreSQL (licenta_lemn)
    │  view-uri v_* (db/views/30-views-analytics.sql)
    ▼
Next.js App Router (frontend/)
    ├─ app/api/<endpoint>/route.ts   ← server-side, query direct cu `pg`
    │     (NO ORM — query SQL direct pe view-uri)
    ▼
    ├─ app/(scrollytelling)/page.tsx ← pagina narativă principală
    └─ components/charts/*           ← Recharts (simple) + hartă
```

### Alegeri tehnice

| Nevoie | Alegere | De ce |
|---|---|---|
| Framework | **Next.js 14+ App Router, TypeScript** | cerut, ecosistem familiar |
| DB access | **`pg` (node-postgres), query direct** | fără ORM — view-urile fac munca; raw-first și la frontend |
| Grafice simple | **Recharts** | declarative, ușor, suficient pentru linii/bare/donut |
| Hartă județe | **react-simple-maps + topojson România** | choropleth simplu, fără tile server |
| Scrollytelling | **react-intersection-observer** + CSS sticky | minim, fără librării grele |
| Styling | **Tailwind** (vine cu create-next-app) sau CSS modules | rapid |

### Ce NU folosim (anti-over-engineering)

- Fără ORM (Prisma/Drizzle) — query-uri SQL pe view-uri.
- Fără state management (Redux/Zustand) — datele vin server-side, statice.
- Fără autentificare — e o lucrare, nu un produs.
- Fără Sankey ca element central (vezi `11` §I) — opțional, un singur grafic
  ilustrativ cu disclaimer.
- Fără real-time, fără SSR complex — datele 2024 sunt statice; putem chiar
  pre-genera JSON la build (Static Generation) dacă DB-ul nu e disponibil
  la deploy.

### Strategia de date (DECISĂ 2026-05-21)

**JSON static pre-generat din view-uri.** Motivație (utilizator): datele
2024 sunt fixed, deploy simplu și stabil pe Vercel, fără realtime, fără
complexitatea unui DB live în cloud.

**Constrângere arhitecturală**: export layer-ul trebuie **separat curat** de
frontend, astfel încât o migrare viitoare la API live să se facă **fără
refactor major**. Concret:
- `scripts/export-views-to-json.ts` produce `frontend/data/*.json` din
  view-urile `v_*`.
- Frontend-ul consumă datele printr-un **strat de acces abstract**
  (`lib/data/*.ts`) care azi citește din JSON, dar poate fi schimbat la
  fetch `/api/*` fără să atingem componentele.
- Forma datelor (TypeScript types) e identică indiferent de sursă.

## C. Structura scrollytelling (REVIZUITĂ 2026-05-21 cu utilizatorul)

> **Principiu cheie**: NU experiență „BI dashboard". Experiență **narativă,
> academică, clară**, cu focus pe **explainability și transparency**.
> Complexitatea datelor, inconsistențele și discovery trail-ul sunt **parte
> din experiență**, nu doar din documentație — acesta e diferențiatorul
> central față de BLR.

Pagină principală = narațiune verticală pe scroll, **prolog + 5 acte +
epilog**. Fiecare secțiune = text narativ + 1-2 grafice sticky.

### Prolog — Context și filosofie
- Ce este **SUMAL** (sistemul național de urmărire a lemnului).
- De ce datele sunt **complexe** (encoding, format mixt, agregări, erori).
- De ce există proiectul (transparență vs. balanță instituțională).
- Ideea **„raw-first"**: păstrăm complexitatea, nu o ascundem.
- Hook numeric: „În 2024, 18.5 milioane m³ autorizați. Unde ajung — și ce
  nu ne spun cifrele curate?"

### Actul 1 — Fluxul lemnului 2024 (insighturi 1, 2)
- Lanțul: autorizare → expediere → platformă → depozit → comercializare.
- **Grafic**: balanța națională, bare pe etape cu % din autorizat
  (`v_balanta_nationala`). NU Sankey.
- **Grafic**: sezonalitate autorizat vs. expediat (`v_autorizat_lunar`) —
  lag temporal 1-2 luni.

### Actul 2 — Geografia lemnului (insighturi 3, 4, 5)
- Județe, specii, distribuții regionale.
- **Grafic**: hartă choropleth volum autorizat per județ (`v_autorizat_judet`).
- **Grafic**: anomalii coverage (CLUJ 135% vs. BUCUREȘTI 6%) — lemnul
  „călătorește" între județe.
- **Grafic**: specii — Fag→PF vs. Molid→industrie.

### Actul 3 — Transformare și industrie (insighturi din transformare)
- Platformă vs. depozit (etape operaționale distincte).
- Sortare / debitare / tocare / produs finit.
- **Grafic**: transformare depozit pe tip operațiune (`norm_transformare_depozit`).
- **Grafic**: produs finit + byproducts (rumeguș, lăturoaie, tocătură).
- Narațiune: același lemn trecut prin etape multiple (de ce 112% din autorizat).

### Actul 4 — Anomalii, calamități și limitările datelor ⭐
> Actul-cheie al diferențierii. Aici **arătăm onest** ce ascunde o balanță curată.
- **Produse accidentale 28.4%** — „silvicultura de avarie" (`v_natura_produs`).
- **Overlap-uri între fișiere** — 3 fișiere expediere = același flux;
  expediere apv_pf_pj = comercializare apv_pf_pj.
- **Contrasensuri SUMAL** — fluxuri inverse (cherestea → lemn rotund) din
  erori de operare; de ce Sankey-ul le ascunde (vezi
  `11-balr-conceptual-analysis.md` §D).
- **Snapshot vs. flow** — de ce stocurile nu se adună ca fluxurile.
- **Inconsistențe descoperite** — format RO pe stoc, gap autorizat-expediat 3.1%.
- Vizual posibil: aici poate sta un Sankey „cum face BLR" + explicația de ce
  e înșelător (decizie de confirmat).

### Actul 5 — Comerț, export și certificare (insighturi 7, 8, 9, 10)
- **Grafic**: export pe țări (`v_export_tara`) — surpriza Asia.
- **Grafic**: import pe țări (`v_import_tara`) — Ucraina 50%.
- **Grafic**: top firme, concentrare (`v_top_firme`) — top 2 = 50%.
- **Grafic**: certificare FSC 32.5% (validare cu cifra oficială BLR).

### Epilog — Concluzii și incertitudini
- Ce putem concluziona ferm.
- Ce **rămâne incert** (open questions: PP, overlap certificat_lr, stoc multi-an).
- Limitările metodologiei.
- Importanța transparenței datelor — recapitularea filosofiei raw-first.
- Link la documentație (discovery trail).

## D. Layout & navigare

```
┌─────────────────────────────────────────┐
│  Header: titlu + progress bar scroll     │
├──────────────┬──────────────────────────┤
│              │                           │
│  Text narativ│   Grafic sticky           │
│  (stânga,    │   (dreapta, se schimbă    │
│   scroll)    │    pe măsură ce derulezi) │
│              │                           │
├──────────────┴──────────────────────────┤
│  Footer: surse, link docs, GitHub        │
└─────────────────────────────────────────┘
```

Pattern clasic scrollytelling: text scrollabil pe o coloană, grafic
sticky pe cealaltă, graficul se actualizează când o secțiune nouă intră
în viewport (`react-intersection-observer`).

**Desktop-first (DECIS 2026-05-21)**: experiența completă de analiză și
scrollytelling e optimizată pentru desktop/laptop. Pe mobil — versiune
**simplificată** (stacked: text peste grafic, grafice sticky-top), NU
experiența completă. NU mobile-first.

## E. Structura de foldere propusă (frontend/)

```
frontend/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  ← scrollytelling principal
│   ├── globals.css
│   └── api/                      ← opțional (varianta A)
│       └── balanta/route.ts
├── components/
│   ├── ScrollSection.tsx         ← wrapper intersection-observer
│   ├── StickyChart.tsx
│   └── charts/
│       ├── BalantaBar.tsx
│       ├── SezonalitateLine.tsx
│       ├── JudeteMap.tsx
│       ├── NaturaProdusDonut.tsx
│       ├── ExportImportBar.tsx
│       └── TopFirmeBar.tsx
├── data/                         ← JSON pre-generat (varianta B)
│   └── *.json
├── lib/
│   └── data/                     ← STRAT DE ACCES ABSTRACT (decuplare)
│       ├── index.ts              ← API public: getBalanta(), getJudete()...
│       ├── source-json.ts        ← implementare curentă (citește data/*.json)
│       └── types.ts              ← TypeScript types (identice indiferent de sursă)
└── scripts/
    └── export-views-to-json.ts   ← rulează view-urile → data/*.json
```

> Migrarea viitoare la API live = adăugare `lib/data/source-api.ts` +
> schimbare într-un singur loc în `index.ts`. Componentele NU se ating.

## F. Plan de implementare (săpt. 4-5)

**Săpt. 4** (scaffold + primele grafice):
1. `npx create-next-app frontend --typescript --app --tailwind`
2. `scripts/export-views-to-json.ts` — exportă cele 7 view-uri în JSON.
3. Componente: `ScrollSection`, `StickyChart`.
4. **Primele 2 grafice**: balanța națională (bare) + harta județe.

**Săpt. 5** (scrollytelling complet):
5. Restul graficelor (9 total).
6. Text narativ pe cele 5 acte.
7. Prolog + epilog.
8. Responsive + polish.

## G. Întrebări deschise pentru implementare

- Varianta A (API live) vs. B (JSON static)? → recomand B, confirmă la start.
- Topojson România: găsim un fișier cu cele 42 județe + denumiri care
  match-uiesc cu datele noastre (atenție la diacritice: „BISTRIȚA-NĂSĂUD").
- Limba UI: română (ca BLR) — consistent cu datele și lucrarea.
- Deploy: Vercel (frontend) + JSON static, sau lăsăm doar local? De decis.

## H. Decizii (status 2026-05-21)

1. ✅ **Date**: JSON static + export layer decuplat (migrare API fără refactor).
2. ✅ **Narațiune**: prolog + 5 acte + epilog (structura revizuită §C).
3. ✅ **Desktop-first** (mobil simplificat).
4. ✅ **Transparența = parte din experiență** (Actul 4 e dedicat anomaliilor).
5. ⏳ **Sankey**: decizie amânată până la construirea **Actului 4** (locul
   natural dacă îl includem — ca exemplu „cum face BLR" + de ce e înșelător).
6. ⏳ **Stack** (Recharts + react-simple-maps + intersection-observer) — de confirmat.
