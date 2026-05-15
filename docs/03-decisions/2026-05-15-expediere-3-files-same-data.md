# 2026-05-15 (sesiunea 2) — 3 fișiere de expediere APV→DEPOZIT reprezintă același flux

## Context

În analiza semantică inițială (`05-semantic-analysis.md` + decizia
2026-05-15-blr-pp), am presupus că cele 3 fișiere:

1. `expediat APV - depozit CU NATURA si categorie proprietar 2023-2024.csv`
2. `EXPEDIAT DIN APV CU NATURA PP-DEPOZT 2023-2024.csv`
3. `expediat pp - depozit 2024.csv`

reprezintă **3 trasee logistice distincte**:
- APV → DEPOZIT direct
- APV → PP → DEPOZIT (cu PP intermediar)
- PP → DEPOZIT (legul de continuare)

## Test empiric (după implementarea pipeline-ului)

După loadul în `norm_expediere`, sumele pe (lună, județ) au fost comparate
între cele 3 traseuri.

### Sume totale

| Traseu               | Rânduri  | Σ volum_mc       |
|----------------------|----------|------------------|
| `apv_depozit_direct` | 194,905  | 13,160,467.60    |
| `apv_pp_depozit`     | 152,081  | 13,160,467.51    |
| `pp_depozit`         | 107,396  | 13,160,185.25    |

### Sume per lună (diferența `apv_depozit_direct − pp_depozit`)

| Luna | direct      | apv_pp      | pp_dz       | diff (direct − pp_dz) |
|------|-------------|-------------|-------------|-----------------------|
| 1    | 922,499.25  | 922,499.22  | 922,499.22  | 0.02 m³               |
| 2    | 1,215,554.17| 1,215,554.15| 1,215,554.15| 0.02 m³               |
| 3    | 1,200,581.71| 1,200,581.71| 1,200,569.83| 11.89 m³              |
| 4    | 1,288,438.78| 1,288,438.77| 1,288,438.65| 0.14 m³               |
| 5    | 980,506.47  | 980,506.40  | 980,456.48  | 49.99 m³              |
| ...  | ...         | ...         | ...         | maxim 88 m³           |

**Diferențele sunt sub 0.01% per lună.** Sumele sunt practic identice.

## Concluzie (HIGH confidence)

Cele 3 fișiere **NU** sunt 3 fluxuri logistice distincte. Sunt **3 proiecții
ale aceluiași set de evenimente**, agregate la niveluri diferite:

- File 1 (194k rânduri): cea mai granulară — păstrează `Nume Proprietar
  Categorie`, `Nume Delegatie`, `Nume Lucrari` etc.
- File 2 (152k rânduri): mai puțin granulară — pierde `Nume Proprietar
  Categorie` (nu apare în CSV).
- File 3 (107k rânduri): cea mai agregată — păstrează doar dimensiunile
  esențiale (judet, luna, sortiment, specie, proprietate_tip).

Diferențele minore (max 88 m³ per lună) sunt rounding errors plus câteva
rânduri excluse din proiecțiile mai agregate (probabil cele cu NULL în
coloanele cheie).

## Implicații

### 1. Ipoteza „PP = etapă fizică intermediară" se clatină

Ipoteza inițială (2026-05-15, prima sesiune) era că:
- APV → DEPOZIT direct (un flux)
- APV → PP → DEPOZIT (alt flux, cu PP intermediar)

Dar dacă sumele sunt identice, înseamnă fie:
- **A**: TOATE expedițiile APV→DEPOZIT trec prin PP. „Direct" nu există —
  PP este o etapă obligatorie în practică, deci toate fluxurile o
  străbat. Cele 3 fișiere sunt 3 vederi ale aceluiași flux.
- **B**: PP nu este o etapă fizică distinctă, ci un concept de
  raportare/agregare în SUMAL. Cele 3 fișiere sunt 3 niveluri de detaliu.

Nu putem distinge A de B doar din date. **Confidence MEDIUM** pentru oricare.

### 2. Pentru queries de balanță, alegem un singur traseu

În rapoarte (autorizat → expediat → procesat → comercializat), folosim:

- `apv_pf_pj` pentru fluxul de vânzare directă din APV.
- **Un singur** traseu din {`apv_depozit_direct`, `apv_pp_depozit`,
  `pp_depozit`} pentru APV → DEPOZIT. **Recomandat**: `apv_depozit_direct`
  (cele mai multe coloane semantice + cele mai multe rânduri).

Datele celorlalte 2 traseuri rămân în `norm_expediere` pentru transparență
și pentru a documenta over-counting-ul.

### 3. Insight pentru lucrare: coverage autorizat → expediat

Cu această alegere:

```
Σ autorizat 2024              = 18,536,180.23 m³
Σ expediat APV → PF-PJ        =  4,805,317.74 m³
Σ expediat APV → DEPOZIT      = 13,160,467.60 m³  (folosind apv_depozit_direct)
Σ expediat total APV          = 17,965,785.34 m³
Coverage                      = 96.9%
Gap                           = ~570,395 m³ (3.1%)
```

**~570k m³ din volumul autorizat nu apar în datele de expediere.**
Posibile cauze (de investigat):
- Volum autorizat care încă nu a fost exploatat la momentul exportului.
- Categorii excluse din expediere (pomi de Crăciun, tăieri în vegetație
  din afara fondului forestier — care trec pe alt flux).
- Pierderi sau consum la sursă, fără expediere oficială.

Acesta e tipul de insight pe care lucrarea îl poate explora în detaliu.

## Decizie

1. **Păstrăm toate 4 trasee în `norm_expediere`** — principiul „raw-first"
   spune să nu pierdem date.
2. **Documentăm overlapping-ul** aici și în `04-open-questions.md`.
3. **Pentru analiza balanței**, folosim `traseu IN ('apv_pf_pj',
   'apv_depozit_direct')` explicit.
4. **Marcăm ca ipoteză** că PP poate fi concept de raportare, nu etapă
   fizică. Confirmarea finală cere documentație SUMAL sau expert silvic.

## Material pentru lucrare

Această descoperire este excelent material narativ:
- Începem cu 4 fișiere care „par" 4 fluxuri distincte.
- Analiza datelor arată că 3 dintre ele coincid.
- Concluzia: structura datelor SUMAL e mai opacă decât pare la prima vedere.
- Aceasta justifică tocmai principiul „raw-first" și transparența
  metodologică ca diferențiator față de platforma BLR existentă.
