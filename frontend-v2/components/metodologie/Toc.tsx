"use client";

/**
 * Cuprins discret pentru pagina Metodologie: listă fixă (sticky) de ancore,
 * cu secțiunea activă evidențiată subtil pe măsură ce derulezi
 * (IntersectionObserver). Pe ecrane mici nu se afișează — secțiunile sunt
 * oricum numerotate și pagina e liniară.
 */
import * as React from "react";

import { cn } from "@/lib/utils";

export interface TocItem {
  id: string;
  label: string;
}

export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = React.useState<string>(items[0]?.id ?? "");

  React.useEffect(() => {
    const visible = new Set<string>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        // activă = prima secțiune (în ordinea paginii) aflată în fereastră
        const first = items.find((i) => visible.has(i.id));
        if (first) setActive(first.id);
      },
      // banda de „atenție": partea de sus a viewport-ului (sub bara fixă)
      { rootMargin: "-15% 0px -70% 0px" },
    );
    for (const i of items) {
      const el = document.getElementById(i.id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [items]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav
      aria-label="Cuprins"
      className="sticky top-24 hidden w-56 shrink-0 self-start lg:block"
    >
      <p className="mb-2 pl-3 text-xs font-medium text-muted-foreground">Pe această pagină</p>
      <ul className="space-y-0.5 border-l border-border text-xs">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              onClick={go(i.id)}
              className={cn(
                "-ml-px block border-l-2 py-1 pl-3 transition-colors",
                active === i.id
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
