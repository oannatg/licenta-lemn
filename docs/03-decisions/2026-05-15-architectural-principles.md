# 2026-05-15 — Principii arhitecturale ale proiectului

## Context

După clarificările despre BLR (date pre-procesate, nu raw SUMAL) și
discuția despre schema DB, este momentul să fixăm câteva principii
arhitecturale **explicit**, ca să nu fie reinventate de fiecare dată
când luăm o decizie tehnică.

## Principiul 1 — Raw-first

**Datele se păstrează cât mai aproape de forma lor SUMAL originală.**
Niciun ETL nu aplică în secret transformări care simplifică sau
reinterpretează datele. Toate transformările sunt:

- documentate explicit într-un mapping coloană CSV → coloană tabel,
- aplicate la pas individual în pipeline-ul ETL, cu nume clar,
- versionate în git.

**Corolar**: oriunde există atât o variantă raw SUMAL cât și o variantă
BLR-procesată a aceleași informații, **alegem raw SUMAL ca canonic**.
Variantele BLR rămân doar pentru cross-check sau pentru etape unde
nu există alternativă (platformă/depozit transformări, comercializare
BLR — total 6 fișiere).

**Motivație**: scopul proiectului este să arate **ce e cu adevărat în
datele SUMAL**, inclusiv ambiguități și complexități pe care platforma
BLR existentă le-a simplificat. Dacă reproducem aceleași simplificări,
proiectul își pierde diferențiatorul față de BLR.

## Principiul 2 — Layered: raw → staging → normalizat

**Trei straturi clare, fiecare cu responsabilitate distinctă.**

```
data/raw/folder_csv/*.csv          ← origin: 1.2 GB CSVs primite
       │
       │ ETL: extract & basic typing
       ▼
┌──────────────────────────────────┐
│  LAYER 1: RAW                    │
│  Tabel `raw_rows` (JSONB)        │
│  - 1 rând per linie CSV          │
│  - 0 transformări                │
│  - meta: batch_id, file_id       │
│  Purpose: idempotent re-load     │
└──────────────────────────────────┘
       │
       │ ETL: filter year=2024, fix types,
       │      normalize judet/specie names,
       │      drop "Total" rows
       ▼
┌──────────────────────────────────┐
│  LAYER 2: STAGING                │
│  Tabel `staging_<file_slug>`     │
│  - 1 tabel per fișier canonic    │
│  - tipuri stricte (NUMERIC, etc.)│
│  - aceleași coloane ca CSV       │
│  - filtrat la 2024               │
│  Purpose: input curat per fișier │
└──────────────────────────────────┘
       │
       │ ETL: semantic mapping
       │      (one staging table →
       │       one normalized table)
       ▼
┌──────────────────────────────────┐
│  LAYER 3: NORMALIZAT PER ETAPĂ   │
│  Tabele:                         │
│  - volum_autorizat               │
│  - expediere_apv_pf_pj           │
│  - expediere_apv_depozit         │
│  - expediere_apv_pp_depozit      │
│  - expediere_pp_depozit          │
│  - transformare_platforma        │
│  - transformare_depozit          │
│  - produs_finit_inventar         │
│  - procesare_rezultat            │
│  - comercializare_apv_pfpj       │
│  - comercializare_platforma_blr  │
│  - comercializare_depozit_blr    │
│  - comercializare_certificat_lr  │
│  - stoc_apv                      │
│  - stoc_depozit                  │
│  - pierderi                      │
│  - consum_propriu                │
│  - export_depozit                │
│  - export_pp                     │
│  - import_aviz                   │
│  - import_rulaj                  │
│  - miscare_inter_depozit         │
│  - dim_cod_fiscal (reference)    │
│  Purpose: queries semantice      │
└──────────────────────────────────┘
       │
       │ EVENTUAL (Layer 4 = analytics)
       │ - doar dacă devine necesar
       │ - view materializate sau tabele agregate
       │ - pentru queries lente specifice UI
       ▼
       (NU acum)
```

### De ce această împărțire

- **Raw**: salvgardare. Dacă greșim ceva mai târziu, putem reconstrui de
  la zero fără să refacem ingestia. Stocăm exact ce-am primit, în JSONB
  ca să nu pierdem coloane.
- **Staging**: validare. Aici scoatem rândurile „Total"/„Grand Total",
  fix-uim tipurile, filtram pe an. O singură transformare per fișier;
  ușor de testat și debug-at.
- **Normalizat**: queries semantice. Aici codul SQL al frontend-ului
  trăiește, are nume citibile, există un singur loc pentru fiecare
  concept (vehicule pentru rapoarte, JOIN-uri, etc.).

### Layer 4 (analytics/fact) — amânat

**NU vom construi un single fact table cu JSONB acum**. Motivele:

- Scrollytelling-ul + vizualizările simple/clare ale licenței nu cer
  cross-stage queries complexe care să justifice un fact table.
- Tabelele normalizate per etapă sunt **mai ușor de documentat academic**
  (un capitol = un tabel = un concept clar).
- JSONB-ul ascunde structura; pentru o lucrare academică e dezavantaj.
- Dacă apar nevoi specifice de viz (de ex. comparare totaluri pe etape),
  facem view-uri SQL ad-hoc sau tabele agregate punctuale — NU un model
  generic in advance.

**Trigger pentru Layer 4** (dacă apare): o vizualizare/insight necesită
o query care face UNION peste >3 tabele normalizate, repetată la fiecare
pagină load, și e lentă. Atunci materializăm un view.

## Principiul 3 — Flow conceptual = ipoteză operațională

Diagrama fluxului forestier (APV → PP → Depozit etc.) din
`docs/05-semantic-analysis.md` este o **reprezentare provizorie** bazată
pe analiza numelor de fișiere și a structurii. **Nu o tratăm ca adevăr.**

**Reguli derivate**:

- Tabelele normalizate per etapă **reflectă conținutul fișierelor**, NU
  presupuneri despre cum se leagă etapele.
- FK-urile inter-tabele (de ex. expediere → autorizare) sunt **opționale**
  și se introduc doar după validare din date.
- Relațiile platformă ↔ depozit, APV → PP → depozit, etc. se descoperă
  prin queries (JOIN cu sume, comparații), NU prin structura DB.

**Cu alte cuvinte**: schema DB e fidelă datelor, interpretarea fluxului
se face la nivelul aplicației / scrollytelling-ului, nu „înghețat" în DB.

## Principiul 4 — Vizualizare: scrollytelling > Sankey

User-ul a optat pentru:
- **scrollytelling** (narațiune ghidată cu scroll),
- **vizualizări simple și foarte clare**,
- **explorare semantică gradată** a etapelor.

**NU** Sankey diagram complex (greu de urmărit, nu se aliniază cu „raw-first":
forțează agregări).

**Implicație pentru schema**: nu optimizăm DB-ul pentru queries Sankey
(care ar cere un fact table single). Fiecare secțiune scrollytelling
poate trage din una sau două tabele normalizate.

## Implicații pentru schema concretă (urmează ca docs/07-schema.md)

Cu aceste principii fixate, schema concretă va fi:

- 22+ tabele normalizate, una pe fișier canonic (cu mici excepții, de
  ex. cele 4 fișiere import/export pot fi consolidate).
- Tabele dim_* doar dacă apare nevoie clară (eventual `dim_cod_fiscal`
  pentru link cu numele firmelor).
- Encoding TEXT inline pentru judet, specie, sortiment (no `dim_judet`
  table) — normalizate la nivelul ETL.
- Coloana `luna SMALLINT` (1-12), `an SMALLINT` (constant 2024 acum, dar
  păstrat ca rezervă).
- Coloana `source_file TEXT` și `source_type TEXT` (raw_sumal / blr_processed)
  în fiecare tabel normalizat — pentru trasabilitate.

Detaliile SQL se scriu în `docs/07-schema.md` și `db/schema/10-normalized.sql`
după aprobarea acestor principii.
