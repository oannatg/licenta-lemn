/**
 * Legendă minimală pentru paginile cu descriere + grafic: doar etichete
 * (anul datelor, unitatea, sursa). Bloc centrat, text aliniat la stânga.
 */
import { cn } from "@/lib/utils";

const ITEMS: { k: string; v: string }[] = [
  { k: "2024", v: "anul datelor" },
  { k: "m³", v: "unitatea de volum" },
  { k: "SUMAL 2.0", v: "sursa datelor" },
];

export function Legend({ className }: { className?: string }) {
  return (
    <dl
      className={cn(
        "w-fit space-y-1 text-left text-xs text-foreground/55 select-none",
        className,
      )}
    >
      {ITEMS.map((it) => (
        <div key={it.k} className="flex items-baseline gap-2">
          <dt className="min-w-[4.5rem] font-mono font-medium text-foreground/85">{it.k}</dt>
          <dd className="text-foreground/50">{it.v}</dd>
        </div>
      ))}
    </dl>
  );
}
