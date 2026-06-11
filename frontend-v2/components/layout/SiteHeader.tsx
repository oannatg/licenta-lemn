"use client";

/**
 * Bară de sus, identică pe tot site-ul: logo (iconiță copac + nume) în stânga,
 * meniu orizontal în dreapta. Transparentă peste fundal; capătă un voal blurat
 * după ce se derulează. Item activ derivat din rută (usePathname).
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TreePine } from "lucide-react";

import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/flux-tehnologic", label: "Flux Tehnologic" },
  { href: "/flux-geografic", label: "Flux Geografic" },
  { href: "/flux-tendinte", label: "Tendințe și evoluții" },
  { href: "/metodologie", label: "Metodologie" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);

  // pe aceeași rută, Link-ul nu face nimic → click pe logo / itemul activ sare
  // sus (pe Overview: înapoi la hero; povestea se reconstruiește de la 0 — vezi
  // „Reset la titlu" în useStoryEngine).
  const scrollTopIfSame = (href: string) => (e: React.MouseEvent) => {
    if (pathname === href) {
      e.preventDefault();
      window.scrollTo({ top: 0 });
    }
  };

  React.useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300",
        scrolled ? "border-white/10 bg-background/85" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-6 px-4 sm:px-6">
        <Link
          href="/"
          onClick={scrollTopIfSame("/")}
          className="flex shrink-0 items-center gap-2 text-foreground"
        >
          <TreePine className="size-5 text-primary" />
          <span className="text-sm font-semibold tracking-tight">Balanța lemnului</span>
        </Link>

        <nav className="ml-auto flex items-center gap-0.5 overflow-x-auto text-sm">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={scrollTopIfSame(item.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 whitespace-nowrap transition-colors",
                  active
                    ? "bg-white/10 font-medium text-foreground"
                    : "text-foreground/65 hover:bg-white/5 hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
