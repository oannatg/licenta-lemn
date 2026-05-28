/**
 * API public al stratului de date.
 *
 * Componentele importă DOAR de aici: `import { getBalanta } from "@/lib/data"`.
 * Schimbarea sursei (JSON → API) se face într-un singur loc.
 */
export * from "./types";
export * from "./source-json";
