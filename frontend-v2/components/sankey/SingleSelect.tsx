"use client";

/**
 * Dropdown cu selecție UNICĂ, în aceeași familie vizuală ca MultiSelect:
 * eticheta În interiorul butonului („Label: Valoare ▾") și popover propriu —
 * NU <select> nativ de browser (care arăta diferit de restul filtrelor).
 * Suportă grupuri (titluri mici, ex. Intrări/Ieșiri) și căutare opțională.
 */
import * as React from "react";

export interface SsOption<V extends string | number> {
  value: V;
  label: string;
  group?: string;
}

interface Props<V extends string | number> {
  label: string;
  options: SsOption<V>[];
  value: V;
  onChange: (v: V) => void;
  search?: boolean;
}

export function SingleSelect<V extends string | number>({
  label,
  options,
  value,
  onChange,
  search,
}: Props<V>) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const current = options.find((o) => o.value === value);
  const visible = q
    ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))
    : options;

  // grupurile, în ordinea primei apariții (opțiunile fără grup — înaintea lor)
  const groups: (string | undefined)[] = [];
  for (const o of visible) if (!groups.includes(o.group)) groups.push(o.group);

  const pick = (v: V) => {
    onChange(v);
    setOpen(false);
    setQ("");
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs transition-colors hover:bg-muted"
      >
        <span className="text-muted-foreground">{label}:</span>
        <span className="font-medium text-foreground">{current?.label ?? "—"}</span>
        <span className="text-muted-foreground">▾</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-60 rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-lg">
          {search && (
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Caută…"
              className="mb-2 w-full rounded border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
            />
          )}
          <div className="max-h-64 overflow-y-auto">
            {groups.map((g) => (
              <React.Fragment key={g ?? "__none"}>
                {g && (
                  <p className="px-1.5 pt-2 pb-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase first:pt-0.5">
                    {g}
                  </p>
                )}
                {visible
                  .filter((o) => o.group === g)
                  .map((o) => (
                    <button
                      key={String(o.value)}
                      onClick={() => pick(o.value)}
                      className={
                        "flex w-full items-center justify-between gap-2 rounded px-1.5 py-1 text-left text-xs hover:bg-muted " +
                        (o.value === value ? "font-medium text-foreground" : "text-foreground/80")
                      }
                    >
                      <span className="truncate">{o.label}</span>
                      {o.value === value && <span className="text-primary">✓</span>}
                    </button>
                  ))}
              </React.Fragment>
            ))}
            {visible.length === 0 && (
              <p className="px-1.5 py-2 text-xs text-muted-foreground">Niciun rezultat.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
