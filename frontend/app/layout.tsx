import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

// ═════════════════════════════════════════════════════════════════════
// ⚙ FONT — modifică AICI ca să schimbi fontul în toată aplicația
// ═════════════════════════════════════════════════════════════════════
//
// În acest moment folosim **Inter** (clean, sans-serif, neutru).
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
// 2. Înlocuiește apelul `Inter({...})` de mai jos cu numele ales.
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

const appFont = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-app",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Balanța lemnului — o analiză narativă",
  description:
    "Fluxul lemnului în România 2024, reconstruit din date SUMAL. Transparent, cu inconsistențele lăsate la vedere.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning — necesar pentru next-themes (atributul
    // data-theme se aplică client-side; fără asta React urlă în consolă).
    <html
      lang="ro"
      suppressHydrationWarning
      className={`${appFont.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
