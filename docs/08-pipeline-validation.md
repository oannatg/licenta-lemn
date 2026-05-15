# 08 — Validare pipeline (Tier 0+1 done)

> Status la sfârșitul sesiunii 2026-05-15: pipeline-ul end-to-end pentru
> etapa AUTORIZARE este funcțional și validat numeric.

## Stack validat

```
data/raw/folder_csv/volum autorizat 2024 cu natura produs.csv
            │
            │ etl/load_staging_autorizare.py
            │ (UTF-16 LE + thousands="," + drop Total + parse luna)
            ▼
staging_autorizare         (220,020 rânduri, Σ = 18,536,180.23 m³)
            │
            │ etl/normalize_autorizare.py
            │ (INSERT...SELECT cu rename coloane)
            ▼
norm_volum_autorizat       (220,020 rânduri, Σ = 18,536,180.23 m³)
```

## Cifre de validare

- **220,020 rânduri** (după excluderea rândului „Grand Total").
- **Σ volum_mc = 18,536,180.23 m³** — match exact cu calculul de referință
  făcut manual de utilizator (vezi `03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md`).
- **42 județe** cu diacritice corecte (`ARGEȘ`, `BACĂU`, `BISTRIȚA-NĂSĂUD`,
  `BRAȘOV`, `BRĂILA`, etc.) — confirmă fix-ul UTF-16 LE în producție.
- **12 luni** acoperite, toate cu volum > 0.
- **12 categorii NATURA PRODUS** distincte (inclusiv „Tăieri în vegetație
  din afara f.f.").

## Primele observații cantitative (material pentru lucrare)

### Distribuție lunară

| Luna | Rânduri | Σ volum_mc |
|------|---------|------------|
| 1 (ian)  | 17,260 | 1,700,489 |
| 2 (feb)  | 19,468 | 1,820,424 |
| 3 (mar)  | 19,286 | 1,712,723 |
| 4 (apr)  | 16,916 | 1,491,908 |
| 5 (mai)  | 15,572 | 1,478,047 |
| 6 (iun)  | 14,698 | 1,268,335 |
| 7 (iul)  | 17,146 | 1,421,465 |
| 8 (aug)  | 16,802 | 1,228,016 |
| **9 (sep)** | **23,702** | **2,067,660** ← peak |
| 10 (oct) | 23,592 | 1,808,166 |
| 11 (nov) | 21,192 | 1,583,730 |
| 12 (dec) | 14,386 |   955,217 |

Observații:
- **Septembrie e vârful** atât ca număr de autorizări (23.7k) cât și ca
  volum (2.07M m³). Octombrie e a doua. Sezonalitatea forestieră.
- Decembrie e minimul atât ca rânduri cât și ca volum.
- Există un mic „vârf de iarnă" (ianuarie + februarie + martie) — probabil
  exploatări în sezonul rece când fondul forestier e mai accesibil.

### Top 5 categorii NATURA PRODUS

| NATURA PRODUS | Rânduri | Σ volum_mc | % din total |
|---|---|---|---|
| Principale codru | 47,546 | 6,596,339 | 35.6% |
| Produse accidentale | 42,270 | 5,258,571 | 28.4% |
| Produse secundare | 47,572 | 3,564,355 | 19.2% |
| Tăieri în vegetație din afara f.f. | 20,698 | 1,064,217 | 5.7% |
| Lucrări de conservare | 8,990 | 754,084 | 4.1% |

Observații:
- „Principale codru" + „Produse accidentale" + „Produse secundare" = ~83%
  din volumul autorizat. Restul (~17%) e împrăștiat pe 9 categorii.
- „Produse accidentale" 28.4% e neașteptat de mare — merită explorat
  semantic (calamități? doborâturi de vânt? boli?).
- „Tăieri în vegetație din afara f.f." = 5.7% — categoria absentă în BLR.
  Confirmă diferența 1.7% raportată inițial (alte categorii contribuie
  cu fracții).

### Top 5 specii (după volum)

| Specie | Σ volum_mc | % din total |
|---|---|---|
| Fag | 5,846,566 | 31.5% |
| Molid | 5,689,438 | 30.7% |
| Brad | 1,581,518 | 8.5% |
| Carpen | 789,078 | 4.3% |
| Gorun (L) | 571,983 | 3.1% |

Observații:
- Fag + Molid + Brad = ~71% din volumul autorizat. Foioase + rășinoase
  dominante.
- Distribuția se aliniază cu structura pădurilor României (zone de
  deal/munte: fag și rășinoase).

## Pattern ETL validat — replicabil

Codul a confirmat că pattern-ul `load_staging_<etapa>.py +
normalize_<etapa>.py` funcționează end-to-end. Pentru fiecare nouă etapă:

1. Adaugă un fișier `etl/load_staging_<etapa>.py` (~70 linii — boilerplate
   în `_common.py`, restul = column mapping specific).
2. Adaugă un fișier `etl/normalize_<etapa>.py` (~50 linii — INSERT...SELECT
   cu rename coloane).
3. Run, verify counts și sume.

Idempotența garantată de `DELETE WHERE source_file=...` la fiecare
rulare.

## Note tehnice descoperite la rulare

- **psql nu e în PATH**: pe această stație, binarul Postgres e la
  `/Library/PostgreSQL/18/bin/psql`. Comenzile SQL ad-hoc se rulează cu
  path complet sau prin `psycopg2`.
- **DB version**: PostgreSQL 18.3 (Apple Silicon), DB-ul se cheamă
  `licenta_lemn` pe `localhost:5432`, user `postgres`.
- **raw_rows are 5.6M rânduri reziduale** din rularea veche cu encoding
  buggy (latin1). Sunt date corupte la diacritice. Pipeline-ul actual nu
  le folosește. Decizie deschisă: TRUNCATE acum sau lăsate ca artefact
  istoric? Vezi `04-open-questions.md`.

## EXPEDIERE pipeline (2026-05-15, sesiunea 2)

### Stack validat

```
4 CSV-uri SUMAL (3 cu pivot 2023/2024, 1 cu year+volum separate)
            │
            │ etl/load_staging_expediere.py
            ▼
4 staging tables (staging_expediere_*)
            │
            │ etl/normalize_expediere.py (INSERT...SELECT cu traseu discriminator)
            ▼
norm_expediere (787,961 rânduri, Σ 44,286,438.63 m³ — vezi notă overlap)
```

### Cifre per traseu

| Traseu               | Rânduri  | Σ volum_mc       |
|----------------------|----------|------------------|
| `apv_pf_pj`          | 333,579  | 4,805,318.27 m³  |
| `apv_depozit_direct` | 194,905  | 13,160,467.60 m³ |
| `apv_pp_depozit`     | 152,081  | 13,160,467.51 m³ |
| `pp_depozit`         | 107,396  | 13,160,185.25 m³ |

### Descoperire majoră: 3 traseuri = același flux

Cele 3 traseuri APV→DEPOZIT au sume **identice până la 0.01%**, dar
număr de rânduri diferit. **NU sunt 3 fluxuri distincte** — sunt 3
proiecții ale aceluiași set, la niveluri diferite de granularitate.

Detalii:
[03-decisions/2026-05-15-expediere-3-files-same-data.md](03-decisions/2026-05-15-expediere-3-files-same-data.md).

**Pentru queries de balanță**: folosim `WHERE traseu IN ('apv_pf_pj',
'apv_depozit_direct')` ca să evităm triple-counting.

### Primul insight cantitativ: coverage autorizat → expediat

```
Σ autorizat 2024              = 18,536,180.23 m³
Σ expediat APV → PF-PJ        =  4,805,317.74 m³
Σ expediat APV → DEPOZIT      = 13,160,467.60 m³
─────────────────────────────────────────────────
Σ expediat total APV          = 17,965,785.34 m³
Coverage                      = 96.9%
Gap (autorizat - expediat)    =    570,395 m³ (3.1%)
```

**Acest gap de 3.1% este material narativ pentru lucrare.** Posibile
explicații:
- Autorizări nefolosite la momentul exportului datelor;
- Categorii care nu trec prin „expediere" oficială (consum local imediat?);
- Pierderi/diferențe procesate separat.

De rafinat în săptămâna 3 (validare cross-stage).

## TRANSFORMARE pipeline (2026-05-15, sesiunea 2)

4 fișiere → 2 tabele normalizate (separate per principiul user: platforma și depozit nu se unifică).

### Bug găsit și corectat

În `etl/load_staging_transformare.py`, helper-ul `_find_volume_col` era apelat
**după** ce `df["_luna"]` fusese adăugat la DataFrame. Fallback-ul „last column"
returna `_luna` (number) în loc de coloana de volum reală.

Rezultatul inițial buggy: 3 din 4 fișiere au sumat numerele de lună în loc de
volum. Reparat prin mutarea apelului `_find_volume_col` ÎNAINTE de orice
coloană helper. Acum sumele sunt corecte.

### Cifre validate

| Tabel norm | Operațiune | Rânduri | Σ volum_mc |
|---|---|---|---|
| `norm_transformare_platforma` | Sortare | 43,775 | 3,435,557 |
| `norm_transformare_platforma` | Tocare | 1,725 | 50,439 |
| **Total platformă** | | **45,500** | **3,485,997** |
| `norm_transformare_depozit` | Debitare | 88,188 | 10,178,342 |
| `norm_transformare_depozit` | Sortare | 40,751 | 7,700,234 |
| `norm_transformare_depozit` | Tocare | 11,340 | 2,947,243 |
| **Total depozit** | | **140,279** | **20,825,818** |

Observație: la depozit, **același lemn** poate trece prin Sortare + Debitare —
suma totală 20.8M e o agregare a evenimentelor, NU o cantitate fizică unică.

## COMERCIALIZARE pipeline (2026-05-15, sesiunea 2)

4 fișiere → `norm_comercializare` cu coloana `context`.

### Cifre validate

| Context | Rânduri | Σ volum_mc |
|---|---|---|
| `apv_pf_pj` | 276,323 | 4,805,318 |
| `platforma_blr` | 108,817 | 4,658,383 |
| `depozit_blr` | 163,063 | 5,246,770 |
| `certificat_lr` | 478,252 | 17,845,124 |
| **Total** | **1,026,455** | **32,555,595** |

### Descoperire semantică: apv_pf_pj = expediere apv_pf_pj

```
Σ expediere apv_pf_pj      = 4,805,318 m³
Σ comercializare apv_pf_pj = 4,805,318 m³  (diff = 0.42 m³, < 0.001%)
```

Pentru fluxul **APV → PF-PJ direct**, „expediere" și „comercializare" sunt
**același eveniment**. Lemnul iese din APV vândut direct la o persoană —
e și expediat, și comercializat simultan. Pentru balanță îl numărăm **o
singură dată** (e.g., îl folosim ca „comercializare" iar la „expediere"
îl excludem, sau invers).

`certificat_lr` (17.8M m³) este o categorie distinctă cu metodologie proprie
(certificat de lemn rotund). Overlap cu celelalte 3 contexte = open question.

## Status Tier 0+1 — Tabele populate (5 normalized)

| Tabel | Rânduri | Σ volum_mc |
|---|---|---|
| `norm_volum_autorizat` | 220,020 | 18,536,180 |
| `norm_expediere` (4 trasee) | 787,961 | 44,286,439 |
| `norm_transformare_platforma` | 45,500 | 3,485,997 |
| `norm_transformare_depozit` | 140,279 | 20,825,818 |
| `norm_comercializare` (4 contexte) | 1,026,455 | 32,555,595 |

**~2.2M rânduri** în 5 tabele normalizate. ETL-ul a procesat 12 fișiere din
24 canonice. Tier 2 are 11 fișiere rămase, Tier 3 are 1.

## Comenzi de referință (pentru sesiuni viitoare)

```bash
# 1. Aplică schema (idempotent — DROP+CREATE)
PGPASSWORD=pass123 /Library/PostgreSQL/18/bin/psql -h localhost -U postgres -d licenta_lemn -f db/schema/10-staging.sql
PGPASSWORD=pass123 /Library/PostgreSQL/18/bin/psql -h localhost -U postgres -d licenta_lemn -f db/schema/20-normalized.sql

# 2. Activează venv
source .venv/bin/activate

# 3. Rulează pipeline AUTORIZARE
python etl/load_staging_autorizare.py
python etl/normalize_autorizare.py

# 4. Inspecție rapidă
PGPASSWORD=pass123 /Library/PostgreSQL/18/bin/psql -h localhost -U postgres -d licenta_lemn -c "SELECT COUNT(*), SUM(volum_mc) FROM norm_volum_autorizat"
```
