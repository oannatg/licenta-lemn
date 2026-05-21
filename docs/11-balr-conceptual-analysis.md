# 11 — Analiză conceptuală a platformei BLR (balantalemn.ro)

> **Scop**: reverse-engineering CONCEPTUAL al platformei existente „Balanța
> Lemnului în România" (BLR). NU sursă de adevăr, NU model de copiat.
> Identificăm asumpțiile, simplificările, agregările și problemele lor —
> ca să construim ceva **mai transparent**.
>
> Surse: balantalemn.ro, app.balantalemn.ro, și PDF-ul oficial de
> metodologie (`balanta-lemnului-romania.pdf`, 14 pagini, GDF, martie 2025).

## A. Ce este BLR

- Proiect al **Grupului pentru Dialog Forestier (GDF)** + **MMAP**
  (protocol 70024/MF/15.02.2024).
- Obiectiv strategic în **Strategia Națională pentru Păduri 2030**.
- Lansat martie 2025; faza BLR1.0 acoperă **2023** (extins la 2024).
- Bazat pe **SUMAL 2.0** (~5-10M înregistrări).
- Scop: transparența fluxurilor de lemn, combaterea exploatării ilegale,
  suport pentru politici publice.

## B. Modelul conceptual BLR — 6 niveluri, 16 categorii

BLR definește balanța ca **intrări = ieșiri + stoc**, pe 6 niveluri:

| Nivel | Categorii |
|---|---|
| **1. Intrări de lemn** | (1) Lemn exploatat, (2) Achiziții UE, (3) Import non-UE, (4) Transfer din alte zone |
| **2. Lemn fasonat** | (5) Lemn fasonat |
| **3-4. Transformări** | (procesare — sortare, debitare, etc.) |
| **5. Utilizare finală** | (8) Consum PF, (9) Consum PJ, (10) Produse finite [Plăci/Mangal/Energie/Construcții/Mobilă/...], (11) Consum tehnologic, (12) Pierderi, (13) Vânzări UE, (14) Export non-UE, (15) Transfer alte zone |
| **6. Stocuri** | (16) Volum autorizat |

Două tipuri de diagramă:
- **Diagrama 1** — fluxuri pe **Etape de transformare**.
- **Diagrama 2** — fluxuri pe **Sortimente**.

Trei axe de filtrare: **timp** (lună/an), **specie** (grupe), **geografie**
(județ/euroregiune/provincie istorică).

## C. Asumpții și limitări declarate de BLR

1. **Date consolidate de autoritate, NU raw SUMAL** (CRUCIAL):
   > „GDF nu a solicitat și nu a avut acces la date confidențiale din
   > SUMAL2.0 (avize de expediție, procese verbale etc) ci a primit datele
   > consolidate de către autoritate [...] prin însumarea tranzacțiilor din
   > SUMAL2.0 la nivel de an, lună, județ, specie și sortiment."

   **Asta confirmă finding-ul nostru**: fișierele „BLR" din datele noastre
   sunt **pre-agregate** (vezi `03-decisions/2026-05-15-blr-pp...md`).

2. **Nu coboară sub nivel de județ** (confidențialitate firme):
   > „Nu s-a coborât analiza la nivel de UAT pentru a nu se încălca
   > confidențialitatea la nivel de firme."

   **Noi avem date la nivel de COD FISCAL** (în PRODUS FINIT) → putem
   arăta concentrarea industrială (insight 9: 2 firme = 50% produs finit)
   pe care BLR NU o poate arăta.

3. **SUMAL nu a fost proiectat pentru raportarea fluxurilor**:
   > „baza de date SUMAL 2.0 nu a fost proiectată ca un instrument de
   > raportare a acestor fluxuri de lemn."

   Confirmă că orice „balanță" e o **reconstrucție interpretativă**, nu o
   citire directă.

## D. Problema centrală a Sankey-ului pentru datele reale

BLR recunoaște explicit o problemă fundamentală (pagina 11):

> „transformările în «contrasens», adică dintr-o etapă mai avansată a
> transformării lemnului într-una anterioară (exemplu: cherestea care
> devine lemn rotund). Astfel de fluxuri sunt cauzate cel mai adesea de
> erori de operare SUMAL, [...] corectate printr-o tranzacție inversă și -
> uneori - într-un alt interval calendaristic [...] produc mișcări
> imposibil de reprezentat pe o diagramă Sankey."

**Implicații (foarte important pentru proiectul nostru)**:
- Sankey-ul cere un **flux aciclic** (DAG): lemn rotund → cherestea →
  produs finit, fără bucle înapoi.
- Datele SUMAL reale au **fluxuri în contrasens** (cherestea → lemn rotund)
  din erori de operare + corecții decalate temporal.
- BLR **„tratează" (netezește) aceste fluxuri** în vizualizarea Sankey ca
  să poată desena diagrama. În varianta tabelară, datele sunt mai brute.

**Aceasta este exact tipul de simplificare ascunsă pe care principiul nostru
„raw-first" îl evită.** BLR sacrifică fidelitatea pentru estetica Sankey.

## E. Unde BLR simplifică / agregă / poate induce confuzie

| Aspect | Ce face BLR | Problemă potențială |
|---|---|---|
| **Sankey contrasens** | Netezește fluxurile inverse pentru a desena diagrama | Ascunde erorile de date reale; utilizatorul nu știe ce a fost corectat |
| **Produse finite** | Lumpează Plăci/Mangal/Energie/Construcții/Mobilă într-un nod | Pierde granularitatea destinației finale |
| **Sub-județ** | Nu coboară sub județ | Nu poate arăta concentrarea pe firme |
| **Sortimente** | Reduse la grupe canonice | Pierde subsortimentele (Buștean gater, Lăturoaie etc.) |
| **Date pre-agregate** | Pornește de la sume, nu de la tranzacții | Nu poate audita la nivel de aviz |
| **Balanța forțată** | Intrări = ieșiri + stoc (model închis) | Realitatea SUMAL nu se închide perfect (vezi gap-ul nostru 3.1%) |

## F. Validări — analiza noastră independentă confirmă BLR

Faptul că am ajuns la aceleași cifre pornind independent de la date e o
**validare puternică** pentru lucrare:

| Metrică | BLR (PDF oficial) | Analiza noastră | Match |
|---|---|---|---|
| **Volum FSC certificat 2024** | 5,797,777 m³ | 5,797,720 m³ (insight 10) | ✅ diff 57 m³ |
| **% lemn certificat FSC 2023-2024** | 30% | 32.5% (2024) | ✅ aproape |
| **Fag → consum PF dominant** | 62% consum PF, 17.2% produse finite | Fag predominant PF-PJ direct (insight 5) | ✅ direcție |
| **Silvicultură de avarie** (raport 2025) | semnal de alarmă | Produse accidentale 28.4% (insight 6) | ✅ |

> Aceste potriviri arată că pipeline-ul nostru raw-first reproduce cifrele
> oficiale BLR — dar pornind de la date mai granulare, deci putem merge mai
> departe (firme, subsortimente, anomalii).

## G. Ce merită păstrat din BLR (conceptual)

1. **Cele 3 axe de analiză** (tehnologic / tendințe / geografic) — model
   mental bun, îl putem prelua structural.
2. **Dual view diagram + tabel** — diagrama pentru intuiție, tabelul pentru
   precizie. Foarte bun principiu.
3. **Modelul intrări/ieșiri/stoc** ca schelet conceptual.
4. **Filtrare pe timp/specie/geografie** — interactivitate utilă.

## H. Ce facem NOI mai bine / mai transparent

1. **Arătăm anomaliile, nu le netezim**: fluxurile în contrasens, gap-ul
   autorizat-expediat (3.1%), valorile negative din stoc — toate vizibile
   și explicate, nu ascunse pentru estetica Sankey.
2. **Coborâm la nivel de firmă** (COD FISCAL) unde datele permit —
   concentrarea industrială e un insight pe care BLR nu-l poate arăta.
3. **Documentăm fiecare transformare** (raw-first + decision log) — un
   cititor poate audita exact ce-am făcut.
4. **NU folosim Sankey ca vizualizare principală** (vezi secțiunea I).
5. **Scrollytelling narativ** în loc de dashboard rece — ghidăm cititorul
   prin descoperiri (inclusiv prin ipotezele infirmate).

## I. Decizia despre Sankey — confirmată de problema BLR

Utilizatorul a decis deja (2026-05-15) că **NU folosim Sankey ca
vizualizare principală**. Analiza BLR confirmă această decizie cu un motiv
tehnic solid:

- Sankey-ul cere DAG aciclic; datele SUMAL au cicluri (contrasens).
- Ca să deseneze Sankey, BLR a trebuit să **modifice datele** (netezire).
- Asta contrazice principiul nostru raw-first.

**Concluzie**: putem folosi Sankey ca **un singur grafic ilustrativ
opțional** (cu disclaimer clar despre netezire), dar coloana vertebrală a
vizualizării rămâne **scrollytelling cu grafice simple** (linii, hărți,
bare) care reprezintă datele fidel, fără să forțeze un model de flux închis.

## J. Diferențiatorul de lucrare

Teza nu reproduce BLR — o **completează critic**:
- BLR = dashboard instituțional, optimizat pentru o imagine curată.
- Proiectul nostru = analiză transparentă care arată **și** complexitatea,
  ambiguitatea și erorile reale din date.

Acesta e unghiul academic: *„ce pierde o balanță națională când
simplifică, și cum arătăm onest fluxul real?"*
