import Link from "next/link";
import { ArrowLeft } from "lucide-react";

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
    <main className="mx-auto max-w-[1400px] px-6 pt-24 pb-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Înapoi
      </Link>

      <header className="mb-8 max-w-3xl">
        <p className="mb-2 text-sm font-medium text-primary">Flux geografic · 2024</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Unde se mișcă lemnul
        </h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          Două vederi separate clar, nu comutate brusc ca în balanța oficială:{" "}
          <strong>fluxul intern</strong> (vânzări și transferuri între județe) și{" "}
          <strong>fluxul extern</strong> (import / export față de restul lumii). Alege un județ,
          o direcție (intrări / ieșiri) și un tip de flux; filtrează pe lună, specie și sortiment.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm md:p-6">
        <FluxGeografic base={base} />
      </section>

      <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="font-medium text-foreground">Flux intern</dt>
          <dd className="text-muted-foreground">
            Mișcarea <strong>inter-județeană</strong>: vânzări către PF/PJ și transferuri între
            depozite. Ce rămâne în județul de origine (~77%) nu se desenează — harta arată doar
            ce trece granița județului.
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Flux extern</dt>
          <dd className="text-muted-foreground">
            Import (proveniență) și export (destinație) față de România, separat UE / non-UE,
            din <code>norm_import</code> și <code>norm_export</code>.
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Filtrul „Flux”</dt>
          <dd className="text-muted-foreground">
            Aceleași categorii ca BLR (Achiziții/Vânzări PF/PJ, Transferuri, UE, Import/Export),
            mapate pe etapele noastre reale fără dublă-numărare.
          </dd>
        </div>
      </dl>

      <footer className="mt-6 text-xs text-muted-foreground">
        Sursă: SUMAL 2.0, an {base.meta.an} · valori în {base.meta.unit} · model în docs/21 ·
        geometrie județe (GADM) + țări (Natural Earth / world-atlas).
      </footer>
    </main>
  );
}
