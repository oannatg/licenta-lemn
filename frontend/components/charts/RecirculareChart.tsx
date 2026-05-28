"use client";

/**
 * RecirculareChart — Actul 3.
 *
 * Insight narativ: „același buștean, numărat de mai multe ori."
 * NU un chart BI standard cu trei bare side-by-side. În schimb, un
 * vizual editorial care confruntă DIRECT cifra autorizată (referință)
 * cu suma operațiunilor (>100%), apoi o defalcare didactică.
 *
 * Valorile sunt hardcodate din docs/09-insights.md §1 — sunt fixe,
 * verificate, și nu justifică încă un view dedicat în DB.
 */

const AUTORIZAT_MC = 18_536_180;
const TRANSFORMAT_DEPOZIT_TOTAL = 20_825_818;
const OPERATIUNI = [
  { tip: "Debitare", volum: 10_178_341 },
  { tip: "Sortare", volum: 7_700_234 },
  { tip: "Tocare", volum: 2_947_243 },
];

function formatMil(volum: number): string {
  return `${(volum / 1_000_000).toFixed(1)} mil. m³`;
}
function pctOf(volum: number, base: number): number {
  return (100 * volum) / base;
}

export function RecirculareChart() {
  const pctTotal = pctOf(TRANSFORMAT_DEPOZIT_TOTAL, AUTORIZAT_MC);
  // pe scala vizuală: 1 unit = un procent din autorizat (100% = lățimea max)
  const scaleMax = Math.max(100, pctTotal);

  return (
    <div className="w-full h-full px-7 py-8 flex flex-col">
      <header className="mb-6">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-1">
          Actul 3 · transformarea lemnului
        </div>
        <h3 className="font-serif text-xl tracking-tight text-foreground">
          Aceeași materie primă, contabilizată multiplu
        </h3>
      </header>

      {/* === Comparație directă: autorizat vs total operațiuni === */}
      <div className="space-y-5 mb-8">
        <BarRow
          label="Autorizat 2024"
          value={formatMil(AUTORIZAT_MC)}
          pct={100}
          maxPct={scaleMax}
          accent
        />
        <BarRow
          label="Operațiuni la depozit (cumulate)"
          value={formatMil(TRANSFORMAT_DEPOZIT_TOTAL)}
          pct={pctTotal}
          maxPct={scaleMax}
          note={`${pctTotal.toFixed(0)}% din autorizat`}
        />
      </div>

      {/* === Defalcare didactică === */}
      <div className="border-t border-rule pt-5 mb-6">
        <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-subtle mb-3">
          Defalcare pe tip de operațiune
        </p>
        <div className="space-y-2.5">
          {OPERATIUNI.map((op) => (
            <MiniRow
              key={op.tip}
              label={op.tip}
              value={formatMil(op.volum)}
              pct={pctOf(op.volum, AUTORIZAT_MC)}
            />
          ))}
        </div>
      </div>

      {/* === Concluzia narativă === */}
      <div className="mt-auto">
        <p className="font-serif italic text-sm leading-relaxed text-muted border-l-2 border-accent pl-3">
          Cifrele s-ar însuma doar dacă lemnul s-ar înmulți. Nu se înmulțește
          — se contabilizează la fiecare etapă.
        </p>
      </div>
    </div>
  );
}

function BarRow({
  label,
  value,
  pct,
  maxPct,
  accent = false,
  note,
}: {
  label: string;
  value: string;
  pct: number;
  maxPct: number;
  accent?: boolean;
  note?: string;
}) {
  const widthPct = (100 * pct) / maxPct;
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="font-sans text-xs text-foreground">{label}</span>
        <span className="font-sans text-xs text-muted tabular-nums">{value}</span>
      </div>
      <div className="h-2 bg-rule rounded-sm overflow-hidden">
        <div
          className="h-full rounded-sm transition-all duration-700"
          style={{
            width: `${widthPct}%`,
            background: accent ? "var(--accent)" : "var(--muted)",
          }}
        />
      </div>
      {note && (
        <p className="font-sans text-[10px] text-subtle mt-1.5">{note}</p>
      )}
    </div>
  );
}

function MiniRow({
  label,
  value,
  pct,
}: {
  label: string;
  value: string;
  pct: number;
}) {
  return (
    <div className="flex items-center gap-3 text-xs font-sans">
      <span className="w-20 text-muted">{label}</span>
      <div className="flex-1 h-1.5 bg-rule rounded-sm overflow-hidden">
        <div
          className="h-full"
          style={{
            width: `${Math.min(100, pct)}%`,
            background: "var(--accent)",
            opacity: 0.7,
          }}
        />
      </div>
      <span className="text-muted tabular-nums w-20 text-right">{value}</span>
      <span className="text-subtle tabular-nums w-12 text-right">
        {pct.toFixed(0)}%
      </span>
    </div>
  );
}
