"use client";

/**
 * Choropleth SVG hand-rolled cu d3-geo (doar proiecția + path, ca d3-sankey la
 * Sankey). Refolosit pentru harta României (județe) și harta lumii (țări).
 * Contur soft uniform (regiunea de sub cursor se redesenează DEASUPRA ca să nu
 * fie supra-pictată de vecini). Vezi docs/21 §E.
 */
import * as React from "react";
import { geoMercator, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import {
  greenFill,
  intensity,
  FOCUS_FILL,
  LAND_FILL,
  OCEAN_FILL,
  BORDER_STROKE,
  HOVER_STROKE,
} from "@/lib/geo/colors";

const fmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feat = any;

// Țări cu teritorii de peste mări care apar derutant pe alt continent (ex.
// Franța → Guyana Franceză în America de Sud). Păstrăm doar poligoanele europene
// (longitudine -20..40). Aplicat doar acestor id-uri ca să nu atingem state
// legitim trans-continentale (SUA, Rusia). Vezi docs/21 §H.
const TRIM_OVERSEAS = new Set([250 /* Franța */, 528 /* Olanda */]);
function trimEuropean(geom: Feat): Feat {
  if (geom?.type !== "MultiPolygon") return geom;
  const polys = geom.coordinates.filter((poly: number[][][]) => {
    const ring = poly[0];
    const maxLon = Math.max(...ring.map((p) => p[0]));
    const minLon = Math.min(...ring.map((p) => p[0]));
    return maxLon <= 40 && minLon >= -20;
  });
  return { ...geom, coordinates: polys };
}

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  topo: any;
  objectName: string;
  projection: "ro" | "world";
  keyOf: (f: Feat) => string | number | null;
  nameOf: (f: Feat) => string;
  values: Map<string | number, number>;
  max: number;
  focusKey?: string | number | null;
  height?: number;
  showLabels?: boolean;
  /** click pe o regiune → devine focus (ex. județul selectat pe harta internă). */
  onPick?: (key: string | number) => void;
}

export function ChoroplethMap({
  topo,
  objectName,
  projection,
  keyOf,
  nameOf,
  values,
  max,
  focusKey,
  height = 460,
  showLabels = false,
  onPick,
}: Props) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  const [hovered, setHovered] = React.useState<string | number | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setWidth(e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const features = React.useMemo<Feat[]>(() => {
    const fc = feature(topo, topo.objects[objectName]) as unknown as { features: Feat[] };
    if (projection !== "world") return fc.features;
    return fc.features.map((f) =>
      TRIM_OVERSEAS.has(Number(f.id)) ? { ...f, geometry: trimEuropean(f.geometry) } : f,
    );
  }, [topo, objectName, projection]);

  const path = React.useMemo(() => {
    if (!width) return null;
    const proj =
      projection === "world"
        ? geoNaturalEarth1().fitSize([width, height], { type: "Sphere" })
        : geoMercator().fitSize([width, height], { type: "FeatureCollection", features });
    return geoPath(proj);
  }, [width, height, projection, features]);

  const fillFor = (f: Feat): string => {
    const k = keyOf(f);
    if (focusKey != null && k === focusKey) return FOCUS_FILL;
    const v = k != null ? values.get(k) ?? 0 : 0;
    return v > 0 ? greenFill(intensity(v, max)) : LAND_FILL;
  };

  const hoveredFeat = hovered != null ? features.find((f) => keyOf(f) === hovered) : null;

  return (
    <div ref={ref} className="w-full">
      {path && width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label="Hartă choropleth a fluxului de lemn (m³)"
          className="block select-none"
        >
          {projection === "world" && (
            <path d={path({ type: "Sphere" }) ?? undefined} fill={OCEAN_FILL} />
          )}

          {/* regiuni */}
          <g>
            {features.map((f, i) => {
              const d = path(f);
              if (!d) return null;
              const k = keyOf(f);
              return (
                <path
                  key={i}
                  d={d}
                  fill={fillFor(f)}
                  stroke={BORDER_STROKE}
                  strokeWidth={0.5}
                  strokeLinejoin="round"
                  style={onPick && k != null ? { cursor: "pointer" } : undefined}
                  onMouseEnter={() => setHovered(k)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={onPick && k != null ? () => onPick(k) : undefined}
                >
                  <title>
                    {nameOf(f)}
                    {focusKey != null && keyOf(f) === focusKey ? " (selectat)" : ""}:{" "}
                    {fmt((keyOf(f) != null && values.get(keyOf(f)!)) || 0)} m³
                  </title>
                </path>
              );
            })}
          </g>

          {/* regiunea de sub cursor, redesenată DEASUPRA → contur uniform, soft */}
          {hoveredFeat &&
            (() => {
              const d = path(hoveredFeat);
              return d ? (
                <path
                  d={d}
                  fill="none"
                  stroke={HOVER_STROKE}
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                  style={{ pointerEvents: "none" }}
                />
              ) : null;
            })()}

          {showLabels && (
            <g style={{ pointerEvents: "none" }}>
              {features.map((f, i) => {
                const k = keyOf(f);
                const v = k != null ? values.get(k) ?? 0 : 0;
                const isFocus = focusKey != null && k === focusKey;
                if (v <= 0 && !isFocus) return null;
                const c = path!.centroid(f);
                if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) return null;
                return (
                  <text
                    key={i}
                    x={c[0]}
                    y={c[1]}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={isFocus ? 9.5 : 9}
                    fontWeight={isFocus ? 700 : 500}
                    fill={isFocus ? "var(--primary-foreground)" : "var(--foreground)"}
                    style={{
                      paintOrder: "stroke",
                      stroke: isFocus ? "transparent" : "var(--background)",
                      strokeWidth: isFocus ? 0 : 2.5,
                      strokeLinejoin: "round",
                    }}
                  >
                    {isFocus && v <= 0 ? nameOf(f) : fmt(v)}
                  </text>
                );
              })}
            </g>
          )}
        </svg>
      ) : (
        <div
          style={{ height }}
          className="flex items-center justify-center text-sm text-muted-foreground"
        >
          Se încarcă harta…
        </div>
      )}
    </div>
  );
}
