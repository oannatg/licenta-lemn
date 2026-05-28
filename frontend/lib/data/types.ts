/**
 * Types pentru datele expuse din PostgreSQL (view-urile v_*).
 *
 * Forma e identică indiferent de sursă (JSON static azi, API live mâine).
 * Vezi docs/12-frontend-architecture-proposal.md §B (strategia de date).
 */

export type EtapaBalanta = {
  etapa: string;
  ord: number;
  volum_mc: number;
  rows: number;
};

export type AutorizatLunar = {
  luna: number;
  volum_mc: number;
  rows: number;
  principale_codru: number | null;
  accidentale: number | null;
  secundare: number | null;
};

export type AutorizatJudet = {
  judet: string;
  volum_mc: number;
  rows: number;
  specii: number;
  sortimente: number;
};

export type ExportTara = {
  tara: string;
  volum_mc: number;
  rows: number;
  din_depozit: number | null;
  din_pp: number | null;
};

export type ImportTara = {
  tara_origine: string;
  volum_mc: number;
  rows: number;
  prin_aviz: number | null;
  prin_rulaj: number | null;
};

export type TopFirma = {
  cod_fiscal: string;
  is_in_blr_list: boolean;
  volum_mc: number;
  rows: number;
  judete: number;
  sortimente_distinct: number;
  luni_active: number;
};

export type NaturaProdus = {
  natura_produs: string;
  volum_mc: number;
  rows: number;
  pct: number;
};
