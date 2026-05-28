"use client";

import { useState } from "react";
import { ScrollSection } from "@/components/ScrollSection";
import { StickyChart } from "@/components/StickyChart";

/**
 * Pagina principală — scrollytelling editorial.
 *
 * Structura (vezi docs/12-frontend-architecture-proposal.md §C):
 *   Prolog → Act 1 → Act 2 → Act 3 → Act 4 ⭐ → Act 5 → Epilog
 *
 * Această versiune e SCHELETUL narativ:
 * - text editorial (Lora serif, lățime confortabilă pentru lectură);
 * - sticky chart pe coloana dreaptă (placeholder);
 * - simțim ritmul ÎNAINTE de a adăuga grafice (vezi docs/13 §H).
 *
 * Conținutul textual e draft — se va edita iterativ pe măsură ce
 * construim povestea.
 */

const SECTIONS: Array<{ id: string; label: string }> = [
  { id: "prolog", label: "Prolog" },
  { id: "act-1", label: "Actul 1" },
  { id: "act-2", label: "Actul 2" },
  { id: "act-3", label: "Actul 3" },
  { id: "act-4", label: "Actul 4" },
  { id: "act-5", label: "Actul 5" },
  { id: "epilog", label: "Epilog" },
];

export default function Home() {
  const [activeId, setActiveId] = useState<string>("prolog");
  const activeLabel = SECTIONS.find((s) => s.id === activeId)?.label ?? "";

  return (
    <div className="min-h-screen">
      {/* Header — sticky cu progress textual. */}
      <header className="sticky top-0 z-20 bg-[var(--background)]/85 backdrop-blur border-b border-[var(--rule)]">
        <div className="max-w-7xl mx-auto px-8 py-3 flex items-baseline justify-between">
          <a
            href="/"
            className="font-sans text-sm tracking-wide text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            Balanța lemnului<span className="text-[var(--subtle)]"> · 2024</span>
          </a>
          <div className="font-sans text-[10px] uppercase tracking-[0.18em] text-[var(--subtle)]">
            {activeLabel}
          </div>
        </div>
      </header>

      {/* Grid editorial: text (stânga) + sticky (dreapta). */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-x-6 px-4 md:px-8">
        {/* === COLOANA TEXT === */}
        <main className="md:col-start-1 max-w-[60ch] md:max-w-[58ch] mx-auto md:mx-0">
          {/* ------------------- PROLOG ------------------- */}
          <ScrollSection id="prolog" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--subtle)] mb-6">
              Prolog · Context și filosofie
            </p>
            <h1 className="font-serif text-4xl md:text-5xl leading-[1.1] tracking-tight mb-10 text-balance">
              Cât lemn iese din pădurile României?
            </h1>
            <p className="text-xl md:text-[1.35rem] leading-[1.65] text-[var(--foreground)] mb-6">
              În 2024, autoritățile au autorizat{" "}
              <span className="text-[var(--accent)] font-semibold">
                18,5 milioane de metri cubi
              </span>{" "}
              de lemn pentru exploatare. Cifra e mare, dar curată.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Sub ea se află ceva mai complicat: câteva fișiere SUMAL care nu
              se închid perfect, fluxuri inverse, formatare inconsistentă,
              încercări de a face cifrele <em>să arate bine</em> pentru o
              balanță națională.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Acest text reconstruiește fluxul lemnului plecând de la datele
              brute — nu de la versiunea curată a unei platforme oficiale. Va
              arăta și ce <em>lipsește</em> din cifre, pentru că, uneori,
              acolo se află partea interesantă.
            </p>
            <p className="font-sans text-sm text-[var(--subtle)] italic mt-12">
              Derulează pentru a continua. Ritmul îți aparține.
            </p>
          </ScrollSection>

          {/* ------------------- ACT 1 ------------------- */}
          <ScrollSection id="act-1" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--subtle)] mb-6">
              Actul 1 · Fluxul lemnului 2024
            </p>
            <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
              Cinci verbe, câteva milioane de metri cubi
            </h2>
            <p className="text-lg leading-[1.75] text-[var(--foreground)] mb-6">
              Autorizare. Expediere. Platformă. Depozit. Comercializare. Între
              fiecare două verbe — o reducere de volum, o transformare, o
              decizie comercială.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Începem cu balanța națională: câți metri cubi ajung în fiecare
              etapă a lanțului, ca procent din volumul autorizat?
            </p>
            <p className="text-base text-[var(--subtle)] italic">
              [placeholder: grafic balanță națională]
            </p>
          </ScrollSection>

          {/* ------------------- ACT 2 ------------------- */}
          <ScrollSection id="act-2" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--subtle)] mb-6">
              Actul 2 · Geografia lemnului
            </p>
            <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
              Lemnul nu e distribuit uniform
            </h2>
            <p className="text-lg leading-[1.75] text-[var(--foreground)] mb-6">
              Un singur județ — Suceava — produce 12,9% din volumul autorizat
              național. Top zece județe totalizează jumătate din lemnul
              României.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Și lemnul nu rămâne acolo unde a fost autorizat. Cluj expediază
              cu 35% mai mult decât autorizează la el acasă. București
              expediază 6% din ce autorizează — primește lemn din altă parte.
            </p>
            <p className="text-base text-[var(--subtle)] italic">
              [placeholder: hartă choropleth + bare top/bottom coverage]
            </p>
          </ScrollSection>

          {/* ------------------- ACT 3 ------------------- */}
          <ScrollSection id="act-3" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--subtle)] mb-6">
              Actul 3 · Transformare și industrie
            </p>
            <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
              Același buștean, numărat de mai multe ori
            </h2>
            <p className="text-lg leading-[1.75] text-[var(--foreground)] mb-6">
              Lemnul ajunge la depozit. Apoi e sortat. Apoi e debitat. Apoi
              ajunge produs finit — sau byproduct: rumeguș, lăturoaie,
              tocătură.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Cifra "transformat depozit" — 20,8 milioane m³ — depășește
              volumul autorizat. Nu e o eroare. E același lemn, contabilizat
              de fiecare dată când trece printr-o operațiune.
            </p>
            <p className="text-base text-[var(--subtle)] italic">
              [placeholder: grafic operațiuni depozit + byproducts]
            </p>
          </ScrollSection>

          {/* ------------------- ACT 4 (cheie) ------------------- */}
          <ScrollSection id="act-4" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--accent)] mb-6">
              Actul 4 · Anomalii, calamități și limitări
            </p>
            <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
              Ce ascund cifrele curate
            </h2>
            <p className="text-lg leading-[1.75] text-[var(--foreground)] mb-6">
              Aici se simte miezul. 28% din volumul autorizat în 2024 vine din{" "}
              <strong>produse accidentale</strong> — calamități, doborâturi
              de vânt, boli. Nu exploatare planificată.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Trei fișiere de expediere par să descrie trei trasee diferite.
              Aceleași evenimente, trei agregări. Sankey-ul oficial le
              netezește pentru a putea desena diagrama.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Datele SUMAL au și fluxuri inverse: cherestea care devine, în
              înregistrare, lemn rotund. Sunt erori de operare corectate
              ulterior — adesea în alt interval calendaristic.
            </p>
            <p className="text-base text-[var(--subtle)] italic">
              [placeholder: produse accidentale donut + sezonalitate + Sankey
              critic, dacă decidem să-l includem]
            </p>
          </ScrollSection>

          {/* ------------------- ACT 5 ------------------- */}
          <ScrollSection id="act-5" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--subtle)] mb-6">
              Actul 5 · Comerț, export, certificare
            </p>
            <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
              Lemnul românesc, în lume
            </h2>
            <p className="text-lg leading-[1.75] text-[var(--foreground)] mb-6">
              Aproape 40% din exporturile de lemn ale României merg către
              Asia: China, Emiratele Arabe Unite, Japonia. La import,
              Ucraina trimite jumătate din ce intră.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Două firme produc, împreună, jumătate din volumul de produs
              finit declarat. Niciuna dintre ele nu apare pe lista oficială a
              platformei BLR. Doar 32,5% din lemnul rotund comercializat e
              certificat FSC.
            </p>
            <p className="text-base text-[var(--subtle)] italic">
              [placeholder: bare export/import + concentrare firme + FSC]
            </p>
          </ScrollSection>

          {/* ------------------- EPILOG ------------------- */}
          <ScrollSection id="epilog" onEnter={setActiveId}>
            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[var(--subtle)] mb-6">
              Epilog · Concluzii și incertitudini
            </p>
            <h2 className="font-serif text-3xl md:text-4xl leading-[1.15] tracking-tight mb-8 text-balance">
              Ce putem spune. Ce încă nu știm.
            </h2>
            <p className="text-lg leading-[1.75] text-[var(--foreground)] mb-6">
              Reconstrucția arată un sector forestier mai complex decât îl
              prezintă cifrele rotunjite. Coverage 96.9% între autorizat și
              expediat — apropape, dar nu complet. Stocurile depășesc cu mult
              autorizatul anual. Concentrarea industrială e ascunsă în spatele
              unei liste curatate.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)] mb-6">
              Rămân lucruri pe care datele nu le pot spune singure: ce
              înseamnă exact &quot;PP&quot; în trei fișiere care arată
              identic; de ce stocurile depozit cumulate sunt de cinci ori mai
              mari decât exploatarea anuală; ce e netezit silent în fiecare
              raport oficial.
            </p>
            <p className="text-lg leading-[1.75] text-[var(--muted)]">
              Transparența unei balanțe nu e despre cifre mai mari sau mai
              mici. E despre a arăta și ce <em>nu se închide</em>.
            </p>
          </ScrollSection>
        </main>

        {/* === COLOANA STICKY === */}
        <aside className="hidden md:block md:col-start-2 relative">
          <StickyChart activeId={activeId} />
        </aside>
      </div>

      <footer className="border-t border-[var(--rule)] mt-24 py-12 px-8 max-w-7xl mx-auto">
        <p className="font-sans text-sm text-[var(--muted)]">
          Lucrare de licență 2026 · Date din SUMAL 2.0 · Metodologie în{" "}
          <code className="text-xs">docs/</code>
        </p>
      </footer>
    </div>
  );
}
