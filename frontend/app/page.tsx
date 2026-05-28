"use client";

import { useState } from "react";
import { LeftRail } from "@/components/LeftRail";
import { ScrollSection } from "@/components/ScrollSection";
import { StickyChart } from "@/components/StickyChart";

/**
 * Pagina principală — scrollytelling editorial.
 *
 * Structura (vezi docs/12 §C):
 *   Prolog → Act 1 → Act 2 → Act 3 → Act 4 ⭐ → Act 5 → Epilog
 *
 * Layout (pas 2 — actualizat 2026-05-28):
 *   ┌──────┬──────────────────────────────────────────┐
 *   │ Rail │ Text editorial (stânga) + Chart (sticky) │
 *   └──────┴──────────────────────────────────────────┘
 *
 * Header-ul de sus a fost eliminat — LeftRail preia atât navigarea cât și
 * indicatorul de secțiune activă, rezolvând și problema de alignment.
 */
export default function Home() {
  const [activeId, setActiveId] = useState<string>("prolog");

  return (
    <div className="min-h-screen">
      <LeftRail activeId={activeId} />

      <div className="md:pl-16">
        <div className="max-w-7xl mx-auto px-4 md:px-10">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-x-10 lg:gap-x-14">
            {/* === COLOANA TEXT === */}
            <main className="md:col-start-1 max-w-[58ch] mx-auto md:mx-0">
              {/* ------------------- PROLOG ------------------- */}
              <ScrollSection id="prolog" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Prolog · Context și filosofie
                </p>
                <h1 className="font-serif text-4xl md:text-5xl leading-[1.1] tracking-tight mb-10 text-balance">
                  Cât lemn iese din pădurile României?
                </h1>
                <p className="text-xl md:text-[1.35rem] leading-[1.65] text-foreground mb-6">
                  În 2024, autoritățile au autorizat{" "}
                  <span className="text-accent font-semibold">
                    18,5 milioane de metri cubi
                  </span>{" "}
                  de lemn pentru exploatare. Cifra e mare, dar curată.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Sub ea se află ceva mai complicat: câteva fișiere SUMAL care
                  nu se închid perfect, fluxuri inverse, formatare
                  inconsistentă, încercări de a face cifrele{" "}
                  <em>să arate bine</em> pentru o balanță națională.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Acest text reconstruiește fluxul lemnului plecând de la
                  datele brute — nu de la versiunea curată a unei platforme
                  oficiale. Va arăta și ce <em>lipsește</em> din cifre.
                </p>
                <p className="font-sans text-sm text-subtle italic mt-12">
                  Derulează pentru a continua. Ritmul îți aparține.
                </p>
              </ScrollSection>

              {/* ------------------- ACT 1 — REFINAT ------------------- */}
              <ScrollSection id="act-1" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Actul 1 · Fluxul lemnului 2024
                </p>
                <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
                  Cinci verbe, câteva milioane de metri cubi
                </h2>
                <p className="text-lg leading-[1.75] text-foreground mb-6">
                  Autorizare. Expediere. Transformare. Comercializare. Export.
                  Între fiecare două verbe se petrece ceva: o reducere de
                  volum, o transformare fizică, o decizie comercială.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  În dreapta, balanța națională: din cele 18,5 milioane m³
                  autorizați, doar 96,9% ajung să fie expediați. Restul de
                  3,1% rămân, undeva, în datele care nu se închid.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  „Transformat depozit" depășește 100%. Nu e o eroare. E
                  același buștean, contabilizat la fiecare operațiune prin
                  care trece — sortare, debitare, tocare. Vom reveni la asta
                  în Actul 3.
                </p>
                <p className="text-lg leading-[1.75] text-muted">
                  Comercializarea, înmulțită pe patru contexte, însumează mai
                  mult decât producția. Asta se rezolvă numai dacă privim
                  contextele <em>separat</em>, nu cumulat. Aici sunt arătate
                  doar patru contexte non-suprapuse.
                </p>
              </ScrollSection>

              {/* ------------------- ACT 2 ------------------- */}
              <ScrollSection id="act-2" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Actul 2 · Geografia lemnului
                </p>
                <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
                  Lemnul nu e distribuit uniform
                </h2>
                <p className="text-lg leading-[1.75] text-foreground mb-6">
                  Un singur județ — Suceava — produce 12,9% din volumul
                  autorizat național. Top zece județe totalizează jumătate
                  din lemnul României.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Și lemnul nu rămâne acolo unde a fost autorizat. Cluj
                  expediază cu 35% mai mult decât autorizează la el acasă.
                  București expediază 6% din ce autorizează — primește lemn
                  din altă parte.
                </p>
                <p className="text-lg leading-[1.75] text-muted">
                  Pasează peste harta din dreapta pentru cifrele exacte per
                  județ. Geografia spune ceva interesant: lemnul vine, în
                  cea mai mare parte, din arcul carpatic și Bucovina.
                </p>
              </ScrollSection>

              {/* ------------------- ACT 3 ------------------- */}
              <ScrollSection id="act-3" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Actul 3 · Transformare și industrie
                </p>
                <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
                  Același buștean, numărat de mai multe ori
                </h2>
                <p className="text-lg leading-[1.75] text-foreground mb-6">
                  Un buștean ajunge la depozit. E sortat — adică cântărit
                  și clasificat. Apoi e debitat — tăiat în cherestea. Apoi
                  resturile sunt tocate. Trei operațiuni distincte, pe
                  aceeași materie.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  În registrele SUMAL, fiecare operațiune înregistrează un
                  volum. Le adunăm —{" "}
                  <span className="text-accent font-medium">20,8 milioane m³</span>
                  . Adică{" "}
                  <span className="text-accent font-medium">112%</span> din
                  volumul autorizat național.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Cifra pare contradictorie. Nu este. Lemnul nu s-a înmulțit
                  între autorizare și depozit. A trecut, doar, prin trei
                  evidențe operaționale — și sistemul l-a numărat de trei ori.
                </p>
                <p className="text-lg leading-[1.75] text-muted">
                  Lateral apare și partea fizică a transformării: din fiecare
                  buștean rezultă cherestea — și byproducts. Rumeguș,
                  lăturoaie, resturi de lemn, tocătură. Materia nu dispare;
                  doar se fragmentează în categorii cu valori diferite. O
                  parte din cei 12% care „depășesc" autorizatul reflectă
                  această fragmentare reală — restul, doar dubla contabilizare.
                </p>
              </ScrollSection>

              {/* ------------------- ACT 4 ------------------- */}
              <ScrollSection id="act-4" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Actul 4 · Interpretarea datelor
                </p>
                <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
                  Complexitate și transparență
                </h2>
                <p className="text-lg leading-[1.75] text-foreground mb-6">
                  În 2024,{" "}
                  <span className="text-accent font-medium">28,4%</span> din
                  volumul autorizat național a fost încadrat la categoria
                  „Produse accidentale" — un termen administrativ pentru
                  exploatări neplanificate: doborâturi de vânt, atacuri de
                  gândaci, intervenții sanitare.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Este a doua categorie ca volum, după „Principale codru", și
                  are caracter sezonier: vârf în lunile de vară-toamnă, când
                  furtunile și presiunile fitosanitare sunt mai intense.
                  Cifra reflectă starea reală a pădurilor, nu o anomalie de
                  raportare.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Datele SUMAL conțin uneori mai multe perspective asupra
                  acelorași evenimente. Trei fișiere de expediere — APV→PF-PJ,
                  APV→Depozit, APV→PP→Depozit — pot să difere prin nivelul
                  de agregare, dar descriu, în esență, același set de
                  tranzacții logistice. Pentru o balanță națională, alegem o
                  singură proiecție, pentru a evita dubla contabilizare.
                </p>
                <p className="text-lg leading-[1.75] text-muted">
                  Apar și diferențe minore între totaluri — gap-ul de 3,1%
                  dintre autorizat și expediat reflectă autorizări nefolosite
                  în 2024, înregistrări introduse după export sau categorii
                  excluse din anumite raportări. Aceste detalii nu sunt
                  obstacole. Sunt parte din interpretare.
                </p>
              </ScrollSection>

              {/* ------------------- ACT 5 ------------------- */}
              <ScrollSection id="act-5" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Actul 5 · Comerț, export, certificare
                </p>
                <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
                  Lemnul românesc, în lume
                </h2>
                <p className="text-lg leading-[1.75] text-foreground mb-6">
                  Aproape 40% din exporturile de lemn ale României merg către
                  Asia: China, Emiratele Arabe Unite, Japonia. La import,
                  Ucraina trimite jumătate din ce intră.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Două firme produc, împreună, jumătate din volumul de produs
                  finit declarat. Niciuna nu apare pe lista oficială a
                  platformei BLR. Doar 32,5% din lemnul rotund comercializat
                  e certificat FSC.
                </p>
                <p className="text-base text-subtle italic">
                  [grafic în construcție: export/import + concentrare firme + FSC]
                </p>
              </ScrollSection>

              {/* ------------------- EPILOG ------------------- */}
              <ScrollSection id="epilog" onEnter={setActiveId}>
                <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-subtle mb-6">
                  Epilog · Concluzii și incertitudini
                </p>
                <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
                  Ce putem spune. Ce încă nu știm.
                </h2>
                <p className="text-lg leading-[1.75] text-foreground mb-6">
                  Reconstrucția arată un sector forestier mai complex decât îl
                  prezintă cifrele rotunjite. Coverage 96,9% între autorizat
                  și expediat — aproape, dar nu complet. Stocurile depășesc
                  cu mult autorizatul anual. Concentrarea industrială e
                  ascunsă în spatele unei liste curatate.
                </p>
                <p className="text-lg leading-[1.75] text-muted mb-6">
                  Rămân lucruri pe care datele nu le pot spune singure: ce
                  înseamnă exact &quot;PP&quot; în trei fișiere care arată
                  identic; de ce stocurile depozit cumulate sunt de cinci ori
                  mai mari decât exploatarea anuală; ce e netezit silent în
                  fiecare raport oficial.
                </p>
                <p className="text-lg leading-[1.75] text-muted">
                  Transparența unei balanțe nu e despre cifre mai mari sau
                  mai mici. E despre a arăta și ce <em>nu se închide</em>.
                </p>
              </ScrollSection>
            </main>

            {/* === COLOANA STICKY === */}
            <aside className="hidden md:block md:col-start-2 relative">
              <StickyChart activeId={activeId} />
            </aside>
          </div>
        </div>

        <footer className="border-t border-rule mt-24 py-10">
          <div className="max-w-7xl mx-auto px-4 md:px-10">
            <p className="font-sans text-sm text-muted">
              Lucrare de licență 2026 · Date din SUMAL 2.0 · Metodologie în{" "}
              <code className="text-xs">docs/</code>
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
