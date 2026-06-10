"use client";

/**
 * Secțiunea „Flux geografic": două hărți choropleth ca taburi —
 *  - Intern: județ→județ (vânzări PF/PJ, transferuri), județ-focus selectabil.
 *  - Extern: țară↔România (import/export UE/non-UE).
 * Replică filtrele BLR (Lună, Specie, Sortiment, Zonă, Flux) dar separă cele
 * două vederi pe care BLR le comută brusc. Vezi docs/21.
 */
import * as React from "react";
import { MultiSelect, type MsOption } from "@/components/sankey/MultiSelect";
import { ChoroplethMap } from "@/components/geo/ChoroplethMap";
import {
  FLUX_INTERN,
  FLUX_EXTERN,
  internValues,
  externValues,
  type InternFlux,
  type ExternFlux,
} from "@/lib/geo/facts";
import { ROMANIA_ISO } from "@/lib/geo/countries";
import { greenFill } from "@/lib/geo/colors";
import type { GeoBase, GeoFacts, GeoFilterSel } from "@/lib/geo/types";

const fmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);

const LUNI_OPT: MsOption[] = [
  "Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie",
  "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie",
].map((label, i) => ({ value: i + 1, label }));
const LUNI_ALL = new Set(LUNI_OPT.map((o) => o.value));

type Tab = "intern" | "extern";

/** județul cu cea mai mare activitate domestică (in+out) — focus implicit. */
function topCounty(base: GeoBase): number {
  const tot = new Map<number, number>();
  for (const [, em, dest, v] of base.intern) {
    tot.set(em, (tot.get(em) ?? 0) + v);
    tot.set(dest, (tot.get(dest) ?? 0) + v);
  }
  let best = 0;
  let bestV = -1;
  for (const [i, v] of tot) {
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  }
  return best;
}

/** dropdown nativ grupat Intrări/Ieșiri pentru filtrul „Flux". */
function FluxSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ key: string; label: string; group: "in" | "out" }>;
}) {
  const inOpts = options.filter((o) => o.group === "in");
  const outOpts = options.filter((o) => o.group === "out");
  return (
    <label className="inline-flex items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Flux:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground outline-none focus:border-primary"
      >
        <optgroup label="Intrări">
          {inOpts.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </optgroup>
        <optgroup label="Ieșiri">
          {outOpts.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}

export function FluxGeografic({ base }: { base: GeoBase }) {
  const { dicts } = base;
  const [tab, setTab] = React.useState<Tab>("intern");
  const [internFluxKey, setInternFluxKey] = React.useState("in_total");
  const [externFluxKey, setExternFluxKey] = React.useState("in_total");
  const [focusIdx, setFocusIdx] = React.useState(() => topCounty(base));
  const [selLuni, setSelLuni] = React.useState<Set<number>>(() => new Set(LUNI_ALL));
  const [selSpecii, setSelSpecii] = React.useState<Set<number>>(
    () => new Set(dicts.specii.map((_, i) => i)),
  );
  const [selSort, setSelSort] = React.useState<Set<number>>(
    () => new Set(dicts.sortimente.map((_, i) => i)),
  );

  // lazy-load: facts (filtrare) + geometrii
  const [facts, setFacts] = React.useState<GeoFacts | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [roTopo, setRoTopo] = React.useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [worldTopo, setWorldTopo] = React.useState<any>(null);

  React.useEffect(() => {
    let alive = true;
    Promise.all([import("@/data/ro-counties.topo.json"), import("@/data/geo_facts.json")]).then(
      ([ro, f]) => {
        if (!alive) return;
        setRoTopo(ro.default ?? ro);
        setFacts((f.default ?? f) as unknown as GeoFacts);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  React.useEffect(() => {
    if (tab !== "extern" || worldTopo) return;
    let alive = true;
    import("@/data/world.topo.json").then((w) => {
      if (alive) setWorldTopo(w.default ?? w);
    });
    return () => {
      alive = false;
    };
  }, [tab, worldTopo]);

  const sel: GeoFilterSel = React.useMemo(
    () => ({ luni: selLuni, specii: selSpecii, sortimente: selSort }),
    [selLuni, selSpecii, selSort],
  );
  const filterActive =
    selLuni.size < 12 || selSpecii.size < dicts.specii.length || selSort.size < dicts.sortimente.length;

  const specOpts = React.useMemo<MsOption[]>(
    () => dicts.specii.map((s, i) => ({ value: i, label: s })),
    [dicts.specii],
  );
  const sortOpts = React.useMemo<MsOption[]>(
    () => dicts.sortimente.map((s, i) => ({ value: i, label: s })),
    [dicts.sortimente],
  );
  const judetOpts = React.useMemo(
    () => dicts.judete.map((j, i) => ({ i, nume: j.nume })),
    [dicts.judete],
  );

  const resetFilters = React.useCallback(() => {
    setSelLuni(new Set(LUNI_ALL));
    setSelSpecii(new Set(dicts.specii.map((_, i) => i)));
    setSelSort(new Set(dicts.sortimente.map((_, i) => i)));
  }, [dicts]);

  // nume țară (RO) după iso, pt. tooltip pe harta lumii
  const isoName = React.useMemo(() => {
    const m = new Map<number, string>();
    for (const t of dicts.tari) if (t.iso != null) m.set(t.iso, t.nume);
    m.set(ROMANIA_ISO, "România");
    return m;
  }, [dicts.tari]);

  // ---- INTERN ----
  const internFlux = FLUX_INTERN.find((f) => f.key === internFluxKey) as InternFlux;
  const internRes = React.useMemo(
    () => internValues(base, facts, sel, focusIdx, internFlux),
    [base, facts, sel, focusIdx, internFlux],
  );
  const internValuesByCod = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const [idx, v] of internRes.byCounty) m.set(dicts.judete[idx].cod, v);
    return m;
  }, [internRes, dicts.judete]);
  const focusCod = dicts.judete[focusIdx]?.cod;

  // ---- EXTERN ----
  const externFlux = FLUX_EXTERN.find((f) => f.key === externFluxKey) as ExternFlux;
  const externRes = React.useMemo(
    () => externValues(base, facts, sel, externFlux, dicts.tari),
    [base, facts, sel, externFlux, dicts.tari],
  );

  // etichete contextuale pt. legendă/boxe
  const dirIn = (tab === "intern" ? internFlux.dir : externFlux.dir) === "in";
  const greenLabel = dirIn ? "Sursă" : "Destinație";
  const brownLabel = tab === "extern"
    ? dirIn ? "România (destinație)" : "România (sursă)"
    : dirIn ? "Județul selectat (destinație)" : "Județul selectat (sursă)";
  const boxLabels = dirIn ? { ue: "Achiziții UE", non: "Importuri" } : { ue: "Vânzări în UE", non: "Exporturi" };

  return (
    <div className="w-full">
      {/* TABURI */}
      <div className="mb-3 inline-flex overflow-hidden rounded-md border border-border text-xs">
        {(["intern", "extern"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={
              "px-3 py-1 font-medium transition-colors " +
              (tab === t ? "bg-primary text-primary-foreground" : "hover:bg-muted")
            }
          >
            {t === "intern" ? "Flux intern" : "Flux extern"}
          </button>
        ))}
      </div>

      {/* TOOLBAR */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {tab === "intern" && (
          <label className="inline-flex items-center gap-1.5">
            <span className="text-muted-foreground">Județ:</span>
            <select
              value={focusIdx}
              onChange={(e) => setFocusIdx(Number(e.target.value))}
              className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground outline-none focus:border-primary"
            >
              {judetOpts.map((o) => (
                <option key={o.i} value={o.i}>{o.nume}</option>
              ))}
            </select>
          </label>
        )}
        <FluxSelect
          value={tab === "intern" ? internFluxKey : externFluxKey}
          onChange={tab === "intern" ? setInternFluxKey : setExternFluxKey}
          options={tab === "intern" ? FLUX_INTERN : FLUX_EXTERN}
        />
        <MultiSelect label="Lună" options={LUNI_OPT} selected={selLuni} onChange={setSelLuni} />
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
        {filterActive && !facts && (
          <span className="text-muted-foreground">se încarcă datele de filtrare…</span>
        )}
        <span className="grow" />
        <span className="font-medium text-foreground">
          Total: {fmt(tab === "intern" ? internRes.total : externRes.total)} m³
        </span>
      </div>

      {/* HARTĂ + LATERAL */}
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          {tab === "intern" ? (
            roTopo ? (
              <ChoroplethMap
                topo={roTopo}
                objectName="ROU_adm1"
                projection="ro"
                keyOf={(f) => f.properties?.cod ?? null}
                nameOf={(f) => f.properties?.nume ?? "—"}
                values={internValuesByCod}
                max={internRes.maxOther}
                focusKey={focusCod}
                height={460}
                showLabels
              />
            ) : (
              <div className="flex h-[460px] items-center justify-center text-sm text-muted-foreground">
                Se încarcă harta…
              </div>
            )
          ) : worldTopo ? (
            <ChoroplethMap
              topo={worldTopo}
              objectName="countries"
              projection="world"
              keyOf={(f) => (f.id != null ? Number(f.id) : null)}
              nameOf={(f) => isoName.get(Number(f.id)) ?? f.properties?.name ?? "—"}
              values={externRes.byIso}
              max={externRes.maxIso}
              focusKey={ROMANIA_ISO}
              height={460}
            />
          ) : (
            <div className="flex h-[460px] items-center justify-center text-sm text-muted-foreground">
              Se încarcă harta lumii…
            </div>
          )}
        </div>

        {/* LATERAL: legendă + boxe */}
        <aside className="flex shrink-0 flex-col gap-3 text-xs lg:w-52">
          <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2">
              <span className="inline-block size-3 rounded-sm" style={{ background: greenFill(0.75) }} />
              <span className="text-foreground">{greenLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block size-3 rounded-sm" style={{ background: "oklch(0.52 0.09 65)" }} />
              <span className="text-foreground">{brownLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              <span className="text-muted-foreground">mic</span>
              <span className="h-2 flex-1 rounded-sm"
                style={{ background: `linear-gradient(90deg, ${greenFill(0.08)}, ${greenFill(1)})` }} />
              <span className="text-muted-foreground">mare</span>
            </div>
          </div>

          {/* boxe UE / non-UE (intern, ca la BLR) */}
          {tab === "intern" && internFlux.foreign !== "none" && (
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="text-muted-foreground">{boxLabels.ue}</div>
                <div className="mt-0.5 font-semibold text-foreground">{fmt(internRes.boxUE)} m³</div>
              </div>
              <div className="rounded-lg border border-border bg-card p-3">
                <div className="text-muted-foreground">{boxLabels.non}</div>
                <div className="mt-0.5 font-semibold text-foreground">{fmt(internRes.boxNon)} m³</div>
              </div>
            </div>
          )}

          {/* hint pt. categorii externe pe tabul intern */}
          {tab === "intern" && internFlux.domestic.length === 0 && (
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-muted-foreground">
              Categoriile externe nu colorează harta internă — vezi valoarea în boxe sau tabul{" "}
              <button onClick={() => setTab("extern")} className="font-medium text-primary hover:underline">
                Flux extern
              </button>{" "}
              pentru detaliul pe țări.
            </p>
          )}

          {/* țări nemapate (extern) */}
          {tab === "extern" && externRes.unmapped > 0 && (
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-muted-foreground">
              {externRes.unmappedCount} {externRes.unmappedCount === 1 ? "țară" : "țări"} fără geometrie:{" "}
              {fmt(externRes.unmapped)} m³ nedesenat.
            </p>
          )}
        </aside>
      </div>

      {/* SUBSOL */}
      <div className="mt-3 space-y-2 text-xs text-muted-foreground">
        {tab === "intern" ? (
          <p>
            Județul selectat e <strong className="text-foreground">{dicts.judete[focusIdx]?.nume}</strong> (maro).
            Celelalte județe sunt colorate după volumul de flux cu el (intensitate = m³). Doar fluxul
            <strong> inter-județean</strong> e afișat — ce rămâne în județ nu se colorează.
          </p>
        ) : (
          <p>
            România (maro) e referința. Țările sunt colorate după volumul de{" "}
            {dirIn ? "import către" : "export din"} România (intensitate = m³). Valori în m³, 2024.
          </p>
        )}
      </div>
    </div>
  );
}
