/**
 * Pagina dedicată = UNEALTĂ de explorare, minimalistă (decizie 2026-06-11):
 * titlu + un rând de context + harta mare cu filtre, direct pe fundal (fără
 * card). Explicațiile de terminologie/metodă au fost scoase → /metodologie.
 */
import geoBase from "@/data/geo_base.json";
import { FluxGeografic } from "@/components/geo/FluxGeografic";
import type { GeoBase } from "@/lib/geo/types";

const base = geoBase as unknown as GeoBase;

export const metadata = {
  title: "Flux geografic — Balanța lemnului",
  description:
    "Fluxul geografic al lemnului, 2024: intern (județ→județ) și extern (țară↔România), din date SUMAL.",
};

export default function FluxGeograficPage() {
  return (
    <main className="mx-auto max-w-[1600px] px-6 pt-24 pb-10">
      <header className="mb-6">
        <p className="mb-2 text-sm font-medium text-primary">Flux geografic · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Unde se mișcă lemnul</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Mișcarea lemnului între județe (intern) și peste granițe (extern) — alege județul,
          direcția și tipul de flux. Valori în m³, din SUMAL 2.0.
        </p>
      </header>

      <FluxGeografic base={base} />
    </main>
  );
}
