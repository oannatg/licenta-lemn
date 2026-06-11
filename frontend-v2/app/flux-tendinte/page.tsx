import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import trendBase from "@/data/trend_base.json";
import { FluxTendinte } from "@/components/trend/FluxTendinte";
import type { TrendBase } from "@/lib/trend/types";

const base = trendBase as unknown as TrendBase;

export const metadata = {
  title: "Tendințe — Balanța lemnului",
  description: "Evoluția lunară 2024 a stocurilor, intrărilor, ieșirilor și transformărilor, din date SUMAL.",
};

export default function FluxTendintePage() {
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
        <p className="mb-2 text-sm font-medium text-primary">Tendințe · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Cum evoluează lemnul în timp
        </h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          Evoluția lunară a oricărui flux — stocuri, intrări, ieșiri sau transformări — pe parcursul
          lui 2024. Spre deosebire de balanța oficială (care suprapune doi ani), noi avem un an, dar
          cu aceeași gamă de filtre: specie, zonă geografică, sortiment și tip de flux.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm md:p-6">
        <FluxTendinte base={base} />
      </section>

      <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="font-medium text-foreground">Stocuri</dt>
          <dd className="text-muted-foreground">
            Nivelul de stoc la finalul fiecărei luni (depozite) — un snapshot, nu un flux. Lunile
            1-10 coincid exact cu BLR.
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Intrări &amp; ieșiri</dt>
          <dd className="text-muted-foreground">
            Volumul lunar al fiecărei categorii (lemn exploatat, import, vânzări, export, produse,
            pierderi), mapat pe etapele noastre reale.
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Transformări</dt>
          <dd className="text-muted-foreground">
            Sortare, debitare, tocare și procesare — throughput lunar din procesele verbale SUMAL.
          </dd>
        </div>
      </dl>

      <footer className="mt-6 text-xs text-muted-foreground">
        Sursă: SUMAL 2.0, an {base.meta.an} · valori în {base.meta.unit} · model + validare BLR în docs/22.
      </footer>
    </main>
  );
}
