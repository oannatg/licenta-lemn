"use client";

/**
 * Versiunea „povestită" a graficului de tendințe (LineChart) pentru Overview.
 *
 * - Scheletul (grid, valori pe axa Y, lunile pe axa X) e vizibil de la început —
 *   React îl randează o singură dată per dimensiune (aceeași matematică de axe
 *   ca LineChart, refolosită prin importuri).
 * - Linia se DESENEAZĂ progresiv, punct cu punct, prin handle-ul imperativ
 *   `setRevealed(count)` (count = câte luni sunt desenate, 0–12): stroke-dashoffset
 *   pe linie (normalizat la fracția de lungime reală până la punctul curent),
 *   opacity pe puncte, aria de sub linie apare la final. Fără re-render React
 *   per pas (vezi §H2 din docs/24); reversibil (rewind), ca la Sankey/hărți.
 * - Static (sneak-peek): fără hover/tooltip, fără filtre — rămân pe pagina
 *   dedicată /flux-tendinte.
 */
import * as React from "react";

import { MONTHS, compact, niceTicks } from "@/components/trend/LineChart";

export interface StoryTrendHandle {
  /** Desenează primele `count` puncte (luni); înapoi → șterge. */
  setRevealed(count: number): void;
}

interface Props {
  /** 12 valori (ianuarie→decembrie). */
  data: number[];
  reducedMotion: boolean;
}

export const StoryTrend = React.forwardRef<StoryTrendHandle, Props>(function StoryTrend(
  { data, reducedMotion }: Props,
  ref,
) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });

  // Măsurare robustă (sincron + RO + rAF) — ca la StorySankey/StoryMap.
  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setSize((p) => (p.w === r.width && p.h === r.height ? p : { w: r.width, h: r.height }));
        return true;
      }
      return false;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    let raf = 0;
    const retry = () => {
      if (!measure()) raf = requestAnimationFrame(retry);
    };
    raf = requestAnimationFrame(retry);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const { w: width, h: height } = size;

  // aceeași geometrie de axe ca LineChart (stoc → axă „zoom-ată", nu de la 0)
  const mL = 60,
    mR = 18,
    mT = 16,
    mB = 34;
  const minV = Math.min(...data);
  const maxV = Math.max(...data);
  const zoomed = minV > maxV * 0.4 && maxV > 0;
  const yLo = zoomed ? minV - (maxV - minV) * 0.25 : 0;
  const yHi = maxV + (maxV - (zoomed ? minV : 0)) * 0.1 || 1;
  const ticks = React.useMemo(() => niceTicks(yLo, yHi), [yLo, yHi]);
  const axisLo = Math.min(yLo, ticks[0]);
  const axisHi = Math.max(yHi, ticks[ticks.length - 1]);

  const plotW = Math.max(1, width - mL - mR);
  const plotH = height - mT - mB;
  const x = (i: number) => mL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v: number) => mT + plotH - ((v - axisLo) / (axisHi - axisLo || 1)) * plotH;

  const linePath = data
    .map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");

  // fracția de lungime a poliliniei până la fiecare punct (dashoffset corect:
  // segmentele NU au lungimi egale, deci count/11 ar desena cu viteze inegale)
  const lenFrac = React.useMemo(() => {
    const cum: number[] = [0];
    let total = 0;
    for (let i = 1; i < data.length; i++) {
      total += Math.hypot(x(i) - x(i - 1), y(data[i]) - y(data[i - 1]));
      cum.push(total);
    }
    return cum.map((c) => (total > 0 ? c / total : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, width, height, axisLo, axisHi]);

  // ---- desenarea progresivă, IMPERATIV (în afara React) ----
  const lineEl = React.useRef<SVGPathElement>(null);
  const areaEl = React.useRef<SVGPathElement>(null);
  const pointEls = React.useRef(new Map<number, SVGCircleElement>());
  const appliedRef = React.useRef(0); // câte puncte sunt desenate acum

  const apply = React.useCallback(
    (count: number) => {
      const c = Math.max(0, Math.min(count, data.length));
      if (lineEl.current)
        lineEl.current.style.strokeDashoffset = String(1 - (c > 0 ? lenFrac[c - 1] : 0));
      for (let i = 0; i < data.length; i++) {
        const el = pointEls.current.get(i);
        if (el) el.style.opacity = c >= i + 1 ? "1" : "0";
      }
      if (areaEl.current) areaEl.current.style.opacity = c === data.length ? "1" : "0";
    },
    [data.length, lenFrac],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      setRevealed(count: number) {
        const next = Math.max(0, Math.min(count, data.length));
        if (next === appliedRef.current) return;
        appliedRef.current = next;
        apply(next);
      },
    }),
    [apply, data.length],
  );

  // după un (re)render care reconstruiește SVG-ul (prima măsurare, resize),
  // re-aplicăm starea deja desenată (idempotent).
  React.useLayoutEffect(() => {
    apply(appliedRef.current);
  }, [apply]);

  // dwell-ul motorului e ~450ms/punct; tranziția liniară de aceeași durată face
  // desenarea să pară continuă (nu în salturi)
  const lineTransition = reducedMotion ? undefined : "stroke-dashoffset 460ms linear";
  const pointTransition = reducedMotion ? undefined : "opacity 300ms ease";
  const areaTransition = reducedMotion ? undefined : "opacity 800ms ease";

  return (
    <div ref={wrapRef} className="h-full w-full">
      {width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label="Evoluția lunară 2024 a stocurilor din depozite (m³)"
          className="block select-none"
        >
          {/* SCHELET: grid + valori pe Y */}
          <g>
            {ticks.map((t, i) => (
              <g key={i}>
                <line
                  x1={mL}
                  x2={width - mR}
                  y1={y(t)}
                  y2={y(t)}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={mL - 8}
                  y={y(t)}
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={11}
                  fill="var(--muted-foreground)"
                >
                  {compact(t)}
                </text>
              </g>
            ))}
          </g>

          {/* SCHELET: lunile pe X */}
          <g>
            {MONTHS.map((m, i) => (
              <text
                key={i}
                x={x(i)}
                y={height - mB + 18}
                textAnchor="middle"
                fontSize={11}
                fill="var(--muted-foreground)"
              >
                {m}
              </text>
            ))}
          </g>

          {/* aria de sub linie — apare doar cu linia completă */}
          <path
            ref={areaEl}
            d={`${linePath} L${x(data.length - 1)},${mT + plotH} L${x(0)},${mT + plotH} Z`}
            fill="var(--primary)"
            fillOpacity={0.07}
            style={{ opacity: 0, transition: areaTransition }}
          />

          {/* LINIA — se desenează punct cu punct (dashoffset, imperativ) */}
          <path
            ref={lineEl}
            d={linePath}
            pathLength={1}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            style={{ strokeDasharray: 1, strokeDashoffset: 1, transition: lineTransition }}
          />

          {/* PUNCTELE — apar pe măsură ce linia le atinge */}
          {data.map((v, i) => (
            <circle
              key={i}
              ref={(el) => {
                if (el) pointEls.current.set(i, el);
                else pointEls.current.delete(i);
              }}
              cx={x(i)}
              cy={y(v)}
              r={3.5}
              fill="var(--primary)"
              stroke="var(--background)"
              strokeWidth={1.5}
              style={{ opacity: 0, transition: pointTransition }}
            />
          ))}
        </svg>
      ) : (
        <div className="h-full w-full" />
      )}
    </div>
  );
});
