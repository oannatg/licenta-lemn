"use client";

import { useState } from "react";
import { ScrollSection } from "@/components/ScrollSection";
import { StickyChart } from "@/components/StickyChart";

/**
 * Overview — landing page. Sintetizează povestea fluxului lemnului 2024
 * într-o experiență de citit-cu-derulare, cu sticky chart-uri pe coloana
 * dreaptă.
 *
 * Pivot 2026-06-01 (vezi docs/15-frontend-pivot-2026-06-01.md):
 * - Drop limbaj teatral (Prolog / Actul X / Epilog)
 * - Section IDs analitice (intro / balanta / geografie / ... / sinteza)
 * - Layout mai dens, mai puțin „aer de revistă":
 *   - max-w-[1600px] (era max-w-7xl)
 *   - min-h-[60vh] per section (era 80vh)
 *   - padding y redus
 * - LeftRail (224px) e gestionat global în layout.tsx, NU în această pagină
 */
export default function OverviewPage() {
  const [activeId, setActiveId] = useState<string>("intro");

  return (
    <div className="min-h-screen md:pl-56">
      <div className="max-w-[1600px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-x-10 lg:gap-x-14">
          {/* === TEXT === */}
          <main className="md:col-start-1 max-w-[62ch] mx-auto md:mx-0 py-12">
            {/* INTRO */}
            <ScrollSection id="intro" onEnter={setActiveId}>
              <h1 className="font-sans text-3xl md:text-4xl font-medium tracking-tight leading-[1.15] mb-6">
                Cât lemn iese din pădurile României în 2024?
              </h1>
              <p className="text-lg leading-[1.7] text-foreground mb-5">
                Autorităților le-au fost declarate, pe parcursul anului,{" "}
                <span className="text-accent font-medium">18,5 milioane de metri cubi</span>{" "}
                de lemn autorizat pentru exploatare. Cifra apare curată, dar
                sub ea există o complexitate considerabilă: 24 de fișiere
                SUMAL, formate inconsistente, suprapuneri între evidențe.
              </p>
              <p className="text-base leading-[1.7] text-muted mb-5">
                Acest Overview parcurge cifrele cheie ale anului — balanța
                națională, geografia, transformările, categoriile și comerțul
                internațional. Restul aplicației extinde fiecare temă în
                vizualizări dedicate.
              </p>
              <p className="font-sans text-sm text-subtle">
                Derulează pentru a continua.
              </p>
            </ScrollSection>

            {/* BALANTA */}
            <ScrollSection id="balanta" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-4">
                Balanța națională
              </p>
              <h2 className="font-sans text-2xl md:text-3xl font-medium leading-[1.2] tracking-tight mb-6">
                De la autorizare la comercializare
              </h2>
              <p className="text-base leading-[1.7] text-foreground mb-5">
                Cinci etape principale: autorizare, expediere, transformare,
                produs finit, comercializare. Graficul din dreapta arată cât
                ajunge la fiecare, raportat la volumul autorizat.
              </p>
              <p className="text-base leading-[1.7] text-muted mb-5">
                Coverage autorizat → expediat este de 96,9%. Diferența de
                3,1% reflectă autorizări nefolosite sau înregistrate după
                interval. „Transformat depozit" depășește 100% pentru că
                același lemn e contabilizat la fiecare operațiune — vom
                reveni la asta.
              </p>
            </ScrollSection>

            {/* GEOGRAFIE */}
            <ScrollSection id="geografie" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-4">
                Geografie
              </p>
              <h2 className="font-sans text-2xl md:text-3xl font-medium leading-[1.2] tracking-tight mb-6">
                Lemnul nu e distribuit uniform
              </h2>
              <p className="text-base leading-[1.7] text-foreground mb-5">
                Suceava singur produce 12,9% din volumul autorizat național.
                Top zece județe totalizează jumătate. Carpații și Bucovina
                concentrează majoritatea autorizărilor.
              </p>
              <p className="text-base leading-[1.7] text-muted mb-5">
                Și lemnul nu rămâne acolo unde a fost autorizat. Cluj
                expediază 35% mai mult decât autorizează. București
                expediază 6% din ce autorizează — primește lemn din altă
                parte. Pasează peste hartă pentru detalii.
              </p>
            </ScrollSection>

            {/* TRANSFORMARE */}
            <ScrollSection id="transformare" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-4">
                Transformare
              </p>
              <h2 className="font-sans text-2xl md:text-3xl font-medium leading-[1.2] tracking-tight mb-6">
                Același buștean, multiple înregistrări
              </h2>
              <p className="text-base leading-[1.7] text-foreground mb-5">
                Un buștean ajunge la depozit. E sortat, apoi debitat, apoi
                resturile sunt tocate. Trei operațiuni distincte pe aceeași
                materie. Volumul total contabilizat:{" "}
                <span className="text-accent font-medium">20,8 milioane m³</span>{" "}
                — 112% din volumul autorizat.
              </p>
              <p className="text-base leading-[1.7] text-muted mb-5">
                Lemnul nu s-a înmulțit între autorizare și depozit. A trecut
                prin trei evidențe operaționale. O parte din cei 12% reflectă
                și fragmentarea reală în byproducts: rumeguș, lăturoaie,
                resturi de lemn, tocătură.
              </p>
            </ScrollSection>

            {/* INTERPRETARE */}
            <ScrollSection id="interpretare" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-4">
                Categorii și interpretare
              </p>
              <h2 className="font-sans text-2xl md:text-3xl font-medium leading-[1.2] tracking-tight mb-6">
                Cum citim datele SUMAL
              </h2>
              <p className="text-base leading-[1.7] text-foreground mb-5">
                <span className="text-accent font-medium">28,4%</span> din
                volumul autorizat în 2024 a fost încadrat la „Produse
                accidentale" — termen administrativ pentru exploatări
                neplanificate: doborâturi de vânt, atacuri de gândaci,
                igienizări. Vârf în lunile vară-toamnă, când furtunile și
                presiunile fitosanitare sunt mai intense.
              </p>
              <p className="text-base leading-[1.7] text-muted mb-5">
                Datele SUMAL conțin uneori mai multe perspective asupra
                acelorași tranzacții. Trei fișiere de expediere pot să
                difere prin nivelul de agregare, dar descriu același set
                de evenimente. Pentru o balanță națională alegem o singură
                proiecție, pentru a evita dubla contabilizare.
              </p>
            </ScrollSection>

            {/* COMERT */}
            <ScrollSection id="comert" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-4">
                Comerț internațional
              </p>
              <h2 className="font-sans text-2xl md:text-3xl font-medium leading-[1.2] tracking-tight mb-6">
                Lemnul peste granițe
              </h2>
              <p className="text-base leading-[1.7] text-foreground mb-5">
                Aproape 40% din exporturile de lemn merg către Asia: China,
                Emiratele Arabe Unite, Japonia, Arabia Saudită. La import,
                Ucraina trimite jumătate din ce intră în țară.
              </p>
              <p className="text-base leading-[1.7] text-muted mb-5">
                Două firme dețin împreună jumătate din produsul finit
                declarat — niciuna pe lista oficială BLR. Lemnul rotund
                comercializat e certificat FSC în proporție de 32,5%.
              </p>
            </ScrollSection>

            {/* SINTEZA */}
            <ScrollSection id="sinteza" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-4">
                Sinteză
              </p>
              <h2 className="font-sans text-2xl md:text-3xl font-medium leading-[1.2] tracking-tight mb-6">
                Imagine de ansamblu și deschideri
              </h2>
              <p className="text-base leading-[1.7] text-foreground mb-5">
                Cifrele rotunjite ale unei balanțe naționale ascund o
                arhitectură de date complicată: 24 de fișiere, 14 tabele
                normalizate, 42 de județe, mai multe niveluri de agregare.
                Reconstrucția aici parcurge esența — restul aplicației
                permite explorarea modulară.
              </p>
              <p className="text-base leading-[1.7] text-muted">
                Rămân întrebări deschise: suprapuneri exacte între contexte
                de comercializare, stocuri multi-an, echivalențe între
                proiecții la nivel de tranzacție, standardizarea
                sortimentelor. Sunt parte din interpretare, nu obstacole.
              </p>
            </ScrollSection>
          </main>

          {/* === STICKY CHART === */}
          <aside className="hidden md:block md:col-start-2 relative">
            <StickyChart activeId={activeId} />
          </aside>
        </div>

        <footer className="border-t border-rule mt-16 py-8">
          <p className="font-sans text-xs text-muted">
            Lucrare de licență 2026 · Date din SUMAL 2.0 · Metodologie în{" "}
            <code className="text-[11px]">docs/</code>
          </p>
        </footer>
      </div>
    </div>
  );
}
