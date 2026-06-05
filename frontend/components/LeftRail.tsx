"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MoonIcon, SunIcon, TreeIcon } from "./icons";

/**
 * LeftRail — sidebar de navigație globală.
 *
 * Polish 2026-06-01 v2:
 * - TreeIcon: text-brand (verde, vezi --brand în globals.css).
 * - Icons uniforme: default size 18, stroke 1.5 (definite în icons.tsx).
 * - Theme toggle cu text label „Mod luminos / întunecat".
 * - Sidebar bg = bg-rail-bg (în dark = mai întunecat ca body, stil ChatGPT).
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
      className="fixed left-0 top-0 bottom-0 w-56 z-20 hidden md:flex flex-col bg-rail-bg border-r border-rule"
    >
      {/* Brand */}
      <div className="px-5 py-5 border-b border-rule">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label="Acasă"
        >
          {/* text-brand = --brand din globals.css (verde) */}
          <TreeIcon className="text-brand" />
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

      {/* Theme toggle — icon + text label */}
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
            className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-hover transition-colors text-muted hover:text-foreground font-sans text-[13px]"
          >
            {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
            <span>{resolvedTheme === "dark" ? "Mod luminos" : "Mod întunecat"}</span>
          </button>
        )}
      </div>
    </aside>
  );
}
