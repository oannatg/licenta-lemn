# 09 — Insighturi semantice (validare cross-stage)

> **Sesiune**: 2026-05-17, după ce toate cele 14 tabele normalizate au fost
> populate (vezi `08-pipeline-validation.md`).
>
> **Filosofie**: fiecare insight = o întrebare, un query, un rezultat
> numeric și o interpretare cu nivel de încredere. NU concluzii sigure
> peste cifrele care încă au incertitudini semantice.
>
> Toate queries sunt reproductibile direct pe DB-ul `licenta_lemn`.

---

## 1. Balanța națională 2024 — fluxul principal

**Întrebare**: Cât din volumul autorizat ajunge la fiecare etapă a fluxului?

**Query**:
```sql
-- vezi etl/insights_cross_stage.sql sau rulează direct
SELECT etapa, volum_mc, pct_din_autorizat FROM (...)
```

**Rezultat** (selectie din ~18 etape, raportate la autorizat = 18,536,180 m³ = 100%):

| Etapă | Volum (m³) | % din autorizat |
|---|---:|---:|
| **Autorizat** | **18,536,180** | **100.0%** |
| Expediat APV→PF-PJ direct | 4,805,318 | 25.9% |
| Expediat APV→DEPOZIT (un traseu) | 13,160,468 | 71.0% |
| **Expediat total APV** | **17,965,786** | **96.9%** |
| Transformat platformă (BLR) | 3,485,997 | 18.8% |
| Transformat depozit (BLR) | 20,825,818 | 112.4% ⚠️ |
| Comercializat APV→PF-PJ | 4,805,318 | 25.9% |
| Comercializat platformă BLR | 4,658,383 | 25.1% |
| Comercializat depozit BLR | 5,246,770 | 28.3% |
| Comercializat cu certificare LR | 17,845,124 | 96.3% |
| Consum propriu | 1,669,257 | 9.0% |
| Pierderi | 62,245 | 0.3% |
| Export (depozit + pp) | 1,775,797 | 9.6% |
| Import (aviz + rulaj) | 1,443,352 | 7.8% |
| Mișcare inter-depozit | 13,798,180 | 74.4% |
| Produs finit (inventar) | 5,958,329 | 32.1% |
| Stoc APV (Σ snapshot lunar × 12) | 8,218,702 | 44.3% |
| Stoc DEPOZIT (Σ snapshot lunar × 12) | 80,291,474 | 433.2% ⚠️ |

**Interpretare** (confidence HIGH pentru cifre, MEDIUM pentru semantică):
- **Coverage autorizat → expediat = 96.9%**. Gap 3.1% (~570k m³) neexplicat.
  Posibile cauze: autorizări nefolosite în 2024, categorii excluse din
  expediere (consum imediat).
- **Transformat depozit = 112%** din autorizat — nu e bug! Același lemn
  trece prin Sortare + Debitare consecutiv = se contabilizează de două ori.
- **Stoc DEPOZIT cumulativ = 433%** = ~80M m³ / 12 luni = **6.7M m³ stoc
  mediu lunar**. Mult mai mare decât turnover-ul autorizat — sugerează că
  depozitele țin produse finite (cherestea uscare prelungită) cumulate din
  ani anteriori.
- **Pierderi = 0.3%** — neașteptat de mic raportat. Probabil sub-raportare
  sau categorizare diferită (pierderi tehnologice merg la "consum propriu"
  sau "Produse accidentale").

**Incertitudini**: cele 4 contexte de comercializare însumează 32.5M (mai
mult decât autorizat). Asta înseamnă că `certificat_lr` se suprapune cu
celelalte 3 (același lemn vândut e raportat în 2 locuri).

---

## 2. Sezonalitate — lag temporal autorizare ↔ expediere

**Întrebare**: Lemnul autorizat în luna X se expediază în aceeași lună?

**Rezultat** (mii m³):

| Luna | Autorizat | Expediat (PF-PJ + DEPOZIT) | Coverage lunar |
|---:|---:|---:|---:|
| 1 (ian) | 1,700 | 1,194 | 70.2% |
| 2 (feb) | 1,820 | 1,605 | 88.2% |
| 3 (mar) | 1,713 | 1,562 | 91.2% |
| 4 (apr) | 1,492 | 1,631 | 109.3% |
| 5 (mai) | 1,478 | 1,281 | 86.7% |
| 6 (iun) | 1,268 | 1,328 | 104.7% |
| 7 (iul) | 1,421 | 1,528 | 107.5% |
| 8 (aug) | 1,228 | 1,438 | 117.1% |
| 9 (sep) | 2,068 | 1,619 | 78.3% |
| 10 (oct) | 1,808 | 1,925 | 106.5% |
| 11 (nov) | 1,584 | 1,696 | 107.1% |
| 12 (dec) | 955 | 1,159 | 121.3% |

**Interpretare** (confidence HIGH):
- Coverage lunar variază între **70% și 121%** — există un **lag temporal**
  între autorizare și expediere efectivă.
- Lunile cu autorizare mare (septembrie 2.07M m³) au coverage mai mic
  (78.3%) — autorizat în septembrie se expediază în octombrie/noiembrie.
- Lunile de la sfârșit de an (octombrie-decembrie) au coverage > 100% —
  consumă autorizările din luni anterioare.
- **Concluzie**: pentru fluxul forestier, e mai realistic să comparăm
  totaluri anuale decât lunare; comparările lunare sugerează variație
  artificială.

---

## 3. Distribuție geografică — top 10 județe după volum autorizat

**Rezultat**:

| Loc | Județ | Volum autorizat (kmc) | % din total |
|---:|---|---:|---:|
| 1 | SUCEAVA | 2,387 | 12.9% |
| 2 | NEAMȚ | 1,148 | 6.2% |
| 3 | BACĂU | 1,086 | 5.9% |
| 4 | HARGHITA | 1,066 | 5.7% |
| 5 | ALBA | 754 | 4.1% |
| 6 | HUNEDOARA | 749 | 4.0% |
| 7 | VRANCEA | 747 | 4.0% |
| 8 | BISTRIȚA-NĂSĂUD | 729 | 3.9% |
| 9 | MUREȘ | 691 | 3.7% |
| 10 | CARAȘ-SEVERIN | 646 | 3.5% |

**Top 10 = ~53% din volumul autorizat național.**

**Interpretare** (confidence HIGH): Distribuția se aliniază cu **harta
fondului forestier** — județele de **deal/munte** (Bucovina, Carpați)
domină. SUCEAVA singur reprezintă 12.9% — ~1/8 din întregul lemn românesc.

---

## 4. Coverage anomalii — județe cu rate disproporționate

**Întrebare**: Există județe unde autorizat și expediat sunt foarte
diferite?

**Top 5 coverage înalt**:

| Județ | Autorizat (kmc) | Expediat (kmc) | Coverage |
|---|---:|---:|---:|
| CLUJ | 274 | 371 | **135.6%** |
| ILFOV | 49 | 65 | 132.9% |
| BUZĂU | 324 | 393 | 121.3% |
| BRAȘOV | 597 | 665 | 111.5% |
| NEAMȚ | 1,148 | 1,274 | 111.0% |

**Bottom 5**:

| Județ | Autorizat (kmc) | Expediat (kmc) | Coverage |
|---|---:|---:|---:|
| BUCUREȘTI | 22 | 1 | **6.0%** |
| OLT | 127 | 82 | 64.4% |
| ALBA | 754 | 501 | 66.5% |
| BISTRIȚA-NĂSĂUD | 729 | 517 | 70.9% |
| VRANCEA | 747 | 555 | 74.3% |

**Interpretare** (confidence MEDIUM):
- **Județele cu coverage >100%** (CLUJ, ILFOV) expediază mai mult decât
  autorizat acasă — primesc lemn din alte județe via APV-uri „străine".
- **BUCUREȘTI = 6%** — caz extrem: autorizat foarte puțin (22 kmc), aproape
  nimic nu se expediază local. Lemnul din capitală vine din altă parte.
- **ALBA, BISTRIȚA-NĂSĂUD, VRANCEA = ~67-74%** — județe silvice mari cu
  autorizare mare, dar exploatare incompletă. Probabil rezervă de
  amenajament pentru ani viitori.

---

## 5. Specii — Fag vs. Molid și fluxul către PF-PJ

**Rezultat** (top 10, kmc):

| Specie | Autorizat | Comercializat APV→PF-PJ direct | Coverage |
|---|---:|---:|---:|
| Fag | 5,847 | 1,922 | 32.9% |
| Molid | 5,689 | 288 | **5.1%** ⚠️ |
| Brad | 1,582 | 72 | 4.6% |
| Carpen | 789 | 474 | 60.1% |
| Gorun (L) | 572 | 341 | 59.6% |
| Salcâm (L) | 356 | 228 | 64.0% |

**Interpretare** (confidence MEDIUM-HIGH):
- **Foioasele** (Fag, Carpen, Gorun, Salcâm) au coverage 33-64% spre
  vânzare directă PF-PJ — populația cumpără direct lemn de foc.
- **Rășinoasele** (Molid 5%, Brad 4.6%) merg **predominant la DEPOZIT** —
  nu sunt cerute direct de populație, ci procesate industrial (cherestea).
- Asta confirmă un model dual:
  - **Foioase → lemn de foc → PF-PJ direct**
  - **Rășinoase → cherestea → depozit → comercializare procesată**

---

## 6. Categorii NATURA PRODUS — Produse accidentale aproape 30%

**Rezultat**:

| NATURA PRODUS | Volum (kmc) | % din total |
|---|---:|---:|
| Principale codru | 6,596 | 35.6% |
| **Produse accidentale** | **5,259** | **28.4%** |
| Produse secundare | 3,564 | 19.2% |
| Tăieri în vegetație din afara f.f. | 1,064 | 5.7% |
| Lucrări de conservare | 754 | 4.1% |
| Tăieri în fond forestier neamenajat (S max. 10 ha) | 411 | 2.2% |

**Sezonalitate Produse accidentale**:
- Vârf: septembrie 566 kmc, august 529 kmc, iulie 551 kmc
- Minim: decembrie 284 kmc

**Interpretare** (confidence HIGH pentru cifre, MEDIUM pentru cauzalitate):
- **28% din volumul autorizat este accidental** — cifră surprinzător de
  mare. Produsele accidentale includ doborâturi de vânt, ataacuri de
  insecte (e.g., gândacul-de-scoarță la rășinoase), incendii.
- Sezonalitatea vară-toamnă sugerează **furtuni de vară + atacuri
  fitosanitare**. Decembrie minim — sezonul cu furtuni puține.
- **Implicație**: pădurile sunt sub presiune semnificativă de calamități.
  Aproape 1/3 din volumul exploatat NU este planificat.

---

## 7. Export — surprinzător, dominat de Asia

**Top 8 țări destinație export**:

| Țară | Volum (m³) | % |
|---|---:|---:|
| China | 220,869 | 12.4% |
| Emiratele Arabe Unite | 190,374 | 10.7% |
| Japonia | 145,714 | 8.2% |
| Arabia Saudită | 145,223 | 8.2% |
| Ungaria | 107,058 | 6.0% |
| Statele Unite | 106,599 | 6.0% |
| Liban | 103,821 | 5.8% |
| Germania | 91,545 | 5.2% |

**Interpretare** (confidence HIGH):
- **Top 4 destinații = Asia/Orient** (China + EAU + Japonia + Arabia
  Saudită = 39.5% din export). Asta contrazice așteptarea că exportul
  forestier românesc merge dominant spre UE.
- **Doar 11.2% spre vecinii UE** (Ungaria + Germania).
- Total export = 1.78M m³ = 9.6% din volumul autorizat — sub 1/10 din
  producția forestieră ajunge la export.

---

## 8. Import — Ucraina dominantă (50%)

**Top 8 țări origine import**:

| Țară | Volum (m³) | % |
|---|---:|---:|
| **Ucraina** | **701,230** | **49.8%** |
| Slovacia | 193,120 | 13.7% |
| Germania | 165,335 | 11.7% |
| Ungaria | 132,149 | 9.4% |
| Polonia | 63,843 | 4.5% |
| Austria | 63,199 | 4.5% |
| Republica Cehia | 35,004 | 2.5% |
| Bulgaria | 24,652 | 1.8% |

**Interpretare** (confidence HIGH, dar context geopolitic merită
investigat):
- **Ucraina = 50%** din import — aproape jumătate din lemnul importat
  vine de la vecinul estic.
- **Implicație geopolitică**: contextul războiului din Ucraina (2022+)
  ridică întrebări despre **proveniența legală** și sustenabilitatea
  acestui import. Necesită corelare cu rapoarte FAO/UE/WWF.
- Total import = 1.44M m³ = 7.8% din autorizat — mai puțin decât exportul
  (9.6%). România e **net exportator** forestier.

---

## 9. Top firme producătoare — 2 firme = 50% din produs finit

**Rezultat**:

| Cod fiscal | În listă BLR? | Volum produs finit (m³) | Județe | Sortimente |
|---|---|---:|---:|---:|
| 11894313 | NU | **1,677,459** | 2 | 3 |
| 16136689 | NU | **1,286,284** | 1 | 8 |
| 1235668 | NU | 541,308 | 1 | 5 |
| RO35369656 | NU | 439,222 | 1 | 4 |
| RO45417718 | NU | 276,807 | 1 | 4 |

**Top 2 firme = 2.96M m³ ≈ 50% din total produs finit (5.96M m³).**

**Interpretare** (confidence HIGH):
- **Concentrare extremă**: 2 firme dețin jumătate din producția
  declarată de produse finite. Restul (1,900 firme) împart cealaltă
  jumătate.
- **Niciuna din top 10 NU este în lista BLR de 386** — confirmă din nou
  că ref_cod_fiscal NU acoperă marii producători.
- Top firma operează în doar 2 județe — concentrare geografică +
  industrială.

---

## 10. Certificare lemn rotund (FSC) — 67.5% NECERTIFICAT

**Rezultat**:

| FSC | Volum (m³) | % |
|---|---:|---:|
| NECERTIFICAT | 12,047,403 | **67.5%** |
| CERTIFICAT | 5,797,720 | 32.5% |

**Interpretare** (confidence HIGH):
- **Doar ~1/3** din lemnul rotund comercializat în 2024 are certificare
  oficială FSC sau echivalentă.
- Asta înseamnă că **2 treimi** din lemnul rotund nu are trasabilitate
  certificată — relevant pentru:
  - export pe piețe care cer certificare (UE);
  - investigarea legalității proveninței.
- Certificarea = mecanism cheie pentru combaterea exploatării ilegale;
  rata de 32.5% sugerează că sistemul are loc de creștere.

---

## Concluzii generale

10 insighturi documentate, fiecare cu nivel de încredere și interpretare
clară. Subset-uri narative pentru lucrare:

- **Cap. „Fluxul forestier românesc 2024"**: insight 1 (balanță) + insight 2
  (sezonalitate) + insight 5 (specii).
- **Cap. „Geografia exploatării forestiere"**: insight 3 (top județe) +
  insight 4 (anomalii coverage).
- **Cap. „Calamități și sustenabilitate"**: insight 6 (produse accidentale).
- **Cap. „Lemnul românesc în comerțul internațional"**: insight 7 (export
  Asia) + insight 8 (import Ucraina).
- **Cap. „Concentrare industrială și certificare"**: insight 9 (top firme)
  + insight 10 (certificare 32.5%).

## Următorii pași

- **Săpt. 4**: frontend Next.js cu primele 2 grafice (insighturile 3 și 6
  sunt cele mai vizualizable).
- **Săpt. 5**: scrollytelling pe cele 5 capitole narative.

## Open questions trezite de analiza cross-stage

- Diferența 3.1% autorizat-expediat (570k m³) — categorii excluse sau lag?
- Overlap `certificat_lr` cu celelalte 3 contexte comercializare.
- Stoc cumulativ depozit > autorizat anual — produse finite acumulate din
  ani anteriori? (Necesită serii multi-an.)
- Cauzalitatea sezonalității produselor accidentale (date meteo? boli?).
