# 10 — Reconciliation audit (2026-05-21)

> **Scop**: înainte de a începe frontend-ul, am făcut un pass complet de
> reconciliere a documentației. Acest document:
> 1. inventariază toate docs și le clasifică;
> 2. identifică inconsistențele dintre docs;
> 3. urmărește ipotezele invalidate (discovery trail-ul proiectului);
> 4. listează propagarea conclusiilor confirmate.
>
> **Principiu**: NU ștergem reasoning istoric. Ipotezele invalidate sunt
> parte din valoarea academică a proiectului — arată cum s-a rafinat
> înțelegerea prin analiză de date, nu prin presupuneri.

## A. Clasificarea documentației

### Source of truth (stare curentă — se țin la zi)

| Doc | Rol | Stare la 2026-05-21 |
|---|---|---|
| `00-overview.md` | Imagine de ansamblu a proiectului | **Reconciliat** (era flux 3 etape, latin1, firmă unică) |
| `01-data-sources.md` | Sursele de date și etapele | **Reconciliat** (era BLR=județ, foldere șterse) |
| `02-pipeline.md` | Pipeline-ul ETL | **Reconciliat** (era „pipeline neînceput", latin1 în corp) |
| `05-semantic-analysis.md` | Maparea fișierelor canonice + flow | Curent (actualizat iterativ) |
| `07-schema.md` | Schema DB pe straturi | Curent |
| `04-open-questions.md` | Întrebări deschise (viu) | Curent |
| `06-roadmap.md` | Plan (viu) | Curent |
| `README.md` | Index de navigare | Nou (2026-05-21) |

### Supporting (analize-snapshot — valoare la momentul scrierii)

| Doc | Rol |
|---|---|
| `08-pipeline-validation.md` | Rezultate validate ale ETL-ului (cifre) |
| `09-insights.md` | 10 insighturi cross-stage |
| `reference/canonical-headers.txt` | Snapshot al coloanelor reale per fișier |

### Decision log (datat, append-only — discovery trail)

| Doc | Conține ipoteze superseded? |
|---|---|
| `03-decisions/2026-05-14-initial-structure.md` | Nu (decizii de structură repo, încă valide) |
| `03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md` | **DA** — ipoteza „BLR = Balanța Lemnului Rotund" (metodologie). Corectată 2026-05-15. Header de avertizare adăugat. |
| `03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md` | Curent (corectează BLR + PP) |
| `03-decisions/2026-05-15-architectural-principles.md` | Curent |
| `03-decisions/2026-05-15-expediere-3-files-same-data.md` | Curent |
| `03-decisions/2026-05-15-stoc-anomaly-romanian-format.md` | Curent |

### Archived / deprecated (păstrate pentru istoric)

| Doc | De ce arhivat |
|---|---|
| `flow-original.md` | Nota originală a utilizatorului — modelul naiv în 3 etape. Punctul de plecare al proiectului, superseded de `05-semantic-analysis.md`. Header ARHIVAT adăugat. NU se șterge — e startul discovery trail-ului. |

## B. Inconsistențe identificate (și rezolvate)

| # | Inconsistență | Docs afectate | Rezolvare |
|---|---|---|---|
| 1 | **Flux 3 etape** vs. flux real ~12 etape (cu PP, expediere ×4 trasee, comercializare ×4, etc.) | 00, 01, flow-original | 00, 01 reconciliate; flow-original arhivat; sursa corectă = 05-semantic |
| 2 | **BLR = județ** (Bistrița/Brașov) vs. platforma „Balanța Lemnului în România" | 01 | 01 reconciliat; sursa = decizia 2026-05-15-blr-pp |
| 3 | **BLR = „Balanța Lemnului Rotund"** (metodologie subset 43%) vs. platformă pre-procesată | decizia 2026-05-14 | Header superseded adăugat; sursa = decizia 2026-05-15-blr-pp |
| 4 | **encoding latin1** vs. UTF-16 LE | 00, 01, 02 (corp) | 00, 01, 02 reconciliate |
| 5 | **format numeric US universal** vs. 22 US + 2 RO (stoc) | 02 | 02 reconciliat; sursa = decizia 2026-05-15-stoc-anomaly |
| 6 | **„firmă reală" unică** vs. date naționale SUMAL (42 județe) | 00, 01, 02 | 00, 01, 02 reconciliate |
| 7 | **„pipeline neînceput / normalizare în lucru"** vs. 24/24 fișiere procesate | 00, 02 | 00, 02 reconciliate |
| 8 | Referințe la foldere/fișiere șterse (`outputs/comparatii_output/`, `intrari/`, `depozit_BLR_..._.csv` nume greșit) | 00, 01 | 00, 01 reconciliate |

## C. Ipoteze invalidate — discovery trail

Acesta este nucleul valorii academice. Fiecare rând arată cum o ipoteză
inițială (bazată pe nume de fișiere sau presupuneri) a fost **infirmată
prin analiză de date**.

### C1. „BLR este un județ"
- **Ipoteză inițială** (2026-05-14): BLR = județul Bistrița sau Brașov.
- **Test**: agregare per județ în toate fișierele BLR.
- **Rezultat**: toate fișierele BLR conțin **42 de județe** → BLR nu e județ.
- **Corectat în**: decizia 2026-05-14 (parțial) + 2026-05-15-blr-pp (final).

### C2. „BLR = Balanța Lemnului Rotund, subset metodologic ~43%"
- **Ipoteză** (2026-05-14): BLR autorizat e un subset restrictiv (~43% din volum).
- **Cauza erorii**: bug de format numeric (lipsa `thousands=','`) care a
  aruncat silent valorile mari → Σ BLR calculat 4.2M în loc de 18.2M.
- **Test corectat**: cu `thousands=','`, Σ BLR / Σ volum = 0.9833 (~98%).
- **Apoi**: utilizatorul a confirmat că BLR = platforma „Balanța Lemnului în
  România" (parteneriat MMAP) — fișierele BLR sunt **date pre-procesate**.
- **Corectat în**: decizia 2026-05-15-blr-pp. Header pe decizia 2026-05-14.

### C3. „Categoria «Tăieri în vegetație din afara f.f.» lipsește din BLR"
- **Ipoteză** (2026-05-15, prima): diferența 1.7% se explică prin această
  categorie absentă din BLR.
- **Test**: utilizatorul a observat că categoria EXISTĂ în BLR (în coloanele
  NATURA PRODUS și FEL TAIERE, doar NaN în Proprietar Categorie).
- **Rezultat**: ambele fișiere au aceleași 12 categorii; diferența 1.7% e
  distribuită uniform, nu localizată.
- **Lecție**: caută o valoare în TOATE coloanele înainte de a o declara absentă.
- **Corectat în**: decizia 2026-05-14 (secțiune RE-REVIZUITĂ).

### C4. „PRODUS FINIT și rezultat din produs finit = același eveniment"
- **Ipoteză** (2026-05-14): aceeași informație din perspective diferite.
- **Test**: analiza coloanelor — `rezultat` are 2 perechi sortiment
  (primar + secundar/byproduct), fără COD FISCAL, luni în engleză.
- **Rezultat**: obiecte semantice distincte. PRODUS FINIT = inventar per
  firmă; rezultat = jurnal procesare cu byproduct.
- **Corectat în**: 05-semantic (Etapa 5) + decizia 2026-05-15-architectural.

### C5. „3 fișiere expediere APV→DEPOZIT = 3 fluxuri logistice distincte"
- **Ipoteză** (2026-05-15): APV→depozit direct vs. APV→PP→depozit vs.
  PP→depozit = trasee separate.
- **Test**: sume per (lună, județ) — identice la <0.01%.
- **Rezultat**: 3 proiecții ale aceluiași flux, la granularități diferite.
- **Implicație**: pentru balanțe folosim un singur traseu (apv_depozit_direct).
- **Corectat în**: decizia 2026-05-15-expediere.

### C6. „PP = etapă fizică intermediară (Platformă Primară)"
- **Ipoteză** (2026-05-15): PP e o etapă logistică separată între APV și depozit.
- **Status**: PARȚIAL infirmat. Dacă cele 3 fișiere coincid numeric, fie
  TOATE expedițiile trec prin PP (PP implicit), fie PP e doar un concept de
  raportare. **Rămâne MEDIUM confidence** — necesită confirmare expert.
- **Documentat în**: decizia 2026-05-15-expediere (ipoteze A/B).

### C7. „Stoc depozit = 1.58 miliarde m³"
- **Ipoteză tranzitorie** (2026-05-15): anomalie de unități sau dublu-count.
- **Test**: inspecția raw a stringurilor → format românesc (`39,00` = 39.00).
- **Rezultat**: doar fișierele de stoc folosesc format RO; citite cu format
  US, valorile erau inflate ×17. După fix: 80.3M m³ (plauzibil).
- **Corectat în**: decizia 2026-05-15-stoc-anomaly.

## D. Lecție transversală — formatarea SUMAL e inconsistentă

Trei bug-uri de formatare în aceeași perioadă (encoding UTF-16, thousands
US, format RO pe stoc) arată un pattern: **datele SUMAL au inconsistențe de
formatare invizibile la inspecție superficială**. Orice sumă care „pare
greșită" trebuie verificată prin comparare cu rândul Grand Total dacă există.

Aceasta e o concluzie metodologică importantă pentru lucrare: justifică
principiul „raw-first" și transparența metodologică ca diferențiator față de
platforma BLR existentă (care ascunde aceste corecții).

## E. Acțiuni de propagare efectuate (2026-05-21)

1. `00-overview.md` — rescris pentru starea curentă (flux complet, UTF-16,
   date naționale, status pipeline complet). Link-uri către decizii.
2. `01-data-sources.md` — BLR=platformă, date naționale SUMAL, toate etapele,
   notă despre folderele șterse.
3. `02-pipeline.md` — pipeline complet (nu „neînceput"), encoding+format
   corecte, arhitectura pe straturi.
4. `flow-original.md` — header ARHIVAT (model naiv original, superseded).
5. `2026-05-14-autorizare-canonical-and-blr-meaning.md` — header superseded
   pe ipoteza „Balanța Lemnului Rotund".
6. `README.md` — index nou de navigare.

Toate edit-urile păstrează istoricul în git; reasoning-ul vechi rămâne în
decizii datate și în acest audit.
