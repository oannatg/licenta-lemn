/**
 * Normalizare („fold") de nume pentru join-uri robuste între surse care scriu
 * diacriticele diferit. SUMAL, TopoJSON-ul de județe și world-atlas folosesc
 * forme inconsistente: ș/ş (virgulă vs sedilă), ț/ţ, â compus vs descompus,
 * MAJUSCULE vs Title Case, „Serbia " cu spațiu, „Côte d'Ivoire" cu apostrof.
 *
 * `fold` descompune (NFD), scoate semnele diacritice combinate, reduce orice
 * non-alfanumeric la spațiu, colapsează spațiile și pune lowercase. Astfel
 * „ARGEȘ", „Argeș", „Arges" → toate „arges". Vezi docs/21 §B.
 */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // semne diacritice combinate (ă→a, ș→s, ț→t…)
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Alias-uri pentru județe unde TopoJSON-ul (sursă GADM, nume EN pentru capitală)
 * diferă de SUMAL. Aplicat DUPĂ fold pe numele din TopoJSON ca să cadă pe
 * codul SUMAL. Restul celor 41 de județe se potrivesc 1:1 după fold.
 */
const COUNTY_ALIAS: Record<string, string> = {
  bucharest: "bucuresti",
};

/** Codul de join al unui județ pornind de la numele din TopoJSON (NAME_1). */
export function countyCode(topoName: string): string {
  const f = fold(topoName);
  return COUNTY_ALIAS[f] ?? f;
}
