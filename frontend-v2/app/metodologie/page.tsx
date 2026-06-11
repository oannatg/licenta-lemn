import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Metodologie — Balanța lemnului",
  description: "Cum a fost construit pipeline-ul de date, ce decizii și ce limitări.",
};

export default function MetodologiePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 pt-28 pb-16">
      <p className="mb-2 text-sm font-medium text-primary">Metodologie</p>
      <h1 className="text-3xl font-semibold tracking-tight text-balance">Cum a fost construit</h1>
      <p className="mt-4 text-pretty text-foreground/70">
        Pipeline-ul de date (SUMAL 2.0 → normalizare → balanță), deciziile de interpretare și
        limitările — secțiune în curs de pregătire.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Înapoi la Overview
      </Link>
    </main>
  );
}
