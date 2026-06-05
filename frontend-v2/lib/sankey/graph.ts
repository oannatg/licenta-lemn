/**
 * Transformă datele Nivel 0 + setul de noduri expandate într-un graf
 * {nodes, links} gata pentru d3-sankey.
 *
 * Trei moduri de expand (vezi types.ts / docs 17 §B):
 *  - source: copiii devin surse (split pe linkul de ieșire).
 *  - sink:   copiii devin sink-uri (split pe linkul de intrare).
 *  - series: copiii înlocuiesc nodul ca lanț în serie (etape reale).
 */
import type { FluxSankeyData, NodeKind } from "./types";

export interface GraphNode {
  id: string;
  label: string;
  kind: NodeKind;
  /** Numărul afișat în etichetă (m³). Pentru etapele „series" =
   *  throughput real, care poate diferi de lățimea benzii. */
  displayValue: number;
  note?: string;
  desc?: string;
  expandable: boolean;
  expanded: boolean;
  isChild: boolean;
  /** Pentru copii: id-ul nodului-părinte (click pe copil → colapsează părintele). */
  parentId?: string;
}

export interface GraphLink {
  source: string;
  target: string;
  value: number;
}

export interface Graph {
  nodes: GraphNode[];
  links: GraphLink[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function buildGraph(data: FluxSankeyData, expandedIds: Set<string>): Graph {
  const nodes = new Map<string, GraphNode>();
  for (const n of data.nodes) {
    const hasExpand = Boolean(data.expand[n.id]);
    nodes.set(n.id, {
      id: n.id,
      label: n.label,
      kind: n.kind,
      displayValue: n.value,
      desc: n.desc,
      expandable: hasExpand,
      expanded: hasExpand && expandedIds.has(n.id),
      isChild: false,
    });
  }
  let links: GraphLink[] = data.links.map((l) => ({ ...l }));

  // source/sink întâi, series la final (series re-cablează tot ce atinge nodul,
  // inclusiv linkurile produse de un input/sink deja expandat).
  const activeIds = data.nodes
    .filter((n) => expandedIds.has(n.id) && data.expand[n.id])
    .map((n) => n.id);
  const order = [
    ...activeIds.filter((id) => data.expand[id].mode !== "series"),
    ...activeIds.filter((id) => data.expand[id].mode === "series"),
  ];

  for (const id of order) {
    const def = data.expand[id];
    const parent = nodes.get(id);
    if (!def || !parent) continue;
    const total = def.children.reduce((s, c) => s + c.value, 0) || 1;

    for (const c of def.children) {
      nodes.set(c.id, {
        id: c.id,
        label: c.label,
        kind: parent.kind,
        displayValue: c.value,
        note: c.note,
        expandable: false,
        expanded: false,
        isChild: true,
        parentId: id,
      });
    }

    const inbound = links.filter((l) => l.target === id);
    const outbound = links.filter((l) => l.source === id);
    const kept = links.filter((l) => l.source !== id && l.target !== id);

    if (def.mode === "source") {
      const fresh: GraphLink[] = [];
      for (const l of outbound)
        for (const c of def.children)
          fresh.push({ source: c.id, target: l.target, value: round2((l.value * c.value) / total) });
      links = [...kept, ...fresh];
    } else if (def.mode === "sink") {
      const fresh: GraphLink[] = [];
      for (const l of inbound)
        for (const c of def.children)
          fresh.push({ source: l.source, target: c.id, value: round2((l.value * c.value) / total) });
      links = [...kept, ...fresh];
    } else {
      // series
      const kids = def.children;
      const first = kids[0].id;
      const last = kids[kids.length - 1].id;
      const throughflow = round2(inbound.reduce((s, l) => s + l.value, 0) || parent.displayValue);
      const fresh: GraphLink[] = [];
      for (const l of inbound) fresh.push({ source: l.source, target: first, value: l.value });
      for (let i = 0; i < kids.length - 1; i++)
        fresh.push({ source: kids[i].id, target: kids[i + 1].id, value: throughflow });
      for (const l of outbound) fresh.push({ source: last, target: l.target, value: l.value });
      links = [...kept, ...fresh];
    }
    nodes.delete(id);
  }

  const present = new Set(nodes.keys());
  links = links.filter((l) => present.has(l.source) && present.has(l.target));

  return { nodes: [...nodes.values()], links };
}
