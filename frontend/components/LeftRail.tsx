"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MoonIcon, SunIcon, TreeIcon } from "./icons";

/**
 * LeftRail — sidebar de navigație globală.
 *
 * Polish 2026-06-01:
 * - Doar nume de pagini (fără hint-uri sub).
 * - Active state: bg gri (nu accent portocaliu). Text — foreground.
 * - Hover: bg gri mai deschis (subtil).
 * - Icon copac stânga la brand.
 * - Icon-uri SVG gri pentru sun/moon (consistente cu copacul), NU galben.
 * - Fără subtitle „Date SUMAL 2024".
 */
const SECTIONS: Array<{ href: string; label: string }> = [
  { href: "/", label: "Overview" },
  { href: "/flux-tehnologic", label: "Flux tehnologic" },
  { href: "/fluxuri-geografice", label: "Fluxuri geografice" },
  { href: "/tendinte", label: "Tendințe și evoluții" },
  { href: "/metodologie", label: "Metodologie" },
  { href: "/despre-date", label: "Despre date" },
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
      <div className="px-5 py-5 border-b border-rule">
        <Link
          href="/"
          className="flex items-center gap-2.5 group"
          aria-label="Acasă"
        >
          <TreeIcon
            className="text-muted group-hover:text-foreground transition-colors"
            size={20}
          />
          <span className="font-sans text-[15px] font-medium tracking-tight text-foreground">
            Balanța lemnului
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        <ul className="space-y-0.5 px-2">
          {SECTIONS.map((s) => {
            const isActive =
              s.href === "/" ? pathname === "/" : pathname.startsWith(s.href);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`block rounded-md px-3 py-2 transition-colors font-sans text-[13px] ${
                    isActive
                      ? "bg-rule text-foreground font-medium"
                      : "text-muted hover:bg-hover hover:text-foreground"
                  }`}
                >
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Theme toggle */}
      <div className="px-3 py-3 border-t border-rule">
        {mounted && (
          <button
            type="button"
            aria-label={
              resolvedTheme === "dark"
                ? "Activează modul luminos"
                : "Activează modul întunecat"
            }
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="w-full flex items-center justify-center rounded-md px-3 py-2 hover:bg-hover transition-colors text-muted hover:text-foreground"
          >
            {resolvedTheme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        )}
      </div>
    </aside>
  );
}
