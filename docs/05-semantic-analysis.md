# 05 — Analiză semantică a fișierelor (2026-05-14)

> **Scope**: lucrarea de licență acoperă **doar anul 2024**. Documentul de
> mai jos identifică fișierele canonice pentru fiecare etapă din fluxul
> lemnului și marchează ce trebuie exclus din scope.
>
> Sursa: `data/raw/folder_csv/` — **single source of truth**. Restul
> folderelor (`intrari/`, `transformari/`, `pierderi/`, etc.) sunt
> încercări preliminare de organizare și **nu vor fi tratate ca adevăr
> semantic**.

## Convenții folosite mai jos

- **Încredere: HIGH / MEDIUM / LOW** — cât de sigur sunt în concluzia
  respectivă, raportat la dovezi (numele fișierului, coloane, dimensiune,
  conținut inspectat).
- **Canonic 2024** = fișierul ales drept sursă de adevăr pentru etapă, pentru
  scope-ul de 2024.
- **De confirmat** = ipoteză care necesită validare (de la firmă, expert
  domeniu, sau prin inspecție mai profundă).

## Probleme tehnice descoperite

### Encoding: UTF-16 LE, nu latin1 (HIGH)

Toate fișierele `.csv` încep cu BOM `0xFF 0xFE` = UTF-16 Little Endian. Asta
înseamnă că fiecare caracter ocupă **2 bytes**, cu un `\x00` între ele
pentru ASCII. Scriptul curent (`etl/import_raw_csv.py`) face:

```python
content = content.replace(b"\x00", b"")
text = content.decode("latin1")
```

Asta funcționează *parțial* pentru ASCII pur (numele coloanelor, codurile),
dar **corupe diacriticele românești**: ă, â, î, ș, ț ocupă 2 bytes în UTF-16
LE care, după stripping `\x00`, devin un singur byte invalid în latin1.

**Fix necesar înainte de ETL serios**:

```python
text = path.read_bytes().decode("utf-16-le").lstrip("﻿")
df = pd.read_csv(StringIO(text), sep=None, engine="python")
```

Sau, mai elegant, lăsăm `pandas` să gestioneze encoding-ul:

```python
df = pd.read_csv(path, encoding="utf-16", sep=None, engine="python")
```

**Trebuie verificat** dacă re-ingestia este necesară pentru datele deja
încărcate în Postgres — probabil da, pentru că `raw_rows.raw_data` conține
JSON cu valori string corupte la diacritice.

## Inventar — 49 CSV-uri în folder_csv

Mai jos, fiecare fișier mapat la o etapă, cu motivația alegerii.

---

## Etapa 1 — AUTORIZARE (pre-exploatare)

**Semantic**: volumul de lemn aprobat oficial pentru tăiere. Bază legală
emisă înainte ca lemnul să fie efectiv exploatat. Granularitate: act de
autorizare (APV — Act de Punere în Valoare).

### Fișiere candidate pentru 2024

| Fișier                                          | Rânduri (est.) | Coloane principale                                                                 | Verdict |
|------------------------------------------------|----------------|-------------------------------------------------------------------------------------|---------|
| `volum autorizat 2024 cu natura produs.csv`    | 364k           | judet, **Month of Data Autorizarii**, proprietar categorie, proprietate tip, **NATURA PRODUS**, **FEL TAIERE**, specie, sortiment, volum | **CANONIC** |
| `volum autorizat 2024.csv`                     | 215k           | judet, **Month of Creat La**, proprietar categorie, proprietate tip, specie, sortiment, volum | Versiune simplificată; lipsește natura produs și fel tăiere |
| `BLR autorizat 2024.csv`                       | 144k           | judet, proprietar categorie, proprietate tip, NATURA PRODUS, FEL TAIERE, specie | Subset, probabil filtrat la județul BLR sau o categorie BLR specifică |

### Concluzie (încredere: HIGH)

**Canonic 2024 pentru autorizare: `volum autorizat 2024 cu natura produs.csv`**

Motive:
- Are cele mai multe coloane semantice (natura produs, fel tăiere) — necesare
  pentru a distinge tipurile de exploatare.
- Are coloana de timp explicită `Month of Data Autorizarii` (data deciziei
  oficiale), nu `Month of Creat La` (data creării înregistrării — mai
  ambiguă).
- 364k rânduri — cel mai detaliat dintre cei trei.

### Incertitudini (parțial rezolvate 2026-05-14)

- **Ce este „BLR"?** Confirmat că nu e județ/firmă. Toate fișierele „BLR"
  conțin 42 județe. Ipoteză MEDIUM-HIGH: format de raportare anuală
  pentru „Balanța/Bilanț Lemn Rotund". Σ BLR / Σ volum = 0.9833 → BLR e
  aproape echivalent semantic cu volum, doar fără granularitate lunară
  și cu schema ușor diferită (Proprietar Categorie + Proprietate Tip
  sunt NaN pentru cuturi din afara fondului forestier). Diferența
  numerică 1.7% rămâne neexplicată — vezi
  [decizia 2026-05-14](03-decisions/2026-05-14-autorizare-canonical-and-blr-meaning.md)
  și `04-open-questions.md`.
- **De ce există `aggregated_differences.csv` în `outputs/comparatii_output/`?**
  Folderul a fost șters la cleanup. Era probabil rezultatul unei comparații
  anterioare similare cu cea făcută de noi.

---

## Etapa 2 — EXPEDIERE DIN APV (lemn iese din unitatea de exploatare)

**Semantic**: primul eveniment de trasabilitate după autorizare. Lemnul
părăsește APV-ul (parchetul tăiat) către o destinație. Trei căi posibile:

1. Direct la **cumpărător PF/PJ** (Persoană Fizică / Juridică).
2. La un **depozit** (intermediar logistic, posibil cu procesare).
3. Către **export**.

### Fișiere candidate

Toate sunt **2023-2024 combinate** — pentru scope-ul 2024 trebuie filtrate
pe an.

| Fișier                                                                          | Rânduri | Direcția fluxului             |
|---------------------------------------------------------------------------------|---------|-------------------------------|
| `expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv` (163MB)  | 968k    | APV → PF-PJ (direct la cumpărător) |
| `expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv` (93MB) | 502k    | APV → depozit                  |
| `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv` (66MB)                     | 267k    | APV (PP?) → depozit            |

### Concluzie (încredere: MEDIUM)

- **Canonic 2024 APV→PF-PJ**: `expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv`, filtrat pe `Year of Data Emitere = 2024`.
- **Canonic 2024 APV→depozit**: `expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv`, filtrat pe 2024.

### Incertitudini

- **Relația dintre `EXPEDIAT DIN APV ... PP-DEPOZT` și `expediat APV - depozit`**:
  par să acopere același flow (APV → depozit) dar cu coloane ușor diferite.
  - Primul are `Nume Proprietate Tip | JUDET EMITERE | JUDET DETINATIE | Delegatie | Lucrari ...`
  - Al doilea are `... + Nume Proprietar Categorie`.

  Două ipoteze (de confirmat):
  - **A**: același eveniment, două proiecții diferite din SUMAL. Folosim
    pe cea cu mai multe coloane.
  - **B**: două subseturi disjuncte (ex.: „PP" = un anumit tip de
    proprietate, ex. Privată). Atunci trebuie unite, nu deduplate.

  **Cum testăm**: comparăm sumele de volum pe (lună, județ, specie). Dacă
  primul ≤ al doilea, ipoteza A. Dacă sunt aditive, ipoteza B.

- **„PP" = ?** Probabil Persoane Particulare / Proprietate Particulară /
  Persoană Privată. Nu confirmat. Critică decizia: dacă PP înseamnă o
  categorie de proprietar, atunci unele fluxuri sunt **filtrate**, nu
  generale.

---

## Etapa 3 — PLATFORMĂ BLR (sortare primară post-exploatare)

**Semantic**: lemnul brut sosit la platforma forestieră, sortat în primă
fază. Două operațiuni distincte:

- **SORTARE**: fizică, pe categorii (lemn de foc, buștean gater, lemn
  construcții).
- **TOCARE**: mărunțirea biomasei (rezultat: tocătură).

### Fișiere 2024

| Fișier                                                       | Rânduri | Operațiune | Verdict     |
|--------------------------------------------------------------|---------|------------|-------------|
| `transformat platforma BLR 2024 SORTARE corect.csv`          | 95k     | sortare    | **CANONIC** sortare |
| `transformat platforma BLR 2024 tocare.csv`                  | 3k      | tocare     | **CANONIC** tocare  |
| `sortat platforma BLR 2023 - 2024 SORTARE.csv` (50MB)        | 308k    | sortare    | combined; folosit pentru cross-check 2024 |
| `tocare transformat platforma BLR 2023 - 2024 tocare.csv`    | 9k      | tocare     | combined; cross-check |

### Concluzie (încredere: HIGH)

Sufixul **„corect"** din `transformat platforma BLR 2024 SORTARE corect.csv`
sugerează o revizie a fișierului precedent (un fix de date după ce s-a
descoperit o eroare). E indicatorul tipic „varianta de încredere".

**Canonic 2024 platformă-sortare**: `transformat platforma BLR 2024 SORTARE corect.csv`
**Canonic 2024 platformă-tocare**: `transformat platforma BLR 2024 tocare.csv`

### Incertitudini

- Diferența semantică dintre coloana **`Nume Tip Operatiune`** și
  **`Nume Categorie Procesare`** trebuie clarificată din date (enumerate
  valorile distincte și interpretate).
- Headerele identice (`transformat platforma BLR 2024 SORTARE corect` și
  `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE`) sugerează **același
  model de date pentru platformă și depozit** — diferența e doar
  locația/etapa. Modelul DB tipat poate fi unic, cu o coloană `etapa`.

---

## Etapa 4 — DEPOZIT BLR (procesare industrială)

**Semantic**: lemnul prelucrat industrial (sortare + debitare → cherestea,
lăturoaie, etc.) sau tocat (rumeguș, tocătură).

### Fișiere 2024

| Fișier                                                | Rânduri | Operațiune       | Verdict |
|-------------------------------------------------------|---------|------------------|---------|
| `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv`   | 264k    | sortare+debitare | **CANONIC** |
| `transformat depozit BLR tocare 2024.csv`             | 21k     | tocare           | **CANONIC** |

### Concluzie (încredere: HIGH)

Două fișiere clare, ambele 2024-only, headere identice cu cele de la
platformă (model unic posibil).

---

## Etapa 5 — PRODUS FINIT și REZULTAT DIN PRODUS FINIT (revizuit 2026-05-15)

> **Atenție**: interpretarea inițială că „ambele descriu același eveniment
> din perspective diferite" este **respinsă**. Analiza ulterioară (vezi
> mai jos) arată că sunt **obiecte semantice distincte** și trebuie
> tratate ca atare. Nu vor fi unite într-un singur tabel.

### Fișiere 2024 — analiză detaliată

#### `PRODUS FINIT 2024.csv` (35,210 rânduri)

Coloane: `Month of Data Rulaj` | `COD FISCAL` | `SPECIE` | `Nume Sortiment` |
`Nume Subsortiment` | `JUDET DEPOZIT` | volum.

Caracteristici:
- O singură coloană sortiment.
- Organizat per **firmă** (COD FISCAL).
- Sortimente: atât produse primare (Cherestele 26,149) cât și byproducts
  (Rumeguș 3,735, Tocătură 2,435, etc.).
- Luna în română (`octombrie`, `iulie`...).

**Interpretare (MEDIUM confidence)**: inventar de produse finite declarate
per firmă, pentru perioada fiscală. Listă tip „ce produse a raportat
firma X în luna Y".

#### `rezultat din produs finit 2024.csv` (5,294 rânduri)

Coloane: `Nume Proprietate Tip` | `JUDET DEPOZIT` | `Month of Data Rulaj` |
`Nume Tip Operatiune` | `Nume Categorie Procesare` | `Nume Categorie
Procesare.1` | `Nume Specie (Specie1)` | **`Nume Sortiment`** |
`Nume Subsortiment` | **`Sortiment`** | `Subsortiment` | volum.

Caracteristici:
- **DOUĂ perechi sortiment/subsortiment** (probabil intrare-ieșire sau
  primar-secundar).
- `Nume Tip Operatiune` = `Procesare` (toate).
- `Nume Categorie Procesare` = `Produs finit` (toate).
- Distribuții foarte diferite între cele două coloane sortiment:
  - `Nume Sortiment`: Cherestele (4,209), Lemn rotund (437), Tocătură (260),
    Rumeguș (192) — predominant produse primare.
  - `Sortiment`: Rumeguș (2,376), Resturi de lemn (2,017), Tocătură (863) —
    predominant byproducts/biomasa.
- Luna în engleză (`October`, `July`...).

**Interpretare (MEDIUM confidence)**: jurnal de operațiuni de procesare
unde fiecare rând leagă un produs primar cu un byproduct rezultat din
aceeași operațiune. Exemplu probabil: o operațiune de debitare a unui
buștean (`Nume Sortiment = Cherestele`) generează un byproduct
(`Sortiment = Rumeguș`).

### Diferențe cheie

| Aspect              | PRODUS FINIT 2024              | rezultat din produs finit 2024     |
|---------------------|--------------------------------|------------------------------------|
| Rânduri             | 35,210                         | 5,294                              |
| Perspectivă         | per firmă (COD FISCAL)         | per operațiune (proprietate, județ)|
| Coloane sortiment   | 1                              | 2 (primar + secundar)              |
| Conține COD FISCAL  | DA                             | NU                                 |
| Luni                | română                         | engleză                            |
| Granularitate       | inventar lunar                 | operațional                        |

### Concluzie (MEDIUM confidence — necesită confirmare suplimentară)

Cele două fișiere acoperă **realități semantice distincte**, nu același
eveniment din perspective diferite:

- `PRODUS FINIT` răspunde la întrebarea **„ce produse a raportat
  firma X în luna Y"** → util pentru analiza pieței și a producătorilor.
- `rezultat din produs finit` răspunde la întrebarea **„ce a rezultat
  dintr-o operațiune de procesare (primar + byproduct)"** → util pentru
  analiza randamentului procesării și a fluxului materialelor.

**Nu vom uni** cele două într-un singur tabel. Vor avea modele DB
separate.

### Incertitudini rămase

- Confirmare ipoteză că pereche `Nume Sortiment` (primar) ↔ `Sortiment`
  (byproduct). E o ipoteză bazată pe distribuții; nu e confirmată
  semantic. Alternative: poate `Sortiment` e re-clasificare după proces.
- Lipsa `COD FISCAL` în `rezultat` înseamnă că nu putem urmări care firmă
  a generat byproductul — limită pentru cross-reference.
- De ce diferența de format luni (română vs. engleză)? Sugerează surse de
  export diferite.

---

## Etapa 6 — COMERCIALIZARE

**Semantic**: lemnul (în orice formă) vândut către un cumpărător PF/PJ. Se
poate întâmpla la mai multe puncte din flux:

- Direct **din APV** (înainte de orice procesare).
- **Din platformă** (după sortare primară).
- **Din depozit** (după procesare industrială).
- Cu **certificare** (lemn rotund cu acte LR).

### Fișiere 2024

| Fișier                                                 | Rânduri | Context vânzare       | Verdict |
|--------------------------------------------------------|---------|-----------------------|---------|
| `comercializat PF-PJ DEPOZITE BLR 2024.csv`            | 311k    | din depozit BLR       | **CANONIC** |
| `comercializat PF-PJ platforma BLR 2024.csv`           | 222k    | din platforma BLR     | **CANONIC** |
| `COMERCIALIZAT CU CERTIFICARE LR 2024.csv` (74MB)      | 1.0M    | cu certificare oficială lemn rotund | **CANONIC** comercializare certificată |
| `comercializat APV CU NATURA PF-PJ 2023-2024.csv`      | 504k    | direct din APV (PF/PJ) | filtrat 2024 |

### Concluzie (încredere: HIGH pentru identificare, MEDIUM pentru relații)

Cele 4 fișiere acoperă 4 momente diferite în care se face vânzarea.

> 🔄 **Rafinat (2026-06-05) — vezi [`19-pp-inflow-investigation.md`](19-pp-inflow-investigation.md).**
> Analiza forensică arată că „cele 4 momente" se reduc, pentru consumul final,
> la **2 etape aditive** + o transversală:
> - **`comercializat APV PF-PJ` ≈ `comercializat PF-PJ platforma BLR`** — NU
>   două momente distincte („înainte de procesare" vs „după sortare"), ci
>   **același eveniment** de vânzare directă din prima etapă, în versiune raw
>   vs BLR-procesat. Overlap pe cheie: platforma ⊆ apv (0 celule doar-în-
>   platformă). Deci „platforma primară" ≈ nivelul **APV/parchet**, nu o etapă
>   fizică intermediară distinctă (vezi și decizia 2026-05-15-expediere-3-files).
> - **`platforma BLR` + `DEPOZITE BLR` = Consum PF/PJ al BLR 2024, EXACT**
>   (FIZICA 4.256 + 3.436 = 7.692; JURIDICA 402 + 1.811 = 2.213). Consumul final
>   real = vânzări platformă (= APV) **+** vânzări depozit, aditiv.
> - Toate 4 fișierele au `TIP CUMPARATOR` ∈ {FIZICA, JURIDICA}, **0 SUMAL** →
>   toate sunt vânzări finale (nu transferuri intermediare). Confirmă maparea
>   semantică la Consum PF/PJ, nu la un flux intermediar.

### Incertitudini

- **Overlap între COMERCIALIZAT CU CERTIFICARE LR și celelalte**: certificarea
  e o caracteristică *adițională* (lemnul cert + lemnul ne-cert formează
  totalul) sau e *excluzivă* (doar lemnul rotund certificat e raportat aici
  separat)? Dacă e adițional, deduplicarea e critică.

---

## Etapa 7 — STOCURI (snapshots temporale)

**Semantic**: cantitatea de lemn deținută la un moment dat. **Nu** este
flow, e instantaneu. Util pentru:
- balanță (intrări - ieșiri = stoc final, sanity check),
- evoluție lunară.

### Fișiere 2024

| Fișier                                | Rânduri | Locație stoc |
|---------------------------------------|---------|--------------|
| `stoc apv 2024.csv`                   | 85k     | la nivel APV (parchet) |
| `stoc depozit 2024 refacut.csv`       | 480k    | la nivel depozit |

### Concluzie (încredere: HIGH)

Sufixul **„refacut"** la `stoc depozit 2024 refacut.csv` = versiune
corectată. Folosim aceasta.

---

## Etapa 8 — PIERDERI

**Semantic**: lemn ieșit din sistem fără valorificare comercială (pierderi
tehnologice, putrede, etc.).

| Fișier                  | Rânduri | Verdict     |
|-------------------------|---------|-------------|
| `PIERDERI 2024.csv`     | 23k     | **CANONIC** |

Încredere: HIGH.

---

## Etapa 9 — CONSUM PROPRIU

**Semantic**: lemn folosit intern (foc, construcții pentru firmă) — nu se
vinde, dar nu e pierdere.

| Fișier                      | Rânduri | Verdict     |
|-----------------------------|---------|-------------|
| `CONSUM PROPRIU 2024.csv`   | 73k     | **CANONIC** |

Încredere: HIGH.

---

## Etapa 10 — EXPORT

**Semantic**: lemn vândut peste granițele României.

| Fișier                  | Rânduri | Context | Verdict |
|-------------------------|---------|---------|---------|
| `expediat export 2024.csv` | 23k     | direct din depozit/firmă | **CANONIC** |
| `expediat pp export.csv`   | 1.7k    | din PP (?) la export     | de unit cu cel de mai sus dacă coloanele se aliniază |

Încredere: MEDIUM. Trebuie confirmat dacă cele două se concatenează sau e
overlap.

---

## Etapa 11 — IMPORT (lemn intrat în România)

**Semantic**: lemn adus din afară în depozite naționale. Mic ca volum, dar
parte din balanță.

| Fișier                                              | Rânduri | Verdict     |
|-----------------------------------------------------|---------|-------------|
| `VOLUM IMPORT extra din aviz 2024.csv`              | 1.3k    | **CANONIC** import extra-UE (probabil) |
| `VOLUM IMPORT intra-extra din rulaj 2024.csv`       | 4k      | **CANONIC** import intra+extra-UE |

Încredere: MEDIUM. Diferența „extra din aviz" vs. „intra-extra din rulaj"
trebuie clarificată — par să fie surse SUMAL diferite (aviz vs. rulaj).

---

## Etapa 12 — MIȘCĂRI INTRE DEPOZITE

**Semantic**: lemn mutat între două depozite ale aceluiași sistem.
Trasabilitate intermediară.

| Fișier                                             | Rânduri | Verdict |
|---------------------------------------------------|---------|---------|
| `expediat depozit spre depozit (sumal).csv`       | 215k    | **CANONIC** (fără an explicit în nume — de verificat dacă acoperă 2024 sau combinate) |

Încredere: MEDIUM. Trebuie filtrat pe `Year of Data Emitere = 2024`.

---

## Reference data

| Fișier                  | Rol                              |
|-------------------------|----------------------------------|
| `coduri_fiscale.xlsx`   | Lookup CUI/CIF → nume firmă/persoană (pentru JOIN-uri cu `COD FISCAL`) |

Mic, va fi commitat în `data/reference/`.

---

## Fișiere excluse din scope-ul 2024

| Fișier                                       | Motiv excludere       |
|----------------------------------------------|-----------------------|
| `BLR autorizat 2023.csv`                     | doar 2023             |
| `COMERCIALIZAT CU CERTIFICARE LR 2023.csv`   | doar 2023             |
| `comercializat APV CU NATURA pf-pj 2023 final.csv` | doar 2023       |
| `volum autorizat 2023 cu natura produs.csv`  | doar 2023             |

Fișierele „2023-2024 combinate" **nu** se exclud — se filtrează pe an la
ingestie.

---

## Tabel rezumativ — fișiere canonice 2024 (revizuit 2026-05-15)

> **Notă**: clarificările din 2026-05-15 (BLR = platforma „Balanța Lemnului
> în România", PP = Platformă Primară) au schimbat ordinea fluxului și
> tipul de date al fiecărui fișier. Vezi
> [decizia 2026-05-15](03-decisions/2026-05-15-blr-pp-clarifications-and-raw-first-principle.md).

Legendă `Tip`:
- **raw SUMAL** = date neprocesate, brute din SUMAL (preferate);
- **BLR-procesate** = date pre-agregate pentru platforma BLR (folosite cu caveat
  când nu există alternativă raw).

| Etapă                            | Fișier canonic 2024                                                 | Tip            |
|----------------------------------|---------------------------------------------------------------------|----------------|
| 1. Autorizare                    | `volum autorizat 2024 cu natura produs.csv` 🔒 LOCKED              | raw SUMAL      |
| 2a. APV → PF-PJ direct           | `expediat APV - PF-PJ CU NATURA si categorie proprietar 2023-2024.csv` (filtrat 2024) | raw SUMAL |
| 2b. APV → depozit direct         | `expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv` (filtrat 2024) | raw SUMAL |
| 2c. APV → PP → depozit (intermediar) | `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv` (filtrat 2024) | raw SUMAL    |
| 2d. PP → depozit                 | `expediat pp - depozit 2024.csv`                                  | raw SUMAL      |
| 3a. Platformă-sortare            | `transformat platforma BLR 2024 SORTARE corect.csv`                 | BLR-procesate ⚠ |
| 3b. Platformă-tocare             | `transformat platforma BLR 2024 tocare.csv`                         | BLR-procesate ⚠ |
| 4a. Depozit-sortare/debitare     | `transformat DEPOZIT BLR 2024 SORTARE_DEBITARE.csv`                 | BLR-procesate ⚠ |
| 4b. Depozit-tocare               | `transformat depozit BLR tocare 2024.csv`                           | BLR-procesate ⚠ |
| 5a. Produs finit (inventar)      | `PRODUS FINIT 2024.csv`                                             | raw SUMAL      |
| 5b. Rezultat procesare           | `rezultat din produs finit 2024.csv`                                | raw SUMAL      |
| 6a. Comercializare APV→PF-PJ     | `comercializat APV CU NATURA PF-PJ 2023-2024.csv` (filtrat 2024)    | raw SUMAL      |
| 6b. Comercializare platformă     | `comercializat PF-PJ platforma BLR 2024.csv`                        | BLR-procesate ⚠ |
| 6c. Comercializare depozit       | `comercializat PF-PJ DEPOZITE BLR 2024.csv`                         | BLR-procesate ⚠ |
| 6d. Comercializare certificată LR| `COMERCIALIZAT CU CERTIFICARE LR 2024.csv`                          | raw SUMAL      |
| 7a. Stoc APV                     | `stoc apv 2024.csv`                                                 | raw SUMAL      |
| 7b. Stoc depozit                 | `stoc depozit 2024 refacut.csv`                                     | raw SUMAL      |
| 8. Pierderi                      | `PIERDERI 2024.csv`                                                 | raw SUMAL      |
| 9. Consum propriu                | `CONSUM PROPRIU 2024.csv`                                           | raw SUMAL      |
| 10a. Export depozit              | `expediat export 2024.csv`                                          | raw SUMAL      |
| 10b. Export PP                   | `expediat pp export.csv`                                            | raw SUMAL      |
| 11a. Import aviz                 | `VOLUM IMPORT extra din aviz 2024.csv`                              | raw SUMAL      |
| 11b. Import rulaj                | `VOLUM IMPORT intra-extra din rulaj 2024.csv`                       | raw SUMAL      |
| 12. Mișcări inter-depozit        | `expediat depozit spre depozit (sumal).csv` (filtrat 2024)          | raw SUMAL      |
| ref. Coduri fiscale              | `coduri_fiscale.xlsx`                                               | reference      |

**24 de fișiere canonice 2024** (17 raw SUMAL + 6 BLR-procesate + 1 reference).

`BLR autorizat 2024.csv` **eliminat din pipeline** (duplicat BLR-procesat al
canonicului). Folosit doar ca cross-check anual.

---

## Schema flowului conceptual — IPOTEZĂ OPERAȚIONALĂ (revizuit 2026-05-15)

> ⚠ **Statut: ipoteză de lucru, NU adevăr confirmat SUMAL.**
>
> Diagrama de mai jos este o **reprezentare provizorie** a fluxului
> conceptual, bazată pe analiza numelor de fișiere și a structurii de
> coloane. Relațiile specifice (APV → PP → depozit vs. APV → depozit
> direct, platformă vs. depozit, fluxul produs finit) trebuie validate
> incremental prin analiză de date înainte de a fi tratate ca adevăr.
>
> **Nu hardcodăm aceste presupuneri în schema DB.** Tabelele normalizate
> per etapă vor reflecta ceea ce există efectiv în fișierele canonice;
> relațiile inter-etape rămân vizibile în date (FK-uri opționale) și se
> validează prin queries, nu prin schema.

```
                        ┌───────────────────────────────┐
                        │  AUTORIZARE (volum aprobat)   │
                        │  APV (act de punere în valoare)│
                        └───────────────┬───────────────┘
                                        │ exploatare (implicită)
                                        ▼
                     ┌──────────────────┴───────────────────┐
                     │                  │                   │
                     ▼                  ▼                   ▼
              [APV → PF-PJ]    [APV → PP (PP-DEPOZT)]  [APV → DEPOZIT direct]
              vânzare direct          │                       │
                                      ▼                       │
                              ┌──────────────────┐            │
                              │ PLATFORMĂ PRIMARĂ│            │
                              │  (PP)            │            │
                              │  sortare primară │            │
                              │  + tocare        │            │
                              └────┬─────────────┘            │
                                   │                          │
                          ┌────────┼──────────┐               │
                          ▼        ▼          ▼               │
                  [PP → PF-PJ] [PP→EXPORT] [PP → DEPOZIT]◄────┘
                                                  │
                                                  ▼
                              ┌───────────────────────────┐
                              │       DEPOZIT             │◄──[inter-depozit]
                              │  sortare + debitare       │
                              │  tocare                   │
                              └────┬──────────────────────┘
                                   │
                                   ▼
                            ┌──────────────┐
                            │ PRODUS FINIT │
                            └────┬─────────┘
                                 ├────► COMERCIALIZARE (depozit / platformă / APV / cu certificare LR)
                                 ├────► CONSUM PROPRIU
                                 ├────► PIERDERI
                                 ├────► EXPORT
                                 └────► STOC (snapshot)

                    [IMPORT extern (aviz / rulaj)] ────► DEPOZIT
```

> **Notă**: relația PP (Platformă Primară) ↔ DEPOZIT e acum modelată
> explicit ca **serial cu by-pass posibil** (există fluxuri care sar peste
> PP). Ramura `APV → DEPOZIT direct` și `APV → PP → DEPOZIT` pot fi
> disjuncte sau suprapuse — test rămas deschis în `04-open-questions.md`.

---

## Cleanup propus (necesită aprobare)

1. **Ștergere `outputs/produse_output/`** — 3 fișiere duplicate exacte
   (md5 verificat) cu `folder_csv/`.
2. **Ștergere `outputs/comparatii_output/`** — user a confirmat că poate
   fi șters.
3. **Ștergere foldere preliminare**: `data/raw/intrari/`,
   `data/raw/transformari/`, `data/raw/miscare_transport/`,
   `data/raw/pierderi/`, `data/raw/stocuri/`, `data/raw/comercial_utilizare/`
   — toate conțin doar fișiere care există deja în `folder_csv/`.
   Verificare md5 pe sample-uri înainte de ștergere.
4. **`folder_csv` ar putea fi redenumit `sumal_raw_2024/`** dacă vrem nume
   mai semantic. Sau lăsăm `folder_csv` ca atare — n-are impact tehnic.

Riscul ștergerii: zero, pentru că toate fișierele rămân în `folder_csv/`
(verificat). Mai mult, totul este local (gitignored), nu pe GitHub.
