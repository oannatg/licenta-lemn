"use client";

/**
 * Versiunea „povestită" a diagramei Sankey din Flux tehnologic.
 *
 * - Layout-ul = EXACT cel din Flux tehnologic cu meta-nodul „Transformare &
 *   sortare" expandat (aceiași parametri d3-sankey ca în FluxSankey.tsx), ca să
 *   arate la fel ca screenshot-ul de referință.
 * - Static vizual: fără „+", fără drag, fără filtre. Singura mișcare e
 *   „întregirea": nodurile apar (fade + ușor de jos în sus), iar legăturile se
 *   desenează (stroke-dashoffset) în ritmul lor, controlat din OverviewStory.
 * - Layout calculat O SINGURĂ DATĂ pe tot graful (toate nodurile + legăturile),
 *   ca pozițiile să fie stabile. Întregirea progresivă se face IMPERATIV, prin
 *   handle-ul `setRevealed(count)` (index în STORY_EVENTS): opacity/transform pe
 *   noduri și stroke-dashoffset pe legături se scriu direct pe DOM, fără
 *   re-render React per pas (vezi §H2 din docs/24).
 */
import * as React from "react";
import { sankey, sankeyJustify } from "d3-sankey";

import { buildGraph, type GraphNode } from "@/lib/sankey/graph";
import { EXPANDED_NODES, linkKey, STORY_EVENTS, type StoryEvent } from "@/lib/overview/story";
import type { FluxSankeyData, NodeKind } from "@/lib/sankey/types";

const fmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);

function nodeColor(kind: NodeKind): string {
  switch (kind) {
    case "intrare":
      return "var(--chart-2)";
    case "transformare":
      return "var(--chart-4)";
    case "utilizare":
      return "var(--chart-1)";
    case "rezidual":
      return "var(--muted-foreground)";
  }
}

type LaidOutNode = GraphNode & { x0: number; x1: number; y0: number; y1: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LaidOutLink = any;

const NODE_PAD = 32;

/**
 * Opacitatea legăturilor (0–1) — 🔧 reglabil de aici.
 * Peste fundalul video, 0.34 (valoarea inițială) era prea transparent. Nu o
 * ducem la 1: la încrucișări (ex. ieșirile din depozit) semi-transparența lasă
 * benzile să se citească una peste alta.
 */
const LINK_OPACITY = 0.62;

export interface StorySankeyHandle {
  /** Întregește primele `count` evenimente din STORY_EVENTS; înapoi → desface. */
  setRevealed(count: number): void;
  /**
   * Golește INSTANT, fără tranziții — pentru „reset la titlu" (scroll rapid sus
   * / click pe logo): altfel tranzițiile CSS ar „destrăma" graficul peste titlu
   * timp de ~1s.
   */
  reset(): void;
}

interface Props {
  data: FluxSankeyData;
  reducedMotion: boolean;
}

export const StorySankey = React.forwardRef<StorySankeyHandle, Props>(function StorySankey(
  { data, reducedMotion }: Props,
  ref,
) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    // Măsurăm direct cu getBoundingClientRect (NU ne bazăm doar pe primul
    // callback ResizeObserver — uneori nu „aterizează" la montare, ex. dublu-mount
    // StrictMode / observe înainte de layout → rămânea 0×0 și graficul nu apărea).
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setSize((prev) => (prev.w === r.width && prev.h === r.height ? prev : { w: r.width, h: r.height }));
        return true;
      }
      return false;
    };
    measure(); // sincron, la montare (elementul e deja în layout)
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // fallback: reîncearcă pe rAF până prinde o dimensiune validă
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

  // Graful complet (toate nodurile/legăturile), cu „transformare" expandat.
  const graph = React.useMemo(
    () => buildGraph(data, new Set<string>(EXPANDED_NODES)),
    [data],
  );

  const { w: width, h: height } = size;

  const layout = React.useMemo(() => {
    if (!width || !height || graph.nodes.length === 0) return null;
    const padX = Math.min(200, Math.max(130, width * 0.16));
    const gen = sankey<GraphNode, { value: number }>()
      .nodeId((d) => d.id)
      .nodeWidth(16)
      .nodePadding(NODE_PAD)
      .nodeAlign(sankeyJustify)
      .extent([
        [padX, 26],
        [Math.max(padX + 1, width - padX), height - 22],
      ]);
    const res = gen({
      nodes: graph.nodes.map((d) => ({ ...d })),
      links: graph.links.map((d) => ({ ...d })),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    return res as { nodes: LaidOutNode[]; links: LaidOutLink[] };
  }, [graph, width, height]);

  const minX0 = React.useMemo(
    () => (layout ? Math.min(...layout.nodes.map((n) => n.x0)) : 0),
    [layout],
  );

  const linkD = (l: LaidOutLink): string => {
    const x0 = l.source.x1;
    const x1 = l.target.x0;
    const y0 = l.y0;
    const y1 = l.y1;
    const xc = (x0 + x1) / 2;
    return `M${x0},${y0}C${xc},${y0} ${xc},${y1} ${x1},${y1}`;
  };

  const nodeTransition = reducedMotion
    ? "none"
    : "opacity 450ms ease, transform 600ms cubic-bezier(0.22, 1, 0.36, 1)";
  const linkTransition = reducedMotion ? "none" : "stroke-dashoffset 900ms ease-in-out";

  // ---- întregirea progresivă, IMPERATIV (în afara React) ----
  const nodeEls = React.useRef(new Map<string, SVGGElement>());
  const linkEls = React.useRef(new Map<string, SVGPathElement>());
  const appliedRef = React.useRef(0); // câte evenimente din STORY_EVENTS sunt aplicate

  const applyRange = React.useCallback((from: number, to: number) => {
    const applyEvent = (ev: StoryEvent, revealed: boolean) => {
      if (ev.type === "node") {
        const el = nodeEls.current.get(ev.id);
        if (!el) return;
        el.style.opacity = revealed ? "1" : "0";
        el.style.transform = revealed ? "none" : "translateY(14px)";
      } else {
        const el = linkEls.current.get(ev.id);
        if (el) el.style.strokeDashoffset = revealed ? "0" : "1";
      }
    };
    if (to > from) for (let i = from; i < to; i++) applyEvent(STORY_EVENTS[i], true);
    else for (let i = from - 1; i >= to; i--) applyEvent(STORY_EVENTS[i], false);
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      setRevealed(count: number) {
        const next = Math.max(0, Math.min(count, STORY_EVENTS.length));
        if (next === appliedRef.current) return;
        applyRange(appliedRef.current, next);
        appliedRef.current = next;
      },
      reset() {
        const prev = appliedRef.current;
        if (prev === 0) return;
        appliedRef.current = 0;
        const all = [...nodeEls.current.values(), ...linkEls.current.values()];
        for (const el of all) el.style.transition = "none";
        applyRange(prev, 0);
        // forțează aplicarea stilurilor FĂRĂ tranziție, apoi restaurează
        // tranzițiile (pentru următoarea întregire normală)
        void containerRef.current?.offsetHeight;
        for (const el of nodeEls.current.values()) el.style.transition = nodeTransition;
        for (const el of linkEls.current.values()) el.style.transition = linkTransition;
      },
    }),
    [applyRange, nodeTransition, linkTransition],
  );

  // după un (re)render care reconstruiește SVG-ul (prima măsurare, resize),
  // re-aplicăm starea deja întregită (idempotent).
  React.useLayoutEffect(() => {
    applyRange(0, appliedRef.current);
  }, [layout, applyRange]);

  return (
    <div ref={containerRef} className="h-full w-full">
      {layout && width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label="Diagrama fluxului lemnului în România, 2024 (volume în m³, sursă SUMAL 2.0): intrări → sortare platformă primară → procesare depozit → ieșiri."
          className="block select-none"
        >
          {/* LEGĂTURI — se desenează (wipe) când setRevealed le atinge */}
          <g fill="none">
            {layout.links.map((l: LaidOutLink, i: number) => {
              const key = linkKey(l.source.id, l.target.id);
              return (
                <path
                  key={i}
                  ref={(el) => {
                    if (el) linkEls.current.set(key, el);
                    else linkEls.current.delete(key);
                  }}
                  d={linkD(l)}
                  pathLength={1}
                  stroke={nodeColor(l.source.kind as NodeKind)}
                  strokeOpacity={LINK_OPACITY}
                  strokeWidth={Math.max(1, l.width)}
                  style={{
                    strokeDasharray: 1,
                    strokeDashoffset: 1,
                    transition: linkTransition,
                  }}
                />
              );
            })}
          </g>

          {/* NODURI + ETICHETE — apar (fade + ușor de jos în sus) */}
          <g>
            {layout.nodes.map((n: LaidOutNode) => {
              const w = Math.max(0, n.x1 - n.x0);
              const h = Math.max(1, n.y1 - n.y0);
              const cy = (n.y0 + n.y1) / 2;
              const isLeft = Math.abs(n.x0 - minX0) < 0.5;
              const tx = isLeft ? n.x0 - 10 : n.x1 + 10;
              const anchor: "start" | "end" = isLeft ? "end" : "start";
              return (
                <g
                  key={n.id}
                  ref={(el) => {
                    if (el) nodeEls.current.set(n.id, el);
                    else nodeEls.current.delete(n.id);
                  }}
                  style={{
                    opacity: 0,
                    transform: "translateY(14px)",
                    transition: nodeTransition,
                  }}
                >
                  <rect
                    x={n.x0}
                    y={n.y0}
                    width={w}
                    height={h}
                    rx={3}
                    fill={nodeColor(n.kind)}
                  />
                  <text
                    x={tx}
                    y={cy}
                    textAnchor={anchor}
                    fontSize={13}
                    style={{
                      paintOrder: "stroke",
                      stroke: "var(--background)",
                      strokeWidth: 3.5,
                      strokeLinejoin: "round",
                    }}
                  >
                    <tspan fill="var(--foreground)" fontWeight={600} x={tx} dy="-0.3em">
                      {n.label}
                    </tspan>
                    <tspan fill="var(--muted-foreground)" fontSize={11.5} x={tx} dy="1.3em">
                      {fmt(n.displayValue)}
                      {n.note ? ` · ${n.note}` : ""}
                    </tspan>
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      ) : (
        <div className="h-full w-full" />
      )}
    </div>
  );
});
