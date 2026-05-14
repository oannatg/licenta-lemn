# 2026-05-14 — AUTORIZARE: fișier canonic + ce înseamnă „BLR"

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

Script `etl/diagnose_blr.py` care încarcă cu encoding corect UTF-16 LE și
agregă pe județ, sortiment, proprietar categorie, proprietate tip. Output:
`outputs/blr_diagnosis.csv` și `outputs/blr_diagnosis_run.log`.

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
| Σ volum total                   | 4,230,062.71 m³                 | 9,904,711.14 m³                       |
| Raport BLR / volum              | 0.4271                          | —                                     |

### Distribuții comparate

`BLR — Nume Proprietate Tip` (3 valori): `Proprietate amenajata`,
`Proprietate neamenajata`, NaN.

`volum — Nume Proprietate Tip` (3 valori): aceleași **+** `Tăieri în
vegetație din afara fondului forestier`.

Toate cele 12 categorii de proprietar din volum se regăsesc și în BLR,
**minus** `Tăieri în vegetație din afara f.f.` (21,098 rânduri în volum, 0 în BLR).

## Interpretare

`BLR` reprezintă o **vedere subseturată** a autorizărilor naționale, cu
trei restricții față de fișierul `volum autorizat`:

1. **Doar fondul forestier național**: exclude tăierile din afara
   fondului forestier (vegetație din pășuni, vegetație urbană etc.).
2. **Agregare anuală** (nu lunară): luna autorizării este pierdută.
3. **Doar 2 sortimente principale**: lemn rotund + lemn de foc — exact
   sortimentele care intră într-o **„Balanță a Lemnului Rotund"** la nivel
   național.

Raportul `BLR / volum = 0.4271` arată că BLR include sub jumătate din
volumul total autorizat. Diferența:
- Volume din afara fondului forestier (excluse din BLR).
- Sortimente non-rotund (probabil incluse în volum dar diferit).
- Posibile dezagregări (sortimente subordonate care în BLR sunt comasate).

Ratios per județ variază între `0.31` (COVASNA — județ silvic, mult lemn
non-fond-forestier) și `0.95` (CONSTANȚA — puțin lemn în general, mare
parte din fondul forestier). Variația locală e consistentă cu ipoteza
„BLR = subset metodologic".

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

### 2. Semnificația „BLR" în numele fișierelor

**Ipoteză HIGH confidence**: `BLR` = **Balanța Lemnului Rotund** — o
**metodologie națională** de raportare a lemnului care include doar
sortimentele de tip lemn rotund (industrial + foc) din fondul forestier.
Reprezintă cifrele care intră în statistica oficială România.

**Susținere**:
- `LR` apare separat în `COMERCIALIZAT CU CERTIFICARE LR 2024.csv` cu
  semnificația sigură „Lemn Rotund".
- Conținutul `BLR autorizat` se aliniază exact cu definiția unei balanțe
  de lemn rotund: doar fond forestier, doar 2 sortimente, rollup anual.
- Toate fișierele cu prefix `BLR` (platformă, depozit, comercializare) urmează
  aceeași logică: tracking național, nu firmă-specific.

**Incertitudini (MEDIUM)**:
- Numele complet al acronimului nu e confirmat oficial. Alternative:
  „Bilanț Lemn Rotund", „Buletin Lemn Rotund" — semantic similar.
- Nu am verificat dacă există un document/website ANR (Agenția Națională
  pentru Răspândirea Lemnului) care să oficializeze acronimul.

**Cum se confirmă final**:
- Căutare în documentația SUMAL oficială pentru „BLR" sau „balanță lemn".
- Verificare cu un expert silvic / dl. profesor coordonator.

## Implicații

1. **Pentru schema DB**: tabelul `volum_autorizat_2024` se va popula din
   `volum autorizat 2024 cu natura produs.csv` (fișierul canonic ales).
   Fișierul `BLR autorizat` rămâne disponibil pentru reconciliere
   metodologică (lucrare: „suma noastră se potrivește cu cifrele BLR
   oficiale când filtrăm pe fond forestier + lemn rotund").

2. **Pentru toate celelalte fișiere „BLR"** (platformă, depozit,
   comercializat BLR): trebuie verificat dacă **și ele sunt subset
   metodologic** sau dacă ele reprezintă **TOATE operațiunile** din
   platforme/depozite naționale. Dacă a doua, atunci „BLR" în context
   operațional înseamnă altceva decât în autorizare — ipoteză de testat
   săptămâna 1.

3. **Pentru lucrare**: avem deja un capitol clar despre interoperabilitatea
   între cele două viziuni (raw exhaustiv vs. metodologie standardizată).

## Open questions actualizate

(mergeau în `04-open-questions.md`)

- Confirmă acronimul „BLR" = „Balanța Lemnului Rotund" cu documentație
  oficială SUMAL sau cu coordonatorul.
- Verifică: în fișierele operaționale `platforma BLR` și `depozit BLR`,
  „BLR" tot înseamnă restricția metodologică, sau e doar prefix de
  branding/nume?
