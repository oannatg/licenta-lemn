"use client";

import { ThemeProvider } from "next-themes";

/**
 * Providers client-side. Pentru moment doar `next-themes`, dar wrapper-ul
 * e util ca să adăugăm context-uri viitoare (ex. data prefetch) fără a
 * atinge layout.tsx (care e server).
 *
 * `attribute="class"` → next-themes pune `class="dark"` pe <html>.
 * `enableSystem` → respectă preferința OS dacă utilizatorul nu a ales.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
    >
      {children}
    </ThemeProvider>
  );
}
