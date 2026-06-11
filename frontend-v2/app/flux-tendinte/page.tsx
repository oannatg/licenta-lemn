/**
 * Pagina dedicată = UNEALTĂ de explorare, minimalistă (decizie 2026-06-11):
 * titlu + un rând de context + graficul mare cu filtre, direct pe fundal (fără
 * card). Explicațiile de terminologie/metodă au fost scoase → /metodologie.
 */
import trendBase from "@/data/trend_base.json";
import { FluxTendinte } from "@/components/trend/FluxTendinte";
import type { TrendBase } from "@/lib/trend/types";

const base = trendBase as unknown as TrendBase;

export const metadata = {
  title: "Tendințe — Balanța lemnului",
  description:
    "Evoluția lunară 2024 a stocurilor, intrărilor, ieșirilor și transformărilor, din date SUMAL.",
};

export default function FluxTendintePage() {
  return (
    <main className="mx-auto max-w-[1600px] px-6 pt-24 pb-10">
      <header className="mb-6">
        <p className="mb-2 text-sm font-medium text-primary">Tendințe · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Cum evoluează lemnul în timp
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Evoluția lunară a oricărui flux — stocuri, intrări, ieșiri, transformări — filtrată pe
          județ, specie și sortiment. Valori în m³, din SUMAL 2.0.
        </p>
      </header>

      <FluxTendinte base={base} />
    </main>
  );
}
