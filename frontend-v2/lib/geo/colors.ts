/**
 * Paleta choropleth-ului geografic. Verde secvențial light→dark (ca BLR) pentru
 * intensitatea volumului, maro pentru regiunea-focus (sursă/destinație selectată).
 * Construim oklch direct în JS ca rampa să fie controlabilă și lizibilă pe ambele
 * teme, independent de tokenii --chart.
 */

/**
 * Verde secvențial pentru FUNDAL ÎNCHIS: t∈[0,1] → oklch.
 * t mic = verde dim, dar clar verde (NU aproape alb); t mare = verde aprins, cu
 * contrast bun. Pe fundal închis, „mai mult" = mai luminos/saturat (invers față
 * de paleta light→dark de tip BLR, care pe întuneric făcea valorile mici să pară
 * albe, iar cele mari să se piardă în fundal).
 */
export function greenFill(t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const L = 0.47 + 0.36 * c; // 0.47 (dim, dar verde) → 0.83 (aprins)
  const C = 0.085 + 0.115 * c; // 0.085 → 0.20 (saturat, nu spălăcit)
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
