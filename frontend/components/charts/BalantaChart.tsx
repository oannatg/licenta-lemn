"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { EtapaBalanta } from "@/lib/data/types";

/**
 * Grafic balanță națională — Actul 1.
 *
 * Selecție narativă a etapelor (nu toate 17 din view):
 * evităm `certificat_lr` și agregările duplicate, ca să nu confundăm
 * cititorul în primul grafic. Totalurile largi rămân pentru un grafic
 * de detaliu, opțional.
 *
 * Filosofie viz: bare orizontale (ordine = flow), % din autorizat = scală
 * comună, autorizat highlighted în accent.
 */

const NARRATIVE_STAGES: Array<{ key: string; label: string }> = [
  { key: "autorizat", label: "Autorizat" },
  { key: "expediat_apv_pf_pj_direct", label: "Expediat APV → PF-PJ" },
  { key: "expediat_apv_depozit", label: "Expediat APV → depozit" },
  { key: "transformat_depozit", label: "Transformat depozit" },
  { key: "produs_finit_inventar", label: "Produs finit" },
  { key: "comercializat_apv_pf_pj", label: "Comercializat → PF-PJ" },
  { key: "comercializat_depozit_blr", label: "Comercializat din depozit" },
  { key: "export_total", label: "Export" },
];

type Row = {
  etapa: string;
  etapa_key: string;
  volum_mc: number;
  pct: number;
};

function formatMilioane(volum_mc: number): string {
  if (volum_mc >= 1_000_000) {
    return `${(volum_mc / 1_000_000).toFixed(1)} mil. m³`;
  }
  if (volum_mc >= 1_000) {
    return `${(volum_mc / 1_000).toFixed(0)}k m³`;
  }
  return `${volum_mc.toFixed(0)} m³`;
}

export function BalantaChart({ data }: { data: EtapaBalanta[] }) {
  const autorizat = data.find((d) => d.etapa === "autorizat")?.volum_mc ?? 0;

  const rows: Row[] = NARRATIVE_STAGES.map(({ key, label }) => {
    const row = data.find((d) => d.etapa === key);
    return {
      etapa: label,
      etapa_key: key,
      volum_mc: row?.volum_mc ?? 0,
      pct: autorizat > 0 ? (100 * (row?.volum_mc ?? 0)) / autorizat : 0,
    };
  });

  // Max pct pentru domain (transformat_depozit > 100%) → vrem să fie vizibil
  const maxPct = Math.max(100, ...rows.map((r) => r.pct));

  return (
    <div className="w-full h-full px-6 py-8 flex flex-col">
      <header className="mb-6">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-1">
          Actul 1 · balanță națională 2024
        </div>
        <h3 className="font-serif text-xl tracking-tight text-foreground mb-1">
          Cât din volumul autorizat ajunge la fiecare etapă
        </h3>
        <p className="font-sans text-xs text-muted">
          Procent raportat la {formatMilioane(autorizat)} autorizat în 2024.
        </p>
      </header>

      <div className="flex-1 min-h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 4, right: 80, left: 8, bottom: 4 }}
          >
            <XAxis type="number" hide domain={[0, maxPct]} />
            <YAxis
              type="category"
              dataKey="etapa"
              axisLine={false}
              tickLine={false}
              width={170}
              tick={{
                fill: "var(--muted)",
                fontFamily: "var(--font-inter)",
                fontSize: 11,
              }}
            />
            <Bar
              dataKey="pct"
              radius={[0, 3, 3, 0]}
              animationDuration={650}
              isAnimationActive
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              label={({ x, y, width, height, value, index }: any) => {
                const row = rows[index];
                return (
                  <text
                    x={(x ?? 0) + (width ?? 0) + 8}
                    y={(y ?? 0) + (height ?? 0) / 2}
                    dy={4}
                    fontSize={11}
                    fontFamily="var(--font-inter)"
                    fill={row.etapa_key === "autorizat" ? "var(--accent)" : "var(--muted)"}
                  >
                    {value.toFixed(1)}%
                  </text>
                );
              }}
            >
              {rows.map((r, i) => (
                <Cell
                  key={i}
                  fill={r.etapa_key === "autorizat" ? "var(--accent)" : "var(--muted)"}
                  opacity={r.etapa_key === "autorizat" ? 1 : 0.85}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <footer className="mt-4 font-sans text-[10px] text-subtle leading-relaxed">
        Notă: <span className="italic">„Transformat depozit"</span> depășește 100% pentru că același lemn e contabilizat la fiecare operațiune (sortare, debitare, tocare). Vezi Actul 3.
      </footer>
    </div>
  );
}
