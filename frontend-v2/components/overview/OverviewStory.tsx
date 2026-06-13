"use client";

/**
 * Pagina principală (Overview) — scrollytelling pe „pânză fixă".
 * Trei capitole, în continuare:
 *  1. Flux tehnologic — diagrama Sankey se întregește pe etape (vezi useStoryEngine).
 *  2. Flux geografic — pagină de tranziție → harta lumii (exporturi, colorare
 *     progresivă) → crossfade pe harta României (presetul paginii dedicate:
 *     Suceava destinație, restul după cât lemn trimit către ea).
 *  3. Tendințe — pagină de tranziție → scheletul graficului (axe + valori) →
 *     linia stocurilor din depozite se desenează lună cu lună (presetul implicit
 *     al paginii dedicate).
 * Card de insight pe dreapta peste tot. Fără filtre (rămân pe paginile dedicate).
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Legend } from "@/components/overview/Legend";
import { StoryCard } from "@/components/overview/StoryCard";
import { StorySankey, type StorySankeyHandle } from "@/components/overview/StorySankey";
import { StoryMap, type StoryMapHandle } from "@/components/overview/StoryMap";
import { StoryTrend, type StoryTrendHandle } from "@/components/overview/StoryTrend";
import { useStoryEngine } from "@/components/overview/useStoryEngine";
import { HERO_TITLE, STAGES, STORY_CTA, type StoryStageDef } from "@/lib/overview/story";
import {
  GEO_CTA,
  GEO_ROMANIA_ISO,
  GEO_SCENES,
  GEO_TRANSITION_TITLE,
  countyFocusData,
  worldExportData,
} from "@/lib/overview/geo-story";
import {
  TREND_CTA,
  TREND_SCENE,
  TREND_TRANSITION_TITLE,
  trendDefaultSeries,
} from "@/lib/overview/trend-story";
import type { FluxSankeyData } from "@/lib/sankey/types";
import type { GeoBase } from "@/lib/geo/types";
import type { TrendBase } from "@/lib/trend/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Topo = any;

export function OverviewStory({
  data,
  geoBase,
  trendBase,
}: {
  data: FluxSankeyData;
  geoBase: GeoBase;
  trendBase: TrendBase;
}) {
  const worldData = React.useMemo(() => worldExportData(geoBase), [geoBase]);
  const countyData = React.useMemo(() => countyFocusData(geoBase), [geoBase]);
  const trendData = React.useMemo(() => trendDefaultSeries(trendBase), [trendBase]);

  // handle-urile imperative ale vizualurilor — întregirea progresivă se scrie
  // direct pe DOM-ul lor, fără re-render React per pas (§H2, docs/24).
  const sankeyRef = React.useRef<StorySankeyHandle>(null);
  const worldMapRef = React.useRef<StoryMapHandle>(null);
  const roMapRef = React.useRef<StoryMapHandle>(null);
  const trendRef = React.useRef<StoryTrendHandle>(null);

  const {
    titleRef,
    arrowRef,
    legendRef,
    cardRefs,
    committed,
    done,
    reducedMotion,
    scrollToStage,
    spacerVh,
    syncReveals,
    transTitleRef,
    transArrowRef,
    sankeyWrapRef,
    worldWrapRef,
    roWrapRef,
    geoCardRefs,
    techDescRef,
    geoDescRef,
    geoScene: geoSceneIdx,
    geoDone,
    geoScrollToScene,
    trendTitleRef,
    trendArrowRef,
    trendWrapRef,
    trendCardRef,
    trendDescRef,
    trendScene,
    trendDone,
    trendScrollTo,
  } = useStoryEngine({
    worldLen: worldData.order.length,
    roLen: countyData.order.length,
    trendLen: trendData.length,
    sankeyRef,
    worldMapRef,
    roMapRef,
    trendRef,
  });

  // geometriile (mari) se încarcă lazy; până ajungi la geo sunt gata.
  const [roTopo, setRoTopo] = React.useState<Topo>(null);
  const [worldTopo, setWorldTopo] = React.useState<Topo>(null);
  React.useEffect(() => {
    let alive = true;
    Promise.all([import("@/data/ro-counties.topo.json"), import("@/data/world.topo.json")]).then(
      ([ro, w]) => {
        if (!alive) return;
        setRoTopo(ro.default ?? ro);
        setWorldTopo(w.default ?? w);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  // hărțile se montează abia când sosește topo-ul — împingem starea curentă a
  // întregirii în handle-urile proaspăt montate (idempotent).
  React.useEffect(() => {
    syncReveals();
  }, [roTopo, worldTopo, syncReveals]);

  const techStage = committed >= 0 ? STAGES[committed] : null;
  const geoScene = geoSceneIdx >= 0 ? GEO_SCENES[geoSceneIdx] : null;

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {/* scrim jos: contrast pentru vizual */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

        {/* TITLURI (hero + tranziție) — aceeași poziție, opacități din engine */}
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <h1
            ref={titleRef}
            className="max-w-4xl text-center text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl"
            style={{ textShadow: "0 2px 32px rgba(0,0,0,0.5)" }}
          >
            {HERO_TITLE}
          </h1>
        </div>
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <h1
            ref={transTitleRef}
            className="max-w-4xl text-center text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl"
            style={{ opacity: 0, textShadow: "0 2px 32px rgba(0,0,0,0.5)" }}
          >
            {GEO_TRANSITION_TITLE}
          </h1>
        </div>
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <h1
            ref={trendTitleRef}
            className="max-w-4xl text-center text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl"
            style={{ opacity: 0, textShadow: "0 2px 32px rgba(0,0,0,0.5)" }}
          >
            {TREND_TRANSITION_TITLE}
          </h1>
        </div>

        {/* săgeți de scroll (hero + tranziții) */}
        <ScrollArrow refEl={arrowRef} onClick={() => scrollToStage(0)} />
        <ScrollArrow refEl={transArrowRef} onClick={() => geoScrollToScene(0)} hidden />
        <ScrollArrow refEl={trendArrowRef} onClick={trendScrollTo} hidden />

        {/* legendă (stânga-sus, ca logoul) */}
        <div ref={legendRef} className="absolute inset-x-0 top-[7.5rem]" style={{ opacity: 0 }}>
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
            <Legend />
          </div>
        </div>

        {/* DESCRIERI sus (tehnică + geo, fiecare cu opacitatea scenei ei) */}
        <div
          ref={techDescRef}
          className="absolute inset-x-0 top-20 flex justify-center px-6"
          style={{ opacity: 0 }}
        >
          <TopDescription
            heading={techStage?.topHeading}
            items={techStage?.topItems}
            note={techStage?.topNote}
            keyId={techStage?.id}
          />
        </div>
        <div
          ref={geoDescRef}
          className="absolute inset-x-0 top-20 flex justify-center px-6"
          style={{ opacity: 0 }}
        >
          <TopDescription heading={geoScene?.topHeading} note={geoScene?.topNote} keyId={geoScene?.id} />
        </div>
        <div
          ref={trendDescRef}
          className="absolute inset-x-0 top-20 flex justify-center px-6"
          style={{ opacity: 0 }}
        >
          <TopDescription
            heading={trendScene === 0 ? TREND_SCENE.topHeading : undefined}
            note={trendScene === 0 ? TREND_SCENE.topNote : undefined}
            keyId={TREND_SCENE.id}
          />
        </div>

        {/* VIZUAL 1 — Sankey + CTA tehnologic */}
        <div ref={sankeyWrapRef} className="absolute inset-x-0 bottom-0">
          <div className="px-3 pb-6 sm:px-6">
            {/* înălțimile vizualurilor: clamp(minim lizibil, fracție de ecran,
                plafon = ecran − zona descrierii de sus − padding-ul de jos) —
                pe ecrane scunde (laptop 14") vechiul min-h fix urca vizualul
                peste descriere */}
            <div className="h-[clamp(340px,52svh,calc(100svh_-_300px))] w-full">
              <StorySankey ref={sankeyRef} data={data} reducedMotion={reducedMotion} />
            </div>
          </div>
          <Cta cta={STORY_CTA} show={done} />
        </div>

        {/* VIZUAL 2 — harta lumii (exporturi). Stratul interior face crossfade-ul
            lume↔RO ÎN TIMP, la commit-ul scenei interne (nu pe scroll). */}
        <div ref={worldWrapRef} className="absolute inset-x-0 bottom-0" style={{ opacity: 0 }}>
          <div className="px-3 pb-6 sm:px-6">
            <div
              className="h-[clamp(320px,60svh,calc(100svh_-_290px))] w-full"
              style={{
                opacity: geoSceneIdx >= 1 ? 0 : 1,
                transition: reducedMotion ? undefined : "opacity 600ms ease",
              }}
            >
              {worldTopo && (
                <StoryMap
                  ref={worldMapRef}
                  topo={worldTopo}
                  objectName="countries"
                  projection="world"
                  keyOf={(f) => (f.id != null ? Number(f.id) : null)}
                  values={worldData.values}
                  max={worldData.max}
                  focusKey={GEO_ROMANIA_ISO}
                  order={worldData.order}
                  reducedMotion={reducedMotion}
                />
              )}
            </div>
          </div>
        </div>

        {/* VIZUAL 3 — harta României (preset Suceava) + CTA geografic.
            pb mare: CTA-ul stă la bottom-6 PESTE acest wrapper — harta trebuie
            să rămână integral vizibilă deasupra lui. */}
        <div ref={roWrapRef} className="absolute inset-x-0 bottom-0" style={{ opacity: 0 }}>
          <div className="px-3 pb-28 sm:px-6">
            {/* plafon mai strâns decât la harta lumii: sub ea mai e pb-28 (CTA) */}
            <div
              className="h-[clamp(320px,60svh,calc(100svh_-_380px))] w-full"
              style={{
                opacity: geoSceneIdx >= 1 ? 1 : 0,
                transition: reducedMotion ? undefined : "opacity 600ms ease",
              }}
            >
              {roTopo && (
                <StoryMap
                  ref={roMapRef}
                  topo={roTopo}
                  objectName="ROU_adm1"
                  projection="ro"
                  keyOf={(f) => f.properties?.cod ?? null}
                  values={countyData.values}
                  max={countyData.max}
                  focusKey={countyData.focusCod}
                  order={countyData.order}
                  reducedMotion={reducedMotion}
                />
              )}
            </div>
          </div>
          <Cta cta={GEO_CTA} show={geoDone} />
        </div>

        {/* VIZUAL 4 — graficul de tendințe (stocuri depozite) + CTA tendințe.
            pb mare: CTA-ul stă la bottom-6 PESTE wrapper — graficul rămâne
            integral vizibil deasupra lui (ca la harta României). */}
        <div ref={trendWrapRef} className="absolute inset-x-0 bottom-0" style={{ opacity: 0 }}>
          <div className="px-3 pb-28 sm:px-6">
            <div className="mx-auto h-[clamp(320px,52svh,calc(100svh_-_380px))] w-full max-w-[1200px]">
              <StoryTrend ref={trendRef} data={trendData} reducedMotion={reducedMotion} />
            </div>
          </div>
          <Cta cta={TREND_CTA} show={trendDone} />
        </div>

        {/* CARDURI de insight — dreapta (tehnice + geo + trend) */}
        {STAGES.map((s, i) => (
          <CardSlot key={s.id} cardRef={cardRefs[i]}>
            <StoryCard
              stage={s}
              isFirst={i === 0}
              onPrev={() => scrollToStage(i - 1)}
              onNext={() => scrollToStage(i + 1)}
            />
          </CardSlot>
        ))}
        {GEO_SCENES.map((s, i) => (
          <CardSlot key={s.id} cardRef={geoCardRefs[i]}>
            <StoryCard
              stage={s}
              isFirst={false}
              onPrev={() => geoScrollToScene(i - 1)}
              onNext={() => geoScrollToScene(i + 1)}
            />
          </CardSlot>
        ))}
        <CardSlot cardRef={trendCardRef}>
          <StoryCard stage={TREND_SCENE} isFirst={false} onPrev={() => geoScrollToScene(1)} />
        </CardSlot>
      </div>

      {/* spacer invizibil: lungimea de scroll */}
      <div aria-hidden style={{ height: `${spacerVh}svh` }} />
    </>
  );
}

function ScrollArrow({
  refEl,
  onClick,
  hidden,
}: {
  refEl: React.RefObject<HTMLButtonElement | null>;
  onClick: () => void;
  hidden?: boolean;
}) {
  return (
    <button
      ref={refEl}
      onClick={onClick}
      aria-label="Derulează în jos"
      className="pointer-events-auto absolute bottom-10 left-1/2 -translate-x-1/2 text-foreground/70 transition-colors hover:text-foreground"
      style={hidden ? { opacity: 0 } : undefined}
    >
      <ChevronDown className="size-8 [animation:storyArrow_0.9s_ease-in-out_infinite] motion-reduce:[animation:none]" />
    </button>
  );
}

function CardSlot({
  cardRef,
  children,
}: {
  cardRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  return (
    <div className="absolute inset-x-0 top-0 flex justify-end px-6 sm:px-10">
      <div ref={cardRef} className="will-change-transform" style={{ transform: "translateY(110vh)" }}>
        {children}
      </div>
    </div>
  );
}

function TopDescription({
  heading,
  items,
  note,
  keyId,
}: {
  heading?: string;
  items?: StoryStageDef["topItems"];
  note?: string;
  keyId?: string;
}) {
  // sub 1440px descrierea se îngustează — altfel marginea ei dreaptă se
  // întâlnea cu cardul de insight (lat de 19rem, ancorat dreapta)
  return (
    <div className="max-w-xl text-center min-[1440px]:max-w-2xl">
      {heading && (
        <div key={keyId} className="animate-in fade-in duration-500">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">{heading}</h2>
          {items && (
            <ul className="mx-auto mt-3 max-w-xl space-y-1.5 text-sm">
              {items.map((it) => (
                <li key={it.label}>
                  <span className="font-medium text-foreground">{it.label}</span>
                  <span className="text-foreground/55"> — {it.text}</span>
                </li>
              ))}
            </ul>
          )}
          {note && <p className="mx-auto mt-3 max-w-xl text-sm text-pretty text-foreground/60">{note}</p>}
        </div>
      )}
    </div>
  );
}

function Cta({
  cta,
  show,
}: {
  cta: { heading: string; body: string; button: string; href: string };
  show: boolean;
}) {
  return (
    <div
      className="absolute inset-x-0 bottom-6 flex justify-center px-4 transition-all duration-700"
      style={{
        opacity: show ? 1 : 0,
        transform: show ? "none" : "translateY(10px)",
        pointerEvents: show ? "auto" : "none",
      }}
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/12 bg-card/92 px-5 py-3 text-center shadow-2xl shadow-black/40 sm:flex-row sm:gap-5 sm:text-left">
        <p className="text-sm text-foreground/75">
          <span className="font-medium text-foreground">{cta.heading}</span> {cta.body}
        </p>
        <Button asChild className="shrink-0">
          <Link href={cta.href}>
            {cta.button}
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}
