/**
 * Pagina Metodologie — conținutul public din docs/25 (varianta revizuită de
 * autor), implementat 1:1. Layout: coloană de citit (max-w-3xl) + cuprins
 * discret sticky cu ancore (Toc). Notele interne „de revizuit" din docs/25 NU
 * sunt publicate (decizie explicită).
 */
import { Toc, type TocItem } from "@/components/metodologie/Toc";

export const metadata = {
  title: "Metodologie — Balanța lemnului",
  description:
    "Ce reprezintă platforma, de unde provin datele, cum sunt construite vizualizările și cum trebuie interpretate.",
};

const TOC: TocItem[] = [
  { id: "despre", label: "1. Despre platformă" },
  { id: "sursa-datelor", label: "2. Sursa datelor" },
  { id: "fluxuri", label: "3. Cum sunt construite fluxurile" },
  { id: "flux-tehnologic", label: "4. Fluxul tehnologic" },
  { id: "flux-geografic", label: "5. Fluxul geografic" },
  { id: "tendinte", label: "6. Tendințe și evoluții" },
  { id: "filtre", label: "7. Filtre și agregări" },
  { id: "limitari", label: "8. Limitări și interpretare" },
  { id: "faq", label: "9. Întrebări frecvente" },
];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="pt-2 text-base font-semibold text-foreground">{children}</h3>;
}

function Tbl({ cols, rows }: { cols: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40">
            {cols.map((c) => (
              <th key={c} className="px-3 py-2 text-left font-medium text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border/50 last:border-0">
              {r.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-[15px] font-semibold text-foreground">{q}</h3>
      <p>{children}</p>
    </div>
  );
}

function Ref({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <a href={`#${to}`} className="text-primary underline-offset-2 hover:underline">
      {children}
    </a>
  );
}

export default function MetodologiePage() {
  return (
    <main className="mx-auto max-w-[1280px] px-6 pt-24 pb-16">
      <header className="mb-10 max-w-3xl">
        <p className="mb-2 text-sm font-medium text-primary">Metodologie · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Cum sunt construite și cum se interpretează datele
        </h1>
        <p className="mt-3 text-pretty text-foreground/70">
          Această pagină explică ce reprezintă platforma, de unde provin datele, cum sunt
          construite vizualizările și — la fel de important — cum trebuie interpretate și care le
          sunt limitele.
        </p>
      </header>

      <div className="flex gap-16">
        <article className="min-w-0 max-w-3xl flex-1 space-y-12 text-[15px] leading-relaxed text-foreground/80 [&_li]:text-pretty [&_p]:text-pretty [&_strong]:font-semibold [&_strong]:text-foreground">
          <Section id="despre" title="1. Despre platformă">
            <p>
              <strong>Balanța lemnului</strong> este o platformă de vizualizare a circuitului
              lemnului din România, pe parcursul anului <strong>2024</strong>, pe baza datelor
              înregistrate în sistemul național de urmărire a materialelor lemnoase (
              <strong>SUMAL 2.0</strong>).
            </p>
            <p>Platforma răspunde la trei întrebări, fiecare cu o vizualizare dedicată:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Ce se întâmplă cu lemnul?</strong> — <em>Fluxul tehnologic</em>: drumul
                lemnului de la exploatare, prin sortare și procesare, până la utilizarea finală.
              </li>
              <li>
                <strong>Unde se mișcă lemnul?</strong> — <em>Fluxul geografic</em>: mișcarea între
                județe și schimburile cu alte țări.
              </li>
              <li>
                <strong>Cum evoluează în timp?</strong> — <em>Tendințe și evoluții</em>: evoluția
                lunară a stocurilor, intrărilor, ieșirilor și transformărilor.
              </li>
            </ul>
            <p>
              Pagina principală oferă o trecere ghidată prin toate cele trei perspective; paginile
              din meniu permit explorarea liberă, cu filtre.
            </p>
            <p>
              Principiul de bază al platformei este <strong>transparența</strong>: datele sunt
              prezentate cât mai aproape de forma în care au fost înregistrate, agregările sunt
              explicate, iar diferențele și incertitudinile sunt afișate ca atare, nu ajustate ca
              să „iasă la zero”. Acolo unde balanța nu se închide perfect, diferența apare explicit
              în vizualizare.
            </p>
            <p>
              Toate volumele sunt exprimate în <strong>metri cubi (m³)</strong>.
            </p>
          </Section>

          <Section id="sursa-datelor" title="2. Sursa datelor">
            <p>
              Datele provin din <strong>SUMAL 2.0</strong>, sistemul informatic național prin care
              se urmăresc proveniența și circulația materialelor lemnoase în România. În SUMAL
              operatorii înregistrează documentele care însoțesc lemnul în fiecare etapă:
            </p>
            <Tbl
              cols={["Tip de înregistrare", "Ce documentează"]}
              rows={[
                [
                  <strong key="k">Acte de punere în valoare (APV)</strong>,
                  "volumul de lemn autorizat pentru exploatare",
                ],
                [
                  <strong key="k">Avize de expediție</strong>,
                  "transportul lemnului: din parchete către cumpărători sau depozite, între depozite",
                ],
                [
                  <strong key="k">Procese verbale de transformare</strong>,
                  "operațiunile de sortare, debitare și tocare",
                ],
                [
                  <strong key="k">Procese verbale de procesare</strong>,
                  "obținerea produselor finite",
                ],
                [
                  <strong key="k">Înregistrări de comercializare</strong>,
                  "vânzările către persoane fizice și juridice",
                ],
                [
                  <strong key="k">Înregistrări de import / export</strong>,
                  "intrările și ieșirile din țară, cu țara parteneră",
                ],
                [<strong key="k">Situații de stoc</strong>, "nivelul stocurilor la final de lună"],
                [
                  <strong key="k">Consum propriu și pierderi</strong>,
                  "lemnul folosit intern de operatori, respectiv ieșit din circuit fără valorificare",
                ],
              ]}
            />
            <p>
              Acoperirea este <strong>națională</strong> (toate cele 42 de județe), pentru{" "}
              <strong>anul 2024</strong>.
            </p>
            <p>Două precizări importante despre natura acestor date:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Sunt <strong>date declarative</strong>: reflectă ce au înregistrat operatorii în
                sistem, nu măsurători independente. Calitatea lor este, în general, foarte bună —
                totalurile pe categorii se verifică încrucișat cu o precizie de sub 0,1% — dar
                erorile de înregistrare există și sunt tratate transparent (vezi{" "}
                <Ref to="limitari">secțiunea 8</Ref>).
              </li>
              <li>
                Sunt un <strong>set de date închis</strong>, aferent anului 2024. Platforma nu
                afișează date în timp real.
              </li>
            </ul>
          </Section>

          <Section id="fluxuri" title="3. Cum sunt construite fluxurile">
            <p>
              Câteva reguli de construcție se aplică în toate vizualizările. Ele explică de ce
              cifrele arată așa cum arată.
            </p>
            <p>
              <strong>Lemnul exploatat = lemnul expediat din parchete.</strong> Punctul de plecare
              al fluxului nu este volumul <em>autorizat</em> pentru tăiere (≈18,5 mil. m³ în
              2024), ci volumul efectiv <em>expediat</em> din partizile autorizate (≈18,0 mil. m³)
              — lemnul care a intrat realmente în circuit. Diferența dintre cele două (≈3%)
              provine, cel mai probabil, din autorizări neexploatate încă la închiderea anului; ea
              nu este ascunsă, ci poate fi observată comparând cele două serii în Tendințe.
            </p>
            <p>
              <strong>Fiecare eveniment este numărat o singură dată.</strong> Aceleași mișcări de
              lemn apar uneori în mai multe rapoarte SUMAL (de exemplu, vânzarea directă din
              parchet apare și ca expediție, și ca comercializare). Acolo unde s-a verificat că
              două înregistrări descriu același eveniment, volumul este numărat o singură dată în
              balanță.
            </p>
            <p>
              <strong>Diferența de balanță este afișată, nu netezită.</strong> Suma intrărilor și
              suma utilizărilor finale nu coincid perfect — diferența la nivel național este de
              circa 0,6%. În fluxul tehnologic ea apare ca nod distinct („Stoc inițial /
              nereconciliat”), pentru ca totalurile să rămână verificabile.
            </p>
            <p>
              <strong>Transformările sunt volume de lucru (throughput), nu lemn „nou”.</strong> Un
              proces verbal de transformare se înregistrează la fiecare operațiune — același lemn
              poate fi sortat, apoi debitat, apoi tocat, fiind numărat la fiecare pas. De aceea
              volumul total „procesat” într-un an poate depăși volumul intrat (vezi{" "}
              <Ref to="flux-tehnologic">secțiunea 4</Ref>). Acesta este un mod onest de a arăta
              activitatea de procesare, nu o eroare.
            </p>
            <p>
              <strong>Stocul este un nivel, nu un flux.</strong> Situațiile de stoc sunt stări la
              final de lună („cât lemn există în depozite acum”), nu cantități care se adună de la
              o lună la alta. Stocurile se interpretează ca niveluri care cresc și scad, separat
              de fluxurile anuale.
            </p>
          </Section>

          <Section id="flux-tehnologic" title="4. Fluxul tehnologic">
            <p>
              Diagrama fluxului tehnologic (de tip Sankey) arată drumul lemnului prin sistem:{" "}
              <strong>intrările</strong> (stânga), <strong>transformarea</strong> (centru) și{" "}
              <strong>utilizările finale</strong> (dreapta). Lățimea fiecărei benzi este
              proporțională cu volumul, în m³. Nodurile marcate cu „+” se pot desface pentru
              detaliu.
            </p>

            <H3>Nodurile diagramei</H3>
            <Tbl
              cols={["Nod", "Ce reprezintă", "Volum 2024 (aprox.)"]}
              rows={[
                [
                  <strong key="k">Lemn exploatat</strong>,
                  "lemnul expediat din partizile autorizate (APV) — atât direct către cumpărători, cât și către depozite",
                  "18,0 mil. m³",
                ],
                [
                  <strong key="k">Achiziții UE</strong>,
                  "lemn adus din state membre UE",
                  "0,70 mil. m³",
                ],
                [
                  <strong key="k">Import din afara UE</strong>,
                  "lemn adus din state non-UE (include și un volum mic cu origine neprecizată)",
                  "0,74 mil. m³",
                ],
                [
                  <strong key="k">Stoc inițial / nereconciliat</strong>,
                  "diferența de balanță dintre intrări și utilizări, afișată explicit",
                  "0,11 mil. m³",
                ],
                [
                  <strong key="k">Transformare & sortare</strong>,
                  "lemnul care trece prin sortare și procesare (se desface în „Sortare platformă primară” și „Procesare depozit”)",
                  "14,7 mil. m³",
                ],
                [
                  <strong key="k">Consum persoane fizice</strong>,
                  "lemn ajuns la persoane fizice — în principal lemn de foc și material pentru gospodării",
                  "7,8 mil. m³",
                ],
                [
                  <strong key="k">Produse finite</strong>,
                  "lemn transformat în produse: cherestea, tocătură, furnir, rumeguș ș.a.",
                  "6,0 mil. m³",
                ],
                [
                  <strong key="k">Consum persoane juridice</strong>,
                  "lemn vândut către firme",
                  "2,2 mil. m³",
                ],
                [
                  <strong key="k">Consum tehnologic</strong>,
                  "consumul propriu, intern, al operatorilor",
                  "1,7 mil. m³",
                ],
                [
                  <strong key="k">Export în afara UE</strong>,
                  "lemn ieșit către state non-UE",
                  "1,3 mil. m³",
                ],
                [
                  <strong key="k">Vânzări în UE</strong>,
                  "lemn ieșit către state membre UE",
                  "0,5 mil. m³",
                ],
                [
                  <strong key="k">Pierderi</strong>,
                  "lemn ieșit din circuit fără valorificare",
                  "0,06 mil. m³",
                ],
              ]}
            />

            <H3>Cum se citesc legăturile</H3>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Lățimea benzii = volumul</strong> care circulă între două noduri, în m³.
              </li>
              <li>
                <strong>Unele benzi ocolesc transformarea</strong>: lemnul vândut direct din
                parchet (către persoane fizice sau juridice) nu trece prin depozit — aceste
                vânzări directe apar ca legături separate, de la „Lemn exploatat” direct la consum
                (≈4,8 mil. m³ în 2024).
              </li>
              <li>
                <strong>La desfacerea nodului de transformare</strong> se văd etapele interne:
                sortarea în platforme primare (≈3,5 mil. m³) și procesarea în depozite. Volumul de
                procesare din depozite (≈20,8 mil. m³) <strong>depășește</strong> volumul intrat —
                pentru că același lemn trece prin mai multe operațiuni succesive (sortare,
                debitare, tocare) și este numărat la fiecare. Acest volum este etichetat ca{" "}
                <em>volum de lucru cumulat</em>, nu ca flux conservat.
              </li>
            </ul>

            <H3>Cele două moduri de vizualizare</H3>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Etape</strong> (implicit): nodurile sunt etapele circuitului (exploatare →
                sortare → procesare → utilizare).
              </li>
              <li>
                <strong>Sortimente</strong>: aceleași volume, regrupate pe categorii de produs
                (lemn rotund, lemn de foc, cherestea, tocătură, rumeguș etc.), urmărind ce devine
                lemnul pe măsură ce este prelucrat. Pentru legătura dintre produse și sortimentul
                din care provin se folosește o <strong>repartizare proporțională</strong> derivată
                din procesele verbale de transformare — o aproximare necesară, semnalată în
                vizualizare. Volumul devenit produs dar încă nevândut apare ca „Produse finite /
                stoc”. Fluxurile foarte mici sunt ascunse implicit și pot fi afișate cu opțiunea
                „Arată fluxurile minore”.
              </li>
            </ul>

            <H3>Comportamentul la filtrare</H3>
            <p>
              Când diagrama este filtrată (pe lună, specie sau județ), totalurile rămân corecte,
              dar <strong>echilibrul perfect al nodurilor nu mai este garantat</strong>:
              diferitele tipuri de înregistrări SUMAL folosesc clasificări ușor diferite (de
              exemplu, specia poate fi înregistrată diferit la intrare față de ieșire), iar
              diferențele care la nivel național se compensează devin vizibile pe subseturi. Din
              acest motiv, la filtrare nodul de diferență națională nu se mai afișează, iar nodul
              de transformare poate apărea ușor dezechilibrat — o limitare reală a datelor,
              arătată ca atare.
            </p>
          </Section>

          <Section id="flux-geografic" title="5. Fluxul geografic">
            <p>Fluxul geografic are două vederi, separate deliberat:</p>

            <H3>Fluxul intern (județ ↔ județ)</H3>
            <p>
              Harta României arată mișcarea lemnului <strong>între județe</strong>: vânzările
              către persoane fizice și juridice și transferurile între depozite. Un județ este
              selectat ca referință (maro); celelalte județe sunt colorate după volumul schimbat
              cu el — verde mai intens înseamnă volum mai mare. Direcția se poate alege:{" "}
              <strong>intrări</strong> (cine trimite lemn către județul selectat) sau{" "}
              <strong>ieșiri</strong> (unde ajunge lemnul plecat din el). Județul de referință se
              poate schimba din listă sau direct cu un click pe hartă.
            </p>
            <p>
              Esențial pentru interpretare:{" "}
              <strong>cea mai mare parte a lemnului nu părăsește județul de origine</strong> —
              aproximativ <strong>77%</strong> din volumul expediat rămâne în același județ. Harta
              desenează doar restul: fluxul inter-județean. Așadar, harta nu arată „unde se taie
              lemn”, ci „cât lemn circulă între județe”.
            </p>
            <p>
              Schimburile externe ale județului selectat (achiziții/vânzări UE și non-UE) nu
              colorează harta internă — apar separat, în casetele laterale.
            </p>

            <H3>Fluxul extern (țară ↔ România)</H3>
            <p>
              Harta lumii arată schimburile României cu alte țări: importuri (de unde vine lemnul)
              și exporturi (unde ajunge), separat pentru state UE și non-UE. România este marcată
              cu maro, ca referință.
            </p>
            <p>
              O precizare importantă: la import, țara afișată este{" "}
              <strong>țara de expediție</strong> — țara din care a fost transportat lemnul către
              România, așa cum apare pe documentele de transport. Aceasta nu este întotdeauna țara
              în care lemnul a fost produs: o parte din volum tranzitează țări vecine înainte de a
              ajunge în România. Similar, la export, țara afișată este destinația declarată a
              transportului. Platforma prezintă aceste date așa cum sunt înregistrate, fără a
              estima originea sau destinația finală.
            </p>
            <p>
              Un număr mic de înregistrări nu poate fi desenat pe hartă (țări fără geometrie
              cartografică sau cu origine neprecizată); volumul lor este afișat ca total separat,
              nu omis.
            </p>
          </Section>

          <Section id="tendinte" title="6. Tendințe și evoluții">
            <p>
              Graficul de tendințe arată <strong>evoluția lunară în 2024</strong> a unui flux
              ales, la nivel național sau pe un singur județ. Fluxurile disponibile sunt grupate
              în patru categorii:
            </p>
            <Tbl
              cols={["Grupă", "Serii disponibile", "Cum se citesc"]}
              rows={[
                [
                  <strong key="k">Stocuri</strong>,
                  "stocuri în depozite; stocuri în parchete",
                  <span key="v">
                    <strong>nivel</strong> la finalul fiecărei luni (stare, nu flux)
                  </span>,
                ],
                [
                  <strong key="k">Intrări</strong>,
                  "total intrări; achiziții UE; importuri",
                  <span key="v">
                    volum <strong>lunar</strong> (sumă pe lună)
                  </span>,
                ],
                [
                  <strong key="k">Ieșiri</strong>,
                  "total ieșiri; vânzări către persoane fizice / juridice; vânzări în UE; exporturi; produse finite; consum propriu; pierderi",
                  <span key="v">
                    volum <strong>lunar</strong>
                  </span>,
                ],
                [
                  <strong key="k">Transformări</strong>,
                  "sortare; debitare; tocare; procesare",
                  <span key="v">
                    volum de lucru <strong>lunar</strong>
                  </span>,
                ],
              ]}
            />
            <p>
              Distincția dintre <strong>nivel</strong> și <strong>volum lunar</strong> este
              esențială: stocul de 6 mil. m³ din mai nu se adună cu cel din iunie — este același
              lemn, fotografiat de două ori. Seriile de intrări/ieșiri, în schimb, se pot însuma
              pe an.
            </p>
            <p>Două particularități ale datelor de stoc, tratate transparent:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Noiembrie și decembrie exclud o eroare de înregistrare la sursă</strong>:
                în aceste două luni, un volum egal cu aproape întregul stoc național a fost
                înregistrat eronat pe un singur județ fără activitate forestieră semnificativă
                (Ialomița). Rândurile respective sunt excluse; restul lunilor nu sunt afectate.
                Excluderea elimină și stocul real (mic, ~36 mii m³) al județului în acele luni — o
                imprecizie sub 0,7%, asumată.
              </li>
              <li>
                <strong>Stocul în parchete are un singur punct (decembrie)</strong>: în datele
                anului 2024, acest stoc este raportat doar la finalul anului.
              </li>
            </ul>
            <p>
              De asemenea, seriile de stoc păstrează corecțiile negative de inventar înregistrate
              de operatori (de exemplu o corecție de −98 mii m³ într-o singură lună): nivelul
              afișat este cel net, așa cum rezultă din înregistrări.
            </p>
          </Section>

          <Section id="filtre" title="7. Filtre și agregări">
            <p>
              Toate vizualizările pornesc de la{" "}
              <strong>totalul anual, național, cu toate categoriile incluse</strong> — iar
              filtrele restrâng acest total. Filtrarea nu estimează și nu extrapolează: ea
              re-agregă aceleași înregistrări, la un nivel mai fin.
            </p>
            <Tbl
              cols={["Filtru", "Disponibil în", "Ce face"]}
              rows={[
                [
                  <strong key="k">Lună</strong>,
                  "Flux tehnologic, Flux geografic",
                  "restrânge la lunile selectate (în Tendințe luna este axa timpului, nu un filtru)",
                ],
                [
                  <strong key="k">Specie</strong>,
                  "toate",
                  "restrânge la speciile selectate (~90 de specii, așa cum apar în înregistrări)",
                ],
                [
                  <strong key="k">Sortiment</strong>,
                  "toate",
                  "restrânge la categoriile de produs selectate",
                ],
                [
                  <strong key="k">Județ / Zonă</strong>,
                  "Flux tehnologic, Tendințe",
                  "restrânge la județul selectat",
                ],
                [
                  <strong key="k">Județ de referință</strong>,
                  "Flux geografic (intern)",
                  "schimbă județul față de care se calculează intrările/ieșirile",
                ],
                [
                  <strong key="k">Flux</strong>,
                  "Flux geografic, Tendințe",
                  "alege ce categorie de flux se afișează",
                ],
                [
                  <strong key="k">Direcție (intrări/ieșiri)</strong>,
                  "Flux geografic",
                  "schimbă perspectiva pe aceleași date",
                ],
                [
                  <strong key="k">Etape / Sortimente</strong>,
                  "Flux tehnologic",
                  "comută modul de grupare al diagramei",
                ],
              ]}
            />
            <p>De reținut la filtrare:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Filtrele se combină (lună <strong>și</strong> specie <strong>și</strong> județ).
              </li>
              <li>
                Pe subseturi fine, echilibrul perfect al diagramei tehnologice nu mai este
                garantat (vezi <Ref to="flux-tehnologic">secțiunea 4</Ref>, „Comportamentul la
                filtrare”).
              </li>
              <li>
                Atribuirea geografică folosește locul natural al fiecărui flux: județul de emitere
                pentru vânzări, județul depozitului pentru stocuri și transformări, țara parteneră
                pentru schimburile externe.
              </li>
            </ul>
          </Section>

          <Section id="limitari" title="8. Limitări și interpretare">
            <p>
              Datele acestei platforme permit concluzii solide, dar nu orice concluzie. Secțiunea
              de față delimitează explicit ce se poate și ce nu se poate citi din ele.
            </p>

            <H3>Ce se poate citi cu încredere</H3>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Totalurile anuale 2024</strong> pe categorii: intrări, utilizări finale,
                import/export — categoriile principale se verifică încrucișat cu o precizie de sub
                0,1%.
              </li>
              <li>
                <strong>Structura utilizării lemnului</strong>: raportul dintre consumul
                persoanelor fizice, produsele finite, consumul firmelor, export și pierderi.
              </li>
              <li>
                <strong>Distribuția geografică a activității</strong>: ponderea județelor (de
                exemplu, Suceava concentrează 12,9% din volumul autorizat național; primele 10
                județe — peste jumătate, 54%).
              </li>
              <li>
                <strong>Caracterul preponderent local al circulației</strong>: ~77% din lemn
                rămâne în județul de origine.
              </li>
              <li>
                <strong>Sezonalitatea</strong>: ritmul lunar al stocurilor (creștere spre vară,
                scădere spre toamnă) și al celorlalte fluxuri.
              </li>
            </ul>

            <H3>Ce NU trebuie citit din aceste date</H3>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Originea reală a importului.</strong> Țara afișată este țara de expediție;
                ponderile pe țări reflectă rutele de transport, nu neapărat producătorii.
              </li>
              <li>
                <strong>„Lemn nou” din volumele de transformare.</strong> Volumul procesat în
                depozite (≈20,8 mil. m³) numără același lemn la fiecare operațiune; el măsoară
                activitatea de procesare, nu o cantitate fizică distinctă de lemn.
              </li>
              <li>
                <strong>Stocul ca volum anual.</strong> Nivelurile lunare de stoc nu se adună; un
                „total anual de stoc” nu are sens fizic.
              </li>
              <li>
                <strong>Comparații lunare directe între autorizare și expediere.</strong> Cele
                două serii au un decalaj natural (lemnul autorizat într-o lună poate fi expediat
                în alta); comparația corectă este la nivel anual.
              </li>
              <li>
                <strong>Cauze, din simple corelații.</strong> De exemplu, ponderea mare a
                produselor accidentale (28,4% din volumul autorizat, cu vârf în lunile de vară)
                este consistentă cu efectele furtunilor și ale atacurilor de insecte, dar datele
                de aici nu demonstrează singure cauzalitatea.
              </li>
              <li>
                <strong>Defalcări fine acolo unde sursa nu le susține</strong> — de exemplu,
                destinația industrială precisă a produselor finite (mobilă, plăci, energie) nu
                poate fi stabilită din aceste date.
              </li>
            </ul>

            <H3>Diferențe, erori de sursă și tratarea lor</H3>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Diferența autorizat → expediat (~3%)</strong>: afișată, neexplicată
                complet; cel mai probabil autorizări încă neexploatate la închiderea anului.
              </li>
              <li>
                <strong>Diferența de balanță (~0,6%)</strong>: afișată ca nod distinct în fluxul
                tehnologic.
              </li>
              <li>
                <strong>Erori de înregistrare la sursă</strong>: acolo unde au fost identificate
                (cazul stocului din Ialomița), sunt excluse țintit și documentate aici, nu
                corectate în tăcere.
              </li>
              <li>
                <strong>Pierderile raportate sunt foarte mici</strong> (0,06 mil. m³, adică ~0,3%)
                — valoare care sugerează că o parte din pierderile reale ajunge înregistrată în
                alte categorii. Platforma afișează valoarea raportată.
              </li>
              <li>
                <strong>Clasificări neuniforme între etape</strong>: aceeași bucată de lemn poate
                fi înregistrată cu specii sau sortimente ușor diferite la intrare față de ieșire —
                vizibil doar la filtrare fină (<Ref to="flux-tehnologic">secțiunea 4</Ref>).
              </li>
            </ul>
          </Section>

          <Section id="faq" title="9. Întrebări frecvente">
            <div className="space-y-6">
              <Faq q="De ce volumul „procesat în depozite” e mai mare decât tot lemnul tăiat?">
                Pentru că măsoară operațiuni, nu lemn: același lemn este numărat la sortare, apoi
                la debitare, apoi eventual la tocare. E un volum de lucru cumulat — indicator al
                activității de procesare, nu o cantitate fizică nouă.
              </Faq>
              <Faq q="Ce înseamnă nodul „Stoc inițial / nereconciliat”?">
                Este diferența dintre suma intrărilor și suma utilizărilor finale (~0,6% la nivel
                național). În loc să fie distribuită tacit în celelalte noduri ca să „iasă
                balanța”, este afișată ca nod separat. Poate proveni din stocuri aflate în circuit
                la începutul anului și din mici decalaje de înregistrare.
              </Faq>
              <Faq q="De ce harta internă nu arată tot lemnul tăiat într-un județ?">
                Pentru că arată doar lemnul care trece granița județului (~23% din total). Restul
                de ~77% rămâne în județul de origine și nu apare pe hartă — altfel orice județ
                și-ar colora în primul rând propria activitate locală.
              </Faq>
              <Faq q="Pe harta lumii, „Ucraina” înseamnă că lemnul a fost produs în Ucraina?">
                Nu neapărat. Țara afișată la import este țara de expediție — de unde a plecat
                transportul către România. O parte din volum doar tranzitează țările vecine.
                Datele sunt afișate exact cum apar pe documentele de transport.
              </Faq>
              <Faq q="De ce dispare nodul de diferență când filtrez diagrama?">
                Diferența de ~0,6% are sens doar la nivel național, unde abaterile de clasificare
                dintre tipurile de înregistrări se compensează. Pe un subset (o specie, un județ),
                aceste abateri nu se mai compensează, iar afișarea unui „rezidual” ar fi
                înșelătoare. Din același motiv, nodul de transformare poate apărea ușor
                dezechilibrat la filtrare.
              </Faq>
              <Faq q="De ce stocurile din noiembrie și decembrie au o notă specială?">
                Pentru că în acele luni a fost identificată o eroare de înregistrare la sursă:
                aproape întregul stoc național a fost atribuit eronat unui singur județ.
                Înregistrările respective sunt excluse, iar excluderea este semnalată în pagină —
                restul lunilor nu sunt afectate.
              </Faq>
              <Faq q="Pot aduna stocurile lunare ca să aflu „stocul anual”?">
                Nu. Stocul este un nivel (o fotografie la final de lună), nu un flux. Se citesc
                creșterile și scăderile, nu suma.
              </Faq>
              <Faq q="De ce unele luni au expediții mai mari decât autorizările din aceeași lună?">
                Pentru că lemnul autorizat într-o lună poate fi expediat în lunile următoare.
                Lunar, raportul variază natural; comparația corectă între autorizat și expediat se
                face pe întregul an.
              </Faq>
              <Faq q="Datele sunt actualizate în timp real?">
                Nu. Platforma acoperă anul 2024, ca set de date închis și verificat.
              </Faq>
              <Faq q="Cât de „oficiale” sunt cifrele de aici?">
                Volumele provin integral din înregistrările SUMAL 2.0 ale anului 2024, agregate
                după regulile descrise pe această pagină. Categoriile principale au fost
                verificate încrucișat între tipurile de rapoarte, cu diferențe sub 0,1% pentru
                utilizările finale. Acolo unde platforma face o alegere de metodă (de exemplu,
                numărarea unică a evenimentelor duplicate), alegerea este descrisă aici.
              </Faq>
            </div>
          </Section>
        </article>

        <Toc items={TOC} />
      </div>
    </main>
  );
}
