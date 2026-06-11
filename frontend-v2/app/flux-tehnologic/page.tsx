import Link from "next/link";
import { ArrowLeft } from "lucide-react";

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
    <main className="mx-auto max-w-[1400px] px-6 pt-24 pb-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Înapoi
      </Link>

      <header className="mb-8 max-w-3xl">
        <p className="mb-2 text-sm font-medium text-primary">Flux tehnologic · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Cum trece lemnul prin sistem
        </h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          De la intrări (lemn exploatat, import) prin transformare, până la utilizarea finală.
          Vederea e simplificată intenționat — apasă pe nodurile cu <strong>+</strong> ca să
          desfaci etapele reale din SUMAL. Spre deosebire de balanța oficială, nu netezim
          fluxurile și arătăm explicit diferența de reconciliere.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm md:p-6">
        <FluxSankey data={data} height={640} initialExpanded={initialExpanded} initialMode={initialMode} />
      </section>

      <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="font-medium text-foreground">Lemn exploatat</dt>
          <dd className="text-muted-foreground">
            Volumul <strong>expediat din APV</strong> (direct la PF/PJ + către depozit) — proxy
            pentru lemnul efectiv recoltat. Nu e volumul „autorizat".
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Transformare &amp; sortare</dt>
          <dd className="text-muted-foreground">
            Meta-nod care conservă fluxul. Conține doar lemnul procesat — vânzările directe din
            APV/platformă ocolesc acest nod. Desfă-l ca să vezi etapele reale (sortare PP → procesare
            depozit).
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Stoc / nereconciliat</dt>
          <dd className="text-muted-foreground">
            Diferența intrări↔utilizare (~0,6%), afișată explicit în loc să fie netezită ca în
            balanța oficială.
          </dd>
        </div>
      </dl>

      <footer className="mt-6 text-xs text-muted-foreground">
        Sursă: SUMAL 2.0, an {data.meta.an} · valori în {data.meta.unit} · model în docs/17 ·
        comparație cu BLR 2024 în docs/18.
      </footer>
    </main>
  );
}
