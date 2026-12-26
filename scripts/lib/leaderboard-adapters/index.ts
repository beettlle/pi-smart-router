/**
 * Leaderboard adapter registry — SP-181 / GitHub #104.
 *
 * Maps each BenchmarkId to a stub or native adapter.
 * SP-182–SP-185 replace stubs with native parsers without reworking orchestration.
 */

import {
  BENCHMARK_IDS,
  BENCHMARK_SOURCE_URLS,
  type BenchmarkId,
} from '../../ingest-benchmark-profiles.js';

import { bfclAdapter } from './bfcl.js';
import { createFixtureShapedStubAdapter } from './fixture-shaped-stub.js';
import { livecodebenchAdapter } from './livecodebench.js';
import { swebenchVerifiedAdapter } from './swebench-verified.js';
import { terminalBenchAdapter } from './terminal-bench.js';
import type { LeaderboardAdapter } from './types.js';

export type {
  AdapterFetchContext,
  LeaderboardAdapter,
  LeaderboardFetchFn,
  LeaderboardLoadSource,
} from './types.js';

/**
 * Registry of adapters keyed by benchmark id.
 * The original four benchmarks use native adapters (SP-182–SP-185).
 * terminal_bench, terminal_bench_4, and swe_marathon have no default liveFetchUrl
 * (operator `--live-url` only); SWE-Marathon currently carries curated vendor results.
 */
export const LEADERBOARD_ADAPTERS: Readonly<Record<BenchmarkId, LeaderboardAdapter>> = {
  swebench_verified: swebenchVerifiedAdapter,
  swe_marathon: createFixtureShapedStubAdapter({
    id: 'swe_marathon',
    provenanceUrl: BENCHMARK_SOURCE_URLS.swe_marathon,
  }),
  livecodebench: livecodebenchAdapter,
  bfcl: bfclAdapter,
  terminal_bench: terminalBenchAdapter,
  // SP-333: keep 4.x mirrors separate from the legacy Terminal-Bench adapter.
  terminal_bench_4: createFixtureShapedStubAdapter({
    id: 'terminal_bench_4',
    provenanceUrl: BENCHMARK_SOURCE_URLS.terminal_bench_4,
  }),
};

export function getLeaderboardAdapter(benchmark: BenchmarkId): LeaderboardAdapter {
  return LEADERBOARD_ADAPTERS[benchmark];
}

/**
 * Default live fetch URLs from the registry (stubs omit these).
 * Distinct from human provenance URLs in {@link BENCHMARK_SOURCE_URLS}.
 */
export function getDefaultLiveFetchUrls(): Readonly<Partial<Record<BenchmarkId, string>>> {
  const urls: Partial<Record<BenchmarkId, string>> = {};
  for (const id of BENCHMARK_IDS) {
    const live = LEADERBOARD_ADAPTERS[id].liveFetchUrl;
    if (live !== undefined && live.length > 0) {
      urls[id] = live;
    }
  }
  return urls;
}
