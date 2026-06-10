/**
 * Paleta choropleth-ului geografic. Verde secvențial light→dark (ca BLR) pentru
 * intensitatea volumului, maro pentru regiunea-focus (sursă/destinație selectată).
 * Construim oklch direct în JS ca rampa să fie controlabilă și lizibilă pe ambele
 * teme, independent de tokenii --chart.
 */

/** Verde secvențial: t∈[0,1] → oklch. t mic = verde pal, t mare = verde închis. */
export function greenFill(t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const L = 0.88 - 0.42 * c; // 0.88 → 0.46
  const C = 0.04 + 0.13 * c; // 0.04 → 0.17
  return `oklch(${L.toFixed(3)} ${C.toFixed(3)} 158)`;
}

/** Maro pentru regiunea-focus (destinație/sursă selectată), ca „Destinație" la BLR. */
export const FOCUS_FILL = "oklch(0.52 0.09 65)";

/** Uscat fără flux / fără date — solid (nu faded), adaptat la temă. */
export const LAND_FILL = "var(--map-land)";
/** Ocean pe harta lumii. */
export const OCEAN_FILL = "var(--map-ocean)";
/** Contur regiuni — separator soft, adaptat la temă (linie deschisă pe închis, închisă pe deschis). */
export const BORDER_STROKE = "var(--map-border)";
/** Contur la hover — soft, uniform (regiunea se redesenează deasupra). */
export const HOVER_STROKE = "var(--map-hover)";

/**
 * Intensitate percep­tuală: rădăcină pătrată ca să nu domine cele câteva județe
 * uriașe (distribuție foarte asimetrică — vezi Suceava). value/max → t∈[0,1].
 */
export function intensity(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.sqrt(value / max);
}
