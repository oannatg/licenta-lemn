"use client";

/**
 * Hartă choropleth „povestită" pentru sneak-peek-ul geografic din Overview.
 * Refolosește proiecția d3-geo + paleta din `ChoroplethMap`/`colors`, dar:
 *  - colorează regiunile PROGRESIV, în ordinea dată de `order`, prin handle-ul
 *    imperativ `setRevealed(count)` — fill-ul se scrie DIRECT pe elementele
 *    <path> (fără re-render React per pas; vezi §H2 din docs/24); tranziția
 *    CSS scurtă pe `fill` păstrează efectul de „aprindere";
 *  - React randează doar scheletul static (path-uri cu fill-ul de bază), o
 *    singură dată per dimensiune.
 * Static (sneak-peek): fără hover, fără filtre, fără etichete. Filtrele rămân pe
 * pagina dedicată.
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
} from "@/lib/geo/colors";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feat = any;

// Țări cu teritorii de peste mări (Franța→Guyana, Olanda) — păstrăm doar Europa.
const TRIM_OVERSEAS = new Set([250, 528]);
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

export interface StoryMapHandle {
  /** Colorează primele `count` chei din `order`; înapoi → revin la necolorat. */
  setRevealed(count: number): void;
}

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  topo: any;
  objectName: string;
  projection: "ro" | "world";
  keyOf: (f: Feat) => string | number | null;
  values: Map<string | number, number>;
  max: number;
  focusKey?: string | number | null;
  /** cheile în ordinea colorării (volum mare → mic) — vezi GeoMapData.order. */
  order: (string | number)[];
  reducedMotion?: boolean;
}

export const StoryMap = React.forwardRef<StoryMapHandle, Props>(function StoryMap(
  { topo, objectName, projection, keyOf, values, max, focusKey, order, reducedMotion },
  ref,
) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });

  // Măsurare robustă (sincron + RO + rAF) — ca să nu rămână 0×0 (vezi StorySankey).
  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setSize((p) => (p.w === r.width && p.h === r.height ? p : { w: r.width, h: r.height }));
        return true;
      }
      return false;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    let raf = 0;
    const retry = () => {
      if (!measure()) raf = requestAnimationFrame(retry);
    };
    raf = requestAnimationFrame(retry);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const { w, h } = size;

  const features = React.useMemo<Feat[]>(() => {
    const fc = feature(topo, topo.objects[objectName]) as unknown as { features: Feat[] };
    if (projection !== "world") return fc.features;
    return fc.features.map((f) =>
      TRIM_OVERSEAS.has(Number(f.id)) ? { ...f, geometry: trimEuropean(f.geometry) } : f,
    );
  }, [topo, objectName, projection]);

  const path = React.useMemo(() => {
    if (!w || !h) return null;
    const proj =
      projection === "world"
        ? geoNaturalEarth1().fitSize([w, h], { type: "Sphere" })
        : geoMercator().fitSize([w, h], { type: "FeatureCollection", features });
    return geoPath(proj);
  }, [w, h, projection, features]);

  // scurtă (nu 550ms): pașii vin la ~45ms, tranzițiile lungi se suprapun masiv
  // și țin repaint-ul SVG-ului activ continuu (vezi §H2 din docs/24).
  const fillTransition = reducedMotion ? undefined : "fill 180ms ease";

  // path-urile (d3, scump) — memorate o dată per dimensiune; NU depind de reveal.
  const pathStrings = React.useMemo(() => {
    if (!path) return null;
    return features.map((f) => ({ k: keyOf(f), d: path(f) }));
  }, [path, features, keyOf]);

  // ---- colorarea progresivă, IMPERATIV (în afara React) ----
  const els = React.useRef(new Map<string | number, SVGPathElement>());
  const appliedRef = React.useRef(0); // câte chei din `order` sunt colorate acum

  const applyRange = React.useCallback(
    (from: number, to: number) => {
      if (to > from) {
        for (let i = from; i < to; i++) {
          const k = order[i];
          if (focusKey != null && k === focusKey) continue; // focus rămâne FOCUS_FILL
          const v = values.get(k) ?? 0;
          if (v <= 0) continue; // fără valoare → rămâne necolorat
          const el = els.current.get(k);
          if (el) el.style.fill = greenFill(intensity(v, max));
        }
      } else {
        for (let i = from - 1; i >= to; i--) {
          const el = els.current.get(order[i]);
          if (el) el.style.fill = ""; // înapoi la fill-ul de bază (atributul)
        }
      }
    },
    [order, focusKey, values, max],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      setRevealed(count: number) {
        const next = Math.max(0, Math.min(count, order.length));
        if (next === appliedRef.current) return;
        applyRange(appliedRef.current, next);
        appliedRef.current = next;
      },
    }),
    [applyRange, order.length],
  );

  // după un (re)render care reconstruiește path-urile (montare târzie a topo-ului,
  // resize), re-aplicăm fill-urile deja dezvăluite (idempotent).
  React.useLayoutEffect(() => {
    applyRange(0, appliedRef.current);
  }, [pathStrings, applyRange]);

  // scheletul static: doar fill-ul de BAZĂ (necolorat / focus) — nu se atinge la reveal.
  const regionPaths = React.useMemo(() => {
    if (!pathStrings) return null;
    return pathStrings.map((ps, i) => {
      if (!ps.d) return null;
      const k = ps.k;
      const fill = focusKey != null && k === focusKey ? FOCUS_FILL : LAND_FILL;
      return (
        <path
          key={i}
          ref={(el) => {
            if (k == null) return;
            if (el) els.current.set(k, el);
            else els.current.delete(k);
          }}
          d={ps.d}
          fill={fill}
          stroke={BORDER_STROKE}
          strokeWidth={0.5}
          strokeLinejoin="round"
          style={fillTransition ? { transition: fillTransition } : undefined}
        />
      );
    });
  }, [pathStrings, focusKey, fillTransition]);

  return (
    <div ref={wrapRef} className="h-full w-full">
      {path && w > 0 ? (
        <svg
          width={w}
          height={h}
          role="img"
          aria-label="Hartă a fluxului de lemn al României (m³, 2024)"
          className="block select-none"
        >
          {projection === "world" && (
            <path d={path({ type: "Sphere" }) ?? undefined} fill={OCEAN_FILL} />
          )}
          {regionPaths}
        </svg>
      ) : (
        <div className="h-full w-full" />
      )}
    </div>
  );
});
