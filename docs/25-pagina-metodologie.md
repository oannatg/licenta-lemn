# 25 — Pagina „Metodologie": conținutul complet

> **Data**: 2026-06-12.
> **Statut**: DRAFT de conținut pentru ruta `/metodologie` — de revizuit de autor
> înainte de implementare în frontend.
> **Surse**: docs/00–24 (autoritare; extragere sistematică pe trei direcții:
> date+semantică, validare+reconciliere, vizualizări). Documentele externe
> (glosar pe componente + metodologie publicată) au fost folosite EXCLUSIV
> pentru structură și nivel de detaliu, nu pentru conținut.
> **Constrângeri respectate**: fără mențiuni de platforme externe sau
> comparații, fără context academic/de dezvoltare, fără detalii tehnice de
> implementare; ton calm, neutru, accesibil; nimic speculativ.
> **Verificare conținut**: toate cifrele provin din docs/09, 18, 20, 23
> (validate în DB); formulările sensibile (expediție vs origine, throughput,
> rezidual) urmează formulările verificate din docs/21 §H, 17 §D, 23 §B.
>
> **Marcaje interne**: blocurile `🔍 DE REVIZUIT` sunt note pentru autor
> (aspecte nedocumentate suficient) și NU fac parte din conținutul public.

---

# CONȚINUTUL PAGINII (de aici în jos = textul public)

# Metodologie

Această pagină explică ce reprezintă platforma, de unde provin datele, cum
sunt construite vizualizările și — la fel de important — cum trebuie
interpretate și care le sunt limitele.

---

## 1. Despre platformă

**Balanța lemnului** este o platformă de vizualizare a circuitului lemnului
din România, pe parcursul anului **2024**, pe baza datelor înregistrate în
sistemul național de urmărire a materialelor lemnoase (**SUMAL 2.0**).

Platforma răspunde la trei întrebări, fiecare cu o vizualizare dedicată:

- **Ce se întâmplă cu lemnul?** — *Fluxul tehnologic*: drumul lemnului de la
  exploatare, prin sortare și procesare, până la utilizarea finală.
- **Unde se mișcă lemnul?** — *Fluxul geografic*: mișcarea între județe și
  schimburile cu alte țări.
- **Cum evoluează în timp?** — *Tendințe și evoluții*: evoluția lunară a
  stocurilor, intrărilor, ieșirilor și transformărilor.

Pagina principală oferă o trecere ghidată prin toate cele trei perspective;
paginile din meniu permit explorarea liberă, cu filtre.

Principiul de bază al platformei este **transparența**: datele sunt prezentate
cât mai aproape de forma în care au fost înregistrate, agregările sunt
explicate, iar diferențele și incertitudinile sunt afișate ca atare, nu
ajustate ca să „iasă la zero". Acolo unde balanța nu se închide perfect,
diferența apare explicit în vizualizare.

Toate volumele sunt exprimate în **metri cubi (m³)**.

---

## 2. Sursa datelor

Datele provin din **SUMAL 2.0**, sistemul informatic național prin care se
urmăresc proveniența și circulația materialelor lemnoase în România. În SUMAL
operatorii înregistrează documentele care însoțesc lemnul în fiecare etapă:

| Tip de înregistrare | Ce documentează |
|---|---|
| Acte de punere în valoare (APV) | volumul de lemn autorizat pentru exploatare |
| Avize de expediție | transportul lemnului: din parchete către cumpărători sau depozite, între depozite |
| Procese verbale de transformare | operațiunile de sortare, debitare și tocare |
| Procese verbale de procesare | obținerea produselor finite |
| Înregistrări de comercializare | vânzările către persoane fizice și juridice |
| Înregistrări de import / export | intrările și ieșirile din țară, cu țara parteneră |
| Situații de stoc | nivelul stocurilor la final de lună |
| Consum propriu și pierderi | lemnul folosit intern de operatori, respectiv ieșit din circuit fără valorificare |

Acoperirea este **națională** (toate cele 42 de județe), pentru **anul 2024**.

Două precizări importante despre natura acestor date:

- Sunt **date declarative**: reflectă ce au înregistrat operatorii în sistem,
  nu măsurători independente. Calitatea lor este, în general, foarte bună —
  totalurile pe categorii se verifică încrucișat cu o precizie de sub 0,1% —
  dar erorile de înregistrare există și sunt tratate transparent (vezi
  secțiunea 8).
- Sunt un **set de date închis**, aferent anului 2024. Platforma nu afișează
  date în timp real.

---

## 3. Cum sunt construite fluxurile

Câteva reguli de construcție se aplică în toate vizualizările. Ele explică de
ce cifrele arată așa cum arată.

**Lemnul exploatat = lemnul expediat din parchete.** Punctul de plecare al
fluxului nu este volumul *autorizat* pentru tăiere (≈18,5 mil. m³ în 2024), ci
volumul efectiv *expediat* din partizile autorizate (≈18,0 mil. m³) — lemnul
care a intrat realmente în circuit. Diferența dintre cele două (≈3%) provine,
cel mai probabil, din autorizări neexploatate încă la închiderea anului; ea nu
este ascunsă, ci poate fi observată comparând cele două serii în Tendințe.

**Fiecare eveniment este numărat o singură dată.** Aceleași mișcări de lemn
apar uneori în mai multe rapoarte SUMAL (de exemplu, vânzarea directă din
parchet apare și ca expediție, și ca comercializare). Acolo unde s-a verificat
că două înregistrări descriu același eveniment, volumul este numărat o singură
dată în balanță.

**Diferența de balanță este afișată, nu netezită.** Suma intrărilor și suma
utilizărilor finale nu coincid perfect — diferența la nivel național este de
circa 0,6%. În fluxul tehnologic ea apare ca nod distinct („Stoc inițial /
nereconciliat"), pentru ca totalurile să rămână verificabile.

**Transformările sunt volume de lucru (throughput), nu lemn „nou".** Un
proces verbal de transformare se înregistrează la fiecare operațiune — același
lemn poate fi sortat, apoi debitat, apoi tocat, fiind numărat la fiecare pas.
De aceea volumul total „procesat" într-un an poate depăși volumul intrat
(vezi secțiunea 4). Acesta este un mod onest de a arăta activitatea de
procesare, nu o eroare.

**Stocul este un nivel, nu un flux.** Situațiile de stoc sunt stări la
final de lună („cât lemn există în depozite acum"), nu cantități care se adună
de la o lună la alta. Stocurile se interpretează ca niveluri care cresc și
scad, separat de fluxurile anuale.

---

## 4. Fluxul tehnologic

Diagrama fluxului tehnologic (de tip Sankey) arată drumul lemnului prin
sistem: **intrările** (stânga), **transformarea** (centru) și **utilizările
finale** (dreapta). Lățimea fiecărei benzi este proporțională cu volumul, în
m³. Nodurile marcate cu „+" se pot desface pentru detaliu.

### Nodurile diagramei

| Nod | Ce reprezintă | Volum 2024 (aprox.) |
|---|---|---|
| **Lemn exploatat** | lemnul expediat din partizile autorizate (APV) — atât direct către cumpărători, cât și către depozite | 18,0 mil. m³ |
| **Achiziții UE** | lemn adus din state membre UE | 0,70 mil. m³ |
| **Import din afara UE** | lemn adus din state non-UE (include și un volum mic cu origine neprecizată) | 0,74 mil. m³ |
| **Stoc inițial / nereconciliat** | diferența de balanță dintre intrări și utilizări, afișată explicit | 0,11 mil. m³ |
| **Transformare & sortare** | lemnul care trece prin sortare și procesare (se desface în „Sortare platformă primară" și „Procesare depozit") | 14,7 mil. m³ |
| **Consum persoane fizice** | lemn ajuns la persoane fizice — în principal lemn de foc și material pentru gospodării | 7,8 mil. m³ |
| **Produse finite** | lemn transformat în produse: cherestea, tocătură, furnir, rumeguș ș.a. | 6,0 mil. m³ |
| **Consum persoane juridice** | lemn vândut către firme | 2,2 mil. m³ |
| **Consum tehnologic** | consumul propriu, intern, al operatorilor | 1,7 mil. m³ |
| **Export în afara UE** | lemn ieșit către state non-UE | 1,3 mil. m³ |
| **Vânzări în UE** | lemn ieșit către state membre UE | 0,5 mil. m³ |
| **Pierderi** | lemn ieșit din circuit fără valorificare | 0,06 mil. m³ |

### Cum se citesc legăturile

- **Lățimea benzii = volumul** care circulă între două noduri, în m³.
- **Unele benzi ocolesc transformarea**: lemnul vândut direct din parchet
  (către persoane fizice sau juridice) nu trece prin depozit — aceste vânzări
  directe apar ca legături separate, de la „Lemn exploatat" direct la consum
  (≈4,8 mil. m³ în 2024).
- **La desfacerea nodului de transformare** se văd etapele interne: sortarea
  în platforme primare (≈3,5 mil. m³) și procesarea în depozite. Volumul de
  procesare din depozite (≈20,8 mil. m³) **depășește** volumul intrat — pentru
  că același lemn trece prin mai multe operațiuni succesive (sortare,
  debitare, tocare) și este numărat la fiecare. Acest volum este etichetat ca
  *volum de lucru cumulat*, nu ca flux conservat.

### Cele două moduri de vizualizare

- **Etape** (implicit): nodurile sunt etapele circuitului (exploatare →
  sortare → procesare → utilizare).
- **Sortimente**: aceleași volume, regrupate pe categorii de produs (lemn
  rotund, lemn de foc, cherestea, tocătură, rumeguș etc.), urmărind ce devine
  lemnul pe măsură ce este prelucrat. Pentru legătura dintre produse și
  sortimentul din care provin se folosește o **repartizare proporțională**
  derivată din procesele verbale de transformare — o aproximare necesară,
  semnalată în vizualizare. Volumul devenit produs dar încă nevândut apare ca
  „Produse finite / stoc". Fluxurile foarte mici sunt ascunse implicit și pot
  fi afișate cu opțiunea „Arată fluxurile minore".

### Comportamentul la filtrare

Când diagrama este filtrată (pe lună, specie sau județ), totalurile rămân
corecte, dar **echilibrul perfect al nodurilor nu mai este garantat**:
diferitele tipuri de înregistrări SUMAL folosesc clasificări ușor diferite
(de exemplu, specia poate fi înregistrată diferit la intrare față de ieșire),
iar diferențele care la nivel național se compensează devin vizibile pe
subseturi. Din acest motiv, la filtrare nodul de diferență națională nu se
mai afișează, iar nodul de transformare poate apărea ușor dezechilibrat — o
limitare reală a datelor, arătată ca atare.

---

## 5. Fluxul geografic

Fluxul geografic are două vederi, separate deliberat:

### Fluxul intern (județ ↔ județ)

Harta României arată mișcarea lemnului **între județe**: vânzările către
persoane fizice și juridice și transferurile între depozite. Un județ este
selectat ca referință (maro); celelalte județe sunt colorate după volumul
schimbat cu el — verde mai intens înseamnă volum mai mare. Direcția se poate
alege: **intrări** (cine trimite lemn către județul selectat) sau **ieșiri**
(unde ajunge lemnul plecat din el). Județul de referință se poate schimba din
listă sau direct cu un click pe hartă.

Esențial pentru interpretare: **cea mai mare parte a lemnului nu părăsește
județul de origine** — aproximativ **77%** din volumul expediat rămâne în
același județ. Harta desenează doar restul: fluxul inter-județean. Așadar,
harta nu arată „unde se taie lemn", ci „cât lemn circulă între județe".

Schimburile externe ale județului selectat (achiziții/vânzări UE și non-UE)
nu colorează harta internă — apar separat, în casetele laterale.

### Fluxul extern (țară ↔ România)

Harta lumii arată schimburile României cu alte țări: importuri (de unde vine
lemnul) și exporturi (unde ajunge), separat pentru state UE și non-UE.
România este marcată cu maro, ca referință.

O precizare importantă: la import, țara afișată este **țara de expediție** —
țara din care a fost transportat lemnul către România, așa cum apare pe
documentele de transport. Aceasta nu este întotdeauna țara în care lemnul a
fost produs: o parte din volum tranzitează țări vecine înainte de a ajunge în
România. Similar, la export, țara afișată este destinația declarată a
transportului. Platforma prezintă aceste date așa cum sunt înregistrate, fără
a estima originea sau destinația finală.

Un număr mic de înregistrări nu poate fi desenat pe hartă (țări fără
geometrie cartografică sau cu origine neprecizată); volumul lor este afișat
ca total separat, nu omis.

---

## 6. Tendințe și evoluții

Graficul de tendințe arată **evoluția lunară în 2024** a unui flux ales, la
nivel național sau pe un singur județ. Fluxurile disponibile sunt grupate în
patru categorii:

| Grupă | Serii disponibile | Cum se citesc |
|---|---|---|
| **Stocuri** | stocuri în depozite; stocuri în parchete | **nivel** la finalul fiecărei luni (stare, nu flux) |
| **Intrări** | total intrări; achiziții UE; importuri | volum **lunar** (sumă pe lună) |
| **Ieșiri** | total ieșiri; vânzări către persoane fizice / juridice; vânzări în UE; exporturi; produse finite; consum propriu; pierderi | volum **lunar** |
| **Transformări** | sortare; debitare; tocare; procesare | volum de lucru **lunar** |

Distincția dintre **nivel** și **volum lunar** este esențială: stocul de 6
mil. m³ din mai nu se adună cu cel din iunie — este același lemn, fotografiat
de două ori. Seriile de intrări/ieșiri, în schimb, se pot însuma pe an.

Două particularități ale datelor de stoc, tratate transparent:

- **Noiembrie și decembrie exclud o eroare de înregistrare la sursă**: în
  aceste două luni, un volum egal cu aproape întregul stoc național a fost
  înregistrat eronat pe un singur județ fără activitate forestieră
  semnificativă (Ialomița). Rândurile respective sunt excluse; restul lunilor
  nu sunt afectate. Excluderea elimină și stocul real (mic, ~36 mii m³) al
  județului în acele luni — o imprecizie sub 0,7%, asumată.
- **Stocul în parchete are un singur punct (decembrie)**: în datele anului
  2024, acest stoc este raportat doar la finalul anului.

De asemenea, seriile de stoc păstrează corecțiile negative de inventar
înregistrate de operatori (de exemplu o corecție de −98 mii m³ într-o singură
lună): nivelul afișat este cel net, așa cum rezultă din înregistrări.

---

## 7. Filtre și agregări

Toate vizualizările pornesc de la **totalul anual, național, cu toate
categoriile incluse** — iar filtrele restrâng acest total. Filtrarea nu
estimează și nu extrapolează: ea re-agregă aceleași înregistrări, la un nivel
mai fin.

| Filtru | Disponibil în | Ce face |
|---|---|---|
| **Lună** | Flux tehnologic, Flux geografic | restrânge la lunile selectate (în Tendințe luna este axa timpului, nu un filtru) |
| **Specie** | toate | restrânge la speciile selectate (~90 de specii, așa cum apar în înregistrări) |
| **Sortiment** | toate | restrânge la categoriile de produs selectate |
| **Județ / Zonă** | Flux tehnologic, Tendințe | restrânge la județul selectat |
| **Județ de referință** | Flux geografic (intern) | schimbă județul față de care se calculează intrările/ieșirile |
| **Flux** | Flux geografic, Tendințe | alege ce categorie de flux se afișează |
| **Direcție (intrări/ieșiri)** | Flux geografic | schimbă perspectiva pe aceleași date |
| **Etape / Sortimente** | Flux tehnologic | comută modul de grupare al diagramei |

De reținut la filtrare:

- Filtrele se combină (lună **și** specie **și** județ).
- Pe subseturi fine, echilibrul perfect al diagramei tehnologice nu mai este
  garantat (vezi secțiunea 4, „Comportamentul la filtrare").
- Atribuirea geografică folosește locul natural al fiecărui flux: județul de
  emitere pentru vânzări, județul depozitului pentru stocuri și transformări,
  țara parteneră pentru schimburile externe.

---

## 8. Limitări și interpretare

Datele acestei platforme permit concluzii solide, dar nu orice concluzie.
Secțiunea de față delimitează explicit ce se poate și ce nu se poate citi din
ele.

### Ce se poate citi cu încredere

- **Totalurile anuale 2024** pe categorii: intrări, utilizări finale,
  import/export — categoriile principale se verifică încrucișat cu o precizie
  de sub 0,1%.
- **Structura utilizării lemnului**: raportul dintre consumul persoanelor
  fizice, produsele finite, consumul firmelor, export și pierderi.
- **Distribuția geografică a activității**: ponderea județelor (de exemplu,
  Suceava concentrează 12,9% din volumul autorizat național; primele 10
  județe — peste jumătate, 54%).
- **Caracterul preponderent local al circulației**: ~77% din lemn rămâne în
  județul de origine.
- **Sezonalitatea**: ritmul lunar al stocurilor (creștere spre vară, scădere
  spre toamnă) și al celorlalte fluxuri.

### Ce NU trebuie citit din aceste date

- **Originea reală a importului.** Țara afișată este țara de expediție;
  ponderile pe țări reflectă rutele de transport, nu neapărat producătorii.
- **„Lemn nou" din volumele de transformare.** Volumul procesat în depozite
  (≈20,8 mil. m³) numără același lemn la fiecare operațiune; el măsoară
  activitatea de procesare, nu o cantitate fizică distinctă de lemn.
- **Stocul ca volum anual.** Nivelurile lunare de stoc nu se adună; un „total
  anual de stoc" nu are sens fizic.
- **Comparații lunare directe între autorizare și expediere.** Cele două
  serii au un decalaj natural (lemnul autorizat într-o lună poate fi expediat
  în alta); comparația corectă este la nivel anual.
- **Cauze, din simple corelații.** De exemplu, ponderea mare a produselor
  accidentale (28,4% din volumul autorizat, cu vârf în lunile de vară) este
  consistentă cu efectele furtunilor și ale atacurilor de insecte, dar datele
  de aici nu demonstrează singure cauzalitatea.
- **Defalcări fine acolo unde sursa nu le susține** — de exemplu, destinația
  industrială precisă a produselor finite (mobilă, plăci, energie) nu poate
  fi stabilită din aceste date.

### Diferențe, erori de sursă și tratarea lor

- **Diferența autorizat → expediat (~3%)**: afișată, neexplicată complet;
  cel mai probabil autorizări încă neexploatate la închiderea anului.
- **Diferența de balanță (~0,6%)**: afișată ca nod distinct în fluxul
  tehnologic.
- **Erori de înregistrare la sursă**: acolo unde au fost identificate (cazul
  stocului din Ialomița), sunt excluse țintit și documentate aici, nu
  corectate în tăcere.
- **Pierderile raportate sunt foarte mici** (0,06 mil. m³, adică ~0,3%) —
  valoare care sugerează că o parte din pierderile reale ajunge înregistrată
  în alte categorii. Platforma afișează valoarea raportată.
- **Clasificări neuniforme între etape**: aceeași bucată de lemn poate fi
  înregistrată cu specii sau sortimente ușor diferite la intrare față de
  ieșire — vizibil doar la filtrare fină (secțiunea 4).

---

## 9. Întrebări frecvente

**De ce volumul „procesat în depozite" e mai mare decât tot lemnul tăiat?**
Pentru că măsoară operațiuni, nu lemn: același lemn este numărat la sortare,
apoi la debitare, apoi eventual la tocare. E un volum de lucru cumulat —
indicator al activității de procesare, nu o cantitate fizică nouă.

**Ce înseamnă nodul „Stoc inițial / nereconciliat"?**
Este diferența dintre suma intrărilor și suma utilizărilor finale (~0,6% la
nivel național). În loc să fie distribuită tacit în celelalte noduri ca să
„iasă balanța", este afișată ca nod separat. Poate proveni din stocuri aflate
în circuit la începutul anului și din mici decalaje de înregistrare.

**De ce harta internă nu arată tot lemnul tăiat într-un județ?**
Pentru că arată doar lemnul care **trece granița județului** (~23% din
total). Restul de ~77% rămâne în județul de origine și nu apare pe hartă —
altfel orice județ și-ar colora în primul rând propria activitate locală.

**Pe harta lumii, „Ucraina" înseamnă că lemnul a fost produs în Ucraina?**
Nu neapărat. Țara afișată la import este țara **de expediție** — de unde a
plecat transportul către România. O parte din volum doar tranzitează țările
vecine. Datele sunt afișate exact cum apar pe documentele de transport.

**De ce dispare nodul de diferență când filtrez diagrama?**
Diferența de ~0,6% are sens doar la nivel național, unde abaterile de
clasificare dintre tipurile de înregistrări se compensează. Pe un subset (o
specie, un județ), aceste abateri nu se mai compensează, iar afișarea unui
„rezidual" ar fi înșelătoare. Din același motiv, nodul de transformare poate
apărea ușor dezechilibrat la filtrare.

**De ce stocurile din noiembrie și decembrie au o notă specială?**
Pentru că în acele luni a fost identificată o eroare de înregistrare la
sursă: aproape întregul stoc național a fost atribuit eronat unui singur
județ. Înregistrările respective sunt excluse, iar excluderea este semnalată
în pagină — restul lunilor nu sunt afectate.

**Pot aduna stocurile lunare ca să aflu „stocul anual"?**
Nu. Stocul este un nivel (o fotografie la final de lună), nu un flux. Se
citesc creșterile și scăderile, nu suma.

**De ce unele luni au expediții mai mari decât autorizările din aceeași lună?**
Pentru că lemnul autorizat într-o lună poate fi expediat în lunile următoare.
Lunar, raportul variază natural; comparația corectă între autorizat și
expediat se face pe întregul an.

**Datele sunt actualizate în timp real?**
Nu. Platforma acoperă anul 2024, ca set de date închis și verificat.

**Cât de „oficiale" sunt cifrele de aici?**
Volumele provin integral din înregistrările SUMAL 2.0 ale anului 2024,
agregate după regulile descrise pe această pagină. Categoriile principale au
fost verificate încrucișat între tipurile de rapoarte, cu diferențe sub 0,1%
pentru utilizările finale. Acolo unde platforma face o alegere de metodă
(de exemplu, numărarea unică a evenimentelor duplicate), alegerea este
descrisă aici.

---

# 🔍 DE REVIZUIT (note interne, NU se publică) - ramane sa scrii doar ce e mai sus

1. **Accesul la date / descărcare**: nu există o decizie documentată despre
   distribuirea datelor agregate (download CSV/JSON?). FAQ-ul evită subiectul;
   dacă se dorește, trebuie adăugată o întrebare + decizie.
2. **Contact / feedback**: pagina nu are o secțiune de contact — de decis
   dacă se adaugă (nedocumentat).
3. **Lista grupelor de sortimente**: UI-ul folosește ~14 grupe de sortimente;
   tabelul exact „ce intră în fiecare grupă" nu e documentat ca anexă
   publicabilă. Dacă se dorește o anexă tip „tabel de echivalență", trebuie
   extras din dicționarele de date și verificat.
4. **„~90 de specii"**: doc 17 spune 92 (flux tehnologic), doc 21 spune 89
   (geografic) — diferența vine din seturi de date diferite; în text am scris
   „~90". De verificat dacă se dorește cifra exactă per pagină.
5. **Stoc în parchete**: formularea „raportat doar la finalul anului" reflectă
   datele 2024 (doc 22 §H notează incertitudine dacă e o limitare a datelor
   sau a raportării). Formulare prudentă aleasă; de confirmat.
6. **Achiziții UE — acoperirea persoanelor fizice**: glosarul extern noteză că
   achizițiile intracomunitare ale persoanelor fizice nu sunt acoperite; acest
   aspect NU e verificat în docs-urile noastre, deci NU a fost preluat în
   text. Dacă se confirmă din surse proprii, merită adăugat la §2/§8.
7. **Cifrele din tabelul de noduri (§4)** sunt rotunjite la nivelul afișat în
   UI (0,1 mil. m³). Consum PF apare ca 7,8 mil. (valoarea afișată în
   diagramă); valoarea strict reconciliată pe contextele de comercializare e
   7,69 mil. (doc 20 §C) — diferența de alegere a ledger-ului e documentată în
   doc 20/19. Tabelul folosește consecvent valorile din diagramă.
