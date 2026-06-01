"use client";

import { useEffect, useState } from "react";
import { BalantaChart } from "./charts/BalantaChart";
import { CommertChart } from "./charts/CommertChart";
import { EpilogCard } from "./charts/EpilogCard";
import { JudetMap } from "./charts/JudetMap";
import { NaturaProdusChart } from "./charts/NaturaProdusChart";
import { PrologCard } from "./charts/PrologCard";
import { RecirculareChart } from "./charts/RecirculareChart";
import { getAutorizatJudet, getBalanta } from "@/lib/data";
import type { AutorizatJudet, EtapaBalanta } from "@/lib/data/types";

/**
 * Sticky chart — coloana din dreapta a scrollytelling-ului.
 *
 * Switch-uiește între componente bazat pe `activeId`, cu cross-fade liniar
 * (vezi `.fade-layer` în globals.css).
 *
 * Pe măsură ce adăugăm chart-uri pentru celelalte acte, le includem în
 * lista `LAYERS` de mai jos.
 */
export function StickyChart({ activeId }: { activeId: string }) {
  const [balanta, setBalanta] = useState<EtapaBalanta[]>([]);
  const [autorizatJudet, setAutorizatJudet] = useState<AutorizatJudet[]>([]);

  useEffect(() => {
    getBalanta().then(setBalanta);
    getAutorizatJudet().then(setAutorizatJudet);
  }, []);

  // Mapare secțiune → component. Toate layer-ele sunt mereu randate cu
  // opacity 0 → cross-fade ușor fără re-mount.
  const layers: Array<{ id: string; show: boolean; node: React.ReactNode }> = [
    {
      id: "prolog",
      show: activeId === "intro",
      node: <PrologCard />,
    },
    {
      id: "balanta",
      show: activeId === "balanta",
      node: balanta.length > 0 ? <BalantaChart data={balanta} /> : null,
    },
    {
      id: "judete",
      show: activeId === "geografie",
      node: autorizatJudet.length > 0 ? <JudetMap data={autorizatJudet} /> : null,
    },
    {
      id: "recirculare",
      show: activeId === "transformare",
      node: <RecirculareChart />,
    },
    {
      id: "natura",
      show: activeId === "interpretare",
      node: <NaturaProdusChart />,
    },
    {
      id: "commert",
      show: activeId === "comert",
      node: <CommertChart />,
    },
    {
      id: "epilog",
      show: activeId === "sinteza",
      node: <EpilogCard />,
    },
  ];
  const showPlaceholder = !layers.some((l) => l.show);

  return (
    <div className="sticky top-4 flex items-start py-4">
      <div className="relative w-full h-[calc(100vh-3rem)] max-h-[680px] rounded-lg border border-rule bg-surface overflow-hidden">
        {layers.map((l) => (
          <div
            key={l.id}
            className="absolute inset-0 fade-layer"
            style={{
              opacity: l.show ? 1 : 0,
              pointerEvents: l.show ? "auto" : "none",
            }}
            aria-hidden={!l.show}
          >
            {l.node}
          </div>
        ))}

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
