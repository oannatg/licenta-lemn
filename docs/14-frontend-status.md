# 14 — Frontend status (living)

> **Doc viu**. Reflectă starea curentă a `frontend/` la **2026-05-28**.
> Se actualizează la fiecare iterație importantă. Pentru deciziile care
> definesc direcția, vezi `12-frontend-architecture-proposal.md` și
> `13-scrollytelling-research.md`.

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

## Pași următori propuși

1. **Tu rulezi `npm run dev`** și vezi scheletul → feedback pe ritm, text, layout.
2. **Pacing pass** pe text — ajustăm narațiunea înainte de grafice.
3. **Primul grafic real**: balanța națională (Actul 1) — bare orizontale cu % din autorizat.
4. **Al doilea grafic**: harta județe (Actul 2) — alegem librărie / topojson.
5. ... iterativ pe restul actelor.
