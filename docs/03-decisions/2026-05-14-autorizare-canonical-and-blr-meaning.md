# 2026-05-14 — AUTORIZARE: fișier canonic + ce înseamnă „BLR"

> ⚠️ **IPOTEZĂ PARȚIAL SUPERSEDED (2026-05-21)**.
>
> Acest document conține ipoteza inițială că „BLR = Balanța Lemnului Rotund"
> (o metodologie de raportare). Ipoteza a fost **infirmată** ulterior:
> - BLR = platforma **„Balanța Lemnului în România"** (parteneriat MMAP),
>   iar fișierele BLR sunt **date pre-procesate**, nu o metodologie subset.
> - Raportul Σ BLR / Σ volum a fost corectat de la 0.43 (bug numeric) la
>   0.98 (vezi secțiunile RE-REVIZUITE din acest doc).
>
> **Concluzie curentă în**:
> [`2026-05-15-blr-pp-clarifications-and-raw-first-principle.md`](2026-05-15-blr-pp-clarifications-and-raw-first-principle.md).
>
> Ce rămâne VALID din acest doc: alegerea fișierului canonic pentru
> autorizare (`volum autorizat 2024 cu natura produs.csv`) — încă în vigoare.
>
> Documentul e păstrat integral ca parte din discovery trail (vezi
> [`../10-reconciliation-audit.md`](../10-reconciliation-audit.md) §C2).

## Context

Pentru etapa de AUTORIZARE (volum aprobat pentru exploatare) există în
`data/raw/folder_csv/` trei fișiere candidate pentru 2024:

- `volum autorizat 2024 cu natura produs.csv` — 220k rânduri, 9 coloane (cu
  `Month of Data Autorizarii`, `NATURA PRODUS`, `FEL TAIERE`, `sortiment`,
  `volum autorizat`).
- `volum autorizat 2024.csv` — 215k rânduri, fără `NATURA PRODUS` / `FEL TAIERE`.
- `BLR autorizat 2024.csv` — 72k rânduri, fără coloană de timp, sortimente
  în coloane Unnamed.

Întrebări de răspuns:
1. Care e canonic pentru pipeline?
2. Ce reprezintă „BLR" în nume?

## Metodă

Script `etl/diagnose_blr.py` care încarcă cu encoding UTF-16 LE **și**
`thousands=','` (numerele sunt în format US English: `1,064.72` = 1064.72)
și agregă pe județ, sortiment, proprietar categorie, proprietate tip.
Output: `outputs/blr_diagnosis.csv` și `outputs/blr_diagnosis_run.log`.

### Bug găsit și corectat (2026-05-14)

Primul run al diagnosticului raporta `Σ BLR / Σ volum = 0.4271`. Utilizatorul
a observat că Σ BLR ≈ 4.2M nu corespunde cu calculul lui manual (~18.2M).
Cauză: fără `thousands=','`, `pd.to_numeric(errors='coerce')` arunca silent
toate valorile **>= 1000** (cele formatate `1,064.72`) ca NaN. Erau ~3,027
valori pierdute — fix volumele mari care dominau totalul. Conversia
incorectă m-a făcut să ajung la o interpretare falsă (BLR ≈ 43% subset
metodologic). Vezi rezultatele corectate mai jos.

Apoi verificare crossfile: dacă „BLR" e filtru de județ/firmă, ar trebui
să se vadă în fișierele `platforma BLR`, `depozit BLR`, `comercializat
PF-PJ DEPOZITE BLR`, `comercializat PF-PJ platforma BLR`. Toate aceste
fișiere au fost verificate prin agregare pe județ.

## Rezultate

### Acoperire geografică (toate fișierele „BLR")

| Fișier                                          | Județe distincte |
|------------------------------------------------|------------------|
| `BLR autorizat 2024.csv`                       | 42 + „Grand Total" |
| `transformat platforma BLR 2024 SORTARE corect.csv` | 42 + „Total"  |
| `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv` | 42 + „Total"  |
| `comercializat PF-PJ DEPOZITE BLR 2024.csv`    | 42 + „Total"     |
| `comercializat PF-PJ platforma BLR 2024.csv`   | 42 + „Total"     |

**Concluzie (HIGH)**: „BLR" **NU e filtru de județ** și **NU e filtru de
firmă**. Toate fișierele „BLR" acoperă toate cele 42 de județe ale
României. Conțin și un rând agregat („Total" sau „Grand Total").

### Diferențe semantice: BLR autorizat vs. volum autorizat (cu natura produs)

| Aspect                          | BLR autorizat 2024              | volum autorizat 2024 cu natura produs |
|---------------------------------|---------------------------------|---------------------------------------|
| Rânduri (fără Total)            | 72,564                          | 220,020                               |
| Coloană timp                    | **NICIUNA** (rollup anual)      | `Month of Data Autorizarii`           |
| Sortimente distincte            | 2: `Lemn rotund`, `Lemn de foc` | 2: `LEMN ROTUND`, `Volum Foc Total`   |
| Categorie „Tăieri în veg. afara f.f." | **ABSENT**                | Prezent (~21k rânduri)                |
| Σ volum (fără Grand Total)      | **18,227,523.83 m³**            | **18,536,180.23 m³**                  |
| Rând Grand Total (în fișier)    | 18,227,523.82 m³                | 18,292,817.89 m³                      |
| Raport BLR / volum              | **0.9833**                      | —                                     |

### Distribuții comparate

`BLR — Nume Proprietate Tip` (3 valori): `Proprietate amenajata`,
`Proprietate neamenajata`, NaN.

`volum — Nume Proprietate Tip` (3 valori): aceleași **+** `Tăieri în
vegetație din afara fondului forestier`.

Toate cele 12 categorii de proprietar din volum se regăsesc și în BLR,
**minus** `Tăieri în vegetație din afara f.f.` (21,098 rânduri în volum, 0 în BLR).

## Interpretare (RE-REVIZUITĂ 2026-05-14 după a doua corecție)

`BLR autorizat` și `volum autorizat` conțin **practic același univers
semantic** (98.3% match), cu trei diferențe:

1. **BLR e rollup anual** — nu are coloana `Month of Data Autorizarii`.
2. **Schema diferă pentru `Tăieri în vegetație din afara f.f.`**: în BLR,
   pentru aceste rânduri coloanele `Nume Proprietar Categorie` și
   `Nume Proprietate Tip` sunt **NaN** (categoria semantică e codificată
   doar în `NATURA PRODUS` și `FEL TAIERE`). În volum, aceleași rânduri
   au valori în toate cele 4 coloane (categoria e replicată). **Categoria
   nu lipsește din BLR**, doar e exprimată diferit. Confirmat prin
   numărarea rândurilor cu `NATURA PRODUS ≈ 'vegetație/afara'`: BLR are
   3,688 rânduri, volum are 20,698 rânduri (cei 17,010 în plus la volum
   sunt din granularitatea lunară).
3. **Etichete sortimente diferite**: `Lemn rotund` (BLR) vs. `LEMN ROTUND`
   (volum), `Lemn de foc` (BLR) vs. `Volum Foc Total` (volum). Aceleași
   2 categorii semantice, formatări diferite.

**Diferența numerică 308,656 m³ (1.7%)** este **distribuită uniform pe
toate cele 12 categorii** din `NATURA PRODUS`, fiecare având raport BLR /
volum între 0.96 și 0.99. **Nu e cauzată de o categorie absentă** (cum
afirmasem inițial greșit).

Per județ, raportul `BLR / volum` e între **0.94 și 1.00**, consistent.

### Ce explică cei 308k m³ diferență? (UNCERTAIN)

Trei ipoteze plauzibile, nu validate încă:

- **Versionare temporală**: BLR exportat la o dată anterioară fișierului
  `volum`. Autorizări introduse după acel moment apar doar în `volum`.
- **Reguli de agregare subtile**: BLR ar putea exclude rânduri cu volum
  sub un prag, sau ar putea aplica rotunjiri la nivel de agregat.
- **Filtrări neidentificate**: anumite combinații (specie? proprietar?)
  pot fi excluse din BLR fără să fie evident din numele coloanelor.

**De clarificat** dacă diferența contează pentru lucrare. Pentru
cross-check anual, 98% acuratețe e ok; pentru reconciliere strictă,
trebuie identificat exact ce explică deficitul.

**Concluzie revizuită**: `BLR autorizat` și `volum autorizat` sunt
**aproape echivalente semantic**, doar cu granularitate temporală
diferită. Diferența numerică ~1.7% rămâne **neexplicată** și e marcată
ca întrebare deschisă.

## Decizie

### 1. Fișier canonic pentru AUTORIZARE 2024

**`volum autorizat 2024 cu natura produs.csv`** (220,020 rânduri).

**Motive (HIGH confidence)**:
- Superset al `BLR autorizat` (vezi raportul 0.4271 și absența `Tăieri în
  vegetație din afara f.f.` în BLR).
- Are coloană de timp (`Month of Data Autorizarii`) — esențială pentru
  grafice lunare și pentru flux temporal.
- Are coloane de granularitate fină (`NATURA PRODUS`, `FEL TAIERE`) — necesare
  pentru a explica *tipurile* de exploatare (curățiri, igienizări, regenerări).
- E versiunea mai bogată semantic.

`volum autorizat 2024.csv` și `BLR autorizat 2024.csv` rămân doar pentru
**cross-check** la nivel agregat (sanity check că suma noastră se
potrivește cu rapoartele oficiale).

### 2. Semnificația „BLR" în numele fișierelor (REVIZUIT)

**Ipoteză MEDIUM-HIGH confidence (revizuită)**: `BLR` = format de
**raportare anual standardizat** pentru lemnul rotund. Probabil
„**Balanța Lemnului Rotund**" sau „**Bilanț Lemn Rotund**" — un raport
oficial care agregă autorizările (și restul fluxurilor) la nivel național,
anual, pentru lemn rotund + lemn de foc.

Comparativ cu interpretarea **inițială (greșită)** că BLR e un subset
metodologic restrictiv (~43% din volum), interpretarea **corectată** este:
BLR e **același conținut ca volum** (~98%), doar formatul de raportare e
anual și exclude o categorie minoră („afara fondului forestier").

**Susținere**:
- `LR` apare separat în `COMERCIALIZAT CU CERTIFICARE LR 2024.csv` cu
  semnificația sigură „Lemn Rotund".
- BLR autorizat 2024 conține **toate** județele și 11 din 12 categorii de
  proprietar — nu e un filtru restrictiv.
- Toate fișierele cu prefix `BLR` (platformă, depozit, comercializare)
  acoperă cele 42 județe — pattern consistent de raportare națională.

**Incertitudini (MEDIUM)**:
- Acronimul exact (Balanța / Bilanț / Buletin) nu e oficial confirmat.
- Dacă BLR e doar un *format de raportare anuală*, e neclar de ce avem
  fișiere `platforma BLR` și `depozit BLR` separate — acelea ar trebui
  să fie raportări operaționale, nu anuale agregate. Necesită verificare
  cross-file (vezi `04-open-questions.md`).

**Cum se confirmă final**:
- Căutare în documentația SUMAL oficială pentru „BLR" sau „balanță lemn".
- Verificare cu coordonatorul lucrării sau un expert silvic.

## Implicații

1. **Pentru schema DB**: tabelul `volum_autorizat_2024` se populează din
   `volum autorizat 2024 cu natura produs.csv`. Fișierul `BLR autorizat`
   rămâne pentru **cross-check anual**: „suma noastră pe an match-uiește
   cu suma din BLR" (test de validitate al ETL-ului).

2. **Pentru toate celelalte fișiere „BLR"** (`platforma BLR`,
   `depozit BLR`, `comercializat PF-PJ DEPOZITE BLR`,
   `comercializat PF-PJ platforma BLR`): trebuie verificat dacă au
   același pattern (raportare națională, fără restricții severe). Toate
   fișierele au 42 județe — pattern consistent.

3. **Pentru lucrare**: capitolul despre raportarea oficială (Balanța
   Lemnului Rotund) devine un test de validitate pentru ETL-ul nostru
   — putem demonstra că re-construim cifrele oficiale pornind de la
   datele monthly granular.

4. **Critic pentru tot ETL-ul**: `thousands=','` e **obligatoriu** la
   citirea TUTUROR CSV-urilor SUMAL. Format numeric US English peste tot
   (verificat doar pe BLR autorizat, dar foarte probabil global).
   Documentat în `etl/import_raw_csv.py`.

## Open questions actualizate

(mergeau în `04-open-questions.md`)

- Confirmă acronimul „BLR" = „Balanța Lemnului Rotund" cu documentație
  oficială SUMAL sau cu coordonatorul.
- Verifică: în fișierele operaționale `platforma BLR` și `depozit BLR`,
  „BLR" tot înseamnă restricția metodologică, sau e doar prefix de
  branding/nume?
