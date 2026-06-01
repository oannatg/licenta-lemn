"use client";

import { useEffect } from "react";
import { useInView } from "react-intersection-observer";

/**
 * Un "step" în scrollytelling — o secțiune verticală de text.
 *
 * Când intră în viewport (threshold reglat astfel încât să se considere
 * "activ" când e ~la jumătatea ecranului), apelează `onEnter(id)` pentru
 * a permite sticky chart-ului să se actualizeze.
 *
 * Pattern standard (vezi docs/13-scrollytelling-research.md §B).
 */
export function ScrollSection({
  id,
  onEnter,
  children,
}: {
  id: string;
  onEnter?: (id: string) => void;
  children: React.ReactNode;
}) {
  const { ref, inView } = useInView({
    threshold: 0,
    rootMargin: "-40% 0px -50% 0px", // activează când e în zona "centrală"
  });

  useEffect(() => {
    if (inView && onEnter) onEnter(id);
  }, [inView, id, onEnter]);

  return (
    <section
      ref={ref}
      id={id}
      data-step={inView ? "active" : "inactive"}
      className="min-h-[60vh] py-10 first:pt-8 last:pb-4 scroll-mt-8"
    >
      {children}
    </section>
  );
}
