"use client";

import { ThemeProvider } from "next-themes";

/**
 * Providers client-side.
 *
 * Schimbare 2026-05-28 (fix dark mode):
 *   attribute="class"  →  attribute="data-theme"
 *
 * De ce: cu `attribute="class"`, next-themes setează `class="dark"` pe <html>.
 * Era posibil ca selectorul `.dark { --background: ... }` să nu câștige în
 * cascade (specificitate egală cu `:root`, ordine fragilă cu Tailwind layers).
 *
 * Cu `attribute="data-theme"`, next-themes pune `data-theme="dark"` și
 * folosim selector explicit `:root[data-theme="dark"] { ... }` care are
 * specificitate ridicată (0,0,2,1) și nu intră în conflict cu nimic.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      enableColorScheme
    >
      {children}
    </ThemeProvider>
  );
}
