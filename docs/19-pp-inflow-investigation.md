# 19 — Investigație: avem intrări demonstrabile în Platforma Primară (PP)? Statutul legăturilor PP → PF/PJ/Export

> **Data**: 2026-06-05.
> **Declanșator**: utilizatoarea a contestat (corect) concluzia că PP → PF/PJ/
> Export sunt „recirculare". Argumentul meu se baza pe „ieșirile PP depășesc
> intrările PP" — dar **nu demonstrasem efectiv intrările în PP**.
> **Statut**: investigație + concluzie. **NU s-a modificat frontend-ul.**
> **Surse**: datele noastre (DB), deciziile noastre anterioare, și PDF-ul
> oficial GDF/MMAP `balanta-lemnului-romania.pdf` (14 pagini).

## Rezumat (TL;DR)

1. **NU putem demonstra o intrare fizică în PP.** Fișierul „PP-DEPOZT" e o
   **proiecție** a fluxului APV→depozit (valori identice lună-cu-lună, structură
   județ→județ, fără nicio entitate „PP"). → **Retrag** argumentul „outflow PP >
   inflow PP".
2. **Nu lipsește niciun fișier.** Cele 8 fișiere neimportate din `folder_csv`
   sunt 2023-only / duplicate / cross-check — niciunul nu descrie APV→PP.
3. **Metodologia oficială BLR**: ieșirile directe din platforme primare
   (comercializare/export/consum) **sunt fluxuri reale**, dar sunt deja
   **incluse în definiția „Lemn exploatat"**.
4. **Concluzie (revizuită — vezi §4b)**: vânzările PP→PF/PJ **sunt consum final
   REAL** — `platforma_blr + depozit_blr = Consum BLR 2024 exact`. NU sunt
   recirculare. Dar sunt **deja reprezentate** în Sankey ca linkurile directe
   `Lemn exploatat → Consum PF/PJ` (`platforma_blr` ≈ `apv_pf_pj`). Deci ramura
   punctată „recirculare" e **greșită ȘI duplicat** → de **eliminat**, termenul
   „recirculare" scos. (§5 de mai jos e raționamentul intermediar, superseded.)

---

## 1. Se poate demonstra că PP primește ~13.160 mil m³? — NU

### Afirmația testată
„Platforma Primară primește ~13,16 mil m³" (folosită ca bază pentru argumentul
de recirculare).

### Tabelul, query-ul, coloanele

**Tabel**: `norm_expediere`, rândurile cu `traseu='apv_pp_depozit'`, provenite
din fișierul `EXPEDIAT DIN  APV CU NATURA PP-DEPOZT 2023-2024.csv`.

**Coloanele reale ale fișierului** (din `reference/canonical-headers.txt`):
```
[0] Nume Proprietate Tip
[1] JUDET EMITERE          ← județ emitere
[2] JUDET DETINATIE        ← județ destinație
[3] Nume Delegatie ... Natura Produs
[4] Nume Lucrari Propuse
[5] Nume Tip Persoana
[6] Month of Data Emitere
[7] GRUPA SECIE DIN AVIZ
[8] SORTIMENT DIN AVIZ
[9] Nume Subsortiment
[10] 2023 / [11] 2024      ← volume
```
**NU există nicio coloană „PP" / „platformă" / locație intermediară.** Doar
EMITERE → DETINATIE, ambele **județe**.

**Query**:
```sql
SELECT traseu, judet_emitere, judet_destinatie, COUNT(*)
FROM norm_expediere WHERE traseu='apv_pp_depozit'
GROUP BY 1,2,3 ORDER BY 4 DESC LIMIT 5;
```
Rezultat: perechile dominante sunt **intra-județ** (NEAMȚ→NEAMȚ, CARAȘ-SEVERIN→
CARAȘ-SEVERIN, SUCEAVA→SUCEAVA…). 63,6% din rânduri au `emitere = destinatie`.

### Dovada că „PP-DEPOZT" = proiecție a APV→depozit

Sume lunare, `apv_depozit_direct` vs `apv_pp_depozit`:

| Luna | apv_depozit (mii) | apv_pp_depozit (mii) | diff |
|---|---:|---:|---:|
| 1 | 922.5 | 922.5 | 0.0 m³ |
| 2 | 1.215,6 | 1.215,6 | 0.0 m³ |
| 3 | 1.200,6 | 1.200,6 | 0.0 m³ |
| 4 | 1.288,4 | 1.288,4 | 0.0 m³ |
| 5 | 980.5 | 980.5 | 0.1 m³ |

**Identice.** Plus, valorile-eșantion din header sunt aceleași
(`2024 → 21.4784 | 45.4279` în ambele fișiere). Singura diferență: „PP-DEPOZT"
pierde coloana `Nume Proprietar Categorie`.

### Lanțul logic
1. Numele fișierului conține „PP-DEPOZT" → am **presupus** APV→PP→depozit.
2. Dar fișierul nu are nicio coloană care să identifice o entitate PP.
3. EMITERE/DETINATIE sunt județe, majoritatea intra-județ.
4. Sumele lunare sunt **identice** cu `apv_depozit_direct`.
5. Decizia noastră [`2026-05-15-expediere-3-files-same-data`](03-decisions/2026-05-15-expediere-3-files-same-data.md)
   concluzionase deja: „3 proiecții ale aceluiași set de evenimente", și
   explicit: *„Ipoteza «PP = etapă fizică intermediară» se clatină… Nu putem
   distinge A de B doar din date. Confidence MEDIUM."*

### Concluzie Part 1
**NU avem dovadă de intrare fizică în PP.** Cei 13.160 mil m³ reprezintă fluxul
APV→depozit (măsurat în 3 proiecții). „PP" e o etichetă de fișier/raportare, nu
un nod măsurat cu intrare proprie. → **Argumentul „outflow PP > inflow PP" este
retras** (premisa nu e demonstrabilă).

---

## 2. Lipsește un fișier APV→PP din DB? — NU

`folder_csv` are **32** fișiere; **24** sunt importate. Cele **8 neimportate**:

| Fișier neimportat | Motiv |
|---|---|
| `BLR autorizat 2023.csv` | 2023-only |
| `BLR autorizat 2024.csv` | duplicat BLR-procesat al canonicului autorizare |
| `COMERCIALIZAT CU CERTIFICARE LR 2023.csv` | 2023-only |
| `comercializat  APV CU NATURA pf-pj 2023 final.csv` | 2023-only |
| `sortat platforma BLR 2023 - 2024 SORTARE.csv` | versiune combinată 2023-24 (cross-check) |
| `tocare transformat platforma BLR 2023 - 2024 tocare.csv` | versiune combinată (cross-check) |
| `volum autorizat 2023 cu natura produs.csv` | 2023-only |
| `volum autorizat 2024.csv` | versiune simplificată (fără natura produs) |

**Niciunul nu descrie traseul APV→PP.** Nu s-a uitat nimic relevant.

---

## 3. Dacă nu demonstrăm intrările PP, putem demonstra recircularea? — NU (direct)

Argumentul original de recirculare avea două premise:
- (a) PP primește 13.160 → **retrasă** (§1).
- (b) Σ ieșiri PP (17.844) > intrare → **invalidă fără (a)**.

Deci **„recirculare prin PP" nu e demonstrată**. ÎNSĂ asta nu înseamnă automat
că legăturile sunt fluxuri aditive normale — vezi §5, unde un argument DIFERIT
(suprapunere de ledger) le exclude din fluxul normal.

---

## 4. Definițiile oficiale BLR (PDF, p.6–7)

| Categorie BLR | Definiție | Corespondență SUMAL |
|---|---|---|
| **1. Lemn exploatat** | lemn exploatat, **nesortat** | „Avize de expediție din **platformele primare spre depozite**" + „Avize de expediție la **ieșirile non SUMAL (comercializare, export, consum propriu, pierderi)**" |
| **5. Lemn fasonat** | exploatat + achiziții UE + import, clasificat ca fasonat | idem + „ieșirile non SUMAL **din platformele primare**" + procese verbale de transformare |
| **6. Lemn sortat** | transformarea fasonatului în sortimente comerciale (Lemn foc, Bușteni, Lemn industrial) | procese verbale de transformare |
| **7. Lemn prelucrat primar** | prelucrare mecanică/chimică (cherestele, semifabricate) | procese verbale de transformare |
| **8. Consum pers. fizice** | lemn valorificat către PF | „**Avize de expediție către persoane fizice**" |
| **9. Consum pers. juridice** | valorificat către PJ non-SUMAL | avize către PJ non-SUMAL |

### Ce ne spune asta (crucial)
- **Platformele primare au ieșiri directe reale** (comercializare, export,
  consum, pierderi) — deci PP→PF/PJ/Export **sunt fluxuri reale** în modelul
  oficial, NU artefacte.
- **DAR** aceste ieșiri sunt deja **parte din definiția „Lemn exploatat"**
  (nivelul 1). În modelul balanței (`intrări = ieșiri + stoc`), același lemn
  apare ca intrare (în „Lemn exploatat") ȘI ca ieșire (Consum/Export). BLR îl
  desenează ca **„salt peste etape"** — linie subțire de la lemn sortat direct
  la utilizare finală.
- `Consum persoane fizice` BLR = **toate** avizele către PF, consolidate într-un
  singur număr — nu suma separată pe fiecare ledger de etapă.

---

## 4b. CORECȚIE MAJORĂ (2026-06-05, analiză forensică a celor 2 fișiere)

> Analiza directă a fișierelor `comercializat PF-PJ platforma BLR 2024.csv` și
> `comercializat PF-PJ DEPOZITE BLR 2024.csv` **răstoarnă concluzia din §5**.
> §5 (suprapunere de ledger / B) e **superseded** de această secțiune.

### Dovada 1 — `platforma + depozit = Consum BLR, EXACT`

| tip | platforma | depozit | **sumă** | **BLR 2024** | diff |
|---|---:|---:|---:|---:|---:|
| FIZICA | 4.256,18 | 3.435,62 | **7.691,80** | **7.691,97** | 0,17 |
| JURIDICA | 402,21 | 1.811,15 | **2.213,36** | **2.212,75** | 0,61 |

`Consum persoane fizice/juridice` al BLR = **exact** `platforma_blr +
depozit_blr`. Deci vânzările de la platformă **sunt consum final real** — o
componentă aditivă a balanței oficiale, NU recirculare, NU dublă-numărare.

### Dovada 2 — cele 2 fișiere NU sunt duplicate (sunt aditive)

Overlap pe cheia completă (luna, județe, grupă, sortiment, subsortiment, tip):
- 38.120 celule comune, dar **doar 45** cu volum identic;
- pe cheile comune, volumele diferă (ex. Mar/SUCEAVA/Fag/Lemn foc/FIZICA:
  platformă 13.242 vs depozit 1.428).
→ seturi **diferite**, care se **adună** (nu se suprapun între ele).

### Dovada 3 — `platforma_blr` ≈ `apv_pf_pj` (același flux direct, raw vs procesat)

| tip | apv_pf_pj (raw) | platforma_blr (BLR) |
|---|---:|---:|
| FIZICA | 4.389,71 | 4.256,18 |
| JURIDICA | 415,61 | 402,21 |

Overlap apv vs platformă: 11.436 celule comune, **0 celule doar-în-platformă**
(platforma ⊆ apv), 6.530 cu volum identic. → `platforma_blr` e **versiunea
BLR-procesată a `apv_pf_pj`**: aceleași vânzări directe din prima etapă
(APV/platformă primară).

### Implicație pentru Sankey
Vânzările PP→PF/PJ **sunt deja reprezentate** în model ca linkurile directe
`Lemn exploatat → Consum PF/PJ` (care folosesc `apv_pf_pj` ≈ `platforma_blr`).
Ramura punctată „PP → PF/PJ (recirculare)" pe care am adăugat-o e:
1. **greșit etichetată** (nu e recirculare — e consum real), ȘI
2. **un duplicat** al linkului direct deja existent.

→ Trebuie **eliminată** (nu re-etichetată), iar termenul „recirculare" scos
complet. Linkurile directe existente reprezintă corect vânzările de la platformă.

## 5. Concluzie explicită: A sau B

> ⚠️ **SUPERSEDED de §4b.** Raționamentul de mai jos (B / suprapunere) s-a
> bazat pe regula greșită de consum (apv+depozit). Analiza forensică a celor 2
> fișiere arată că `platforma+depozit = Consum BLR exact` → vânzările platformă
> sunt **consum real**, deja reprezentate ca linkuri directe. Păstrat ca
> discovery trail.

### A (fluxuri normale aditive) — **EXCLUS de date**
Dacă am desena PP→Consum PF ca flux normal aditiv în nodul `Consum persoane
fizice`, am **dubla-număra**. Dovadă:

| Regulă consum PF | mii m³ |
|---|---:|
| apv + depozit (modelul curent) | **7.825** ≈ BLR |
| apv + depozit + **platforma** | **12.082** |
| **BLR 2024 oficial** | **7.692** |

BLR (autoritatea) spune Consum PF = 7.692. Modelul nostru (apv+depozit) dă 7.825
(+1,7%). A **adăuga** platforma ar duce la 12.082 (+57%), imposibil. Deci
vânzările de la platformă **se suprapun** cu contabilizarea principală — același
lemn înregistrat în mai multe ledgere de comercializare pe măsură ce avansează.
→ **A este exclus.**

### B (rămân distincte, ne-aditive) — **DA, dar cu justificare corectată**
Legăturile rămân **distincte vizual** (nu fluxuri normale care intră în
nodurile de consum), pentru că ar dubla-număra (dovedit mai sus).

**DAR justificarea se schimbă:**
- ❌ NU „recirculare prin PP" (mecanism nedemonstrabil — §1, retras).
- ✅ DA „**suprapunere de ledger / contabilizare multiplă pe etape**": aceeași
  tranzacție apare în mai multe fișiere de comercializare (`apv_pf_pj`,
  `platforma_blr`, `depozit_blr`) pe măsură ce lemnul trece prin etape. Dovada e
  match-ul BLR (7.825 cu apv+depozit; 12.082 dacă adăugăm platforma).

### Nuanță (onestitate)
Strict, răspunsul nu e „pur B". Legăturile **sunt reale** (BLR le recunoaște ca
ieșiri reale din platforme), dar datele noastre **nu le pot dezagrega
conservativ** (ne lipsesc procesele-verbale de transformare cu partiție
input→output pe care le folosește BLR; noi avem doar volumul de sortare =
3.486). Deci nu sunt nici „false", nici „aditive desenabile".

---

## 6. Recomandare pentru frontend (de confirmat înainte de implementare)

Opțiuni (NU implementate încă):

- **B-relabel** (recomandat dacă vrem să le păstrăm vizibile): păstrăm liniile
  punctate, dar schimbăm eticheta/tooltip-ul din „recirculare" în
  „**suprapunere de ledger (contabilizare multiplă pe etape) — nu se însumează
  în balanță**". Corectează justificarea greșită.
- **C-eliminare** (cel mai curat): le scoatem din Sankey, fiindcă sunt deja
  implicit incluse în `Consum persoane fizice` (prin suprapunere) — a le arăta
  separat e redundant și poate induce în eroare. Le documentăm aici ca
  fenomen real-dar-nereprezentabil.

În ambele cazuri: **retragem termenul „recirculare"** din UI și docs (doc 17 §E2
trebuie corectat — vezi nota de mai jos).

> **De corectat în doc 17 §E2**: textul actual afirmă „recirculare confirmată"
> și „PP primește ~13.160" ca premisă. Ambele trebuie marcate ca **retrase** și
> înlocuite cu raționamentul de suprapunere-de-ledger din acest document.

---

## 7. Incertitudini rămase
- Nu putem distinge, din datele consolidate, dacă platforma e o etapă fizică
  reală (cu intrări proprii) sau doar un nivel de raportare SUMAL. *Confidence:
  LOW pe „etapă fizică".*
- BLR însăși notează (p.11) lemn „pe roți" (ieșit dintr-un nod — platformă sau
  depozit — dar nerecepționat) și transformările în contrasens — surse
  suplimentare de neconservare pe care nici ei nu le desenează curat.
