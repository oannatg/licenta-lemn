# 23 — Insighturi pagina principală: verificare + corecții + insighturi noi

> **Data**: 2026-06-10.
> **Scop**: înainte de a reconstrui pagina principală în `frontend-v2` (design
> shadcn, mai târziu), verificăm corectitudinea insighturilor din frontend-ul
> vechi (`frontend/app/page.tsx` + carduri) față de **înțelegerea curentă a
> datelor** (DB live + descoperirile din docs/17–22). Sursă autoritară = DB
> `licenta_lemn` la zi.

## A. Verificarea insighturilor existente (toate pe pagina home v1)

Paginile dedicate vechi (despre-date, tendinte, fluxuri-geografice, metodologie)
sunt **stub-uri** (doar `SectionShell` gol) — tot conținutul real e în
scrollytelling-ul de pe home, în 6 secțiuni. Verificat fiecare cifră în DB:

| # | Insight (v1) | Cifra afișată | Verificat (DB 2026-06) | Verdict |
|---|--------------|---------------|------------------------|---------|
| 1 | Volum autorizat 2024 | 18,5 mil. m³ | 18.536.180 | ✅ corect |
| 2 | Coverage autorizat → expediat | 96,9% (3,1% necontab.) | 17.965.471 / 18.536.180 = 96,9% | ✅ corect |
| 3 | „Transformat depozit" | 20,8 mil. = 112% | 20.825.818 = 112,3% | ✅ corect |
| 4a | Suceava din autorizat național | 12,9% | 12,88% | ✅ corect |
| 4b | Top 10 județe | „jumătate" | **54,0%** | ⚠️ *peste* jumătate — vezi §B |
| 5a | Cluj expediază vs autorizează | +35% | 136% (+36%) | ✅ corect |
| 5b | București expediază vs autorizează | 6% | 6% | ✅ corect |
| 6 | Produse accidentale din autorizat | 28,4% | 28,37% | ✅ corect |
| 7 | Export către Asia (China, EAU, Japonia, Arabia S.) | ~40% | 39,5% | ✅ corect |
| 8 | Ucraina din import | „jumătate" | 48,6% | ✅ corect (dar vezi §B — *expediție*, nu origine) |
| 9 | 2 firme din produs finit, niciuna pe lista BLR | 50% | 49,8% (28,2% + 21,6%); ambele NON-BLR | ✅ corect |
| 10 | FSC din lemn rotund comercializat | 32,5% | 5.797.720 / 17.845.123 = 32,49% | ✅ corect |

**Concluzie**: niciun insight nu e greșit ca valoare. Cifrele rezistă la
re-verificare. Singurele ajustări sunt de *formulare / interpretare* (§B).

## B. Corecții (formulare/interpretare, nu valori)

1. **„Top 10 județe = jumătate" → 54% (peste jumătate).** E corect ca ordin de
   mărime, dar exact e 54,0%. Recomandare: „peste jumătate (54%)".

2. **Importul: „origini" e de fapt țara de EXPEDIȚIE, nu de origine.** ⚠️ Cel mai
   important. Cardul de comerț etichetează importul ca „Import · origini", iar
   `tara_origine` din datele noastre (fișierul SUMAL `rulaj`) e **țara de
   expediție / partener comercial**, nu producătorul real. Comparat cu BLR
   (docs/21 §H): pe ORIGINE, Germania e #1 la achiziții UE (381k), dar la noi
   apare a 3-a (165k); vecinii de tranzit (Slovacia 193k, Ungaria 132k) apar
   umflați. „Ucraina ~jumătate" rămâne corect (Ucraina e și origine, și hub de
   expediție, la graniță), dar **eticheta „origini" subevaluează producătorii
   îndepărtați**. Recomandare: relabel „țară de expediție" + notă; pe homepage
   putem folosi chiar contrastul ca insight (vezi §C.1).

3. **Stocuri — a NU se folosi `stoc_depozit_sum_anual` (80,29M).** Nu apare în
   insighturile home (bine), dar e în `v_balanta_nationala`. E (a) o sumă de
   snapshot-uri lunare (metric fără sens fizic) și (b) **inflată de bug-ul
   IALOMIȚA** (total național mis-stampat în nov/dec). Stocul corect e nivelul
   lunar (docs/22): vârf ~6,07M, în jur de 5,6–5,8M. Dacă afișăm stoc pe
   homepage v2, folosim seria din `trend_*` (docs/22), nu acest sum.

## C. Insighturi noi / mai interesante (verificate, pentru homepage v2)

Din descoperirile docs/17–22 — mai „de teză" decât simplele agregate, fiindcă
arată *ce pierde o balanță când simplifică*:

1. **Originea ascunsă a importului.** Pe datele brute SUMAL (țară de expediție),
   topul importului = Ucraina, Slovacia, Germania, Ungaria. Re-atribuit la
   origine (ca BLR), Germania urcă pe #1 la UE (381k vs 165k), iar Slovacia/
   Ungaria se înjumătățesc — erau doar tranzit. *Insight*: „de unde vine lemnul"
   depinde de ce coloană alegi; balanța oficială re-atribuie originea, noi
   arătăm transparent expediția. (docs/21 §H)

2. **77% din lemnul recoltat rămâne în județul lui.** Din expediere: 34,0M m³
   intra-județ vs doar 10,3M inter-județ (23%). Lemnul circulă mult mai puțin
   geografic decât pare. (docs/21 §D)

3. **Transferul între județe e mai ales APV→depozit, nu depozit→depozit.** Ex.
   Suceava→Bistrița-Năsăud: 79k mișcare inter-depozit + 115k expediere
   APV→depozit = 198k (coincide cu BLR la 0,04%). (docs/21 §C)

4. **Stocul „respiră" sezonier.** Nivel depozit: crește din ianuarie (5,36M)
   spre vârf primăvară-vară (~6,07M mai-iunie), scade spre toamnă (~5,63M oct).
   Lunile 1–10 coincid exact cu BLR. (docs/22)

5. **Două bug-uri de date prinse prin comparație cu BLR** (povestea „transparență
   ca experiență"): (a) IALOMIȚA — un județ agricol cu 5,53M m³ stoc în nov/dec
   (totalul național mis-stampat); (b) o singură corecție negativă (−98.118 m³,
   Bistrița-Năsăud martie) pe care un filtru naiv `volum>0` o ascundea. (docs/22 §C)

6. **Reconcilierea explicită.** La fluxul tehnologic, intrări ≈ utilizare cu un
   gap de ~0,56%, pe care îl arătăm ca nod separat în loc să-l netezim (ca BLR).
   (docs/17, docs/18)

7. **Lemn de foc domină comercializarea**: ~5,98M m³ (din contextele
   reconciliate) — cel mai mare sortiment, peste cherestele (2,20M) și lemn
   rotund (1,46M).

8. **Exportul: nu doar Asia, ci un cluster Orientul Mijlociu.** Peste China
   (221k): EAU 190k, Arabia Saudită 145k, Liban 104k, Irak 45k, Kuweit 31k —
   destinații pentru lemn de valoare (stejar/fag).

9. **Capcana dublei-numărări.** `comercializat_certificat_lr` = 17,85M m³ (din
   care SUMAL 13,16M) e aceeași marfă ca expedierea APV→depozit, la altă etapă.
   De aceea balanța folosește o singură proiecție — altfel ai dubla intrările.
   (docs/17 §C)

## D. Schimbări aplicate în frontend-ul vechi

Minimale (frontend-ul v1 va fi înlocuit de v2 oricum):
- `app/page.tsx` + `components/charts/JudetMap.tsx`: „Top 10 = jumătate" →
  „Top 10 ≈ 54% (peste jumătate)".
- `components/charts/CommertChart.tsx`: „Import · origini" → „Import · țară de
  expediție" + notă scurtă (origine reală re-atribuită diferă — vezi §B.2).

Restul cifrelor rămân — sunt corecte.
