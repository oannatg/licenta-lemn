/**
 * Tipuri pentru diagrama Sankey expandabilă „Flux tehnologic".
 * Vezi docs/17-sankey-flux-tehnologic.md pentru model + contabilizare.
 */

export type NodeKind = "intrare" | "transformare" | "utilizare" | "rezidual";

/**
 * Cum se sparge un nod la expand:
 * - "source": copiii devin surse noi (split pe linkul de ieșire al nodului).
 * - "sink":   copiii devin sink-uri noi (split pe linkul de intrare).
 * - "series": copiii înlocuiesc nodul ca lanț în serie (etape reale);
 *             lățimea = fluxul de balanță, eticheta = throughput real.
 */
export type ExpandMode = "source" | "sink" | "series";

export interface SankeyNodeDef {
  id: string;
  label: string;
  kind: NodeKind;
  /** Volum Nivel 0, în m³. */
  value: number;
  /** Explicație scurtă (tooltip / glosar). */
  desc?: string;
}

export interface SankeyLinkDef {
  source: string;
  target: string;
  /** mii m³ */
  value: number;
}

export interface ExpandChild {
  id: string;
  label: string;
  /** m³ (sumă directă dintr-un tabel normalizat). */
  value: number;
  note?: string;
}

export interface ExpandDef {
  mode: ExpandMode;
  /** disclaimer afișat când nodul e expandat (ex. throughput de etapă). */
  note?: string;
  children: ExpandChild[];
}

export interface FluxSankeyData {
  meta: {
    generated_at: string;
    an: number;
    unit: string;
    note: string;
  };
  nodes: SankeyNodeDef[];
  links: SankeyLinkDef[];
  /** cheie = id nod Nivel 0 expandabil. */
  expand: Record<string, ExpandDef>;
  /** Modul „Sortimente" (Nivel detaliu = Sortimente):
   *  Lemn exploatat → [Lemn rotund, Lemn foc] → [produse]. Throughput, nu
   *  flux conservat (vezi docs/17). */
  sortimente?: {
    nodes: SankeyNodeDef[];
    links: SankeyLinkDef[];
  };
}
