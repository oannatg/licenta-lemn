# 00 — Overview

> **Reconciliat 2026-05-21**. Versiunea inițială (2026-05-14) descria un
> flux simplificat în 3 etape și presupuneri ulterior infirmate (vezi
> [`10-reconciliation-audit.md`](10-reconciliation-audit.md)). Acest
> document reflectă starea curentă; evoluția înțelegerii e în
> [`03-decisions/`](03-decisions/).

## Ce este acest proiect

Pipeline de ingineria datelor pentru industria forestieră românească, plus
un strat de vizualizare. Lucrare de licență 2026.

Datele provin din **SUMAL** (Sistemul de management al lemnului din România)
și acoperă **întreaga țară (42 de județe), anul 2024**. NU sunt datele unei
singure firme — sunt evidențe naționale.

## Fluxul lemnului (model curent)

Fluxul real reconstituit din date este mai bogat decât modelul inițial în 3
etape. Etape principale (vezi diagrama completă în
[`05-semantic-analysis.md`](05-semantic-analysis.md)):

```
AUTORIZARE (APV) → exploatare →
  ├─ APV → PF-PJ (vânzare directă)
  ├─ APV → DEPOZIT (direct sau via Platformă Primară)
  ├─ APV → EXPORT
  └─ PLATFORMĂ PRIMARĂ (PP) → DEPOZIT →
        transformare (sortare/debitare/tocare) → PRODUS FINIT →
        comercializare / consum propriu / pierderi / export / stoc
  + IMPORT extern, mișcare inter-depozit
```

> **Notă**: fluxul de mai sus este **ipoteză operațională**, validată parțial
> prin analiză de date, nu adevăr confirmat SUMAL. Relațiile inter-etape se
> verifică prin queries, nu se hardcodează în schema DB.

## Ce face proiectul, concret

- **ETL** (complet, 24/24 fișiere canonice): arhitectură pe 3 straturi —
  raw (JSONB) → staging (tipat per fișier) → normalizat (per etapă
  semantică). Vezi [`07-schema.md`](07-schema.md).
- **Analiză**: comparații cantitative cross-stage (balanță națională,
  coverage autorizat→expediat, sezonalitate, export/import geografic etc.).
  10 insighturi documentate în [`09-insights.md`](09-insights.md).
- **Vizualizare**: aplicație web (Next.js) — scrollytelling + grafice simple.
  Neînceput (urmează săpt. 4-5).

## Principii arhitecturale

Vezi [`03-decisions/2026-05-15-architectural-principles.md`](03-decisions/2026-05-15-architectural-principles.md):

- **Raw-first**: datele se păstrează cât mai aproape de forma SUMAL
  originală; transformările sunt explicite și documentate, nu ascunse.
- **Layered**: raw → staging → normalizat (fără warehouse complexity).
- **Fără optimizare prematură**: fără orchestration, fără materialized
  views, fără abstracții enterprise până când nu e nevoie concretă.
- **Flux = ipoteză**: relațiile inter-etape se validează prin date.

## De ce stack-ul ales

- **PostgreSQL + straturi**: fișierele brute au inconsistențe (encoding
  UTF-16 LE, format numeric mixt US/RO, coloane „Unnamed"). Stratul raw
  JSONB permite ingestie rezilientă; staging-ul tipează; normalizatul dă
  semantică curată.
- **Python + pandas**: profilare și curățare rapidă a fișierelor brute.
- **Next.js**: ecosistem familiar, deploy ușor, rendering interactiv
  (Recharts pentru grafice simple).

## Stare actuală (2026-05-21)

| Componentă | Stare |
|---|---|
| Ingestie raw → JSON | Funcțională (`etl/import_raw_csv.py`) — opțională |
| Staging (24 tabele) | **Complet** |
| Normalizat (14 tabele) | **Complet** — ~2.7M rânduri |
| Validare cross-stage | **Complet** — 10 insighturi |
| View-uri analitice | 7 view-uri (`db/views/30-views-analytics.sql`) |
| Frontend | Neînceput (urmează) |

## Pentru cititor

`docs/` se citește în ordine numerică. Index complet și clasificare:
[`README.md`](README.md). Deciziile punctuale (cu data) sunt în
[`03-decisions/`](03-decisions/). Discovery trail-ul (ipoteze infirmate)
este în [`10-reconciliation-audit.md`](10-reconciliation-audit.md).
