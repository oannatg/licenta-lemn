"use client";

import { useEffect, useState } from "react";
import { getAutorizatLunar, getNaturaProdus } from "@/lib/data";
import type { AutorizatLunar, NaturaProdus } from "@/lib/data/types";

/**
 * NaturaProdusChart — Actul 4.
 *
 * Compus din două panouri complementare:
 *  - sus: bare orizontale pentru NATURA PRODUS, cu accidentale evidențiate;
 *  - jos: strip sezonalitate (12 luni) pentru produsele accidentale.
 *
 * Ton: explicativ, NU investigativ. Cifrele povestesc, designul rămâne calm.
 */

const ACCIDENTALE = "Produse accidentale";
const LUNI_SCURTE = ["I", "F", "M", "A", "M", "I", "I", "A", "S", "O", "N", "D"];

function fmtMil(v: number) {
  return `${(v / 1_000_000).toFixed(1)}M m³`;
}

export function NaturaProdusChart() {
  const [natura, setNatura] = useState<NaturaProdus[]>([]);
  const [lunar, setLunar] = useState<AutorizatLunar[]>([]);

  useEffect(() => {
    getNaturaProdus().then(setNatura);
    getAutorizatLunar().then(setLunar);
  }, []);

  if (natura.length === 0 || lunar.length === 0) {
    return null;
  }

  // Top 6 categorii (restul sunt sub 2% — le adunăm în "Alte")
  const sorted = [...natura].sort((a, b) => b.volum_mc - a.volum_mc);
  const top = sorted.slice(0, 6);
  const altePct = sorted.slice(6).reduce((s, n) => s + n.pct, 0);
  const alteVol = sorted.slice(6).reduce((s, n) => s + n.volum_mc, 0);

  const rows = [
    ...top.map((n) => ({
      label: n.natura_produs,
      pct: n.pct,
      vol: n.volum_mc,
      isAccidental: n.natura_produs === ACCIDENTALE,
    })),
    {
      label: "Alte categorii",
      pct: altePct,
      vol: alteVol,
      isAccidental: false,
    },
  ];

  const maxPct = Math.max(...rows.map((r) => r.pct));

  // Sezonalitate accidentale — extras din v_autorizat_lunar (col `accidentale`)
  const accLunar = [...lunar]
    .sort((a, b) => a.luna - b.luna)
    .map((l) => ({ luna: l.luna, vol: l.accidentale ?? 0 }));
  const maxAcc = Math.max(...accLunar.map((a) => a.vol), 1);

  return (
    <div className="w-full h-full px-7 py-8 flex flex-col">
      <header className="mb-5">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-1">
          Actul 4 · interpretarea datelor SUMAL
        </div>
        <h3 className="font-serif text-xl tracking-tight text-foreground mb-1">
          Categorii de natură a produsului
        </h3>
        <p className="font-sans text-xs text-muted">
          Procent din volumul autorizat 2024. „Produse accidentale" evidențiate.
        </p>
      </header>

      {/* Bare orizontale — categorii NATURA PRODUS */}
      <div className="space-y-2 mb-7">
        {rows.map((r) => {
          const widthPct = (100 * r.pct) / maxPct;
          return (
            <div key={r.label}>
              <div className="flex items-baseline justify-between mb-1 text-xs font-sans">
                <span className={r.isAccidental ? "text-accent font-medium" : "text-foreground"}>
                  {r.label}
                </span>
                <span className="text-muted tabular-nums">
                  {fmtMil(r.vol)}
                  <span className="text-subtle ml-2">{r.pct.toFixed(1)}%</span>
                </span>
              </div>
              <div className="h-1.5 bg-rule rounded-sm overflow-hidden">
                <div
                  className="h-full transition-all duration-700"
                  style={{
                    width: `${widthPct}%`,
                    background: r.isAccidental ? "var(--accent)" : "var(--muted)",
                    opacity: r.isAccidental ? 1 : 0.7,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sezonalitate accidentale */}
      <div className="border-t border-rule pt-5">
        <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-subtle mb-3">
          Sezonalitate · produse accidentale, 2024
        </p>
        <div className="flex items-end gap-1 h-16">
          {accLunar.map((a) => {
            const heightPct = (100 * a.vol) / maxAcc;
            return (
              <div
                key={a.luna}
                className="flex-1 flex flex-col items-center"
                title={`${LUNI_SCURTE[a.luna - 1]} · ${fmtMil(a.vol)}`}
              >
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full"
                    style={{
                      height: `${heightPct}%`,
                      background: "var(--accent)",
                      opacity: 0.75,
                      transition: "height 700ms ease",
                    }}
                  />
                </div>
                <div className="font-sans text-[9px] text-subtle mt-1 tabular-nums">
                  {LUNI_SCURTE[a.luna - 1]}
                </div>
              </div>
            );
          })}
        </div>
        <p className="font-sans text-[10px] text-subtle mt-3 leading-relaxed">
          Vârful vară-toamnă (iulie-septembrie) sugerează concentrarea
          intervențiilor în sezonul de furtuni și atacuri fitosanitare.
        </p>
      </div>
    </div>
  );
}
