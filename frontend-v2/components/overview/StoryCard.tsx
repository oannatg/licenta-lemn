/**
 * Card de INSIGHT (dreapta), pentru fiecare etapă. Iconiță discretă de bec +
 * 1–2 observații scurte care interpretează ce vede userul (NU repetă descrierea
 * de sus). În josul lui are acțiuni de navigare. Poziționarea + animația de
 * urcare sunt controlate de OverviewStory.
 */
import { ArrowDown, ArrowLeft, ArrowRight, Lightbulb } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { StoryInsight } from "@/lib/overview/story";

interface Props {
  /** acceptă orice are kicker + insights (etapă tehnică sau scenă geo/trend). */
  stage: { kicker: string; insights: StoryInsight[] };
  isFirst: boolean;
  onPrev: () => void;
  /** absent pe ULTIMUL card (Tendințe) — povestea se termină acolo, doar „Înapoi". */
  onNext?: () => void;
}

export function StoryCard({ stage, isFirst, onPrev, onNext }: Props) {
  return (
    <div className="pointer-events-auto w-[min(84vw,19rem)] rounded-2xl border border-white/10 bg-card/90 p-4 shadow-lg shadow-black/30">
      <div className="flex gap-2.5">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary/90" />
        <div className="space-y-2.5">
          {stage.insights.map((ins) => (
            <div key={ins.title}>
              <h3 className="text-sm font-semibold tracking-tight text-balance text-foreground">
                {ins.title}
              </h3>
              <p className="mt-0.5 text-[12.5px] leading-snug text-pretty text-foreground/65">
                {ins.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        {isFirst ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-xs text-foreground/50">
              <ArrowDown className="size-3.5 animate-bounce" />
              Derulează
            </span>
            <span className="grow" />
            <Button size="xs" onClick={onNext}>
              Etapa următoare
              <ArrowRight />
            </Button>
          </>
        ) : (
          <>
            <Button size="xs" variant="outline" onClick={onPrev}>
              <ArrowLeft />
              Înapoi
            </Button>
            <span className="grow" />
            {onNext && (
              <Button size="xs" onClick={onNext}>
                Înainte
                <ArrowRight />
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
