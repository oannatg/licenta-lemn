import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16">
      <p className="mb-2 text-sm font-medium text-primary">Balanța lemnului · România 2024</p>
      <h1 className="text-4xl font-semibold tracking-tight text-balance">
        O privire transparentă asupra fluxului de lemn
      </h1>
      <p className="mt-4 max-w-2xl text-pretty text-muted-foreground">
        Platformă de analiză a datelor SUMAL: cum este autorizat, transformat, consumat și
        comercializat lemnul în România. Pornește de la diagrama fluxului tehnologic.
      </p>

      <nav className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/flux-tehnologic"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Flux tehnologic
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/flux-geografic"
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          Flux geografic
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/flux-tendinte"
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          Tendințe
          <ArrowRight className="size-4" />
        </Link>
      </nav>
    </main>
  );
}
