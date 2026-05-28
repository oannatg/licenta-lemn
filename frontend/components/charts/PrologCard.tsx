"use client";

/**
 * PrologCard — visualul prologului.
 *
 * NU un chart. Setează miza: număr-erou (volumul autorizat 2024) + un mic
 * „table of contents" sobru pentru cele 5 acte care urmează.
 *
 * Ton: editorial-analitic. Fără chart library, doar tipografie + structură.
 */

const ACTE = [
  { num: "01", titlu: "Fluxul lemnului", note: "balanță și sezonalitate" },
  { num: "02", titlu: "Geografia", note: "județe și distribuție" },
  { num: "03", titlu: "Transformarea", note: "recirculare prin operațiuni" },
  { num: "04", titlu: "Interpretarea datelor", note: "categorii și complexitate" },
  { num: "05", titlu: "Comerț internațional", note: "export, import, certificare" },
];

export function PrologCard() {
  return (
    <div className="w-full h-full px-7 py-8 flex flex-col">
      <header className="mb-2">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle">
          Prolog · 2024
        </div>
      </header>

      {/* Număr-erou */}
      <div className="flex flex-col items-start mb-3">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-[5.5rem] leading-none tracking-tight text-foreground tabular-nums">
            18,5
          </span>
          <span className="font-sans text-base text-muted">mil. m³</span>
        </div>
        <p className="font-sans text-sm text-muted mt-2">
          Volum autorizat pentru exploatare în România, 2024.
        </p>
      </div>

      {/* Detaliu sub număr — context rapid */}
      <div className="grid grid-cols-3 gap-4 border-t border-rule pt-4 mb-7">
        <Stat label="Județe acoperite" value="42" />
        <Stat label="Fișiere SUMAL" value="24" />
        <Stat label="Tabele DB" value="14" />
      </div>

      {/* Table of contents — actele care urmează */}
      <div className="border-t border-rule pt-5 mt-auto">
        <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-subtle mb-4">
          Cinci acte despre unde ajunge
        </p>
        <ol className="space-y-2.5">
          {ACTE.map((a) => (
            <li
              key={a.num}
              className="flex items-baseline gap-3 font-sans text-xs"
            >
              <span className="font-sans text-[10px] tabular-nums text-subtle w-5">
                {a.num}
              </span>
              <span className="text-foreground flex-1">{a.titlu}</span>
              <span className="text-subtle italic">{a.note}</span>
            </li>
          ))}
        </ol>
        <p className="font-sans text-[10px] text-subtle italic mt-5 leading-relaxed">
          Derulează ca să avansezi prin acte. Graficul se schimbă pe măsură
          ce treci de fiecare secțiune.
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-sans text-[9px] uppercase tracking-[0.18em] text-subtle mb-1">
        {label}
      </div>
      <div className="font-serif text-2xl text-foreground tabular-nums leading-none">
        {value}
      </div>
    </div>
  );
}
