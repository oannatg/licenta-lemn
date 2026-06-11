# Documentație — index și hartă

> Acest index clasifică toate documentele proiectului. Reconciliat
> 2026-05-21. Pentru detalii despre ce s-a schimbat și de ce, vezi
> [`10-reconciliation-audit.md`](10-reconciliation-audit.md).

## Cum să folosești această documentație

- **Pentru a înțelege proiectul rapid**: citește `00` → `01` → `05`.
- **Pentru a scrie lucrarea de licență**: vezi „Mapare docs → capitole" mai jos.
- **Pentru a înțelege CUM s-a ajuns la concluzii** (discovery trail):
  `10-reconciliation-audit.md` + `03-decisions/` (în ordine cronologică).

## Clasificare

### 📌 Source of truth (stare curentă — autoritare)

Acestea reflectă înțelegerea curentă. Dacă există conflict, ACESTEA câștigă.

| Doc | Conținut |
|---|---|
| [`00-overview.md`](00-overview.md) | Imagine de ansamblu: ce e proiectul, flux, stack, stare |
| [`01-data-sources.md`](01-data-sources.md) | Sursele SUMAL, ce e BLR, etapele, formatare |
| [`02-pipeline.md`](02-pipeline.md) | Pipeline ETL pe straturi, bug-uri de formatare rezolvate |
| [`05-semantic-analysis.md`](05-semantic-analysis.md) | Maparea fișierelor canonice + flux conceptual (ipoteză) |
| [`07-schema.md`](07-schema.md) | Schema DB completă (raw/staging/normalized) |

### 📊 Supporting (analize-snapshot)

Rezultate la un moment dat. Valoare de referință + material pentru lucrare.

| Doc | Conținut |
|---|---|
| [`08-pipeline-validation.md`](08-pipeline-validation.md) | Cifre validate ale ETL-ului per etapă |
| [`09-insights.md`](09-insights.md) | 10 insighturi cross-stage (material narativ) |
| [`11-balr-conceptual-analysis.md`](11-balr-conceptual-analysis.md) | Reverse-engineering conceptual al platformei BLR + validări |
| [`12-frontend-architecture-proposal.md`](12-frontend-architecture-proposal.md) | Propunere arhitectură frontend + structură scrollytelling |
| [`13-scrollytelling-research.md`](13-scrollytelling-research.md) | Best practices scrollytelling/data storytelling, aplicate (ritm, pacing, tranziții, layout) |
| [`14-frontend-status.md`](14-frontend-status.md) 🔄 | **LIVING** — istoricul implementării frontend, pași 1–7 (pre-pivot, păstrat ca discovery trail) |
| [`15-frontend-pivot-2026-06-01.md`](15-frontend-pivot-2026-06-01.md) | **Pivot decizie** — reașezare frontend ca platformă de analiză, nu articol editorial |
| [`16-frontend-v2-shadcn-setup.md`](16-frontend-v2-shadcn-setup.md) | **Fundație nouă** — boilerplate shadcn (preset `b2D2Qo97Q`) în `frontend-v2/`, paralel cu `frontend/` |
| [`17-sankey-flux-tehnologic.md`](17-sankey-flux-tehnologic.md) | **Sankey expandabil** — secțiunea „Flux tehnologic" în `frontend-v2/`: vedere simplă BLR-like + expand la etapele reale SUMAL (model, contabilizare, incertitudini) |
| [`18-validare-numerica-blr-2024.md`](18-validare-numerica-blr-2024.md) | **Validare numerică** — pipeline-ul nostru vs BLR 2024, nod cu nod (totaluri import/export identice; finding-uri de clasificare) |
| [`19-pp-inflow-investigation.md`](19-pp-inflow-investigation.md) | **Investigație PP** — nu putem demonstra intrări fizice în Platforma Primară; statutul PP→PF/PJ/Export = suprapunere de ledger, nu recirculare (definiții oficiale BLR p.6–7) |
| [`20-reconciliere-noduri-finale-blr.md`](20-reconciliere-noduri-finale-blr.md) | **Reconciliere TOATE nodurile** vs BLR 2024 — marginile (intrări + utilizare) se reconciliază cvasi-exact; nodurile intermediare (fasonat/sortat/prelucrat) NU (reconstrucții BLR, gross vs net) |
| [`21-flux-geografic.md`](21-flux-geografic.md) | **Flux geografic** — hărți intern (județ↔județ) + extern (țară↔România) în `frontend-v2` (`/flux-geografic`) |
| [`22-flux-tendinte.md`](22-flux-tendinte.md) | **Tendințe și evoluții** — evoluția lunară 2024 (stocuri, intrări/ieșiri, transformare) în `frontend-v2` (`/flux-tendinte`) |
| [`23-insighturi-pagina-principala.md`](23-insighturi-pagina-principala.md) | **Insighturi homepage** — verificare + corecții ale cifrelor narative vs DB la zi + insighturi noi |
| [`24-pagina-principala-overview.md`](24-pagina-principala-overview.md) | **Pagina principală (Overview)** — scrollytelling care întregește Sankey-ul pe scroll (arhitectură „pânză fixă", întregire reversibilă, coregrafie carduri) |
| [`25-pagina-metodologie.md`](25-pagina-metodologie.md) | **Pagina Metodologie** — conținutul public complet pentru `/metodologie` (draft de revizuit): platformă, sursa datelor, construcția fluxurilor, limitări, FAQ |
| [`reference/canonical-headers.txt`](reference/canonical-headers.txt) | Coloanele reale per fișier canonic |

### 🔄 Living (se actualizează continuu)

| Doc | Conținut |
|---|---|
| [`04-open-questions.md`](04-open-questions.md) | Întrebări deschise (rezolvate marcate `[x]`) |
| [`06-roadmap.md`](06-roadmap.md) | Plan pe 6 săptămâni + status |
| [`10-reconciliation-audit.md`](10-reconciliation-audit.md) | Audit + discovery trail (acest pass) |

### 🗳️ Decision log (datat, append-only — discovery trail)

Deciziile cu data luării. NU se modifică retroactiv; ipotezele superseded
primesc header de avertizare, dar reasoning-ul rămâne.

| Doc | Stare |
|---|---|
| [`03-decisions/2026-05-14-initial-structure.md`](03-decisions/2026-05-14-initial-structure.md) | Valid (structură repo) |
| [`03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md`](03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md) | ⚠️ Parțial superseded (ipoteza „BLR = Balanța Lemnului Rotund") |
| [`03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md`](03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md) | Valid (BLR=platformă, PP, raw-first) |
| [`03-decisions/2026-05-15-architectural-principles.md`](03-decisions/2026-05-15-architectural-principles.md) | Valid (layered, fără over-engineering) |
| [`03-decisions/2026-05-15-expediere-3-files-same-data.md`](03-decisions/2026-05-15-expediere-3-files-same-data.md) | Valid (3 fișiere = același flux) |
| [`03-decisions/2026-05-15-stoc-anomaly-romanian-format.md`](03-decisions/2026-05-15-stoc-anomaly-romanian-format.md) | Valid (format RO pe stoc) |

### 🗄️ Archived / deprecated (păstrate pentru istoric)

| Doc | De ce |
|---|---|
| [`flow-original.md`](flow-original.md) | Modelul naiv original în 3 etape. Punctul de plecare. Superseded de `05`. |

## Mapare docs → capitole lucrare de licență

Sugestie de structură (din `09-insights.md` §Concluzii):

| Capitol lucrare | Docs sursă |
|---|---|
| 1. Context și motivație | `00-overview`, `flow-original` (ca punct de plecare) |
| 2. Datele și sursele | `01-data-sources`, `05-semantic-analysis` |
| 3. Metodologie & pipeline | `02-pipeline`, `07-schema`, `10-reconciliation-audit` (discovery trail) |
| 4. Validare și insighturi | `08-pipeline-validation`, `09-insights` |
| 5. Vizualizare | `12-frontend-architecture-proposal`, `17-sankey-flux-tehnologic`, `21-flux-geografic`, `22-flux-tendinte`, `24-pagina-principala-overview` + (frontend) |
| 5b. Comparație cu BLR | `11-balr-conceptual-analysis`, `18-validare-numerica-blr-2024` (diferențiator academic) |
| 6. Concluzii și limite | `04-open-questions`, `10-reconciliation-audit` §C |
| Anexă: deciziile tehnice | `03-decisions/*` |

> **Valoare academică specială**: `10-reconciliation-audit.md` §C
> (ipoteze invalidate) și `03-decisions/` documentează **procesul real de
> cercetare** — cum s-a rafinat înțelegerea prin analiză de date, nu prin
> presupuneri. Acesta e un diferențiator de calitate pentru lucrare.
