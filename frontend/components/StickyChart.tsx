"use client";

/**
 * Sticky chart — coloana din dreapta a scrollytelling-ului.
 *
 * Pentru moment afișează doar id-ul secțiunii active (skeleton).
 * Pe măsură ce construim graficele, va switch-ui între ele bazat pe `activeId`.
 */
export function StickyChart({ activeId }: { activeId: string }) {
  return (
    <div className="sticky top-0 h-screen flex items-center justify-center">
      <div className="w-full h-[80vh] mx-6 rounded-md border border-[var(--rule)] bg-[var(--surface)] flex items-center justify-center">
        <div className="text-center">
          <div className="font-sans text-[10px] uppercase tracking-[0.18em] text-[var(--subtle)] mb-2">
            grafic pentru
          </div>
          <div className="font-sans text-sm tracking-wide text-[var(--muted)]">
            {activeId || "—"}
          </div>
          <div className="font-sans text-[10px] text-[var(--subtle)] mt-6 italic">
            placeholder · grafice urmează
          </div>
        </div>
      </div>
    </div>
  );
}
