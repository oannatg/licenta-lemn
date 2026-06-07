# 20 — Reconciliere TOATE nodurile vs BLR 2024

> **Data**: 2026-06-07 (extins de la „noduri finale" la toate nodurile).
> **Scop**: pentru fiecare nod BLR (intrări, intermediare, utilizare finală),
> arătăm ce surse din datele noastre contribuie, suma rezultată și diferența.
>
> **Concluzia-cheie**: **se reconciliază doar marginile** (intrările și
> utilizarea finală — noduri măsurate la granițele sistemului). **Nodurile
> intermediare** (Lemn fasonat / sortat / prelucrat primar) **NU se reconciliază**
> — sunt reconstrucții BLR (logică net input-output + clasificare pe etape), nu
> tranzacții măsurate. Vezi §„Noduri intermediare".
> **Surse BLR**: diagrama 2024 (`app.balantalemn.ro`) + glosarul oficial
> (`balanta-lemnului-romania.pdf`, `.../glosar.php`) + tabelul de echivalență
> sortimente (`.../sortimente.php`). Toate valorile în **mii m³**.

## A. Noduri de INTRARE — se reconciliază ✅ (detalii în [`18`](18-validare-numerica-blr-2024.md))

| Nod BLR | BLR 2024 | Sursa noastră | Suma noastră | Δ% |
|---|---:|---|---:|---:|
| Lemn exploatat | 17.845,11 | `expediere` APV (apv_pf_pj + apv_depozit) | 17.965,79 | +0,68% |
| Achiziții UE | 701,76 | `import` UE-27 | 701,75 | 0,00% |
| Import din afara UE | 741,60 | `import` non-UE + necunoscut | 741,60 | 0,00% |

## B. Noduri INTERMEDIARE — NU se reconciliază ⚠️

BLR reconstruiește etapele Lemn fasonat → sortat → prelucrat primar din
**procese verbale de transformare**, cu logică **net** (scade sortimentul de
intrare, adaugă cel de ieșire) + clasificare pe etape (anexa 1). Datele noastre
au **throughput brut** (fiecare operațiune sortare/debitare/tocare numărată),
NU acest model net. Plus, **nu modelăm „Lemn fasonat"** deloc.

| Nod BLR | BLR 2024 | Mapare din datele noastre | Suma noastră | Δ |
|---|---:|---|---:|---:|
| Lemn fasonat | 18.470,07 | exploatat pe sortiment (nu modelăm fasonat) | 17.916 | −3% |
| Lemn sortat · Bușteni | 9.375,86 | transf. output, subsort. Buștean*/Bile/rurale | 5.854¹ | −38% |
| Lemn sortat · Lemn de foc | 8.241,70 | transf. output „Lemn de foc" | 2.635² | −68% |
| Lemn sortat · Lemn industrial | 497,80 | transf. output, subsort. Lobde/plăci/palisadă | 725 | +46% |
| Prelucrat primar · Cherestele | 5.244,57 | transf. output Cherestele (gross) | 7.223 | +38% |
| Prelucrat primar · Semifabricate | 210,70 | transf. output Frize/Rigle/Traverse | — | n/a |
| Prelucrat primar · Alte sortimente | 6.054,88 | transf. output Coajă/Rumeguș/Tocătură/Resturi | 6.267 | +3% |

¹ + încă 1.603 mii m³ „Lemn rotund" fără subsortiment, neclasificabil în Bușteni vs industrial.
² BLR „Lemn de foc" la nivel sortat = focul din exploatat (7.125) + focul produs prin transformare; al nostru = doar output-ul de transformare. Concepte diferite.

**De ce diverg** (de la −68% la +46%): (a) **gross vs net** — throughput-ul nostru
numără același lemn la fiecare operațiune; BLR netează; (b) **„Lemn de foc"
sortat** la BLR include focul direct din exploatare (al nostru e doar din
transformare); (c) granularitatea subsortiment lipsește pe ~1,6M m³ din lemnul
rotund. → Nodurile intermediare sunt **reconstrucții, nu măsurători**: nu pot fi
reconciliate fără să reimplementăm logica net a BLR (și fără datele lor de
clasificare). Asta e exact teza din [`11`](11-balr-conceptual-analysis.md): BLR
netezește mijlocul.

## C. Noduri FINALE (utilizare) — se reconciliază ✅

| # BLR | Categorie BLR | BLR 2024 | Sursa noastră (tabel · context) | Suma noastră | Δ | Δ% |
|---|---|---:|---|---:|---:|---:|
| 8 | Consum persoane fizice | 7.691,97 | `comercializare` FIZICA · `platforma_blr` (4.256,18) + `depozit_blr` (3.435,62) | **7.691,80** | −0,17 | **0,00%** |
| 9 | Consum persoane juridice | 2.212,75 | `comercializare` JURIDICA · `platforma_blr` (402,21) + `depozit_blr` (1.811,15) | **2.213,36** | +0,61 | +0,03% |
| 10 | Produse finite (total) | 5.956,70 | `produs_finit_inventar` (total) | **5.958,33** | +1,63 | +0,03% |
| 10.1 | → Plăci / Mobilă / Energie / Construcții / Alte util. | split CAEN | — **lipsă cod CAEN per firmă** | n/a | — | nereproductibil |
| 11 | Consum tehnologic | 1.669,25 | `consum_propriu` | **1.669,26** | +0,01 | **0,00%** |
| 12 | Pierderi | 62,23 | `pierderi` | **62,25** | +0,02 | +0,03% |
| 13 | Vânzări UE | 621,92 | `export` · tara ∈ UE-27 | 474,64 | −147,28 | −23,7% |
| 14 | Export în afara UE | 1.153,88 | `export` · tara ∉ UE-27 | 1.301,16 | +147,28 | +12,8% |
| 13+14 | **Export TOTAL** | **1.775,80** | `export` total | **1.775,80** | **0,00** | **0,00%** |
| 15 | Transfer în alte zone | 0 (național) | n/a la nivel național | 0 | — | — |

## Observații (agregările specifice BLR, din glosar)

### ✅ 5 din 7 categorii se potrivesc sub 0,1%
Consum PF, Consum PJ, Produse finite, Consum tehnologic, Pierderi — toate
sub 0,1% diferență. Validare puternică: pornind independent din SUMAL raw,
reproducem aceste noduri finale BLR aproape exact.

### Consum PF/PJ — care contexte (important)
Glosar BLR: „Avize de expediție către persoane fizice/juridice non SUMAL".
Reconcilierea exactă folosește avizele **consolidate** `platforma_blr +
depozit_blr` (7.691,80 ≈ 7.691,97). NU se adună `apv_pf_pj` și `certificat_lr`
(suprapuneri — vezi [`19`](19-pp-inflow-investigation.md)).

> ⚠ Nodul nostru de Sankey afișează acum `apv_pf_pj + depozit_blr` = **7.825**
> (PF) / 2.227 (PJ) — alegere raw-first, +1,7% față de BLR. Decompoziția care se
> potrivește EXACT cu BLR e `platforma_blr + depozit_blr`. (`apv_pf_pj` ≈
> `platforma_blr` — același flux, raw vs procesat.) De decis dacă aliniem
> Sankey-ul la platforma+depozit pentru match exact.

Glosar BLR notează și o limitare proprie: **exclude achizițiile intra-UE
destinate persoanelor fizice** (nu au date) — deci și BLR sub-numără PF.

### Produse finite — sub-categoriile NU sunt reproductibile
Totalul se potrivește (+0,03%), dar BLR sparge „Produse finite" în Plăci /
Mobilă / Energie / Construcții / Alte utilizări **grupând firmele cu depozit
SUMAL după codul CAEN principal** (CAEN 162, 17, 31, 35, 4, …) și asociind
codul cu o categorie de produs. **Noi nu avem codul CAEN per COD FISCAL** →
putem reproduce doar totalul, nu split-ul. (Dezvoltare viitoare: lookup
COD FISCAL → CAEN.)

### Export — total identic, split prin convenție
Export TOTAL se potrivește **exact** (1.775,80). Doar granița UE/non-UE diferă
cu 147,28 mii m³ — convenție de clasificare BLR care nu se reduce la țara de
destinație din câmpurile noastre (analiză completă în [`18`](18-validare-numerica-blr-2024.md) §C).

### Transfer în alte zone (15)
= 0 la nivel național (intrările dintr-o regiune = ieșirile din alta se anulează).
Relevant doar când se filtrează pe regiune/județ. `miscare_inter_depozit`
(13,8M) e alt concept (mișcări depozit→depozit), nu se mapează aici.

## Concluzie (toate nodurile)

**Marginile se reconciliază, mijlocul nu.**

- **Intrări** (exploatat, achiziții UE, import): cvasi-exact (§A). ✅
- **Utilizare finală** (PF, PJ, produse finite total, tehnologic, pierderi,
  export total): cvasi-exact, sub 0,1% pe 5/7 (§C). ✅
- **Intermediar** (fasonat, sortat, prelucrat primar): **NU se reconciliază**
  (−68%…+46%) — sunt reconstrucții BLR (net + clasificare pe etape), nu
  tranzacții măsurate (§B). ⚠️

Asta NU e un eșec, ci **rezultatul central al lucrării**: nodurile măsurate la
granițe (ce intră, ce iese) sunt reproductibile din SUMAL raw și validează BLR;
nodurile din interior sunt o **netezire interpretativă** a BLR (vezi
[`11`](11-balr-conceptual-analysis.md)). De aceea Sankey-ul nostru modelează
mijlocul diferit (throughput onest în „Etape", produse net-vândute în
„Sortimente"), nu copiază reconstrucția BLR.

Cele 2 diferențe reale pe **noduri finale** sunt metodologice, nu erori:
(a) split-ul Produse finite pe CAEN — date pe care nu le avem; (b) granița
export UE/non-UE — convenție BLR netransparentă.
