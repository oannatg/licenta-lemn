"use client";

/**
 * Line chart SVG hand-rolled (o serie, verde), în aceeași familie vizuală ca
 * Sankey/choropleth: doar SVG + scale calculate manual. Grid orizontal, puncte,
 * guide vertical + tooltip la hover. Vezi docs/22 §E.
 */
import * as React from "react";

export const MONTHS = ["Ian", "Feb", "Mar", "Apr", "Mai", "Iun", "Iul", "Aug", "Sep", "Oct", "Noi", "Dec"];
const fullFmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);
export const compact = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e6) return new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 1 }).format(n / 1e6) + " mil.";
  if (a >= 1e3) return new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n / 1e3) + "k";
  return new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);
};

/** ticks „rotunde" între lo și hi. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (hi <= lo) hi = lo + 1;
  const span = hi - lo;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const start = Math.floor(lo / step) * step;
  const ticks: number[] = [];
  for (let t = start; t <= hi + step * 0.5; t += step) ticks.push(t);
  return ticks;
}

interface Props {
  /** 12 valori (ianuarie→decembrie). */
  data: number[];
  height?: number;
}

export function LineChart({ data, height = 420 }: Props) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  const [hover, setHover] = React.useState<number | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setWidth(e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mL = 60, mR = 18, mT = 16, mB = 34;
  // stoc-like (variație mică față de magnitudine) → axă „zoom-ată"; altfel de la 0
  const minV = Math.min(...data);
  const maxV = Math.max(...data);
  const zoomed = minV > maxV * 0.4 && maxV > 0;
  const yLo = zoomed ? minV - (maxV - minV) * 0.25 : 0;
  const yHi = maxV + (maxV - (zoomed ? minV : 0)) * 0.1 || 1;
  const ticks = niceTicks(yLo, yHi);
  const axisLo = Math.min(yLo, ticks[0]);
  const axisHi = Math.max(yHi, ticks[ticks.length - 1]);

  const plotW = Math.max(1, width - mL - mR);
  const plotH = height - mT - mB;
  const x = (i: number) => mL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v: number) => mT + plotH - ((v - axisLo) / (axisHi - axisLo || 1)) * plotH;

  const linePath = data
    .map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const px = e.clientX - rect.left;
    let best = 0, bd = Infinity;
    for (let i = 0; i < data.length; i++) {
      const d = Math.abs(px - x(i));
      if (d < bd) { bd = d; best = i; }
    }
    setHover(best);
  };

  return (
    <div ref={ref} className="w-full">
      {width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label="Grafic de evoluție lunară (m³)"
          className="block select-none"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {/* grid + y labels */}
          <g>
            {ticks.map((t, i) => (
              <g key={i}>
                <line x1={mL} x2={width - mR} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
                <text x={mL - 8} y={y(t)} textAnchor="end" dominantBaseline="central" fontSize={11} fill="var(--muted-foreground)">
                  {compact(t)}
                </text>
              </g>
            ))}
          </g>

          {/* x labels */}
          <g>
            {MONTHS.map((m, i) => (
              <text key={i} x={x(i)} y={height - mB + 18} textAnchor="middle" fontSize={11} fill="var(--muted-foreground)">
                {m}
              </text>
            ))}
          </g>

          {/* hover guide */}
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={mT} y2={mT + plotH} stroke="var(--primary)" strokeWidth={1} strokeOpacity={0.35} />
          )}

          {/* aria sub linie (subtil) + linia */}
          <path
            d={`${linePath} L${x(data.length - 1)},${mT + plotH} L${x(0)},${mT + plotH} Z`}
            fill="var(--primary)"
            fillOpacity={0.07}
          />
          <path d={linePath} fill="none" stroke="var(--primary)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />

          {/* puncte */}
          {data.map((v, i) => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(v)}
              r={hover === i ? 5 : 3.5}
              fill="var(--primary)"
              stroke="var(--background)"
              strokeWidth={1.5}
            />
          ))}

          {/* tooltip */}
          {hover !== null && (() => {
            const tx = x(hover);
            const ty = y(data[hover]);
            const boxW = 132, boxH = 40;
            const bx = Math.min(Math.max(tx - boxW / 2, mL), width - mR - boxW);
            const by = Math.max(ty - boxH - 12, 2);
            return (
              <g style={{ pointerEvents: "none" }}>
                <rect x={bx} y={by} width={boxW} height={boxH} rx={6} fill="var(--popover)" stroke="var(--border)" />
                <text x={bx + 10} y={by + 15} fontSize={11} fill="var(--muted-foreground)">{MONTHS[hover]} 2024</text>
                <text x={bx + 10} y={by + 31} fontSize={12.5} fontWeight={600} fill="var(--foreground)">
                  {fullFmt(data[hover])} m³
                </text>
              </g>
            );
          })()}
        </svg>
      ) : (
        <div style={{ height }} className="flex items-center justify-center text-sm text-muted-foreground">
          Se încarcă graficul…
        </div>
      )}
    </div>
  );
}
