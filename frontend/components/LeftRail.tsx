"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import Link from "next/link";

/**
 * LeftRail — sidebar de navigație globală.
 *
 * Pivot 2026-06-01 (vezi docs/15-frontend-pivot-2026-06-01.md):
 * de la indicator scroll-position cu dot-uri numerotate → la sidebar
 * route-based cu text labels, în stil dashboard modern (Linear/Vercel/Stripe).
 *
 * - lățime ~224px (era 64px) — labels vizibile, sub-text de context
 * - activ derivat din `usePathname()`, NU din scroll
 * - brand vizibil sus, theme toggle jos
 */
const SECTIONS: Array<{ href: string; label: string; hint: string }> = [
  { href: "/", label: "Overview", hint: "rezumat narativ" },
  { href: "/flux-tehnologic", label: "Flux tehnologic", hint: "etape de transformare" },
  { href: "/fluxuri-geografice", label: "Fluxuri geografice", hint: "județe și mișcări" },
  { href: "/tendinte", label: "Tendințe și evoluții", hint: "serii temporale" },
  { href: "/metodologie", label: "Metodologie", hint: "pipeline și decizii" },
  { href: "/despre-date", label: "Despre date", hint: "surse și limitări" },
];

export function LeftRail() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  useEffect(() => setMounted(true), []);

  return (
    <aside
      aria-label="Navigație principală"
      className="fixed left-0 top-0 bottom-0 w-56 z-20 hidden md:flex flex-col bg-background border-r border-rule"
    >
      {/* Brand */}
      <div className="px-5 py-6 border-b border-rule">
        <Link href="/" className="block">
          <div className="font-sans text-sm font-semibold tracking-tight text-foreground">
            Balanța lemnului
          </div>
          <div className="font-sans text-[11px] text-subtle mt-0.5">
            Date SUMAL · 2024
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        <ul className="space-y-0.5 px-2">
          {SECTIONS.map((s) => {
            const isActive = s.href === "/" ? pathname === "/" : pathname.startsWith(s.href);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={isActive ? "page" : undefined}
                  className="group block rounded-md px-3 py-2 transition-colors"
                  style={{
                    background: isActive ? "var(--accent-soft)" : "transparent",
                  }}
                >
                  <div
                    className="font-sans text-[13px] font-medium"
                    style={{
                      color: isActive ? "var(--accent)" : "var(--foreground)",
                    }}
                  >
                    {s.label}
                  </div>
                  <div className="font-sans text-[10px] text-subtle group-hover:text-muted transition-colors">
                    {s.hint}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Theme toggle */}
      <div className="px-3 py-4 border-t border-rule">
        {mounted && (
          <button
            type="button"
            aria-label={
              resolvedTheme === "dark"
                ? "Activează modul luminos"
                : "Activează modul întunecat"
            }
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="w-full flex items-center justify-between rounded-md px-3 py-2 hover:bg-rule transition-colors"
          >
            <span className="font-sans text-[11px] text-muted">
              {resolvedTheme === "dark" ? "Mod întunecat" : "Mod luminos"}
            </span>
            <span className="text-subtle text-[14px]">
              {resolvedTheme === "dark" ? "☀" : "☾"}
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}
