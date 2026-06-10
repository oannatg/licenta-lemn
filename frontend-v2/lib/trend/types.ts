/**
 * Tipuri pentru secțiunea „Tendințe" (evoluție lunară 2024).
 * Trei fișiere: trend_base.json (instant), trend_facts.json (fluxuri+transformări,
 * lazy) și trend_stoc.json (stocuri, lazy doar la nevoie). Vezi docs/22.
 */
import type { GeoCounty } from "@/lib/geo/types";

export interface TrendDicts {
  judete: GeoCounty[];
  specii: string[];
  sortimente: string[];
}

export interface TrendBase {
  meta: { generated_at: string; an: number; unit: string; note: string };
  dicts: TrendDicts;
  /** serie națională per flux atomic: nat[fluxIdx][luna-1] (16 fluxuri × 12). */
  nat: number[][];
}

export interface TrendFactsData {
  generated_at: string;
  /** [fluxIdx, judetIdx, luna, specieIdx, sortimentIdx, value]. */
  facts: number[][];
}

export interface TrendFilterSel {
  specii: Set<number>;
  sortimente: Set<number>;
  /** index județ-focus, sau null = România (național). */
  judet: number | null;
}
