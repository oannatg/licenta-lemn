"use client";

import { useEffect, useState } from "react";
import { BalantaChart } from "./charts/BalantaChart";
import { getBalanta } from "@/lib/data";
import type { EtapaBalanta } from "@/lib/data/types";

/**
 * Sticky chart — coloana din dreapta a scrollytelling-ului.
 *
 * Switch-uiește între componente bazat pe `activeId`. Tranziția între ele
 * e un fade liniar (vezi globals.css `.fade-layer`).
 *
 * Pe măsură ce adăugăm chart-uri pentru celelalte acte, le mapăm aici.
 */
export function StickyChart({ activeId }: { activeId: string }) {
  const [balanta, setBalanta] = useState<EtapaBalanta[]>([]);

  useEffect(() => {
    getBalanta().then(setBalanta);
  }, []);

  const showBalanta = activeId === "act-1";
  const showPlaceholder = !showBalanta;

  return (
    <div className="sticky top-0 h-screen flex items-center py-4">
      <div className="relative w-full h-[88vh] rounded-lg border border-rule bg-surface overflow-hidden">
        {/* Layer: BalantaChart (Actul 1) */}
        <div
          className="absolute inset-0 fade-layer"
          style={{
            opacity: showBalanta ? 1 : 0,
            pointerEvents: showBalanta ? "auto" : "none",
          }}
          aria-hidden={!showBalanta}
        >
          {balanta.length > 0 && <BalantaChart data={balanta} />}
        </div>

        {/* Layer: Placeholder (pentru sec țiunile fără chart încă) */}
        <div
          className="absolute inset-0 fade-layer flex items-center justify-center"
          style={{
            opacity: showPlaceholder ? 1 : 0,
            pointerEvents: showPlaceholder ? "auto" : "none",
          }}
          aria-hidden={!showPlaceholder}
        >
          <PlaceholderChart activeId={activeId} />
        </div>
      </div>
    </div>
  );
}

function PlaceholderChart({ activeId }: { activeId: string }) {
  return (
    <div className="text-center">
      <div className="font-sans text-[10px] uppercase tracking-[0.22em] text-subtle mb-2">
        Grafic pentru
      </div>
      <div className="font-sans text-sm tracking-wide text-muted">{activeId || "—"}</div>
      <div className="font-sans text-[10px] text-subtle mt-8 italic max-w-[20ch] mx-auto">
        Următorul grafic se va integra când construim acest act.
      </div>
    </div>
  );
}
