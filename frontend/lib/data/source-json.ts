/**
 * Sursa de date — implementare CURENTĂ: JSON static din frontend/data/.
 *
 * Datele sunt produse de `scripts/export-views-to-json.ts` (citește din
 * PostgreSQL local și dump-ează view-urile v_*).
 *
 * Pentru migrare la API live (viitor), se adaugă `source-api.ts` cu
 * același API public și se schimbă re-export-ul din `index.ts`. NU se
 * modifică componentele.
 *
 * Vezi docs/12-frontend-architecture-proposal.md §E (folder structure).
 */
import type {
  AutorizatJudet,
  AutorizatLunar,
  EtapaBalanta,
  ExportTara,
  ImportTara,
  NaturaProdus,
  TopFirma,
} from "./types";

// Import directly — Next.js bundles JSON at build time. Acceptable pentru
// dimensiunile noastre (sub 1MB cumulat).
//
// Dacă vreun fișier nu există încă (înainte de prima rulare a export-ului),
// importul ar eșua la build. Folosim try/catch dinamic prin un wrapper.

async function loadJson<T>(name: string): Promise<T[]> {
  try {
    const mod = await import(`@/data/${name}.json`);
    return (mod.default ?? mod) as T[];
  } catch {
    // Fișier nu există încă (export-ul nu a fost rulat). Returnăm gol.
    return [];
  }
}

export const getBalanta = () => loadJson<EtapaBalanta>("v_balanta_nationala");
export const getAutorizatLunar = () => loadJson<AutorizatLunar>("v_autorizat_lunar");
export const getAutorizatJudet = () => loadJson<AutorizatJudet>("v_autorizat_judet");
export const getExportTara = () => loadJson<ExportTara>("v_export_tara");
export const getImportTara = () => loadJson<ImportTara>("v_import_tara");
export const getTopFirme = () => loadJson<TopFirma>("v_top_firme");
export const getNaturaProdus = () => loadJson<NaturaProdus>("v_natura_produs");
