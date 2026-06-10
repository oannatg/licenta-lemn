"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection } from "geojson";
import type { AutorizatJudet } from "@/lib/data/types";

// Bundled — TopoJSON pentru 42 județe (cu Mun. București).
// Sursa: github.com/brechtv/looker_map_layers (acceptabil pentru lucrare).
import topo from "@/lib/geo/romania-counties.topo.json";

/**
 * JudetMap — choropleth România pentru Actul 2.
 *
 * Stack: d3-geo (proiecție + path) + topojson-client + SVG direct.
 * NU folosim `react-simple-maps` din cauza peer-deps fragile cu React 19.
 *
 * Filosofie viz: harta vorbește de la sine. Intensitate fill = volum.
 * Hover dezvăluie cifrele exacte (păstrăm valoarea precisă, nu doar culoarea).
 */

// Nume județe: DB folosește UPPERCASE; TopoJSON folosește Mixed Case.
// Normalizăm + tratăm special București.
const SPECIAL_MAP: Record<string, string> = {
  Bucharest: "BUCUREȘTI",
};
function normalizeJudetName(rawName: string): string {
  const mapped = SPECIAL_MAP[rawName] ?? rawName;
  return mapped.toUpperCase();
}

const WIDTH = 480;
const HEIGHT = 340;

type JudetFeatureProps = {
  NAME_1?: string;
  VARNAME_1?: string;
};

export function JudetMap({ data }: { data: AutorizatJudet[] }) {
  const [hovered, setHovered] = useState<string | null>(null);

  // Convertire TopoJSON → GeoJSON features (memo: o singură dată).
  const features = useMemo(() => {
    // Tipuri laxe — topo are forme stricte, dar import-ul JSON e generic.
    const t = topo as unknown as Parameters<typeof feature>[0];
    const objName = "ROU_adm1";
    const fc = feature(t, (topo as { objects: Record<string, unknown> }).objects[objName] as Parameters<typeof feature>[1]) as FeatureCollection;
    return fc.features as Feature[];
  }, []);

  const projection = useMemo(
    () =>
      geoMercator().fitSize([WIDTH, HEIGHT], {
        type: "FeatureCollection",
        features,
      } as FeatureCollection),
    [features],
  );

  const pathGen = useMemo(() => geoPath(projection), [projection]);

  // Map DB judet → volum.
  const dataByJudet = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of data) m.set(d.judet, d.volum_mc);
    return m;
  }, [data]);

  const maxVol = data.length > 0 ? Math.max(...data.map((d) => d.volum_mc)) : 1;

  const hoveredVol = hovered ? dataByJudet.get(hovered) ?? 0 : 0;

  return (
    <div className="w-full h-full px-6 py-8 flex flex-col">
      <header className="mb-4">
        <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-1">
          Actul 2 · geografia lemnului
        </div>
        <h3 className="font-serif text-xl tracking-tight text-foreground mb-1">
          Volum autorizat 2024, per județ
        </h3>
        <p className="font-sans text-xs text-muted">
          Mai intens = volum mai mare. Pasează peste un județ pentru cifra exactă.
        </p>
      </header>

      <div className="flex-1 flex items-center justify-center min-h-[260px]">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto max-w-[480px]"
          role="img"
          aria-label="Harta României, intensitate volum autorizat per județ"
        >
          {features.map((f, idx) => {
            const props = (f.properties ?? {}) as JudetFeatureProps;
            const name = normalizeJudetName(props.NAME_1 ?? "");
            const vol = dataByJudet.get(name) ?? 0;
            const intensity = vol / maxVol;
            const isHovered = hovered === name;
            const d = pathGen(f);
            if (!d) return null;
            return (
              <path
                key={`${name}-${idx}`}
                d={d}
                fill="var(--accent)"
                fillOpacity={vol === 0 ? 0.05 : 0.12 + 0.83 * intensity}
                stroke="var(--background)"
                strokeWidth={isHovered ? 1.5 : 0.5}
                onMouseEnter={() => setHovered(name)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  cursor: "pointer",
                  transition: "fill-opacity 180ms ease, stroke-width 180ms ease",
                }}
              />
            );
          })}
        </svg>
      </div>

      {/* Detail panel jos — păstrează spațiul fix ca să nu se mute layout-ul. */}
      <div className="mt-4 h-14 font-sans text-xs">
        {hovered ? (
          <div className="flex items-baseline justify-between border-t border-rule pt-3">
            <span className="text-foreground font-medium">{hovered}</span>
            <span className="text-muted">
              {hoveredVol.toLocaleString("ro-RO", { maximumFractionDigits: 0 })} m³
              <span className="text-subtle ml-2">
                ({((100 * hoveredVol) / data.reduce((s, d) => s + d.volum_mc, 0)).toFixed(1)}% național)
              </span>
            </span>
          </div>
        ) : (
          <div className="text-subtle italic border-t border-rule pt-3">
            Suceava conduce cu ~12,9% din volumul național. Top 10 județe = 54% din total (peste jumătate).
          </div>
        )}
      </div>
    </div>
  );
}
