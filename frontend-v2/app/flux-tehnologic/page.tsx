/**
 * Pagina dedicată = UNEALTĂ de explorare, minimalistă (decizie 2026-06-11):
 * titlu + un rând de context + graficul mare cu filtre, direct pe fundal (fără
 * card). Explicațiile de terminologie/metodă au fost scoase → /metodologie.
 * Cine ajunge aici vine din Overview cu contextul deja format.
 */
import fluxData from "@/data/flux_sankey.json";
import { FluxSankey } from "@/components/sankey/FluxSankey";
import type { FluxSankeyData } from "@/lib/sankey/types";

const data = fluxData as unknown as FluxSankeyData;

export const metadata = {
  title: "Flux tehnologic — Balanța lemnului",
  description: "Fluxul lemnului prin etapele reale SUMAL, 2024. Diagramă Sankey expandabilă.",
};

export default async function FluxTehnologicPage({
  searchParams,
}: {
  searchParams: Promise<{ expand?: string; mode?: string }>;
}) {
  const { expand, mode } = await searchParams;
  const initialExpanded = expand ? expand.split(",").filter(Boolean) : undefined;
  const initialMode = mode === "sortimente" ? "sortimente" : undefined;
  return (
    <main className="mx-auto max-w-[1600px] px-6 pt-24 pb-10">
      <header className="mb-6">
        <p className="mb-2 text-sm font-medium text-primary">Flux tehnologic · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Cum trece lemnul prin sistem
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          De la intrări la utilizarea finală — desfă etapele cu „+”, filtrează pe lună, specie și
          județ. Valori în m³, din SUMAL 2.0.
        </p>
      </header>

      <FluxSankey data={data} height={720} initialExpanded={initialExpanded} initialMode={initialMode} />
    </main>
  );
}
