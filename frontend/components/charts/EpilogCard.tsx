"use client";

/**
 * EpilogCard — closing visual.
 *
 * NU un chart — un panou „carte de sfârșit" cu cifrele cheie ale poveștii
 * și deschiderile rămase. Ținut sobru, tipografic.
 */

const KEY_NUMBERS: Array<{ label: string; value: string; note?: string }> = [
  { label: "Volum autorizat 2024", value: "18,5 mil. m³" },
  { label: "Coverage autorizat → expediat", value: "96,9%", note: "3,1% rămân necontabilizați" },
  { label: "Județe acoperite", value: "42", note: "toate, plus București" },
  { label: "Tabele normalizate", value: "14", note: "din 24 fișiere SUMAL" },
  { label: "Insighturi documentate", value: "10", note: "verificabile prin queries" },
];

const OPEN_THREADS: string[] = [
  "Suprapuneri exacte între contexte de comercializare",
  "Stocuri multi-an (raportare în afara orizontului 2024)",
  "Echivalențe între proiecții la nivel de tranzacție",
  "Standardizarea sortimentelor sub un singur taxonomy",
];

export function EpilogCard() {
  return (
    <div className="w-full h-full px-7 py-8 flex flex-col">
      <header className="mb-6">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-1">
          Epilog · imagine de ansamblu
        </div>
        <h3 className="font-serif text-xl tracking-tight text-foreground">
          Cifre, concluzii, deschideri
        </h3>
      </header>

      {/* Cifre cheie */}
      <div className="mb-7 space-y-3">
        {KEY_NUMBERS.map((k) => (
          <div
            key={k.label}
            className="flex items-baseline justify-between gap-4 border-b border-rule pb-2 last:border-b-0"
          >
            <div className="font-sans text-xs text-muted">{k.label}</div>
            <div className="text-right">
              <div className="font-serif text-lg text-foreground tabular-nums">
                {k.value}
              </div>
              {k.note && (
                <div className="font-sans text-[10px] text-subtle">{k.note}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Deschideri rămase */}
      <div className="mt-auto border-t border-rule pt-5">
        <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-subtle mb-3">
          Ce rămâne deschis
        </p>
        <ul className="space-y-1.5">
          {OPEN_THREADS.map((t) => (
            <li key={t} className="flex gap-2 items-baseline font-sans text-xs text-muted">
              <span className="text-accent">·</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
