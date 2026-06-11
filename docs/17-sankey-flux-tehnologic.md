# 17 — Sankey interactiv expandabil (secțiunea „Flux tehnologic")

> **Data**: 2026-06-04.
> **Statut**: design + implementare v1 în `frontend-v2`.
> **Decizie de bază**: replicăm *aspectul* simplu al diagramei BLR
> (`app.balantalemn.ro/diagram.php`), dar pornim de la **etapele noastre
> reale** (varianta 2), nu de la cifrele reconstruite/netezite ale BLR. La
> click pe un nod se **expandează** în detaliul real din SUMAL.

## A. Ce construim și de ce

BLR arată un Sankey curat în ~6 noduri pe coloana vertebrală (Lemn exploatat
→ fasonat → sortat → prelucrat primar → utilizare finală). Ca să-l deseneze,
BLR **reconstruiește** nodurile intermediare ca să forțeze `intrări = ieșiri
+ stoc` și **netezește** fluxurile în contrasens (vezi
[`11-balr-conceptual-analysis.md`](11-balr-conceptual-analysis.md) §D).

Noi facem invers: vederea simplă rămâne **conservativă la nivel agregat**
(intrări ≈ utilizare finală), dar **fără** să inventăm noduri intermediare —
iar la expand arătăm **etapele reale** (sortare platformă, procesare depozit,
produs finit) cu toată complexitatea lor, inclusiv recircularea. Asta e exact
diferențiatorul tezei: *ce pierde o balanță când simplifică, și cum arătăm
onest fluxul real.*

## B. Modelul în 2 niveluri

### Nivel 0 — vederea simplă (colapsată)

> **Revizuit 2026-06-05**: am corectat o eroare conceptuală. Înainte, TOT
> lemnul trecea printr-un singur nod `Transformare`, iar vânzarea directă din
> APV apărea doar la expand. Acum fluxul direct e **link real**, vizibil fără
> expand.

Fluxul se citește **stânga → dreapta fără expand**: lemnul exploatat fie e
vândut **direct din APV** către PF/PJ (ocolește procesarea), fie intră în
**procesare**. Doar ramura procesată trece prin `Transformare & sortare`.

```
  INTRĂRI                      PROCESARE               UTILIZARE FINALĂ
  ─────────                    ─────────               ────────────────
  Lemn exploatat ─┬─────────────────────────────────► Consum persoane fizice
                  ├─────────────────────────────────► Consum persoane juridice
                  └──► [Transformare] ─┐
  Achiziții UE ──────► [Transformare] ─┼─► Consum persoane fizice (procesat)
  Import non-UE ─────► [Transformare] ─┼─► Consum persoane juridice (procesat)
  Stoc/rezidual ─────► [Transformare] ─┼─► Produse finite
                                       ├─► Consum tehnologic
                                       ├─► Export în afara UE
                                       ├─► Vânzări UE
                                       └─► Pierderi
```

`Consum PF` și `Consum PJ` primesc **două benzi** — una directă din APV, una
procesată din depozit — ambele vizibile fără expand.

`Transformare & sortare` conține **doar fluxul procesat** (exclude vânzările
directe). Valoarea lui = Σ ieșirilor procesate; prin construcție
intrare = ieșire → nodul se conservă (tabel de validare în §C).

### Regula de expandabilitate

Un nod e expandabil **doar dacă expandarea dezvăluie structura lui internă**,
nu destinații ale fluxului (acelea trebuie să fie linkuri reale, vizibile în
Nivel 0):

| ✅ Expandabil (structură internă) | ❌ NU expandabil (ramuri = linkuri reale) |
|---|---|
| `Transformare` → Sortare PP + Procesare depozit | ~~`Lemn exploatat` → direct / procesat~~ |
| `Produse finite` → cherestea, tocătură, furnir… | ~~`Consum PF/PJ` → din APV / din depozit~~ |
| `Export`/`Import` → țări componente | |

Cele tăiate erau expandabile în v1 (greșit — ascundeau ramuri reale); acum
sunt linkuri în graf.

### Nivel 1 — expand per nod (la click)

Fiecare nod se sparge în sub-noduri reale. Toate valorile de expand sunt
**sume directe, neambigue, din câte un tabel normalizat** (confidence HIGH),
spre deosebire de contabilizarea Nivel 0 (confidence MEDIE — vezi §C).

## C. Nodurile Nivel 0 — valori, sursă SQL, încredere

Aplicația afișează valorile în **m³**. În acest tabel le dăm în **mii m³**,
ca să fie direct comparabile cu BLR — comparația numerică completă 2024 e în
[`18-validare-numerica-blr-2024.md`](18-validare-numerica-blr-2024.md).

### Intrări

| Nod | mii m³ | Sursă | Încredere |
|---|---|---|---|
| **Lemn exploatat** | 17,966 | `norm_expediere`: `apv_pf_pj` (4,805) + `apv_depozit_direct` (13,160) | **HIGH** |
| **Achiziții UE** | 702 | `norm_import`, `tara_origine ∈ UE-27` | HIGH |
| **Import non-UE** | 742 | `norm_import`, `tara_origine ∉ UE-27` + origine necunoscută (dom. Ucraina 701) | HIGH |

> **De ce 17,966 și nu suma celor 4 trasee?** Trei trasee de expediere au
> sume **identice** (13,160.47): `apv_depozit_direct`, `apv_pp_depozit`,
> `pp_depozit`. Sunt **același lemn** văzut pe picioare logistice diferite
> (APV→PP→depozit = aceeași marfă ca APV→depozit). A le însuma ar fi
> triple-counting — exact problema semnalată în comentariul `v_balanta_
> nationala`. Folosim un singur traseu APV→depozit.
> **Validare**: 17,966 vs „Lemn exploatat" BLR **2024** = 17,845.11 →
> **+0.68%**. Cele două analize converg independent (detalii în doc 18).
> (Nota: 17,951.53 era cifra **2023**, din primul screenshot.)

### Utilizare finală

| Nod | mii m³ | Sursă | Încredere |
|---|---|---|---|
| **Consum persoane fizice** | 7,826 | `norm_comercializare` `FIZICA` — **2 linkuri reale**: direct APV (4,390) + procesat depozit (3,436) | MEDIE |
| **Consum persoane juridice** | 2,227 | idem `JURIDICA` — **2 linkuri reale**: direct APV (416) + procesat depozit (1,811) | MEDIE |
| **Produse finite** | 5,958 | `norm_produs_finit_inventar` | HIGH |
| **Consum tehnologic** | 1,669 | `norm_consum_propriu` | HIGH |
| **Export în afara UE** | 1,312 | `norm_export`, `tara ∉ UE-27`, ≠ RO | HIGH |
| **Vânzări UE** | 463 | `norm_export`, `tara ∈ UE-27` | HIGH |
| **Pierderi** | 62 | `norm_pierderi` | HIGH |

> **Regula de contabilizare a consumului (de ce MEDIE).** `norm_comercializare`
> are 4 contexte care se **suprapun** (același lemn vândut „din APV" și apoi,
> după procesare, „din depozit"). Pentru consumul final folosim o regulă
> **uniformă**: vânzări **directe din APV** (lemn rotund/foc direct din pădure)
> + vânzări **din depozit** (lemn procesat). Excludem `platforma_blr`
> (etapă intermediară, curge mai departe în depozit) și `certificat_lr`
> (transversală de certificare + B2B „SUMAL" 13,160, care e *recirculare*,
> nu consum final). Regula e defensabilă și uniformă, dar reconcilierea
> exactă rămâne **open question** (vezi `10-reconciliation-audit.md`).
>
> **Validare independentă**: cu această regulă obținem PF=7,826 / PJ=2,227,
> aproape de BLR **2024** (7,692 / 2,213) — fără să fi țintit cifrele lor.

### Rutare directă vs. procesat (corecție 2026-06-05)

Lemnul vândut **direct din APV** ocolește procesarea → linkuri directe
`exploatat → consum_pf` (4,390) + `exploatat → consum_pj` (416). Restul
(`exploatat → transformare` = 13,160) + importurile intră în procesare.
Așadar **`Transformare` = 14,712 mii m³ (doar procesat), NU 19,517** — nu
include volumele vândute direct. Fără dublă contabilizare: cele 4,805 directe
apar o singură dată (pe linkurile directe), iar `transformare` = exploatat −
direct + importuri + rezidual.

### Balanța agregată + validare conservare

- Σ intrări = **19,409** · Σ utilizare = **19,517** · **Gap = +109 (0.56%)**
  → nod explicit „Stoc inițial / nereconciliat", nu ascuns (doc 11 §H).
- `export-sankey.ts` tipărește un **tabel de validare** la fiecare rulare:

| Nod | intrare | ieșire | status |
|---|--:|--:|---|
| Lemn exploatat | — | 17,966 | sursă ✓ |
| Achiziții UE / Import non-UE | — | 702 / 742 | sursă ✓ |
| **Transformare** | **14,712** | **14,712** | **balans ✓** |
| Consum PF | 7,825 (4,390 direct + 3,436 proc.) | — | sink ✓ |
| Consum PJ | 2,227 (416 + 1,811) | — | sink ✓ |
| Produse finite / tehnologic / export / pierderi | = valoare nod | — | sink ✓ |
| Stoc / rezidual | — | 109 | sursă ✓ |

Toate nodurile conservă (intrare = ieșire pentru meta; ieșire = valoare pentru
surse; intrare = valoare pentru sink-uri). Confirmat automat la export.

## D. Tratarea contrasens / DAG

Sankey cere un graf **aciclic**. SUMAL real are fluxuri în contrasens
(cherestea → lemn rotund, din erori de operare + corecții decalate — doc 11
§D). Soluția noastră, aliniată cererii utilizatorului:

- **Vederea simplă (Nivel 0)** ocolește problema prin meta-nodul
  `Transformare & sortare`: nu desenăm lanțul intern, deci nu apar cicluri.
- **La expand** arătăm etapele reale și **recircularea**: ex. `Procesare
  depozit` are throughput 20,826 mii m³ > fluxul procesat care intră (~14,712),
  fix pentru că lemnul trece de mai multe ori prin sortare/debitare/tocare. Nu netezim —
  **adnotăm**: „throughput de etapă (cumulat), nu flux conservat".

Astfel expand-ul devine *răspunsul* la obiecția pe care chiar docs au
ridicat-o împotriva Sankey-ului (doc 11 §I): în loc să ascundem complexitatea,
o revelăm la click, cu disclaimer.

## E. Maparea expand per nod (toate confidence HIGH — sume directe)

Doar nodurile cu **structură internă** (vezi regula din §B):

| Nod | Se sparge în | Sursă |
|---|---|---|
| **Transformare & sortare** | Sortare platformă PP (3,486) · Procesare depozit (20,826, *throughput cumulat*) | `norm_transformare_platforma`, `norm_transformare_depozit` |
| **Produse finite** | Tocătură necert. (2,520) · Cherestele (1,131) · Rumeguș (904) · Tocătură cert. (888) · Lemn rotund (266) · Furnir (107) · alte | `norm_produs_finit_inventar` pe `sortiment` |
| **Export în afara UE** | China (221) · EAU (190) · Japonia (146) · Arabia S. (145) · SUA (107) · Liban (104) · alte | `norm_export` pe `tara` |
| **Vânzări UE** | Ungaria (107) · Germania (92) · Bulgaria (89) · Italia (50) · Austria (40) · alte | `norm_export` pe `tara` |
| **Achiziții UE** | Slovacia (193) · Germania (165) · Ungaria (132) · Polonia (64) · Austria (63) · alte | `norm_import` pe `tara_origine` |
| **Import non-UE** | Ucraina (701) · Origine necunoscută (35) · alte | `norm_import` pe `tara_origine` |

> **NU mai sunt expandabile** (corecție 2026-06-05): `Lemn exploatat`,
> `Consum PF`, `Consum PJ`. Ramurile lor (direct/procesat) erau **destinații**,
> nu structură internă → acum sunt **linkuri reale** în Nivel 0.

> Extra față de BLR, deja posibil cu datele noastre (faze ulterioare):
> `Produse finite` → drill la **COD FISCAL** (firmă), ceva ce BLR refuză
> explicit din confidențialitate (doc 11 §C2).

## E2. Platforma Primară — statut final al ieșirilor PP (2026-06-05)

> Investigație completă + demonstrații: [`19-pp-inflow-investigation.md`](19-pp-inflow-investigation.md).
> Aici doar concluzia. Versiunea anterioară a acestei secțiuni (care spunea
> „recirculare confirmată" și „PP primește 13.160") e **retrasă** — păstrată în
> doc 19 ca discovery trail.

Ieșirile PP există în date, dar **concluzia despre statutul lor s-a schimbat**
după analiza forensică a fișierelor de comercializare:

| Ieșire PP | mii m³ | Sursă | Statut final |
|---|---:|---|---|
| PP → Procesare depozit | 13.160 | `expediere pp_depozit` | flux real (= `apv_depozit_direct`) |
| PP → Consum PF | 4.256 | `comercializare platforma_blr` FIZICA | **consum real — deja în model** |
| PP → Consum PJ | 402 | `comercializare platforma_blr` JURIDICA | **consum real — deja în model** |
| PP → Export (UE) | 26 | `export sursa='pp'` | real — deja în `Vânzări UE` |
| *(op.)* Sortare / Tocare | 3.436 / 50 | `transformare_platforma` | operațiuni (throughput) |

**Trei descoperiri decisive** (doc 19 §4b):
1. **Nu putem demonstra o intrare fizică în PP.** `apv_pp_depozit` („PP-DEPOZT")
   e o proiecție a fluxului APV→depozit (sume lunare identice, 0 m³ diferență,
   fără entitate „PP"). → argumentul „outflow PP > inflow PP" **retras**.
2. **`platforma_blr + depozit_blr = Consum BLR 2024 EXACT`** (PF: 4.256 + 3.436 =
   7.692 ≈ BLR 7.692; PJ: 402 + 1.811 = 2.213 ≈ BLR 2.213). Deci vânzările de la
   platformă **sunt consum final real**, componentă aditivă a balanței oficiale.
3. **`platforma_blr ≈ apv_pf_pj`** (overlap: 0 celule doar-în-platformă; platforma
   ⊆ apv) → același flux de vânzare directă, raw vs BLR-procesat.

**Concluzie**: PP→PF/PJ/Export sunt **fluxuri reale**, dar **deja reprezentate**
ca linkurile directe `Lemn exploatat → Consum PF/PJ` (modelul folosește
`apv_pf_pj` ≈ `platforma_blr`). A le desena a doua oară ar fi **duplicat**, nu
recirculare. → ramurile punctate au fost **eliminate** și termenul „recirculare"
scos din UI/script. Expandarea `Transformare` arată acum doar lanțul curat
**Sortare PP → Procesare depozit**.

**Tocare PP** (50 mii m³): doar **operațiune** — `norm_transformare_platforma` nu
are coloană de destinație, deci tocătura intră în pool-ul general de ieșiri PP,
fără traseu propriu trasabil. *Confidence: HIGH existență, LOW destinație.*

> **Atenție — numele fișierelor înșală**: `apv_pf_pj` zice „APV", `platforma_blr`
> zice „platformă", dar conținutul (TIP CUMPARATOR FIZICA/JURIDICA, 0 SUMAL)
> arată că descriu **aceeași vânzare finală directă**. „Platforma primară" în BLR
> ≈ nivelul APV/parchet, NU o etapă fizică intermediară distinctă cu intrări
> proprii demonstrabile.

## E3. Modul „Sortimente" — fluxul complet pe sortimente (2026-06-07)

Toggle-ul „Nivel detaliu" (Etape ↔ Sortimente) comută la o vedere care arată
fluxul **complet**, pe 4 tiere, până la utilizarea finală (nu doar o
clasificare de sortimente):

```
Lemn exploatat → [Lemn rotund, Lemn de foc] → [produse] → [utilizare finală]
```

| Tier | Conținut | Sursă | Conservă? |
|---|---|---|---|
| 0→1 | exploatat → Lemn rotund (10,8M) / Lemn de foc (7,1M) | `expediere` pe sortiment | ✅ |
| 1→final direct | Lemn de foc → Consum PF (foc vândut ca atare) etc. | vânzări pe sortiment | ✅ |
| 1→2 | Lemn rotund → Cherestele / Rumeguș / Coajă … | atribuit din transformare | aprox. |
| 2→final | Cherestele → Export / Consum PJ / … | vânzări pe sortiment | ✅ |

**Tier-ul final (sortiment → destinație) e din date de VÂNZARE reale** (nu
throughput) și **conservă cu modul Etape**: Consum PF pe sortimente = 7.825 =
Consum PF din Etape (la fel PJ, export, tehnologic, pierderi).

**Atribuirea produs←sortat** (cât din Cherestele provine din Lemn rotund) e
**proporțională cu procesele verbale de transformare** — aproximare necesară,
fiindcă transformarea e throughput. Restul (lemn devenit produs, dar nevândut)
= nodul **„Produse finite / stoc"** (rezidual onest).

**Fără noduri duplicate** (corecție 2026-06-07): „Lemn rotund" și „Lemn de foc"
apar DOAR în tier1 (forma sortată). Partea vândută netransformat merge direct
tier1→utilizare (skip-link), nu reapare ca produs în dreapta.

**Control fluxuri minore**: implicit ascunde linkurile sub ~0,6% din intrare;
checkbox „Arată fluxurile minore" le afișează pe toate.

## F. Filtre (paritate cu BLR)

| Filtru BLR | La noi | Notă |
|---|---|---|
| An (2023/2024) | **doar 2024** | scope teză |
| Lună | ✅ `luna` pe toate tabelele | |
| Specie (grupe + specii) | ✅ 90 specii / 87 grupe | mai fin decât BLR |
| Geografie (RO + 41 regiuni) | ✅ 42 județe | euroregiuni/provincii = grupări derivabile |
| Nivel detaliu (Etape ↔ Sortimente) | ✅ = mecanismul de expand | |

### Implementare (2026-06-07)

Filtrele **Lună / Specie / Județ** sunt implementate prin **re-agregare
client-side** peste un dataset defalcat — fără backend, JSON static (decizia
utilizatoarei):

- **`scripts/export-sankey.ts`** emite `data/flux_facts.json`: pentru fiecare
  link Etape, defalcarea pe `(lună, specie, județ)` — **91.438 celule**, 92
  specii (toate, **fără maparea BLR la 19**), 42 județe. ~1,3MB, încărcat lazy.
- **`lib/sankey/facts.ts`** (`applyFilter`): filtrează celulele pe selecție,
  re-agregă în valori de link, reconstruiește nodurile (fără rezidual la
  filtrare — vezi mai jos). Verificat: suma facts pe orice subset = query DB
  direct (ex. specie „Fag").
- **`components/sankey/MultiSelect.tsx`**: dropdown cu checkbox-uri + Toate/
  Niciuna + căutare (pt. specii). Buton „Resetează filtre".
- Specie = `COALESCE(specie, grupa_specie)` — aceleași valori, coloane diferite
  (vezi `05` §rafinat).

Filtrele se aplică pe **ambele moduri** (Etape + Sortimente). Sortimente
folosește `flux_facts_sort.json` (defalcare pe `(lună, specie, județ,
sortiment, destinație)`, ~137k celule, ~2,2MB) + `applySortFilter`, care
reconstruiește structura pe 4 tiere din facts filtrate. Dicționarele
specii/județe sunt **partajate** între cele 2 fișiere → filtrul persistă când
comuți modul.

### Expand sub filtru (2026-06-07, ridică limitarea v1)

**v1**: expand-ul era **dezactivat** la filtrare — defalcările per nod (țări de
origine/destinație, sortimente) erau pre-calculate **național**, deci nu s-ar fi
potrivit cu un subset filtrat; le gândeam ca necesitând „cuburi 4D".

**Rezolvat**: aceeași rețetă ca filtrele de bază — un al treilea fișier defalcat:

- **`export-sankey.ts`** emite `data/flux_facts_expand.json`: pentru fiecare nod
  expandabil, defalcarea copiilor pe `(lună, specie, județ)` — **48.477 celule**,
  ~0,7MB. Dicționarele specii/județe **partajate** cu celelalte facts.
- **`facts.ts`** (`buildFilteredExpand`): re-agregă copiii pe selecție, păstrează
  **top 6 + „Alte (n)"** la nodurile source/sink (import/export/produse), iar
  seria `Transformare` rămâne pe 2 etape. `applyFilter` întoarce acum
  `expand`-ul filtrat (nu `{}`), deci nodurile rămân expandabile sub filtru.
- Cheile expand sunt **identice** național ↔ filtrat → `expandedIds` și chip-urile
  rămân valide când activezi/dezactivezi filtrul (nu se mai colapsează forțat).

Verificat: copiii filtrați = query DB pe orice subset (ex. `produse_finite` la
specia Fag: `Tocătură necertif. 510.461`, `Cherestele 217.195` = DB ±5 m³, doar
rotunjire; `export_ue` la luna 6 păstrează doar UE-27, exclude China/EAU/Japonia).
Banda se scalează din valoarea (filtrată) a linkului, proporțional cu copiii →
corectă chiar dacă suma copiilor diferă ușor de nodul-părinte.

**Rămâne în afara filtrului**: anul (doar 2024, scope teză).

### Rezidualul NU se afișează la filtrare (finding: clasificare per-specie)

Nodul „Stoc inițial / nereconciliat" (0,56% național) e un artefact de
reconciliere **național**. Per **specie/județ**, ledgerul de intrare
(`expediere`) și cele de ieșire (`comercializare`/`produs_finit`/…) au
**clasificări diferite**, deci gap-uri mari care **se anulează abia național**:

| Specie | intrare (mii) | ieșire (mii) | gap |
|---|--:|--:|--:|
| Molid | 5.506 | 6.283 | +777 |
| **Pin silvestru** | **48** | **628** | **+580** |
| Fag | 3.750 | 3.617 | −133 |

Pin silvestru are de 13× mai multe *produse* decât *lemn rotund de pin* intrat
— clasificarea speciei diferă între ledgere. De aceea recalcularea rezidualului
per-filtru era înșelătoare (creștea când deselectai specii cu gap negativ). →
**La filtrare nu mai afișăm nod rezidual**; nodul `Transformare` poate fi ușor
dezechilibrat (onest), cu o notă explicativă. Re-agregarea în sine e corectă
(suma facts = query DB pe orice subset). Acesta e și un **finding de teză**:
inconsistența de clasificare a speciilor în SUMAL între etape.

## G. Stack tehnic

- **Layout**: `d3-sankey` (0.12.3) — calculează pozițiile; randăm SVG în
  React. Ales pentru control total asupra expand-ului (înlocuim un nod cu
  copiii lui și recompunem layout-ul). Recharts (folosit în `frontend/`) nu
  expune un Sankey expandabil.
- **Date**: JSON static `data/flux_sankey.json`, generat de
  `scripts/export-sankey.ts` (același pattern `pg` + `dotenv` ca
  `frontend/scripts/export-views-to-json.ts`). Datele 2024 sunt fixe → static
  e suficient.
- **Stil**: tokenii shadcn existenți (`--primary` emerald, `--chart-1..5`,
  `--muted`, `--border`) → consistent cu restul `frontend-v2`, dark mode din
  oficiu.

## H. Fișiere adăugate

```
docs/17-sankey-flux-tehnologic.md             ← acest document
frontend-v2/scripts/export-sankey.ts          ← DB → JSON (Sankey + facts pt. filtre)
frontend-v2/data/flux_sankey.json             ← model național (noduri+linkuri+expand)
frontend-v2/data/flux_facts.json              ← defalcare Etape pe lună×specie×județ
frontend-v2/data/flux_facts_sort.json         ← defalcare Sortimente (4 tiere)
frontend-v2/data/flux_facts_expand.json       ← defalcare copii expand (sub filtru)
frontend-v2/lib/sankey/types.ts               ← tipuri
frontend-v2/lib/sankey/graph.ts               ← colapsare/expand → {nodes,links}
frontend-v2/lib/sankey/facts.ts               ← re-agregare client-side (filtre+expand)
frontend-v2/components/sankey/MultiSelect.tsx ← dropdown filtre
frontend-v2/components/sankey/FluxSankey.tsx  ← componenta (layout + interacțiune)
frontend-v2/app/flux-tehnologic/page.tsx      ← pagina secțiunii
```

## I. Incertitudini rămase / open questions

1. **Reconcilierea consumului** (PF/PJ): regula „APV direct + depozit" e o
   alegere defensabilă, nu adevăr SUMAL. De cross-checkat cu
   [`10-reconciliation-audit.md`](10-reconciliation-audit.md). *Confidence MEDIE.*
2. **Gap 0.74%**: probabil din import sub-măsurat + suprapuneri reziduale.
   De investigat dacă merită alocat pe stoc real (`norm_stoc`).
3. **„Produse finite" vs „Consum"**: le tratăm ca sink-uri disjuncte (ca BLR).
   Faptul că balanța aproape se închide (0.74%) sugerează că nu se
   dublu-numără grosier — dar nu e dovedit formal.
4. **Filtre** *(rezolvat 2026-06-07)*: implementate client-side prin re-agregare
   peste facts statice (lună/specie/județ), inclusiv expand sub filtru — fără API
   sau cuburi pre-agregate. Vezi §F. Rămâne doar 2024 (scope teză).
5. **Expand „Transformare"**: sub-graful e *ilustrativ* (throughput, nu flux
   conservat). De decis dacă în v2 îl modelăm ca flux real input→output cu
   randamente (necesită maparea sortiment_input → sortiment_output).

## J. Minimalizarea paginii (2026-06-11)

Pagina `/flux-tehnologic` a fost redusă la esențial (cerință, după finalizarea
Overview-ului): **titlu + un rând de context + graficul mare cu filtre**,
direct pe fundal (cardul `bg-card` scos, container 1400 → 1600px, înălțime
640 → 720px). S-au scos: linkul „Înapoi" (redundant cu meniul), descrierea
lungă de sub titlu, grila `<dl>` de explicații de sub grafic, footerul cu
surse (sursa e acum în rândul de context), hint-ul „Trage nodurile…" din
toolbar și paragrafele statice din subsol. **Rămân** notele condiționate de
date: descrierea nodului la hover și avertismentele ⚠ (reconciliere la
filtrare, note de serie, atribuirea proporțională în modul Sortimente) — sunt
integritate a datelor, nu terminologie. Raționament: cine ajunge aici vine din
Overview cu contextul format; terminologia/metoda merg în pagina
**/metodologie** (de scris — conținutul scos de aici e sursa).
