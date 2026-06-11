# 22 — Tendințe (evoluție lunară)

> **Data**: 2026-06-09.
> **Statut**: design + implementare v1 în `frontend-v2` (`/flux-tendinte`).
> **Decizie de bază**: replicăm graficul de evoluție al BLR
> (`app.balantalemn.ro/chart.php`), dar avem **doar 2024** → o **singură serie**
> (BLR suprapune 2023 vs 2024). Aceeași gamă de filtre (Specie, Zonă, Sortiment,
> Flux), linie verde, în aceeași familie vizuală ca Sankey/choropleth.

## A. Ce construim și de ce

BLR arată un line chart cu evoluția lunară a unui flux ales, două linii (anii).
Noi: un line chart SVG hand-rolled (o linie 2024, verde), cu **filtrul „Flux"
bogat** al BLR (Stocuri / Intrări / Ieșiri / Transformări — ~18 opțiuni) +
Specie, Sortiment, Zonă geografică (România / județ). Fără filtru Lună (axa X =
lunile).

## B. Filtrul „Flux" — maparea pe tabelele noastre

Selectorul combină **fluxuri atomice** (ex. „Total intrări" = exploatat +
import_ue + import_nonue). Mapare, cu aceleași alegeri reconciliate ca docs/17/21:

| Grup | Opțiune | Sursă (flux atomic) |
|------|---------|---------------------|
| **Stocuri** | Stocuri depozite | `norm_stoc` nivel=depozit (snapshot lunar) |
| | Stocuri în parchete | `norm_stoc` nivel=apv (doar decembrie în date) |
| **Intrări** | Total intrări | exploatat (`norm_expediere` apv_pf_pj+apv_depozit_direct) + import |
| | Achiziții UE / Importuri | `norm_import` UE / non-UE |
| **Ieșiri** | Total ieșiri | vânzări PF+PJ + export + produse + consum + pierderi |
| | Vânzări PF / PJ | `norm_comercializare` FIZICA/JURIDICA (apv_pf_pj+depozit_blr) |
| | Vânzări UE / Exporturi | `norm_export` UE / non-UE |
| | Produse finite / Consum propriu / Pierderi | tabelele respective |
| **Transformări** | Sortare | `norm_transformare_platforma`+`_depozit` (tip_operatiune=Sortare) |
| | Debitare | `norm_transformare_depozit` (Debitare) |
| | Tocare | `norm_transformare_platforma`+`_depozit` (Tocare) |
| | Procesare | `norm_procesare_rezultat` |

**Stoc = nivel, nu flux**: pentru Stocuri afișăm media anuală (nivel mediu);
pentru restul, totalul anual. Geografia per flux = județul natural (depozit
pentru stoc/transformări/produse, emitere pentru vânzări/export, destinație
pentru import).

## C. Două finding-uri de date (stoc depozite)

Validând „Stocuri depozite" lunar vs BLR (lunile 1-10 coincid **exact**: ian
5.362.081 = BLR 5.360 mii, apr 6.064.890 = BLR 6.065), au ieșit la iveală două
probleme, ambele inițial mascând luni „umflate":

1. **IALOMIȚA, nov+dec = total național mis-stampat.** Un județ agricol fără
   pădure apărea cu **5,53M m³** stoc în nov/dec (vs 26-36k tot restul anului) —
   practic întregul stoc național național stampat pe un singur județ. Umfla
   nov/dec la ~11,2M (≈2× real). **Excludem** rândurile `judet='IALOMIȚA' AND
   luna IN (11,12)` → național nov = 5,68M ≈ BLR 5.715 (reziduul ~36k = stocul
   real Ialomița, pe care îl pierdem la excludere — diferență acceptată <0,7%).

2. **Corecție NEGATIVĂ unică (-98.118 m³), BN luna 3.** `norm_stoc` are o
   singură intrare negativă (corecție de stoc) în toată baza, în Bistrița-Năsăud
   martie. Un filtru naiv `volum > 0` o arunca → martie ieșea 5,94M în loc de
   5,84M (BLR). **Păstrăm valorile negative** (NETUL e ce arată BLR); dropăm doar
   exact 0. Vezi `export-trend.ts`.

După ambele corecții, stocul depozit lunar coincide cu BLR pe lunile 1-10 la m³,
și în <0,7% pe nov/dec (excluderea Ialomița).

## D. Arhitectură de date

Trei fișiere, ca la celelalte secțiuni:

- `trend_base.json` (~5 KB) — dicționare (județe refolosite din geo, specii,
  sortimente) + seria națională per flux atomic `nat[flux][lună]`. Randare
  instant pentru orice flux la „România, toate".
- `trend_facts.json` (~3,3 MB, lazy la montare) — fluxuri + transformări:
  `[fluxIdx, judetIdx, luna, specieIdx, sortimentIdx, v]`.
- `trend_stoc.json` (~1,9 MB, lazy doar când se alege un flux Stocuri) — idem,
  pentru stocuri (separat fiindcă snapshot-ul lunar e mare).

Re-agregare client-side în `lib/trend/facts.ts`: fără filtre → `base.nat`; cu
filtre → sumăm fluxurile atomice din facts, filtrate pe (județ, specie, sortiment).

## E. Randare

`components/trend/LineChart.tsx` — SVG hand-rolled (ca Sankey/choropleth): scale
calculate manual, grid orizontal cu tick-uri „rotunde", linie + arie verde
subtilă, puncte, guide vertical + tooltip la hover. Axa Y se auto-zoomează când
variația e mică față de magnitudine (stoc-like, ca BLR), altfel pornește de la 0.
Valori compacte pe axă (mil./k), complet în tooltip.

## F. Fișiere

```
frontend-v2/
  lib/trend/{types.ts, facts.ts}     tipuri + config Flux + re-agregare
  components/trend/{LineChart.tsx, FluxTendinte.tsx}
  app/flux-tendinte/page.tsx
  scripts/export-trend.ts            PG → trend_base/trend_facts/trend_stoc
  data/{trend_base,trend_facts,trend_stoc}.json
```

Regenerare: `npm run export-trend`.

## G. Validare numerică (2024)

Stoc depozite lunar (mii m³): noi `5362 5619 5843 6065 6071 6065 5942 5732 5647
5631 5679 5568` vs BLR `5360 5620 5843 6065 6071 6065 5942 5732 5647 5631 5715
5600`. Total ieșiri 2024 ≈ 19,5M m³; sortare ≈ 11,1M; debitare ≈ 10,2M.

## H. Incertitudini rămase / open questions

1. **„Stocuri în parchete"** există doar pe decembrie în datele noastre (un
   punct). BLR posibil are mai multe — de verificat sursa.
2. **Excluderea Ialomița nov/dec** pierde și stocul real (~36k). Alternativ:
   l-am putea înlocui cu media lunilor 1-10 — dar ar fi fabricare; preferăm
   excluderea onestă.
3. Axa Y auto-zoom poate exagera vizual variația fluxurilor; e o alegere de
   lizibilitate, semnalată prin etichetele de axă.

## I. Minimalizarea paginii (2026-06-11)

Pagina `/flux-tendinte` a fost redusă la esențial (cerință, după finalizarea
Overview-ului): **titlu + un rând de context + graficul mare cu filtre**,
direct pe fundal (cardul `bg-card` scos, container 1400 → 1600px, grafic
420 → 520px). S-au scos: linkul „Înapoi", descrierea lungă de sub titlu, grila
`<dl>` (Stocuri / Intrări & ieșiri / Transformări), footerul cu surse și
paragraful static „Valori = …". **Rămân** avertismentele ⚠ condiționate de
serie (stoc parchete = un singur punct; excluderea erorii IALOMIȚA nov/dec) —
integritate a datelor, nu terminologie. Terminologia/metoda merg în
**/metodologie** (conținutul scos de aici e sursa).
