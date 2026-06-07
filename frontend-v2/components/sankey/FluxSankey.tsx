"use client";

/**
 * Diagrama Sankey expandabilă „Flux tehnologic".
 * Vedere simplă (3 coloane) → click pe noduri pentru detaliul real.
 * Noduri drag-abile pe verticală. Valori în m³.
 * Vezi docs/17-sankey-flux-tehnologic.md.
 */
import * as React from "react";
import { sankey, sankeyJustify } from "d3-sankey";
import { buildGraph, type GraphLink, type GraphNode } from "@/lib/sankey/graph";
import {
  allSelected,
  applyFilter,
  applySortFilter,
  type ExpandFactsData,
  type FactsData,
  type SortFactsData,
} from "@/lib/sankey/facts";
import { MultiSelect, type MsOption } from "@/components/sankey/MultiSelect";
import type { FluxSankeyData, NodeKind, SankeyLinkDef, SankeyNodeDef } from "@/lib/sankey/types";

const fmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);

const LUNI_OPT: MsOption[] = [
  "Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie",
  "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie",
].map((label, i) => ({ value: i + 1, label }));
const LUNI_ALL = new Set(LUNI_OPT.map((o) => o.value));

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

/**
 * Graful pentru modul „Sortimente". Fără expand (structură fixă pe 3 tiere).
 * `showMinor=false` → ascunde fluxurile minore (sub prag) ca să nu aglomereze.
 */
function sortimenteGraph(
  sd: { nodes: SankeyNodeDef[]; links: SankeyLinkDef[] },
  showMinor: boolean,
): { nodes: GraphNode[]; links: GraphLink[] } {
  if (!sd || sd.nodes.length === 0) return { nodes: [], links: [] };
  let links: GraphLink[] = sd.links.map((l) => ({ ...l }));
  if (!showMinor) {
    const totalIn = sd.links
      .filter((l) => l.source === "exploatat")
      .reduce((s, l) => s + l.value, 0);
    const thr = totalIn * 0.006; // ~0,6% din intrare
    links = links.filter((l) => l.source === "exploatat" || l.value >= thr);
  }
  const present = new Set<string>();
  links.forEach((l) => {
    present.add(l.source);
    present.add(l.target);
  });
  const nodes: GraphNode[] = sd.nodes
    .filter((n) => present.has(n.id))
    .map((n) => ({
      id: n.id,
      label: n.label,
      kind: n.kind,
      displayValue: n.value,
      desc: n.desc,
      expandable: false,
      expanded: false,
      isChild: false,
    }));
  return { nodes, links };
}

type LaidOutNode = GraphNode & { x0: number; x1: number; y0: number; y1: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LaidOutLink = any;

const ROW = 50;
const MIN_H = 540;
const MAX_H = 1500;
const NODE_PAD = 32;

interface Props {
  data: FluxSankeyData;
  height?: number;
  /** Noduri expandate la încărcare (pentru deep-link / embed). */
  initialExpanded?: string[];
  /** Nivel detaliu inițial (deep-link ?mode=). */
  initialMode?: "etape" | "sortimente";
}

export function FluxSankey({ data, height: heightProp, initialExpanded, initialMode }: Props) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [width, setWidth] = React.useState(0);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(
    () => new Set(initialExpanded ?? []),
  );
  const [hovered, setHovered] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<"etape" | "sortimente">(initialMode ?? "etape");
  const [showMinor, setShowMinor] = React.useState(false);
  const [dragDY, setDragDY] = React.useState<Record<string, number>>({});
  // ---- filtre (re-agregare client-side din flux_facts.json) ----
  const [facts, setFacts] = React.useState<FactsData | null>(null);
  const [sortFacts, setSortFacts] = React.useState<SortFactsData | null>(null);
  const [expandFacts, setExpandFacts] = React.useState<ExpandFactsData | null>(null);
  const [selLuni, setSelLuni] = React.useState<Set<number>>(() => new Set(LUNI_ALL));
  const [selSpecii, setSelSpecii] = React.useState<Set<number>>(new Set());
  const [selJudete, setSelJudete] = React.useState<Set<number>>(new Set());
  const dragRef = React.useRef<{ id: string; startY: number; startDY: number; moved: boolean } | null>(
    null,
  );

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setWidth(e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // încarcă lazy datele de filtrare (Etape ~1,3MB + Sortimente ~2,2MB +
  // defalcări expand ~0,7MB) după montare
  React.useEffect(() => {
    let alive = true;
    Promise.all([
      import("@/data/flux_facts.json"),
      import("@/data/flux_facts_sort.json"),
      import("@/data/flux_facts_expand.json"),
    ]).then(([m1, m2, m3]) => {
      if (!alive) return;
      const f = (m1.default ?? m1) as unknown as FactsData;
      setFacts(f);
      setSortFacts((m2.default ?? m2) as unknown as SortFactsData);
      setExpandFacts((m3.default ?? m3) as unknown as ExpandFactsData);
      setSelSpecii(new Set(f.specii.map((_, i) => i)));
      setSelJudete(new Set(f.judete.map((_, i) => i)));
    });
    return () => {
      alive = false;
    };
  }, []);

  const filterActive =
    facts != null && !allSelected({ luni: selLuni, specii: selSpecii, judete: selJudete }, facts);
  const isFiltered = mode === "etape" && filterActive;
  const isSortFiltered = mode === "sortimente" && filterActive && sortFacts != null;

  const etapeData = React.useMemo(() => {
    if (!facts || !isFiltered) return data;
    return applyFilter(
      data,
      facts,
      { luni: selLuni, specii: selSpecii, judete: selJudete },
      expandFacts ?? undefined,
    );
  }, [data, facts, isFiltered, selLuni, selSpecii, selJudete, expandFacts]);

  const sortStruct = React.useMemo(() => {
    if (isSortFiltered && sortFacts)
      return applySortFilter(sortFacts, { luni: selLuni, specii: selSpecii, judete: selJudete });
    return data.sortimente ?? { nodes: [], links: [] };
  }, [data, sortFacts, isSortFiltered, selLuni, selSpecii, selJudete]);

  const specOpts = React.useMemo<MsOption[]>(
    () => (facts ? facts.specii.map((s, i) => ({ value: i, label: s })) : []),
    [facts],
  );
  const judOpts = React.useMemo<MsOption[]>(
    () => (facts ? facts.judete.map((s, i) => ({ value: i, label: s })) : []),
    [facts],
  );
  const resetFilters = React.useCallback(() => {
    setSelLuni(new Set(LUNI_ALL));
    if (facts) {
      setSelSpecii(new Set(facts.specii.map((_, i) => i)));
      setSelJudete(new Set(facts.judete.map((_, i) => i)));
    }
  }, [facts]);

  const graph = React.useMemo(
    () =>
      mode === "sortimente"
        ? sortimenteGraph(sortStruct, showMinor)
        : buildGraph(etapeData, expandedIds),
    [sortStruct, etapeData, expandedIds, mode, showMinor],
  );

  // la SCHIMBAREA modului, resetăm expand/hover/drag (id-urile nu se transferă).
  // Sărim primul run ca să nu ștergem initialExpanded din deep-link.
  const firstModeRun = React.useRef(true);
  React.useEffect(() => {
    if (firstModeRun.current) {
      firstModeRun.current = false;
      return;
    }
    setExpandedIds(new Set());
    setHovered(null);
    setDragDY({});
  }, [mode]);

  const height = React.useMemo(() => {
    const left = graph.nodes.filter((n) => n.kind === "intrare" || n.kind === "rezidual").length;
    const right = graph.nodes.filter((n) => n.kind === "utilizare").length;
    const maxStack = Math.max(left, right, 1);
    return Math.min(MAX_H, Math.max(heightProp ?? MIN_H, maxStack * ROW + 70));
  }, [graph, heightProp]);

  // reset poziții drag când structura se schimbă
  React.useEffect(() => {
    setDragDY({});
  }, [expandedIds, width, height]);

  // BUG FIX: la expand/collapse, nodul pe care era `hovered` poate dispărea
  // (înlocuit de copii) → fără reset, niciun nod nu mai face „match" și tot
  // graficul rămâne estompat până miști cursorul afară și înapoi.
  React.useEffect(() => {
    setHovered(null);
  }, [expandedIds]);

  const layout = React.useMemo(() => {
    if (!width || graph.nodes.length === 0) return null;
    const padX = Math.min(190, Math.max(120, width * 0.17));
    const gen = sankey<GraphNode, { value: number }>()
      .nodeId((d) => d.id)
      .nodeWidth(16)
      .nodePadding(NODE_PAD)
      .nodeAlign(sankeyJustify)
      .extent([
        [padX, 30],
        [Math.max(padX + 1, width - padX), height - 20],
      ]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res = gen({
      nodes: graph.nodes.map((d) => ({ ...d })),
      links: graph.links.map((d) => ({ ...d })),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    return res as { nodes: LaidOutNode[]; links: LaidOutLink[] };
  }, [graph, width, height]);

  const layoutRef = React.useRef(layout);
  layoutRef.current = layout;

  const nodeMeta = React.useMemo(() => {
    const m = new Map<string, GraphNode>();
    graph.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [graph]);

  // Traseul evidențiat la expand: pornind de la nodurile-copil ale nodurilor
  // expandate, urmărim graful înapoi (sursele) și înainte (destinațiile) ca să
  // obținem traseul stânga→dreapta. Restul se estompează. null = nimic expandat.
  const trace = React.useMemo(() => {
    const focus = graph.nodes
      .filter((n) => n.isChild && n.parentId && expandedIds.has(n.parentId))
      .map((n) => n.id);
    if (focus.length === 0) return null;
    const nodeSet = new Set<string>(focus);
    const linkSet = new Set<string>();
    const walk = (dir: "back" | "fwd") => {
      const q = [...focus];
      while (q.length) {
        const n = q.pop() as string;
        for (const l of graph.links) {
          if (dir === "back" ? l.target !== n : l.source !== n) continue;
          linkSet.add(`${l.source}|${l.target}`);
          const next = dir === "back" ? l.source : l.target;
          if (!nodeSet.has(next)) {
            nodeSet.add(next);
            q.push(next);
          }
        }
      }
    };
    walk("back");
    walk("fwd");
    return { nodeSet, linkSet };
  }, [graph, expandedIds]);

  const toggleExpand = React.useCallback((id: string) => {
    setExpandedIds((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  }, []);
  const collapse = React.useCallback((id: string) => {
    setExpandedIds((prev) => {
      const s = new Set(prev);
      s.delete(id);
      return s;
    });
  }, []);

  const applyClick = React.useCallback(
    (id: string) => {
      const n = nodeMeta.get(id);
      if (!n) return;
      if (n.expandable) toggleExpand(id);
      else if (n.parentId) collapse(n.parentId);
    },
    [nodeMeta, toggleExpand, collapse],
  );

  // ---- drag ----
  const onPointerDownNode = (e: React.PointerEvent, id: string) => {
    e.preventDefault();
    dragRef.current = { id, startY: e.clientY, startDY: dragDY[id] ?? 0, moved: false };
    try {
      svgRef.current?.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const delta = e.clientY - d.startY;
    if (Math.abs(delta) > 3) d.moved = true;
    let off = d.startDY + delta;
    const ln = layoutRef.current?.nodes.find((n) => n.id === d.id);
    if (ln) off = Math.max(-ln.y0, Math.min(height - ln.y1, off));
    setDragDY((prev) => ({ ...prev, [d.id]: off }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    try {
      svgRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    if (!d.moved) applyClick(d.id);
  };

  const linkD = (l: LaidOutLink): string => {
    const dyS = dragDY[l.source.id] ?? 0;
    const dyT = dragDY[l.target.id] ?? 0;
    const x0 = l.source.x1;
    const x1 = l.target.x0;
    const y0 = l.y0 + dyS;
    const y1 = l.y1 + dyT;
    const xc = (x0 + x1) / 2;
    return `M${x0},${y0}C${xc},${y0} ${xc},${y1} ${x1},${y1}`;
  };

  const maxX1 = React.useMemo(
    () => (layout ? Math.max(...layout.nodes.map((n) => n.x1)) : 0),
    [layout],
  );
  const minX0 = React.useMemo(
    () => (layout ? Math.min(...layout.nodes.map((n) => n.x0)) : 0),
    [layout],
  );

  const seriesNote = expandedIds.has("transformare") ? data.expand.transformare?.note : null;
  const hoveredDesc = hovered ? nodeMeta.get(hovered)?.desc : null;
  const expandedList = [...expandedIds].filter((id) => data.expand[id]);

  return (
    <div className="w-full">
      {/* TOOLBAR */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {/* Nivel detaliu: Etape ↔ Sortimente */}
        <div className="inline-flex overflow-hidden rounded-md border border-border">
          {(["etape", "sortimente"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={
                "px-2.5 py-1 font-medium transition-colors " +
                (mode === m ? "bg-primary text-primary-foreground" : "hover:bg-muted")
              }
            >
              {m === "etape" ? "Etape" : "Sortimente"}
            </button>
          ))}
        </div>
        {mode === "sortimente" && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground select-none">
            <input
              type="checkbox"
              checked={showMinor}
              onChange={(e) => setShowMinor(e.target.checked)}
              className="accent-[var(--primary)]"
            />
            Arată fluxurile minore
          </label>
        )}
        {facts && (
          <>
            <MultiSelect label="Lună" options={LUNI_OPT} selected={selLuni} onChange={setSelLuni} />
            <MultiSelect label="Specie" options={specOpts} selected={selSpecii} onChange={setSelSpecii} search />
            <MultiSelect label="Județ" options={judOpts} selected={selJudete} onChange={setSelJudete} search />
            {isFiltered && (
              <button
                onClick={resetFilters}
                className="rounded-md border border-primary/60 bg-primary/10 px-2 py-1 font-medium text-foreground transition-colors hover:bg-primary/20"
              >
                Resetează filtre
              </button>
            )}
          </>
        )}
        <span className="text-muted-foreground">
          {mode === "etape"
            ? "Trage nodurile; click pe + pentru detaliu."
            : "Trage nodurile ca să le rearanjezi."}
        </span>
        <span className="grow" />
        {mode === "etape" &&
          expandedList.map((id) => (
            <button
              key={id}
              onClick={() => collapse(id)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-foreground/80 transition-colors hover:bg-muted"
            >
              {data.nodes.find((n) => n.id === id)?.label ?? id}
              <span aria-hidden className="text-muted-foreground">
                ✕
              </span>
            </button>
          ))}
        {mode === "etape" && expandedList.length > 0 && (
          <button
            onClick={() => {
              setExpandedIds(new Set());
              setDragDY({});
            }}
            className="rounded-md border border-border px-2 py-0.5 font-medium transition-colors hover:bg-muted"
          >
            Resetează
          </button>
        )}
      </div>

      <div ref={containerRef} className="w-full">
        {layout && width > 0 ? (
          <svg
            ref={svgRef}
            width={width}
            height={height}
            role="img"
            aria-label="Diagramă de flux a lemnului 2024 (m³)"
            className="block touch-none select-none"
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            {/* LINKURI */}
            <g fill="none">
              {layout.links.map((l: LaidOutLink, i: number) => {
                // hover are prioritate; altfel traseul expandat; altfel default
                let active: boolean | null;
                if (hovered !== null) active = l.source.id === hovered || l.target.id === hovered;
                else if (trace) active = trace.linkSet.has(`${l.source.id}|${l.target.id}`);
                else active = null;
                const op = active === null ? 0.34 : active ? 0.62 : 0.07;
                return (
                  <path
                    key={i}
                    d={linkD(l)}
                    stroke={nodeColor(l.source.kind as NodeKind)}
                    strokeOpacity={op}
                    strokeWidth={Math.max(1, l.width)}
                  >
                    <title>
                      {l.source.label} → {l.target.label}: {fmt(l.value)} m³
                    </title>
                  </path>
                );
              })}
            </g>

            {/* NODURI + ETICHETE */}
            <g>
              {layout.nodes.map((n: LaidOutNode) => {
                const dy = dragDY[n.id] ?? 0;
                const y0 = n.y0 + dy;
                const y1 = n.y1 + dy;
                const w = Math.max(0, n.x1 - n.x0);
                const h = Math.max(1, y1 - y0);
                const cy = (y0 + y1) / 2;
                const isLeft = Math.abs(n.x0 - minX0) < 0.5;
                const isRight = Math.abs(n.x1 - maxX1) < 0.5;
                const interior = !isLeft && !isRight;
                const dim =
                  hovered !== null
                    ? hovered !== n.id
                    : trace
                      ? !trace.nodeSet.has(n.id)
                      : false;
                const clickable = n.expandable || Boolean(n.parentId);

                const tx = isLeft ? n.x0 - 10 : n.x1 + 10;
                const anchor: "start" | "end" = isLeft ? "end" : "start";

                return (
                  <g key={n.id} style={{ opacity: dim ? 0.4 : 1 }}>
                    <rect
                      data-node-id={n.id}
                      x={n.x0}
                      y={y0}
                      width={w}
                      height={h}
                      fill={nodeColor(n.kind)}
                      rx={3}
                      stroke={n.expandable ? "var(--foreground)" : "none"}
                      strokeOpacity={n.expandable ? 0.3 : 0}
                      style={{ cursor: dragRef.current ? "grabbing" : clickable ? "pointer" : "grab" }}
                      onPointerDown={(e) => onPointerDownNode(e, n.id)}
                      onMouseEnter={() => setHovered(n.id)}
                      onMouseLeave={() => setHovered(null)}
                    >
                      <title>
                        {n.label}: {fmt(n.displayValue)} m³
                        {n.desc ? `\n${n.desc}` : ""}
                        {n.expandable ? "\n(click: desfă etapele)" : ""}
                        {n.parentId ? "\n(click: adună la loc)" : ""}
                      </title>
                    </rect>
                    {n.expandable && h >= 14 && (
                      <text
                        x={(n.x0 + n.x1) / 2}
                        y={cy}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={11}
                        fontWeight={700}
                        fill="var(--background)"
                        style={{ pointerEvents: "none" }}
                      >
                        +
                      </text>
                    )}
                    <text
                      x={tx}
                      y={cy}
                      textAnchor={anchor}
                      fontSize={12.5}
                      style={{
                        pointerEvents: "none",
                        paintOrder: "stroke",
                        stroke: interior ? "var(--background)" : "transparent",
                        strokeWidth: interior ? 4 : 0,
                        strokeLinejoin: "round",
                      }}
                    >
                      <tspan fill="var(--foreground)" fontWeight={500} x={tx} dy="-0.3em">
                        {n.label}
                      </tspan>
                      <tspan fill="var(--muted-foreground)" fontSize={11} x={tx} dy="1.25em">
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
          <div style={{ height: heightProp ?? MIN_H }} className="flex items-center justify-center text-muted-foreground">
            {width > 0 && graph.nodes.length === 0
              ? "Nicio dată pentru filtrele selectate."
              : "Se încarcă diagrama…"}
          </div>
        )}
      </div>

      {/* SUBSOL: legendă + disclaimer */}
      <div className="mt-3 space-y-2 text-xs text-muted-foreground">
        {mode === "etape" ? (
          <p>
            Lățimea benzilor = <strong>m³</strong>. Click pe nodurile cu{" "}
            <span className="font-semibold text-foreground">+</span> ca să vezi etapele reale; click
            pe un sub-nod (sau pe chip-ul de sus) ca să le aduni la loc.
          </p>
        ) : (
          <p>
            Lățimea benzilor = <strong>m³</strong>. Fluxul complet: lemn exploatat → sortat (rotund /
            de foc) → produse → utilizare finală. Bifează{" "}
            <span className="font-semibold text-foreground">„Arată fluxurile minore"</span> pentru
            sortimentele mici.
          </p>
        )}
        {hoveredDesc ? (
          <p className="text-foreground/80">{hoveredDesc}</p>
        ) : filterActive ? (
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-foreground/80">
            ⚠ Filtrat. Pe specie/județ, intrările (expediere) și ieșirile (vânzări/produse) pot să
            NU se reconcilieze — ledgere SUMAL cu clasificări diferite (ex. produse de pin peste
            lemnul rotund de pin intrat). De aceea nodul „Transformare" poate apărea ușor
            dezechilibrat, iar rezidualul național (0,56%) nu se afișează la filtrare.
          </p>
        ) : seriesNote ? (
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-foreground/80">
            ⚠ {seriesNote}
          </p>
        ) : mode === "sortimente" ? (
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-foreground/80">
            ⚠ Destinațiile (utilizarea finală) sunt din vânzări reale și se potrivesc cu modul Etape.
            Atribuirea produs←sortat e proporțională cu transformarea; „Produse finite / stoc" = lemn
            devenit produs, dar nevândut încă.
          </p>
        ) : (
          <p>
            Vedere simplificată: coloana vertebrală din etapele reale SUMAL, nu cifrele netezite BLR.
            Diferența de reconciliere e afișată ca nod separat, nu ascunsă.
          </p>
        )}
      </div>
    </div>
  );
}
