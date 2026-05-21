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

### Strategia de date (decizie de luat la implementare)

Două opțiuni, ambele simple:
- **A. API routes live**: frontend cheamă `/api/*` care interoghează Postgres
  la request. Necesită DB rulând la deploy.
- **B. Build-time JSON**: un script exportă view-urile în `frontend/data/*.json`
  la build; frontend-ul citește JSON static. **Recomandat** pentru deploy
  ușor (Vercel) fără DB în cloud, dat fiind că datele 2024 sunt înghețate.

Recomand **B** (static JSON) pentru simplitate + deploy Vercel gratuit, cu
opțiunea A ca fallback pentru explorare interactivă locală.

## C. Structura scrollytelling — mapată pe insighturi

Pagina principală = o narațiune verticală pe scroll, în **5 acte** (din cele
5 capitole narative din `09-insights.md` §Concluzii). Fiecare act =
text scurt + 1-2 grafice care apar pe scroll.

### Prolog — Ce e fluxul lemnului?
- Hook: „În 2024, în România au fost autorizați 18.5 milioane m³ de lemn.
  Unde ajunge?"
- Vizual: diagrama conceptuală a fluxului (statică, din `05-semantic`).
- Disclaimer onest: „acesta e un model; datele reale sunt mai complicate —
  vom arăta unde."

### Actul 1 — Fluxul forestier 2024 (insighturi 1, 2, 5)
- **Grafic 1**: balanța națională — bare orizontale pe etape (din
  `v_balanta_nationala`). NU Sankey — bare clare cu % din autorizat.
- **Grafic 2**: sezonalitate — linie autorizat vs. expediat pe lună
  (din `v_autorizat_lunar`). Narațiune: lag-ul temporal 1-2 luni.
- **Grafic 3**: specii — Fag vs. Molid, unde ajung (din date specie).
  Narațiune: foioase→PF, rășinoase→industrie.

### Actul 2 — Geografia exploatării (insighturi 3, 4)
- **Grafic 4**: hartă choropleth România — volum autorizat per județ
  (din `v_autorizat_judet`). Suceava aprinsă.
- **Grafic 5**: anomalii coverage — bare CLUJ 135% vs. BUCUREȘTI 6%.
  Narațiune: lemnul „călătorește" între județe.

### Actul 3 — Calamități și sustenabilitate (insight 6)
- **Grafic 6**: NATURA PRODUS donut — Produse accidentale 28.4% evidențiat
  (din `v_natura_produs`).
- **Grafic 7**: sezonalitatea accidentalelor — linie lunară.
  Narațiune: „silvicultura de avarie" — corelație cu raportul oficial BLR 2025.

### Actul 4 — Lemnul în comerțul internațional (insighturi 7, 8)
- **Grafic 8**: export pe țări — bare/hartă (din `v_export_tara`).
  Narațiune: surpriza Asia (China, EAU, Japonia) vs. așteptarea UE.
- **Grafic 9**: import pe țări (din `v_import_tara`).
  Narațiune: Ucraina 50% — context geopolitic.

### Actul 5 — Concentrare industrială și certificare (insighturi 9, 10)
- **Grafic 10**: top firme — bare orizontale, top 2 = 50% (din `v_top_firme`).
- **Grafic 11**: certificare FSC — 32.5% certificat vs. 67.5% necertificat.
  Narațiune: trasabilitate și legalitate. Validare cu cifra oficială BLR.

### Epilog — Ce am învățat despre date
- Discovery trail: ipoteze infirmate (BLR=județ? PP=etapă fizică?).
- Diferențiatorul față de BLR: transparența anomaliilor.
- Link la metodologie (docs).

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

Pe mobil: stacked (text peste grafic), graficul sticky-top.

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
│   └── db.ts                     ← pool pg (varianta A)
└── scripts/
    └── export-views-to-json.ts   ← rulează view-urile → data/*.json
```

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

## H. Ce confirmăm înainte de cod

1. Varianta de date (A live / B static JSON).
2. Structura celor 5 acte — e ok narațiunea propusă?
3. Stack-ul (Recharts + react-simple-maps + intersection-observer).
4. Includem sau nu un Sankey ilustrativ (cu disclaimer) în prolog?
