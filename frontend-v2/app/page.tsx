import fluxData from "@/data/flux_sankey.json";
import geoBaseData from "@/data/geo_base.json";
import trendBaseData from "@/data/trend_base.json";
import { OverviewStory } from "@/components/overview/OverviewStory";
import type { FluxSankeyData } from "@/lib/sankey/types";
import type { GeoBase } from "@/lib/geo/types";
import type { TrendBase } from "@/lib/trend/types";

const data = fluxData as unknown as FluxSankeyData;
const geoBase = geoBaseData as unknown as GeoBase;
const trendBase = trendBaseData as unknown as TrendBase;

export default function Home() {
  return <OverviewStory data={data} geoBase={geoBase} trendBase={trendBase} />;
}
