"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * LeftRail — coloană subtilă de navigație + theme toggle.
 *
 * Filosofie: prezent dar nu intrusiv. Înlocuiește header-ul top și rezolvă
 * problema de alignment (acum totul curge într-un singur container).
 *
 * Pentru moment: dot-uri minimaliste cu litera secțiunii. Pe hover va putea
 * dezvolta tooltip cu numele complet (iterare ulterioară).
 */
const SECTIONS = [
  { id: "prolog", label: "P", full: "Prolog" },
  { id: "act-1", label: "1", full: "Actul 1" },
  { id: "act-2", label: "2", full: "Actul 2" },
  { id: "act-3", label: "3", full: "Actul 3" },
  { id: "act-4", label: "4", full: "Actul 4" },
  { id: "act-5", label: "5", full: "Actul 5" },
  { id: "epilog", label: "E", full: "Epilog" },
];

export function LeftRail({ activeId }: { activeId: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <nav
      aria-label="Navigare narațiune"
      className="fixed left-0 top-0 bottom-0 w-16 z-20 hidden md:flex flex-col items-center py-8 bg-background/70 backdrop-blur border-r border-rule"
    >
      {/* Logo/brand mic */}
      <a
        href="#prolog"
        className="font-sans text-[11px] font-semibold tracking-widest text-muted hover:text-foreground transition-colors"
        aria-label="Sus"
      >
        BL
      </a>

      {/* Navigare secțiuni */}
      <ul className="flex-1 flex flex-col gap-2 items-center justify-center">
        {SECTIONS.map((s) => {
          const isActive = activeId === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                title={s.full}
                aria-current={isActive ? "true" : undefined}
                className="group relative flex items-center justify-center w-8 h-8 rounded-full font-sans text-[11px] transition-all"
                style={{
                  color: isActive ? "var(--accent)" : "var(--subtle)",
                  background: isActive ? "var(--accent-soft)" : "transparent",
                }}
              >
                {s.label}
                {/* Tooltip on hover (desktop) */}
                <span className="pointer-events-none absolute left-full ml-3 px-2 py-1 rounded-sm bg-foreground text-background font-sans text-[10px] tracking-wide whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                  {s.full}
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      {/* Theme toggle */}
      {mounted && (
        <button
          type="button"
          aria-label={
            resolvedTheme === "dark" ? "Activează modul luminos" : "Activează modul întunecat"
          }
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="w-8 h-8 flex items-center justify-center rounded-full text-subtle hover:text-foreground hover:bg-rule transition-colors text-[14px]"
        >
          {resolvedTheme === "dark" ? "☀" : "☾"}
        </button>
      )}
    </nav>
  );
}
