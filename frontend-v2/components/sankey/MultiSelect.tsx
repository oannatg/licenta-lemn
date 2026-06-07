"use client";

import * as React from "react";

export interface MsOption {
  value: number;
  label: string;
}

interface Props {
  label: string;
  options: MsOption[];
  selected: Set<number>;
  onChange: (s: Set<number>) => void;
  search?: boolean;
}

/** Dropdown cu checkbox-uri + Toate/Niciuna + căutare opțională. */
export function MultiSelect({ label, options, selected, onChange, search }: Props) {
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

  const allSel = selected.size >= options.length;
  const summary = allSel ? "Toate" : selected.size === 0 ? "Niciuna" : `${selected.size} selectate`;
  const visible = q
    ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))
    : options;

  const toggle = (v: number) => {
    const s = new Set(selected);
    if (s.has(v)) s.delete(v);
    else s.add(v);
    onChange(s);
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={
          "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors " +
          (allSel ? "border-border hover:bg-muted" : "border-primary/60 bg-primary/10")
        }
      >
        <span className="text-muted-foreground">{label}:</span>
        <span className="font-medium text-foreground">{summary}</span>
        <span className="text-muted-foreground">▾</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-60 rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-lg">
          <div className="mb-2 flex gap-3 text-xs">
            <button
              onClick={() => onChange(new Set(options.map((o) => o.value)))}
              className="font-medium text-primary hover:underline"
            >
              Toate
            </button>
            <button
              onClick={() => onChange(new Set())}
              className="text-muted-foreground hover:underline"
            >
              Niciuna
            </button>
          </div>
          {search && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Caută…"
              className="mb-2 w-full rounded border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
            />
          )}
          <div className="max-h-56 overflow-y-auto">
            {visible.map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-muted"
              >
                <input
                  type="checkbox"
                  checked={selected.has(o.value)}
                  onChange={() => toggle(o.value)}
                  className="accent-[var(--primary)]"
                />
                <span className="truncate">{o.label}</span>
              </label>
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
