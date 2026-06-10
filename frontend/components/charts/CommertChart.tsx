"use client";

import { useEffect, useState } from "react";
import { getExportTara, getImportTara } from "@/lib/data";
import type { ExportTara, ImportTara } from "@/lib/data/types";

/**
 * CommertChart — Actul 5.
 *
 * Două panouri compacte:
 *  - sus: top 6 țări export (volum + % din total export);
 *  - jos: top 6 țări import (volum + % din total import).
 *
 * Plus footer cu cifra FSC. Ton analitic, fără dramatizare.
 */

function fmtMc(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M m³`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}k m³`;
  return `${v.toFixed(0)} m³`;
}

export function CommertChart() {
  const [exp, setExp] = useState<ExportTara[]>([]);
  const [imp, setImp] = useState<ImportTara[]>([]);

  useEffect(() => {
    getExportTara().then(setExp);
    getImportTara().then(setImp);
  }, []);

  if (exp.length === 0 || imp.length === 0) return null;

  const sumExp = exp.reduce((s, e) => s + e.volum_mc, 0);
  const sumImp = imp.reduce((s, i) => s + i.volum_mc, 0);

  const topExp = [...exp]
    .sort((a, b) => b.volum_mc - a.volum_mc)
    .slice(0, 6)
    .map((e) => ({ tara: e.tara, vol: e.volum_mc, pct: (100 * e.volum_mc) / sumExp }));
  const topImp = [...imp]
    .sort((a, b) => b.volum_mc - a.volum_mc)
    .slice(0, 6)
    .map((i) => ({
      tara: i.tara_origine,
      vol: i.volum_mc,
      pct: (100 * i.volum_mc) / sumImp,
    }));

  const maxExpPct = Math.max(...topExp.map((t) => t.pct));
  const maxImpPct = Math.max(...topImp.map((t) => t.pct));

  return (
    <div className="w-full h-full px-7 py-8 flex flex-col">
      <header className="mb-5">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-1">
          Actul 5 · comerț internațional
        </div>
        <h3 className="font-serif text-xl tracking-tight text-foreground mb-1">
          Lemnul peste granițe, 2024
        </h3>
        <p className="font-sans text-xs text-muted">
          Top 6 destinații (export) și țări de expediție (import), raportate la
          totalul respectiv.
        </p>
      </header>

      {/* EXPORT */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between mb-2">
          <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-subtle">
            Export · destinații
          </p>
          <p className="font-sans text-[10px] text-subtle tabular-nums">
            total: {fmtMc(sumExp)}
          </p>
        </div>
        <CountryBars rows={topExp} maxPct={maxExpPct} />
      </div>

      {/* IMPORT */}
      <div className="border-t border-rule pt-5">
        <div className="flex items-baseline justify-between mb-2">
          <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-subtle">
            Import · țară de expediție
          </p>
          <p className="font-sans text-[10px] text-subtle tabular-nums">
            total: {fmtMc(sumImp)}
          </p>
        </div>
        <CountryBars rows={topImp} maxPct={maxImpPct} />
      </div>

      {/* Footer — certificare + concentrare */}
      <div className="mt-auto pt-5 border-t border-rule">
        <div className="grid grid-cols-2 gap-4 font-sans text-[11px]">
          <div>
            <div className="text-subtle uppercase tracking-[0.18em] text-[9px] mb-1">
              Certificare FSC
            </div>
            <div className="text-foreground">
              <span className="text-accent font-medium tabular-nums">32,5%</span>{" "}
              <span className="text-muted">din lemn rotund certificat</span>
            </div>
          </div>
          <div>
            <div className="text-subtle uppercase tracking-[0.18em] text-[9px] mb-1">
              Concentrare industrie
            </div>
            <div className="text-foreground">
              <span className="text-accent font-medium tabular-nums">50%</span>{" "}
              <span className="text-muted">din produs finit la 2 firme</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CountryBars({
  rows,
  maxPct,
}: {
  rows: Array<{ tara: string; vol: number; pct: number }>;
  maxPct: number;
}) {
  return (
    <div className="space-y-1.5">
      {rows.map((r) => {
        const widthPct = (100 * r.pct) / maxPct;
        return (
          <div key={r.tara} className="flex items-center gap-3 text-xs font-sans">
            <span className="w-28 text-foreground truncate">{r.tara}</span>
            <div className="flex-1 h-1.5 bg-rule rounded-sm overflow-hidden">
              <div
                className="h-full transition-all duration-700"
                style={{
                  width: `${widthPct}%`,
                  background: "var(--accent)",
                  opacity: 0.7,
                }}
              />
            </div>
            <span className="text-muted tabular-nums w-16 text-right">
              {fmtMc(r.vol)}
            </span>
            <span className="text-subtle tabular-nums w-10 text-right">
              {r.pct.toFixed(0)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
