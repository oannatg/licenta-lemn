import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

// Editorial typography:
// - Lora (serif) pentru narațiune — feel editorial, ușor de citit pe rânduri lungi.
// - Inter (sans) pentru date, headings tehnice, etichete grafice.
const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});
const lora = Lora({
  subsets: ["latin", "latin-ext"],
  variable: "--font-lora",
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
    // suppressHydrationWarning — necesar pentru next-themes (clasa .dark
    // se aplică client-side; fără asta React urlă în consolă).
    <html
      lang="ro"
      suppressHydrationWarning
      className={`${inter.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
