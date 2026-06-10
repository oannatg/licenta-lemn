/**
 * Mapare nume-țară SUMAL (română) → cod ISO 3166-1 numeric, ca să facem join cu
 * world-atlas (countries-50m, `geometry.id` = ISO numeric). Cheile sunt forme
 * `fold`-uite (vezi fold.ts) ca să prindem variantele de diacritice/forme din
 * date: „Franţa"/„Franța", „Republica Cehia"/„Republica Cehă", „Croatia"/
 * „Croaţia", „Țările de Jos"/„Olanda", „Serbia "/„Serbia".
 *
 * Acoperă toate cele 92 de țări din norm_import + norm_export 2024 (toate au
 * geometrie în 50m). Țările nemapate (eventuale typo-uri viitoare) sunt
 * agregate onest într-un total „nedesenat", nu ascunse. Vezi docs/21 §C.
 */
import { fold } from "./fold";

/** fold(nume RO) → ISO 3166-1 numeric. */
const RO_TO_ISO: Record<string, number> = {
  // Europa
  ucraina: 804,
  germania: 276,
  ungaria: 348,
  slovacia: 703,
  bulgaria: 100,
  austria: 40,
  polonia: 616,
  italia: 380,
  "republica cehia": 203,
  "republica ceha": 203,
  grecia: 300,
  "tarile de jos": 528,
  olanda: 528,
  "regatul unit": 826,
  franta: 250,
  slovenia: 705,
  danemarca: 208,
  finlanda: 246,
  croatia: 191,
  spania: 724,
  serbia: 688,
  belgia: 56,
  cipru: 196,
  "republica moldova": 498,
  suedia: 752,
  irlanda: 372,
  "bosnia si hertegovina": 70,
  "bosnia hertegovina": 70,
  portugalia: 620,
  lituania: 440,
  letonia: 428,
  luxemburg: 442,
  estonia: 233,
  "macedonia de nord": 807,
  elvetia: 756,
  albania: 8,
  georgia: 268,
  malta: 470,
  // Asia
  china: 156,
  japonia: 392,
  "arabia saudita": 682,
  liban: 422,
  irak: 368,
  turcia: 792,
  kuweit: 414,
  india: 356,
  pakistan: 586,
  israel: 376,
  bahrain: 48,
  qatar: 634,
  oman: 512,
  taiwan: 158,
  "republica coreea": 410,
  iordania: 400,
  vietnam: 704,
  "republica islamica iran": 364,
  thailanda: 764,
  malaezia: 458,
  "hong kong": 344,
  "teritoriul palestinian ocupat": 275,
  "emiratele arabe unite": 784,
  singapore: 702,
  "republica populara democrata coreeana": 408,
  indonezia: 360,
  // Africa
  egipt: 818,
  maroc: 504,
  algeria: 12,
  somalia: 706,
  gambia: 270,
  tunisia: 788,
  nigeria: 566,
  libia: 434,
  "guineea bissau": 624,
  sudan: 729,
  senegal: 686,
  "cote d ivoire": 384,
  congo: 178,
  angola: 24,
  uganda: 800,
  // America
  "statele unite": 840,
  canada: 124,
  mexic: 484,
  argentina: 32,
  chile: 152,
  brazilia: 76,
  "republica dominicana": 214,
  "st lucia": 662,
  "trinidad si tobago": 780,
  // Oceania
  "noua zeelanda": 554,
  australia: 36,
};

/** ISO numeric al României (acasă pe harta lumii). */
export const ROMANIA_ISO = 642;

/** Întoarce codul ISO numeric pentru un nume de țară SUMAL, sau null. */
export function isoOf(taraSumal: string | null | undefined): number | null {
  if (!taraSumal) return null;
  return RO_TO_ISO[fold(taraSumal)] ?? null;
}
