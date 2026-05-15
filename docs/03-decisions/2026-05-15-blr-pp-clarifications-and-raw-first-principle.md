# 2026-05-15 — BLR și PP clarificate + principiul „raw-first"

## Context

Utilizatorul, pe baza documentației proiectului existent
[Balanța Lemnului în România](https://app.balantalemn.ro) și a cunoștințelor
de domeniu, a clarificat două ambiguități semantice rămase din 2026-05-14.

Această decizie suprascrie parțial concluziile din
[2026-05-14-autorizare-canonical-and-blr-meaning.md](2026-05-14-autorizare-canonical-and-blr-meaning.md).

## Clarificare 1: BLR = „Balanța Lemnului în România" (platformă existentă)

`BLR` din numele fișierelor face referire la **platforma „Balanța Lemnului
în România"**, realizată într-un parteneriat cu MMAP (Ministerul Mediului,
Apelor și Pădurilor).

**Implicația esențială**: fișierele cu prefix `BLR` (`BLR autorizat`,
`platforma BLR`, `DEPOZIT BLR`, `comercializat PF-PJ platforma BLR`,
`comercializat PF-PJ DEPOZITE BLR`, etc.) **NU sunt exporturi brute SUMAL**.
Sunt **dataset-uri deja agregate / prelucrate** pentru logica platformei BLR.
Acea logică aplică:

- **Reducerea sortimentelor** la doar 2 categorii canonice
  (lemn rotund + lemn de foc) — confirmat empiric (vezi analiza 2026-05-14
  unde BLR avea 2 valori în sortiment, vs. 8+ în fișierele non-BLR).
- **Agregări anuale** (în BLR autorizat, fără coloană lună).
- **Simplificări de flow** (echivalențe între etape, lipsa unor distincții).

Confidence: HIGH (utilizator a verificat documentația oficială BLR).

### Ce înseamnă pentru proiect

**Scopul acestui proiect NU este reproducerea logicii BLR.**

BLR aplică transformări care simplifică datele pentru a logicaliza
fluxurile la nivelul platformei naționale. Aceste transformări pot
**ascunde**:

- Ambiguități reale dintre etape (ex.: ce înseamnă „aceeași" tranzacție
  în două surse SUMAL).
- Relații de trasabilitate care în datele raw sunt vizibile.
- Diversitatea sortimentelor și subsortimentelor.

În acest proiect **se preferă păstrarea datelor cât mai aproape de forma
raw/canonical SUMAL**, iar **interpretarea / agregările se fac explicit**:

- în pipeline-ul ETL, documentat și versionat,
- și/sau în stratul de vizualizare (UI), unde utilizatorul poate înțelege
  ce a fost agregat și de ce.

Diferențiator față de platforma BLR existentă: **transparență metodologică**.

## Clarificare 2: PP = Platformă Primară

`PP` din `expediat pp - depozit 2024.csv` și
`EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv` reprezintă
**Platformă Primară** (etapa de sortare primară post-exploatare).

**Justificare** (motivație utilizator):
- Pentru operațiuni la platformă există explicit fișiere `platforma BLR`,
  deci „platformă" e un concept tracked separat.
- În fișierele de expediere nu apare cuvântul „platformă", deși logistic
  acolo se trec lemnele după sortare primară.
- Semantic, „expediat pp → depozit" = platformă primară → depozit.
- Structura coloanelor (sortimente intermediare, lemn rotund + lemn de
  foc + tocătură + rumeguș + coajă) e compatibilă cu un flux post-sortare.

**Verificare din date** (confidence MEDIUM-HIGH):
- Eticheta literală „Platformă Primară" NU apare ca valoare în nicio
  coloană categorică. Inferența rămâne semantică, nu validată direct.
- Ce se vede în date: ambele fișiere PP au `Tip Cumpărător/Persoana =
  SUMAL` (deci SUMAL raw, nu BLR-procesate), și `SORTIMENT DIN AVIZ` are
  8 valori (mai bogat decât BLR cu 2).
- Inferența e singura interpretare plauzibilă: nimeni nu numește „pp" la
  întâmplare într-un sistem SUMAL.

## Implicații pentru fluxul conceptual

Versiunea precedentă a flowului avea APV → DEPOZIT direct.
Versiunea revizuită:

```
APV (autorizare) → exploatare →
  ├─ direct la PF-PJ (vânzare direct din parchet)
  ├─ EXPORT direct
  └─ PLATFORMĂ PRIMARĂ (PP) →
        ├─ vânzare direct din PP (mai puțin comun)
        └─ DEPOZIT →
              ├─ transformări (sortare/debitare, tocare)
              ├─ PRODUS FINIT → comercializare / consum / export
              ├─ STOC
              ├─ PIERDERI
              └─ mișcare către alt DEPOZIT
```

Astfel, 3 fișiere care înainte păreau suprapuse capătă roluri distincte:

| Fișier                                               | Rol revizuit                  |
|------------------------------------------------------|-------------------------------|
| `expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv` | APV → depozit direct (skipping PP) |
| `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv` | APV → PP, cu destinație depozit (intermediar) |
| `expediat pp - depozit 2024.csv`                     | PP → depozit (leg-ul de continuare) |

**Atenție**: această împărțire pe 3 legături e o **ipoteză**. Ar putea fi
și 3 proiecții ale aceleași date. Test rămas deschis în
`04-open-questions.md`.

## Principiul „raw-first" aplicat la fișierele canonice

Cu noua înțelegere a BLR ca **strat de preprocesare**, fișierele canonice
2024 se împart în două categorii:

### Categoria A: raw SUMAL (16 fișiere — preferate)

| Etapă                            | Fișier                                                              |
|----------------------------------|---------------------------------------------------------------------|
| 1. Autorizare                    | `volum autorizat 2024 cu natura produs.csv` — **LOCKED IN ca canonic** |
| 2a. Expediere APV→PF-PJ          | `expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv` |
| 2b. Expediere APV→depozit direct | `expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv` |
| 2c. Expediere APV→PP→depozit     | `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv` (intermediar) |
| 2d. Expediere PP→depozit         | `expediat pp - depozit 2024.csv`                                  |
| 5a. Produs finit (inventar)      | `PRODUS FINIT 2024.csv`                                           |
| 5b. Rezultat din produs finit    | `rezultat din produs finit 2024.csv`                              |
| 6a. Comercializare APV→PF-PJ     | `comercializat APV CU NATURA PF-PJ 2023-2024.csv`                 |
| 6d. Comercializare cu certificare LR | `COMERCIALIZAT CU CERTIFICARE LR 2024.csv`                    |
| 7a. Stoc APV                     | `stoc apv 2024.csv`                                               |
| 7b. Stoc depozit                 | `stoc depozit 2024 refacut.csv`                                   |
| 8. Pierderi                      | `PIERDERI 2024.csv`                                               |
| 9. Consum propriu                | `CONSUM PROPRIU 2024.csv`                                         |
| 10a. Export depozit              | `expediat export 2024.csv`                                        |
| 10b. Export PP                   | `expediat pp export.csv`                                          |
| 11a. Import aviz                 | `VOLUM IMPORT extra din aviz 2024.csv`                            |
| 11b. Import rulaj                | `VOLUM IMPORT intra-extra din rulaj 2024.csv`                     |
| 12. Mișcări inter-depozit        | `expediat depozit spre depozit (sumal).csv`                       |

### Categoria B: BLR-procesate (6 fișiere — folosite cu caveat)

Pentru aceste etape **nu există alternativă raw SUMAL** în datele primite.
Folosim fișierele BLR, dar documentăm explicit că sunt date deja
prelucrate.

| Etapă                            | Fișier                                                  | Caveat                |
|----------------------------------|--------------------------------------------------------|----------------------|
| 3a. Platformă-sortare            | `transformat platforma BLR 2024 SORTARE corect.csv`    | BLR-procesate        |
| 3b. Platformă-tocare             | `transformat platforma BLR 2024 tocare.csv`            | BLR-procesate        |
| 4a. Depozit-sortare/debitare     | `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv`    | BLR-procesate        |
| 4b. Depozit-tocare               | `transformat depozit BLR tocare 2024.csv`              | BLR-procesate        |
| 6b. Comercializare platformă     | `comercializat PF-PJ platforma BLR 2024.csv`           | BLR-procesate        |
| 6c. Comercializare depozit       | `comercializat PF-PJ DEPOZITE BLR 2024.csv`            | BLR-procesate        |

**Pentru lucrare**: aceasta e o limită cinstită — nu avem date SUMAL raw
pentru toate etapele. Diferențiatorul față de BLR rămâne că:
- expediere, autorizare, comercializare APV direct, stocuri, pierderi etc.
  sunt din SUMAL raw;
- doar transformările la platformă/depozit + 2 comercializări specifice
  sunt din BLR-procesate.

### Excludere finală

- `BLR autorizat 2024.csv`: **eliminat din pipeline** (e duplicat
  BLR-procesat al `volum autorizat 2024 cu natura produs.csv`).
  Rămâne doar ca **cross-check anual** la sfârșitul ETL-ului
  (sanity: Σ volum_autorizat per an = Σ BLR autorizat ± 1.7% acceptat).
- `sortat platforma BLR 2023 - 2024 SORTARE.csv` și
  `tocare transformat platforma BLR 2023 - 2024 tocare.csv`: combined
  2023-2024. Excluse — folosim fișierele 2024-only.

## Decizia finală pentru AUTORIZARE

**LOCKED IN**: `volum autorizat 2024 cu natura produs.csv` este canonic
pentru AUTORIZARE 2024.

Motive:
1. Este SUMAL raw (non-BLR), conform principiului „raw-first".
2. Are granularitate lunară (`Month of Data Autorizarii`).
3. Are coloane `NATURA PRODUS` + `FEL TAIERE` + `sortiment` cu valori
   bogate.
4. Acoperă 42 județe + categoriile complete de proprietar/proprietate.

**NU mai investigăm deficitul 1.7%** între BLR autorizat și volum autorizat
— este o consecință a transformărilor BLR și nu afectează canonical-ul.

## Open questions rămase

- Confirmarea formală că PP = „Platformă Primară" (vezi cu expertul
  silvic dacă e oficial).
- Validarea ipotezei că `expediat APV - depozit` (direct) și
  `EXPEDIAT DIN APV PP-DEPOZT` (cu PP intermediar) sunt **disjuncte**
  (legături logistice diferite) sau **suprapuse** (proiecții ale
  acelorași transferuri). Mută în `04-open-questions.md`.
