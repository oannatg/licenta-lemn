# 21 — Flux geografic (hărți intern + extern)

> **Data**: 2026-06-07.
> **Statut**: design + implementare v1 în `frontend-v2` (`/flux-geografic`).
> **Decizie de bază**: replicăm harta geografică a BLR
> (`app.balantalemn.ro/map.php`), dar separăm explicit cele două vederi pe care
> BLR le **comută brusc** în funcție de „Zona geografică", în **două taburi**:
> *Flux intern* (județ→județ) și *Flux extern* (țară↔România) — la fel cum la
> Flux tehnologic avem taburile Etape/Sortimente.

## A. Ce construim și de ce

BLR are o singură hartă care își schimbă subit natura: dacă „Zona geografică" =
România → harta **lumii** (import/export); dacă alegi un județ → harta
**României** (flux inter-județean cu județul ca focus). Comutarea e
dezorientantă — același control („Zona geografică") schimbă și *ce reprezintă*
harta, nu doar *ce filtrezi*.

Separăm clar:

- **Tab Flux intern** — choropleth România. Un **județ-focus** (dropdown, ca
  „Zona geografică" la BLR) e maro; celelalte județe se colorează verde după
  volumul de flux cu el. Achizițiile/vânzările externe ale județului apar ca
  **boxe UE / non-UE** (ca în harta ARGEȘ a BLR).
- **Tab Flux extern** — choropleth lume. România e referința (maro); țările se
  colorează după volumul de import/export față de România.

Restul controalelor (Lună, Specie, Sortiment, Flux) sunt comune ca *concept*,
dar fiecare tab își ține propriul filtru „Flux" (intern are categorii domestice,
extern doar externe).

## B. Join-ul geografic (nume → geometrie)

### Județe — `fold` + un alias

Geometria: **GADM `ROU_adm1`** (42 unități: 41 județe + București), reutilizată
din `frontend/lib/geo/romania-counties.topo.json` (v1). Numele din TopoJSON sunt
Title Case (`Argeș`), în DB sunt MAJUSCULE (`ARGEȘ`). Join naiv → **39/42**.
Cele 3 rateuri:

- `BUCUREȘTI` vs `Bucharest` (nume EN pentru capitală în GADM) → alias explicit;
- `DÂMBOVIȚA`, `VÂLCEA` apar diferit pe ambele liste → **diferențe Unicode**
  (ț/â compus vs descompus, virgulă vs sedilă).

Soluție: `fold` (vezi `lib/geo/fold.ts`) — `NFD` + scoatere semne combinate +
reducere non-alfanumeric la spațiu + lowercase. `ARGEȘ`/`Argeș`/`Arges` → toate
`arges`. Cu fold + aliasul Bucharest → **42/42** (verificat în
`scripts/verify-geo.mjs`).

### Țări — dicționar RO→ISO

Geometria: **world-atlas `countries-50m`** (Natural Earth, `geometry.id` = ISO
3166-1 numeric). SUMAL scrie țările în română, cu variante (`Franţa`/`Franța`,
`Republica Cehia`/`Republica Cehă`, `Țările de Jos`/`Olanda`, `Serbia `cu
spațiu). `lib/geo/countries.ts` mapează **fold(nume RO) → ISO numeric** pentru
toate cele **92 de țări** din `norm_import` ∪ `norm_export` 2024 — toate au
geometrie în 50m (am ales 50m peste 110m tocmai ca să prindem și micro-statele:
Bahrain, Singapore, Hong Kong, St. Lucia, Malta). Țările nemapate (typo-uri
viitoare) sunt agregate onest într-un total „nedesenat" afișat în UI, nu ascunse.

> Notă: importurile cu **origine necunoscută** (`tara_origine` gol, ~35k m³) nu
> apar pe harta lumii (nu au țară) — sunt în boxa non-UE a fluxului intern, dar
> nu pe choropleth-ul extern.

## C. Filtrul „Flux" — maparea pe tabelele noastre

Filtrul „Flux" al BLR nu e un simplu toggle, ci **tipuri de mișcare**, grupate
Intrări/Ieșiri. Le mapăm pe tabelele normalizate cu **aceleași alegeri
reconciliate ca Flux tehnologic** (vezi docs/17 §C), ca să nu dublăm:

| Flux (BLR)                    | Sursă normalizată                                              | Geografie         |
|-------------------------------|---------------------------------------------------------------|-------------------|
| Achiziții/Vânzări **PF**      | `norm_comercializare` FIZICA, context `apv_pf_pj`+`depozit_blr`| județ→județ       |
| Achiziții/Vânzări **PJ**      | `norm_comercializare` JURIDICA, idem                          | județ→județ       |
| **Transferuri**               | `norm_miscare_inter_depozit` **+** `norm_expediere` traseu `apv_depozit_direct` | județ→județ |
| Achiziții **UE** / **Importuri** | `norm_import` (UE vs non-UE)                               | boxe (intern) / hartă (extern) |
| Vânzări **UE** / **Exporturi**   | `norm_export` (UE vs non-UE)                               | boxe (intern) / hartă (extern) |

**De ce doar contextele `apv_pf_pj`+`depozit_blr`** pentru comercializare:
`norm_comercializare` are 4 contexte; `certificat_lr` (cu `tip_cumparator`
SUMAL = 13,2M m³) și `platforma_blr` ar dubla vânzarea directă deja numărată
(vezi docs/17 §C, docs/19). Folosim exact subsetul reconciliat la nivel național
— numerele rămân consistente cu Flux tehnologic. E o **diferență onestă** față
de BLR (probabil includ mai multe contexte), documentată aici.

**„Transferuri" = două etape**, nu doar mișcarea depozit→depozit. Comparând cu
BLR (focus Bistrița-Năsăud, Total intrări) am descoperit că `norm_miscare_inter_depozit`
prinde doar a doua etapă: prima — lemnul expediat din APV direct la un depozit
din **alt județ** (`norm_expediere` traseu `apv_depozit_direct`) — e adesea
dominantă (Suceava→BN: 79k mișcare vs 115k expediere). Includem ambele. Folosim
`apv_depozit_direct` (reprezentarea curată, ca Flux tehnologic), NU
`apv_pp_depozit`/`pp_depozit`/`certificat_lr` care sunt aceeași marfă la alte
etape (dublă-numărare). Rezultat: reproducem BLR în **0,04–0,75%** pe toate
sursele către BN (reziduul = componenta de achiziții; vezi mai sus).

Direcția (Intrări vs Ieșiri) e o chestiune de perspectivă pe aceleași rânduri:
o vânzare a județului A către B e *ieșire* pentru A și *achiziție* (intrare)
pentru B. Pe hartă, cu focus = F:
- **Intrări**: rânduri cu `destinație = F`, colorăm `sursa`;
- **Ieșiri**: rânduri cu `emitere = F`, colorăm `destinația`.

## D. Doar fluxul inter-județean + filtre

**Finding**: la `norm_expediere`/comercializare, **~77%** din volum e
**intra-județ** (rămâne în județ; Suceava→Suceava = 5,8M m³). Pe harta internă
desenăm **doar fluxul inter-județean** (ce trece granița județului) — ce rămâne
acasă nu se colorează, exact ca BLR (județul-focus e maro, fără cifră pe el).

Filtrele (Lună × Specie × Sortiment) se aplică prin re-agregare client-side, ca
la Flux tehnologic (docs/17 §F). Două fișiere:

- `geo_base.json` (~59 KB) — dicționare + agregate pre-sumate. Randare instant;
  schimbarea județului-focus / direcției / categoriei de flux se face din astea.
- `geo_facts.json` (~2,9 MB, lazy) — defalcarea pe (lună, specie, sortiment).
  Încărcat după montare; folosit doar când un filtru NU e „toate".

Sortiment are doar **14 valori** (deja grupate: Lemn de foc, Cherestele, Lemn
rotund…), deci filtrul e ieftin. Specia (89 valori) domină dimensiunea facts-ului.

## E. Randare (choropleth SVG + d3-geo)

`components/geo/ChoroplethMap.tsx` desenează SVG hand-rolled cu **d3-geo** doar
pentru proiecție + path (ca `d3-sankey` la Sankey — fără librărie grea de hărți):

- România: `geoMercator().fitSize(...)` pe colecția de județe;
- Lume: `geoNaturalEarth1().fitSize(..., {type:"Sphere"})` (cadrare stabilă, +
  contur de ocean); Antarctica scoasă la export.

Culori (`lib/geo/colors.ts`): rampă verde secvențială oklch (light→dark, ca BLR)
pe intensitate `sqrt(v/max)` (distribuție foarte asimetrică), maro pentru
regiunea-focus. oklch construit în JS ca să fie lizibil pe ambele teme.
TopoJSON → GeoJSON cu `topojson-client` la runtime (payload mai mic decât GeoJSON
brut).

## F. Fișiere

```
frontend-v2/
  lib/geo/
    fold.ts         fold nume + alias județe
    countries.ts    dicționar RO→ISO (92 țări) + ROMANIA_ISO
    types.ts        GeoBase / GeoFacts / dicționare
    colors.ts       rampă verde + maro focus + intensitate
    facts.ts        config filtru „Flux" (FLUX_INTERN/EXTERN) + re-agregare
  components/geo/
    ChoroplethMap.tsx   harta SVG refolosibilă (RO + lume)
    FluxGeografic.tsx   taburi + toolbar + boxe + legendă
  app/flux-geografic/page.tsx
  scripts/
    export-geo.ts       PG → geo_base/geo_facts + ro-counties/world topo
    verify-geo.mjs      verificare headless join/proiecție/agregare
  data/
    geo_base.json, geo_facts.json, ro-counties.topo.json, world.topo.json
```

Regenerare: `npm run export-geo` apoi (opțional) `node scripts/verify-geo.mjs`.

## G. Validare numerică (2024, m³)

| Flux                        | Volum       |
|-----------------------------|-------------|
| Intern PF (inter-județ)     | 1.287.607   |
| Intern PJ (inter-județ)     | 575.076     |
| Intern Transferuri          | 10.124.848  |
| Extern import (pe țară)     | 1.407.872   |
| Extern export (pe țară)     | 1.775.807   |

Top sursă import = **Ucraina** (701k, graniță), top focus intern implicit =
**Suceava** (cea mai mare activitate; sursă principală Neamț). Se potrivesc cu
interogările directe pe DB.

## H. Finding: importul UE — expediție (noi) vs origine (BLR)

> **Data**: 2026-06-07. Comparație cerută de comparația directă cu BLR
> (`map.php`, Flux extern, Achiziții UE, 2024).

Comparând Achizițiile UE pe țară cu BLR apare o divergență **mare și
sistematică** (nu o eroare de calcul):

| Țară            | Noi      | BLR      | raport |
|-----------------|---------:|---------:|-------:|
| Germania        | 165.335  | 381.258  | 0,43   |
| Austria         | 63.199   | 100.124  | 0,63   |
| Republica Cehia | 35.004   | 80.842   | 0,43   |
| Suedia          | 948      | 28.881   | 0,03   |
| Slovacia        | 193.120  | 82.879   | 2,33   |
| Ungaria         | 132.149  | 65.816   | 2,01   |
| Polonia         | 63.843   | 32.503   | 1,96   |
| Italia          | 5.661    | 1.763    | 3,21   |
| **TOTAL**       | **701.750** | **823.983** | 0,85 |

**Pattern**: BLR atribuie mai mult marilor **producători** îndepărtați
(Germania, Suedia, Cehia, Austria); noi atribuim mai mult **vecinilor / țărilor
de tranzit** (Slovacia, Ungaria, Polonia, Italia). E semnătura clasică **țară de
origine (BLR) vs. țară de expediție / partener comercial (noi)**: lemn produs în
Germania dar expediat spre RO prin/de către Slovacia → la noi cade pe Slovacia,
la BLR pe Germania. Diferența de total (+122k la BLR) se explică prin lemn de
origine-UE expediat printr-o țară non-UE (tranzit, ex. Ucraina): la noi e non-UE,
la BLR e UE.

**De ce nu reproducem BLR**: fișierul-sursă `VOLUM IMPORT intra-extra din rulaj
2024.csv` are **o singură** coloană țară („Nume Tara", 8/8 coloane mapate, fără
coloană de origine). SUMAL-ul brut pe care îl avem atribuie pe **expediție**;
originea pe care o arată BLR (probabil din date vamale/Intrastat sau estimare
proprie BLR) **nu există** în datele noastre, deci nu poate fi recuperată.

**Decizie** (consistent cu principiul *raw-first*): **păstrăm atribuirea brută**
(expediție), **nu** o transformăm tăcut ca BLR. UI-ul rămâne curat (fără caveat);
diferența e documentată aici, ca finding de teză — exact ce „pierde" o balanță
când re-atribuie originea: trasabilitatea reală a fluxului fizic. Încredere
**mare** pe mecanismul origine-vs-expediție; incertitudine pe *sursa* originii
BLR. Același caveat se aplică probabil și **exportului** (`norm_export.tara` =
destinație declarată, posibil ≠ destinație finală).

## I. Incertitudini rămase / open questions

1. ~~„Transferuri" = doar mișcarea între depozite~~ **REZOLVAT 2026-06-07**:
   include și expedierea APV→depozit inter-județ (vezi §C). Validat vs BLR pe
   focus Bistrița-Năsăud (0,04–0,75%).
2. **Extern e național** (RO↔lume), fără focus pe județ — BLR la fel. Dacă vrem,
   putem adăuga ulterior un filtru de județ-origine pentru export.
3. **Contextele comercializare**: alegerea reconciliată (vezi §C) diferă probabil
   de BLR; numerele pe categorii pot să nu fie identice cu ale lor — by design.
4. Importurile cu origine necunoscută (~35k m³) nu se desenează extern (vezi §B).

## J. Minimalizarea paginii (2026-06-11)

Pagina `/flux-geografic` a fost redusă la esențial (cerință, după finalizarea
Overview-ului): **titlu + un rând de context + harta mare cu filtre**, direct
pe fundal (cardul `bg-card` scos, container 1400 → 1600px, hărți 460 → 560px).
S-au scos: linkul „Înapoi", descrierea lungă de sub titlu, grila `<dl>` de
explicații, footerul cu surse și subsolul static care explica codarea
vizuală (județul maro / intensitatea verde). **Rămân**: legenda + boxele
UE/non-UE din lateral și notele condiționate de date (țări fără geometrie,
categoriile externe care nu colorează harta internă). Terminologia/metoda merg
în **/metodologie** (conținutul scos de aici e sursa).
