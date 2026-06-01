import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { LeftRail } from "@/components/LeftRail";
import { Providers } from "./providers";
import "./globals.css";

// ═════════════════════════════════════════════════════════════════════
// ⚙ FONT — modifică AICI ca să schimbi fontul în toată aplicația
// ═════════════════════════════════════════════════════════════════════
//
// ── ca să încerci un alt font Google Fonts ──────────────────────────
// 1. Înlocuiește importul de mai sus, ex:
//      import { Roboto } from "next/font/google";
//      import { Manrope } from "next/font/google";
//      import { Source_Sans_3 } from "next/font/google";
//      import { IBM_Plex_Sans } from "next/font/google";
//      import { Public_Sans } from "next/font/google";
//    (caută orice la fonts.google.com — numele e scris cu _ în loc de spațiu)
//
// 2. Înlocuiește apelul `Roboto({...})` de mai jos cu numele ales.
//    Pentru fonturi cu greutăți (weights) multiple, adaugă `weight`:
//      const appFont = Roboto({
//        subsets: ["latin", "latin-ext"],
//        weight: ["400", "500", "700"],
//        variable: "--font-app",
//        display: "swap",
//      });
//
// ── ca să folosești system stack (FĂRĂ network, instant) ────────────
//    Șterge importul Google de sus. Comentează `appFont = ...` de jos.
//    În `globals.css`, în body, înlocuiește `var(--font-app), ...` cu:
//      -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
//
// ── nu modifica `variable: "--font-app"` ─────────────────────────────
// Variabila e folosită în globals.css și în Tailwind. Dacă o schimbi,
// trebuie schimbată și acolo. Mai simplu o lași `--font-app`.
// ═════════════════════════════════════════════════════════════════════

const appFont = Roboto({
  subsets: ["latin", "latin-ext"],
  variable: "--font-app",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Balanța lemnului · 2024",
  description:
    "Platformă de analiză a fluxurilor forestiere din România, pe baza datelor SUMAL 2024.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ro"
      suppressHydrationWarning
      className={`${appFont.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Providers>
          {/* LeftRail global — apare pe toate rutele. */}
          <LeftRail />
          {/* Fiecare pagină se ocupă singură de `md:pl-56` (OverviewPage și
              SectionShell o fac). */}
          {children}
        </Providers>
      </body>
    </html>
  );
}
