"use client";

import { useState } from "react";
import { ScrollSection } from "@/components/ScrollSection";
import { StickyChart } from "@/components/StickyChart";

/**
 * Overview — landing page.
 *
 * Polish 2026-06-01 v2:
 * - Hero curat: drop label „Overview · 2024", pagina începe direct cu titlul.
 * - Drop <span className="text-accent"> în paragrafe — folosim <strong> simplu
 *   (culoare normală + bold) per feedback user.
 */
export default function OverviewPage() {
  const [activeId, setActiveId] = useState<string>("balanta");

  return (
    <div className="min-h-screen md:pl-56">
      <div className="max-w-[1600px] mx-auto px-6 md:px-10">
        {/* === HERO === */}
        <header className="text-center max-w-3xl mx-auto pt-20 pb-12">
          <h1 className="font-sans text-3xl md:text-[2.6rem] font-medium tracking-tight leading-[1.15] mb-6">
            Cât lemn iese din pădurile României în 2024?
          </h1>
          <p className="text-base md:text-lg leading-[1.65] text-muted">
            Autorităților le-au fost declarate{" "}
            <strong className="font-semibold text-foreground">18,5 milioane m³</strong>{" "}
            de lemn autorizat pentru exploatare. Cifra apare curată, dar sub
            ea există o complexitate considerabilă: 24 de fișiere SUMAL, 14
            tabele normalizate, mai multe niveluri de agregare. Această
            secțiune parcurge esența — restul aplicației extinde fiecare
            temă în vizualizări dedicate.
          </p>
        </header>

        {/* === SCROLLYTELLING === */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-x-10 lg:gap-x-14 border-t border-rule">
          {/* TEXT */}
          <main className="md:col-start-1 max-w-[58ch] mx-auto md:mx-0">
            <ScrollSection id="balanta" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-3">
                Balanța națională
              </p>
              <h2 className="font-sans text-2xl md:text-[1.65rem] font-medium leading-[1.2] tracking-tight mb-5">
                De la autorizare la comercializare
              </h2>
              <p className="text-[15px] leading-[1.65] text-foreground mb-4">
                Cinci etape principale: autorizare, expediere, transformare,
                produs finit, comercializare. Graficul din dreapta arată cât
                ajunge la fiecare, raportat la volumul autorizat.
              </p>
              <p className="text-[15px] leading-[1.65] text-muted">
                Coverage autorizat → expediat este de{" "}
                <strong className="font-semibold text-foreground">96,9%</strong>.
                Diferența de 3,1% reflectă autorizări nefolosite sau
                înregistrate după interval. „Transformat depozit" depășește
                100% pentru că același lemn e contabilizat la fiecare
                operațiune — vom reveni la asta.
              </p>
            </ScrollSection>

            <ScrollSection id="geografie" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-3">
                Geografie
              </p>
              <h2 className="font-sans text-2xl md:text-[1.65rem] font-medium leading-[1.2] tracking-tight mb-5">
                Lemnul nu e distribuit uniform
              </h2>
              <p className="text-[15px] leading-[1.65] text-foreground mb-4">
                Suceava singur produce{" "}
                <strong className="font-semibold">12,9%</strong> din volumul
                autorizat național. Top zece județe totalizează{" "}
                <strong className="font-semibold">54%</strong> — peste jumătate.
                Carpații și Bucovina concentrează majoritatea autorizărilor.
              </p>
              <p className="text-[15px] leading-[1.65] text-muted">
                Și lemnul nu rămâne acolo unde a fost autorizat. Cluj
                expediază 35% mai mult decât autorizează. București expediază
                doar 6% din ce autorizează — primește lemn din altă parte.
                Pasează peste hartă pentru detalii.
              </p>
            </ScrollSection>

            <ScrollSection id="transformare" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-3">
                Transformare
              </p>
              <h2 className="font-sans text-2xl md:text-[1.65rem] font-medium leading-[1.2] tracking-tight mb-5">
                Același buștean, multiple înregistrări
              </h2>
              <p className="text-[15px] leading-[1.65] text-foreground mb-4">
                Un buștean ajunge la depozit. E sortat, apoi debitat, apoi
                resturile sunt tocate. Trei operațiuni distincte pe aceeași
                materie. Volumul total contabilizat:{" "}
                <strong className="font-semibold">20,8 milioane m³</strong> —{" "}
                <strong className="font-semibold">112%</strong> din volumul
                autorizat.
              </p>
              <p className="text-[15px] leading-[1.65] text-muted">
                Lemnul nu s-a înmulțit între autorizare și depozit. A trecut
                prin trei evidențe operaționale. O parte din cei 12% reflectă
                și fragmentarea reală în byproducts: rumeguș, lăturoaie,
                resturi de lemn, tocătură.
              </p>
            </ScrollSection>

            <ScrollSection id="interpretare" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-3">
                Categorii și interpretare
              </p>
              <h2 className="font-sans text-2xl md:text-[1.65rem] font-medium leading-[1.2] tracking-tight mb-5">
                Cum citim datele SUMAL
              </h2>
              <p className="text-[15px] leading-[1.65] text-foreground mb-4">
                <strong className="font-semibold">28,4%</strong> din volumul
                autorizat în 2024 a fost încadrat la „Produse accidentale" —
                termen administrativ pentru exploatări neplanificate:
                doborâturi de vânt, atacuri de gândaci, igienizări. Vârf în
                lunile vară-toamnă, când furtunile și presiunile fitosanitare
                sunt mai intense.
              </p>
              <p className="text-[15px] leading-[1.65] text-muted">
                Datele SUMAL conțin uneori mai multe perspective asupra
                acelorași tranzacții. Trei fișiere de expediere pot să difere
                prin nivelul de agregare, dar descriu același set de
                evenimente. Pentru o balanță națională alegem o singură
                proiecție, pentru a evita dubla contabilizare.
              </p>
            </ScrollSection>

            <ScrollSection id="comert" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-3">
                Comerț internațional
              </p>
              <h2 className="font-sans text-2xl md:text-[1.65rem] font-medium leading-[1.2] tracking-tight mb-5">
                Lemnul peste granițe
              </h2>
              <p className="text-[15px] leading-[1.65] text-foreground mb-4">
                Aproape <strong className="font-semibold">40%</strong> din
                exporturile de lemn merg către Asia: China, Emiratele Arabe
                Unite, Japonia, Arabia Saudită. La import,{" "}
                <strong className="font-semibold">Ucraina</strong> trimite
                jumătate din ce intră în țară.
              </p>
              <p className="text-[15px] leading-[1.65] text-muted">
                Două firme dețin împreună jumătate din produsul finit
                declarat — niciuna pe lista oficială BLR. Lemnul rotund
                comercializat e certificat FSC în proporție de 32,5%.
              </p>
            </ScrollSection>

            <ScrollSection id="sinteza" onEnter={setActiveId}>
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-subtle mb-3">
                Sinteză
              </p>
              <h2 className="font-sans text-2xl md:text-[1.65rem] font-medium leading-[1.2] tracking-tight mb-5">
                Imagine de ansamblu și deschideri
              </h2>
              <p className="text-[15px] leading-[1.65] text-foreground mb-4">
                Cifrele rotunjite ale unei balanțe naționale ascund o
                arhitectură de date complicată: 24 de fișiere, 14 tabele
                normalizate, 42 de județe, mai multe niveluri de agregare.
                Reconstrucția aici parcurge esența — restul aplicației permite
                explorarea modulară.
              </p>
              <p className="text-[15px] leading-[1.65] text-muted">
                Rămân întrebări deschise: suprapuneri exacte între contexte
                de comercializare, stocuri multi-an, echivalențe între
                proiecții la nivel de tranzacție, standardizarea sortimentelor.
              </p>
            </ScrollSection>
          </main>

          {/* STICKY CHART */}
          <aside className="hidden md:block md:col-start-2 relative">
            <StickyChart activeId={activeId} />
          </aside>
        </div>

        <footer className="border-t border-rule py-5">
          <p className="font-sans text-xs text-muted">
            Lucrare de licență 2026 · Date SUMAL 2024 · Metodologie în{" "}
            <code className="text-[11px]">docs/</code>
          </p>
        </footer>
      </div>
    </div>
  );
}
