# 06 — Roadmap realist (1.5 luni, o persoană)

> **Reper**: 6 săptămâni efective, 2–4 ore/zi. Total ≈ 100–150h. La fiecare
> săptămână, *un* livrabil concret.
>
> **Filosofie**: incremental, fiecare etapă închisă înainte de următoarea.
> Documentația merge în paralel cu codul, nu la final.
>
> Data start: 2026-05-14.
> Deadline țintă: **2026-06-25** (~6 săptămâni).

## Etape

### Etapa 0 — Setup (DONE)

- [x] git/GitHub, venv, structură foldere, docs inițial.
- [x] Inventar fișiere `folder_csv/`.
- [x] Analiză semantică & alegere fișiere canonice 2024.

### Etapa 1 — Semantică & Fundație (Săpt. 1: 2026-05-14 → 2026-05-21)

**Obiectiv**: model semantic clar și schemă DB tipată stabilă.

- [x] Răspuns la întrebările blocante (BLR = platforma „Balanța Lemnului în
      România", PP = Platformă Primară, scope = doar 2024). Vezi decizii
      2026-05-15.
- [x] Confirmă fișierele canonice (24 fișiere mapate; AUTORIZARE locked-in:
      `volum autorizat 2024 cu natura produs.csv`).
- [x] Fix encoding ETL (UTF-16 LE) + fix thousands separator US-English.
- [x] Curăță folderele preliminare (zero risc, md5-verified). 800 MB recuperate.
- [x] **Schemă DB completă** în 3 fișiere SQL: `00-raw.sql`, `10-staging.sql`
      (24 tabele), `20-normalized.sql` (14 tabele). 41 tabele total, aplicate
      idempotent în DB.
- [x] **Pilot ETL AUTORIZARE end-to-end** funcțional: 220k rânduri,
      Σ 18,536,180.23 m³, diacritice corecte. Vezi
      [`docs/08-pipeline-validation.md`](08-pipeline-validation.md).
- [x] **Livrabil săpt. 1**: doc `docs/07-schema.md` cu schemă completă +
      `08-pipeline-validation.md` cu rezultate.

**Status: ÎNCHEIATĂ ÎNAINTE DE TERMEN (Săpt. 1 done în ziua 2 a calendarului).**

### Etapa 2 — ETL canonic (Săpt. 2: 2026-05-22 → 2026-05-28)

**Obiectiv**: restul de 23 fișiere canonice încărcate în staging + normalized,
pattern replicat pe baza pilot-ului AUTORIZARE.

**Prioritizare TIER-uri** (decizia 2026-05-15 — sesiune încheiată după Tier 0):

- [x] **Tier 0** — AUTORIZARE (1/24) — pilot validat (220k rânduri, 18.5M m³).
- [x] **Tier 1** — fluxul de bază (DONE 2026-05-15 sesiunea 2):
    - [x] `expediere` (4 fișiere → norm_expediere cu `traseu`) — 787k rânduri.
          **Descoperire**: 3 din 4 trasee APV→DEPOZIT sunt aceleași evenimente
          (3 proiecții, sume identice). Folosim doar `apv_depozit_direct`.
    - [x] `transformare_platforma` (2 fișiere) — 45k rânduri, 3.5M m³.
    - [x] `transformare_depozit` (2 fișiere) — 140k rânduri, 20.8M m³.
    - [x] `comercializare` (4 fișiere → norm_comercializare cu `context`) —
          1M rânduri. **Descoperire**: expediere apv_pf_pj = comercializare
          apv_pf_pj (same events).
- [x] **Tier 2** — completare flow (DONE 2026-05-15 sesiunea 2):
    - [x] stoc (2 fișiere → norm_stoc cu nivel) — 272k rânduri,
          Σ 88.5M m³ după fix format (apv 8.2M + depozit 80.3M). Vezi
          [decizia 2026-05-15-stoc-anomaly-romanian-format](03-decisions/2026-05-15-stoc-anomaly-romanian-format.md).
    - [x] pierderi — 11,713 rânduri, 62k m³.
    - [x] consum_propriu — 36,122 rânduri, 1.67M m³.
    - [x] produs_finit_inventar — 35,209 rânduri, 5.96M m³.
    - [x] procesare_rezultat — 5,293 rânduri, 149k m³.
    - [x] export (2 fișiere → norm_export cu sursa) — 11k rânduri, 1.78M m³.
    - [x] import (2 fișiere → norm_import cu tip) — 2,826 rânduri, 1.44M m³.
    - [x] miscare_inter_depozit — 113k rânduri, 13.8M m³.
- [x] **Tier 3** — `ref_cod_fiscal` (DONE 2026-05-15 sesiunea 2):
    - 386 coduri fiscale încărcate din XLSX. Doar 1 coloană (`cod fiscal`),
      fără denumire firmă. Funcționează ca **listă de membership** (filter
      opțional), nu lookup universal. Coverage 17.9% vs. PRODUS FINIT
      (341/1904 coduri). Vezi `docs/07-schema.md` secțiunea ref_cod_fiscal.

**SĂPT. 2 STATUS: COMPLET** — 24/24 fișiere canonice procesate.
- [x] **Livrabil săpt. 2**: 24/24 tabele staging + normalized populate;
      `docs/09-etl-coverage.md` cu mapping CSV → staging → normalized per etapă
      + rate de respingere.

Pattern de replicat (validat pe AUTORIZARE):
```
etl/load_staging_<etapa>.py    # ~70 linii: CSV → staging
etl/normalize_<etapa>.py        # ~50 linii: staging → normalized
```
Folosesc helpers din `etl/_common.py` (DB connect, parse_month, read_sumal_csv).

### Etapa 3 — Validare semantică & insight-uri (Săpt. 3: 2026-05-17, DONE early)

**Obiectiv**: confirmă că datele *au sens împreună*, nu doar separat.

- [x] **Balanțe** între etape (validate, Σ autorizat → expediat = 96.9%
      coverage; gap 3.1% documentat).
- [x] **Anomalii identificate**: 3 fișiere expediere = același flux;
      expediere apv_pf_pj = comercializare apv_pf_pj; stoc files cu format
      RO; coverage anomalii per județ (CLUJ 135%, BUCUREȘTI 6%).
- [x] **10 insighturi documentate** în `docs/09-insights.md` (peste minim
      de 3-5).
- [x] **Livrabil săpt. 3**: 7 view-uri SQL în `db/views/30-views-analytics.sql`
      + `docs/09-insights.md`. Material pentru 5 capitole narative ale
      lucrării.

**Status: ÎNCHEIATĂ ÎNAINTE DE TERMEN** (2026-05-17 vs planificat 2026-06-04 = **18 zile înainte**).

### Etapa 4 — Frontend scaffold + primele 2 grafice (Săpt. 4: 2026-06-05 → 2026-06-11)

**Obiectiv**: aplicație Next.js rulând local, două grafice cu date reale.

- [ ] `npx create-next-app frontend` (Next 14+, App Router, TypeScript).
- [ ] API route care citește din Postgres (pool de conexiuni minim:
      `pg` library + queries directe, nu ORM).
- [ ] Layout de bază: o pagină home cu meniu lateral către etape.
- [ ] **Primul grafic**: distribuția lunară a volumului autorizat 2024
      (line chart simplu — Recharts).
- [ ] **Al doilea grafic**: harta României cu județe colorate pe volum
      autorizat (choropleth — react-simple-maps + topojson).
- [ ] **Livrabil săpt. 4**: 2 pagini funcționale.

### Etapa 5 — Scrollytelling + grafice flux (Săpt. 5: 2026-06-12 → 2026-06-18)

**Obiectiv**: narațiune completă a fluxului, una sau două pagini
scrollytelling.

- [ ] **Sankey diagram** pentru fluxul autorizat → expediat → depozit/
      platformă → produs finit → comercializat. Library: `@nivo/sankey`
      sau `d3-sankey`.
- [ ] Pagina scrollytelling: secțiuni care apar pe scroll, fiecare cu
      grafic dinamic. Library: `react-intersection-observer` + animări
      light.
- [ ] **Insighturile** identificate la săpt. 3 devin secțiuni narative.
- [ ] **Livrabil săpt. 5**: pagină scrollytelling complet funcțională
      end-to-end.

### Etapa 6 — Polish + scrierea lucrării (Săpt. 6: 2026-06-19 → 2026-06-25)

**Obiectiv**: stabilitate + draftul de lucrare scris pe baza docs.

- [ ] Bug fix + UX polish frontend (mobile, accesibilitate de bază,
      loading states).
- [ ] Performance: queries lente cached, paginare unde e nevoie.
- [ ] **Scrie capitolele lucrării** pornind de la `docs/`:
    - Cap. 1: Context și motivație (din `00-overview` + `flow-original`).
    - Cap. 2: Datele și sursele (din `01-data-sources` + `05-semantic`).
    - Cap. 3: Pipeline tehnic (din `02-pipeline` + `08-etl`).
    - Cap. 4: Schema DB (din `07-schema`).
    - Cap. 5: Insighturi (din `09-insights`).
    - Cap. 6: Frontend / vizualizare (descriere a aplicației).
    - Cap. 7: Concluzii și limite (din `04-open-questions`).
- [ ] **Livrabil săpt. 6**: lucrarea draftată + aplicația deployed
      (opțional Vercel pentru frontend, DB rămâne local sau Supabase free
      tier).

## Buffer

- **Săpt. 7 (2026-06-26 → 2026-07-02)**: buffer pentru corecturi de la
  coordonator, fine-tuning lucrare, prezentare/slide-uri.

## Riscuri & mitigări

| Risc                                          | Probabilitate | Impact | Mitigare                                        |
|-----------------------------------------------|---------------|--------|-------------------------------------------------|
| Necunoaștere domeniu (BLR? PP? relații?)      | HIGH          | HIGH   | Săpt. 1 dedicată clarificării; e blocant pentru schemă |
| Encoding-uri/parsing CSV bugs                 | MEDIUM        | MEDIUM | Reparat preventiv săpt. 1                       |
| Volum mare (1.2 GB raw) → ETL lent            | MEDIUM        | LOW    | `pd.read_csv(chunksize=...)`; nu reîncărcăm tot des |
| Frontend scope creep (vrea „mai frumos")      | HIGH          | MEDIUM | Săpt. 4–5 sunt fix delimitate; orice peste merge în săpt. 7 |
| Balanțele nu se închid (date inconsistente)   | MEDIUM        | HIGH   | E ok, **diferențele devin insight** — nu trebuie ascunse |
| Lucrarea sună „AI-generated"                  | MEDIUM        | HIGH   | Scrii manual pe baza docs concise & specifice. Vezi feedback memory. |

## Ce NU intră în scope

- Multi-an comparativ (2024 vs. 2023 ca temă).
- Forecasting / ML.
- Autentificare utilizatori.
- Mobile app.
- Real-time / streaming.
- Microservicii.
- Docker compose (poate ulterior pentru deploy, dar nu prioritar).
- LFS / DVC pentru date.
- Tests automate dincolo de validări de date.

## Reguli de igienă pe drum

- **Un commit, o idee**. Niciodată „WIP + 14 fișiere".
- **Doc înainte de cod** când e vorba de decizie semantică (schema,
  alegere fișier canonic). Codul fără doc în spate = doc datorat.
- **Întrebări deschise** merg imediat în `04-open-questions.md`, niciodată
  „țin minte mai târziu".
- **Limita de scope strictă**: orice idee nouă „ce-ar fi dacă..." → în
  fișier separat `docs/99-ideas-out-of-scope.md`, nu în implementare.
