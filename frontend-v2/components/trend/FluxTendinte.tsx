"use client";

/**
 * Secțiunea „Tendințe": evoluția lunară 2024 a unui flux ales, cu filtrele BLR
 * (Specie, Zonă, Sortiment, Flux). O singură serie (avem doar 2024). Vezi docs/22.
 */
import * as React from "react";
import { MultiSelect, type MsOption } from "@/components/sankey/MultiSelect";
import { LineChart } from "@/components/trend/LineChart";
import {
  FLUX_TREND,
  TREND_GROUPS,
  trendSeries,
  trendFilterActive,
  type TrendFlux,
} from "@/lib/trend/facts";
import type { TrendBase, TrendFactsData, TrendFilterSel } from "@/lib/trend/types";

const fmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);

export function FluxTendinte({ base }: { base: TrendBase }) {
  const { dicts } = base;
  const [fluxKey, setFluxKey] = React.useState("stoc_depozit");
  const [judet, setJudet] = React.useState<number | null>(null);
  const [selSpecii, setSelSpecii] = React.useState<Set<number>>(
    () => new Set(dicts.specii.map((_, i) => i)),
  );
  const [selSort, setSelSort] = React.useState<Set<number>>(
    () => new Set(dicts.sortimente.map((_, i) => i)),
  );

  // lazy: fluxuri+transformări (mount) + stocuri (la nevoie)
  const [facts, setFacts] = React.useState<TrendFactsData | null>(null);
  const [stoc, setStoc] = React.useState<TrendFactsData | null>(null);

  React.useEffect(() => {
    let alive = true;
    import("@/data/trend_facts.json").then((m) => {
      if (alive) setFacts((m.default ?? m) as unknown as TrendFactsData);
    });
    return () => {
      alive = false;
    };
  }, []);

  const flux = FLUX_TREND.find((f) => f.key === fluxKey) as TrendFlux;

  React.useEffect(() => {
    if (!flux.stoc || stoc) return;
    let alive = true;
    import("@/data/trend_stoc.json").then((m) => {
      if (alive) setStoc((m.default ?? m) as unknown as TrendFactsData);
    });
    return () => {
      alive = false;
    };
  }, [flux.stoc, stoc]);

  const sel: TrendFilterSel = React.useMemo(
    () => ({ specii: selSpecii, sortimente: selSort, judet }),
    [selSpecii, selSort, judet],
  );
  const activeFacts = flux.stoc ? stoc : facts;
  const series = React.useMemo(
    () => trendSeries(base, activeFacts, sel, flux),
    [base, activeFacts, sel, flux],
  );

  const specOpts = React.useMemo<MsOption[]>(
    () => dicts.specii.map((s, i) => ({ value: i, label: s })),
    [dicts.specii],
  );
  const sortOpts = React.useMemo<MsOption[]>(
    () => dicts.sortimente.map((s, i) => ({ value: i, label: s })),
    [dicts.sortimente],
  );

  const filterActive = trendFilterActive(base, sel);
  const factsLoading = filterActive && !activeFacts;
  const resetFilters = React.useCallback(() => {
    setJudet(null);
    setSelSpecii(new Set(dicts.specii.map((_, i) => i)));
    setSelSort(new Set(dicts.sortimente.map((_, i) => i)));
  }, [dicts]);

  const total = series.reduce((a, b) => a + b, 0);
  const isStoc = flux.group === "Stocuri";

  return (
    <div className="w-full">
      {/* TOOLBAR */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <label className="inline-flex items-center gap-1.5">
          <span className="text-muted-foreground">Flux:</span>
          <select
            value={fluxKey}
            onChange={(e) => setFluxKey(e.target.value)}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground outline-none focus:border-primary"
          >
            {TREND_GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {FLUX_TREND.filter((f) => f.group === g).map((f) => (
                  <option key={f.key} value={f.key}>{f.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="inline-flex items-center gap-1.5">
          <span className="text-muted-foreground">Zonă:</span>
          <select
            value={judet ?? ""}
            onChange={(e) => setJudet(e.target.value === "" ? null : Number(e.target.value))}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground outline-none focus:border-primary"
          >
            <option value="">România</option>
            {dicts.judete.map((j, i) => (
              <option key={j.cod} value={i}>{j.nume}</option>
            ))}
          </select>
        </label>
        <MultiSelect label="Specie" options={specOpts} selected={selSpecii} onChange={setSelSpecii} search />
        <MultiSelect label="Sortiment" options={sortOpts} selected={selSort} onChange={setSelSort} search />
        {filterActive && (
          <button
            onClick={resetFilters}
            className="rounded-md border border-primary/60 bg-primary/10 px-2 py-1 font-medium text-foreground transition-colors hover:bg-primary/20"
          >
            Resetează filtre
          </button>
        )}
        {factsLoading && <span className="text-muted-foreground">se încarcă datele de filtrare…</span>}
        <span className="grow" />
        <span className="text-muted-foreground">
          {isStoc ? "medie" : "total"} 2024:{" "}
          <strong className="text-foreground">
            {fmt(isStoc ? total / series.filter((v) => v !== 0).length || 0 : total)} m³
          </strong>
        </span>
      </div>

      {/* TITLU + GRAFIC */}
      <h2 className="mb-1 text-lg font-semibold tracking-tight">
        Evoluție {flux.label.toLowerCase()}
        {judet !== null ? ` · ${dicts.judete[judet].nume}` : ""}
      </h2>
      <LineChart data={series} height={420} />

      {/* SUBSOL */}
      <div className="mt-2 space-y-2 text-xs text-muted-foreground">
        <p>
          {isStoc
            ? "Valori = nivelul de stoc la finalul fiecărei luni (snapshot), nu flux lunar."
            : "Valori = volumul lunar al fluxului selectat. Axa X = lunile lui 2024."}
        </p>
        {flux.key === "stoc_parchete" && (
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-foreground/80">
            ⚠ SUMAL raportează stocul în parchete (APV) doar la finalul anului — apare un singur
            punct, în decembrie.
          </p>
        )}
        {flux.key === "stoc_depozit" && judet === null && (
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-foreground/80">
            ⚠ Noiembrie/decembrie exclud o eroare de sursă (stoc IALOMIȚA = total național
            mis-stampat). Lunile 1-10 coincid exact cu BLR; vezi docs/22.
          </p>
        )}
      </div>
    </div>
  );
}
