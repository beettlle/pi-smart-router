import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  aggregateBenchmarkProfiles,
  BENCHMARK_IDS,
  BENCHMARK_PROFILES_VERSION,
  BENCHMARK_SOURCE_URLS,
  BenchmarkIngestError,
  buildUsageText,
  DEFAULT_BENCHMARK_FIXTURES_DIR,
  DEFAULT_BENCHMARK_INGEST_NOTES,
  DEFAULT_FLEET_BENCHMARK_ALIASES,
  DEFAULT_RECORDED_LEADERBOARDS_DIR,
  DEFAULT_UNGROUNDED_FLEET_IDS,
  ingestBenchmarkProfilesFromDir,
  isToolUseBenchmark,
  normalizeBenchmarkScore,
  parseBenchmarkLeaderboardFixture,
  parseBenchmarkProfilesArtifact,
  parseIngestCliArgs,
  preserveCuratedBenchmarkRows,
  runIngestCli,
  serializeBenchmarkProfilesArtifact,
  type BenchmarkLeaderboardFixture,
  type SkippedToolCallEntry,
} from '../../scripts/ingest-benchmark-profiles.js';
import {
  fetchAllLiveLeaderboards,
  fetchLiveLeaderboardSnapshot,
  writeRecordedLeaderboardSnapshots,
} from '../../scripts/lib/benchmark-leaderboard-fetch.js';
import {
  getDefaultLiveFetchUrls,
  getLeaderboardAdapter,
  LEADERBOARD_ADAPTERS,
} from '../../scripts/lib/leaderboard-adapters/index.js';

// CWD-independent: resolved from this file, not the vitest working directory.
const CHECKED_IN_PROFILES_PATH = fileURLToPath(
  new URL('../../config/benchmark-profiles.json', import.meta.url),
);

function fixture(
  benchmark: BenchmarkLeaderboardFixture['benchmark'],
  entries: BenchmarkLeaderboardFixture['entries'],
): BenchmarkLeaderboardFixture {
  return {
    benchmark,
    source_url: `https://example.com/${benchmark}`,
    scrape_date: '2026-07-09',
    entries,
  };
}

function fullFixtureSet(): BenchmarkLeaderboardFixture[] {
  const models = ['claude-opus-4-5', 'gpt-5.3-codex'];
  return [
    fixture(
      'swebench_verified',
      models.map((model_id, index) => ({ model_id, score: 80 + index })),
    ),
    fixture(
      'terminal_bench',
      models.map((model_id, index) => ({ model_id, score: 70 + index })),
    ),
    fixture(
      'livecodebench',
      models.map((model_id, index) => ({ model_id, score: 75 + index })),
    ),
    fixture('bfcl', models.map((model_id, index) => ({ model_id, score: 85 + index }))),
  ];
}

describe('ingest-benchmark-profiles (SP-134)', () => {
  it('normalizes percentage and fractional benchmark scores', () => {
    expect(normalizeBenchmarkScore(80.9)).toBeCloseTo(0.809);
    expect(normalizeBenchmarkScore(0.809)).toBeCloseTo(0.809);
    expect(normalizeBenchmarkScore(100)).toBe(1);
    expect(normalizeBenchmarkScore(0)).toBe(0);
  });

  it('rejects out-of-range benchmark scores', () => {
    expect(() => normalizeBenchmarkScore(101)).toThrow(/<= 100/);
    expect(() => normalizeBenchmarkScore(-1)).toThrow(/>= 0/);
  });

  it('parses leaderboard fixture JSON with required fields', () => {
    const parsed = parseBenchmarkLeaderboardFixture(
      JSON.stringify(fullFixtureSet()[0]),
      'fixture.json',
    );
    expect(parsed.benchmark).toBe('swebench_verified');
    expect(parsed.entries).toHaveLength(2);
  });

  it('aggregates fixtures into normalized capability profiles with provenance', () => {
    const artifact = aggregateBenchmarkProfiles(fullFixtureSet(), {
      catalogFreezeDate: '2026-07-09',
      scrapeDate: '2026-07-09',
    });

    expect(artifact.version).toBe(BENCHMARK_PROFILES_VERSION);
    expect(artifact.provenance.catalog_freeze_date).toBe('2026-07-09');
    expect(artifact.provenance.scrape_date).toBe('2026-07-09');
    expect(artifact.provenance.source_urls.swebench_verified).toContain('swebench.com');
    expect(artifact.provenance.ingest_notes).toEqual([...DEFAULT_BENCHMARK_INGEST_NOTES]);
    expect(artifact.models).toHaveLength(2);

    const opus = artifact.models.find((row) => row.model_id === 'claude-opus-4-5');
    expect(opus).toBeDefined();
    expect(opus!.capabilities.reasoning).toBeGreaterThan(0);
    expect(opus!.capabilities.code_gen).toBeGreaterThan(0);
    expect(opus!.capabilities.tool_use).toBeGreaterThan(0);
    expect(opus!.benchmark_sources.swebench_verified?.normalized).toBeCloseTo(0.8);
    expect(opus!.benchmark_sources.bfcl?.normalized).toBeCloseTo(0.85);
  });

  it('loads checked-in fixture snapshots from the default directory', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-07-09',
    });

    expect(artifact.models.length).toBeGreaterThanOrEqual(5);
    for (const row of artifact.models) {
      expect(row.capabilities.reasoning).toBeLessThanOrEqual(1);
      expect(row.capabilities.code_gen).toBeLessThanOrEqual(1);
      expect(row.capabilities.tool_use).toBeLessThanOrEqual(1);
    }
  });

  it('checked-in artifact matches fixture ingest', () => {
    // After live refresh, committed profiles come from recorded snapshots (not fixtures).
    // Accept either source so PR fixture edits and release live refreshes both verify.
    const checkedIn = readFileSync(CHECKED_IN_PROFILES_PATH, 'utf8');
    const parsed = parseBenchmarkProfilesArtifact(JSON.parse(checkedIn));
    const options = {
      catalogFreezeDate: parsed.provenance.catalog_freeze_date,
      scrapeDate: parsed.provenance.scrape_date,
      ...(parsed.aliases !== undefined ? { aliases: parsed.aliases } : {}),
      ...(parsed.provenance.ungrounded_fleet_ids !== undefined
        ? { ungroundedFleetIds: parsed.provenance.ungrounded_fleet_ids }
        : {}),
    };
    const fixtureArtifact = ingestBenchmarkProfilesFromDir(
      DEFAULT_BENCHMARK_FIXTURES_DIR,
      options,
    );
    const fromFixtures = serializeBenchmarkProfilesArtifact(fixtureArtifact);
    const fromRecorded = serializeBenchmarkProfilesArtifact(
      preserveCuratedBenchmarkRows(
        ingestBenchmarkProfilesFromDir(DEFAULT_RECORDED_LEADERBOARDS_DIR, options),
        fixtureArtifact,
      ),
    );

    expect(
      fromFixtures === checkedIn || fromRecorded === checkedIn,
      'committed profiles must match fixture ingest or recorded ingest',
    ).toBe(true);
  });

  it('emits default fleet aliases when none are supplied (SP-174)', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-07-09',
      scrapeDate: '2026-07-09',
    });

    expect(artifact.aliases?.['claude-opus-4']).toBe('claude-opus-4-5');
    expect(artifact.aliases?.['cursor/auto']).toBe('claude-opus-4-5');
    expect(artifact.aliases?.['gemini-2.5-flash-preview']).toBe('gemini-2.5-flash');
  });

  it('preserves custom aliases when provided (SP-174)', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-07-09',
      scrapeDate: '2026-07-09',
      aliases: { 'my-fleet-id': 'claude-opus-4-5' },
    });

    expect(artifact.aliases).toEqual({ 'my-fleet-id': 'claude-opus-4-5' });
  });

  it('skips models missing a capability dimension; rejects duplicate benchmark rows', () => {
    // Full coverage for complete-model; tool_use-only for incomplete-model (live mix case).
    const mixed = [
      fixture('swebench_verified', [{ model_id: 'complete-model', score: 70 }]),
      fixture('terminal_bench', [
        { model_id: 'complete-model', score: 60 },
        { model_id: 'incomplete-model', score: 50 },
      ]),
      fixture('livecodebench', [{ model_id: 'complete-model', score: 65 }]),
      fixture('bfcl', [{ model_id: 'complete-model', score: 55 }]),
    ];
    const artifact = aggregateBenchmarkProfiles(mixed, { catalogFreezeDate: '2026-07-09' });
    expect(artifact.models.map((m) => m.model_id)).toEqual(['complete-model']);

    const duplicate = [
      ...fullFixtureSet().slice(0, 3),
      fixture('bfcl', [
        { model_id: 'claude-opus-4-5', score: 88 },
        { model_id: 'claude-opus-4-5', score: 89 },
      ]),
    ];
    expect(() =>
      aggregateBenchmarkProfiles(duplicate, { catalogFreezeDate: '2026-07-09' }),
    ).toThrow(/Duplicate bfcl entry/);
  });

  it('round-trips artifact JSON through schema validation', () => {
    const artifact = aggregateBenchmarkProfiles(fullFixtureSet(), {
      catalogFreezeDate: '2026-07-09',
    });
    const text = serializeBenchmarkProfilesArtifact(artifact);
    const parsed = parseBenchmarkProfilesArtifact(JSON.parse(text));
    expect(parsed.models).toEqual(artifact.models);
  });

  it('requires every registered benchmark fixture in a directory ingest', () => {
    for (const missing of BENCHMARK_IDS) {
      const dir = mkdtempSync(join(tmpdir(), `sp134-fixtures-${missing}-`));
      try {
        for (const benchmark of BENCHMARK_IDS) {
          if (benchmark === missing) continue;
          const fixture = fullFixtureSet().find((candidate) => candidate.benchmark === benchmark) ?? {
            benchmark,
            source_url: BENCHMARK_SOURCE_URLS[benchmark],
            scrape_date: '2026-07-10',
            entries: [{ model_id: 'model-a', score: 0.5 }],
          };
          writeFileSync(join(dir, `${benchmark}.json`), JSON.stringify(fixture));
        }
        expect(() => ingestBenchmarkProfilesFromDir(dir)).toThrow(
          new RegExp(`Missing fixture for benchmark: ${missing}`),
        );
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('wraps parse failures as BenchmarkIngestError', () => {
    expect(() => parseBenchmarkLeaderboardFixture('{', 'bad.json')).toThrow(BenchmarkIngestError);
  });

  it('identifies tool-use benchmarks for AST validation', () => {
    expect(isToolUseBenchmark('terminal_bench')).toBe(true);
    expect(isToolUseBenchmark('terminal_bench_4')).toBe(true);
    expect(isToolUseBenchmark('bfcl')).toBe(true);
    expect(isToolUseBenchmark('swebench_verified')).toBe(false);
  });

  it('skips malformed tool_call_snippet rows on tool-use benchmarks with reason codes', () => {
    const skipped: SkippedToolCallEntry[] = [];
    const fixtures: BenchmarkLeaderboardFixture[] = [
      fixture('swebench_verified', [
        { model_id: 'model-a', score: 80 },
        { model_id: 'model-b', score: 78 },
      ]),
      fixture('livecodebench', [
        { model_id: 'model-a', score: 75 },
        { model_id: 'model-b', score: 73 },
      ]),
      fixture('terminal_bench', [
        {
          model_id: 'model-a',
          score: 70,
          tool_call_snippet: JSON.stringify({
            name: 'bash',
            arguments: '{not-json',
          }),
        },
        { model_id: 'model-b', score: 72 },
      ]),
      fixture('bfcl', [
        {
          model_id: 'model-a',
          score: 85,
          tool_call_snippet: JSON.stringify({
            name: 'grep',
            arguments: { pattern: 'error', path: 'src/' },
          }),
        },
        { model_id: 'model-b', score: 88 },
      ]),
    ];

    const artifact = aggregateBenchmarkProfiles(fixtures, {
      catalogFreezeDate: '2026-07-09',
      onSkippedToolCallEntry: (entry) => skipped.push(entry),
    });

    expect(skipped).toHaveLength(1);
    expect(skipped[0]).toMatchObject({
      benchmark: 'terminal_bench',
      model_id: 'model-a',
      reasonCode: 'invalid_arguments_json',
    });
    expect(artifact.models.find((row) => row.model_id === 'model-a')).toBeDefined();
    expect(artifact.models.find((row) => row.model_id === 'model-b')).toBeDefined();
    const modelA = artifact.models.find((row) => row.model_id === 'model-a');
    expect(modelA?.benchmark_sources.terminal_bench).toBeUndefined();
    expect(modelA?.benchmark_sources.bfcl).toBeDefined();
  });

  it('accepts optional valid tool_call_snippet on tool-use benchmark rows', () => {
    const fixtures: BenchmarkLeaderboardFixture[] = [
      fixture('swebench_verified', [{ model_id: 'solo', score: 80 }]),
      fixture('terminal_bench', [
        {
          model_id: 'solo',
          score: 70,
          tool_call_snippet: JSON.stringify({
            type: 'function',
            function: { name: 'bash', arguments: '{"command":"ls"}' },
          }),
        },
      ]),
      fixture('livecodebench', [{ model_id: 'solo', score: 75 }]),
      fixture('bfcl', [{ model_id: 'solo', score: 85 }]),
    ];

    expect(() =>
      aggregateBenchmarkProfiles(fixtures, { catalogFreezeDate: '2026-07-09' }),
    ).not.toThrow();
  });
});

describe('SP-333 Terminal-Bench 4 versioning, aliases, and source freeze (#201)', () => {
  it('keeps every legacy terminal_bench score intact and grounds TB4 separately', () => {
    expect(BENCHMARK_IDS).toContain('terminal_bench');
    expect(BENCHMARK_IDS).toContain('terminal_bench_4');

    const legacyFixture = parseBenchmarkLeaderboardFixture(
      readFileSync(join(DEFAULT_BENCHMARK_FIXTURES_DIR, 'terminal_bench.json'), 'utf8'),
      'terminal_bench.json',
    );
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-12-26',
      scrapeDate: '2026-12-26',
    });

    for (const entry of legacyFixture.entries) {
      const row = artifact.models.find((model) => model.model_id === entry.model_id);
      expect(row?.benchmark_sources.terminal_bench?.raw_score, entry.model_id).toBe(entry.score);
    }

    const k31 = artifact.models.find((model) => model.model_id === 'k3.1-pro');
    expect(k31?.benchmark_sources.terminal_bench?.raw_score).toBe(59.7);
    expect(k31?.benchmark_sources.terminal_bench_4?.raw_score).toBe(63.64);
    expect(artifact.provenance.source_urls.terminal_bench_4).toBe(
      'https://www.vals.ai/benchmarks/terminal-bench-4',
    );
  });

  it('records the versioned-key decision and SWE-bench Verified freeze in provenance', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-12-26',
      scrapeDate: '2026-12-26',
    });

    expect(artifact.provenance.ingest_notes).toEqual([...DEFAULT_BENCHMARK_INGEST_NOTES]);
    expect(artifact.provenance.ingest_notes?.join(' ')).toMatch(/terminal_bench_4/);
    expect(artifact.provenance.ingest_notes?.join(' ')).toMatch(/swebench_verified is frozen/);
  });

  it('ships Copilot dotted Claude and OpenAI Codex aliases without retired gpt-5 aliases', () => {
    const expectedAliases: Readonly<Record<string, string>> = {
      'github-copilot/claude-opus-5.5': 'claude-opus-5-5',
      'github-copilot/claude-sonnet-5.5': 'claude-sonnet-5-5',
      'github-copilot/claude-haiku-5.5': 'claude-haiku-4-5',
      'openai-codex/gpt-5.3-codex': 'gpt-5.3-codex',
      'openai-codex/gpt-6.3-astra': 'gpt-6.3-astra',
      'openai-codex/gpt-6.2-sol': 'gpt-6.2-sol',
      'openai-codex/gpt-6.1-terra': 'gpt-6.1-terra',
      'openai-codex/gpt-6-luna': 'gpt-6-luna',
      'gpt-6-luna-healthcare': 'gpt-6-luna',
      'openai-codex/gpt-6-luna-healthcare': 'gpt-6-luna',
    };
    const artifact = parseBenchmarkProfilesArtifact(
      JSON.parse(readFileSync(CHECKED_IN_PROFILES_PATH, 'utf8')),
    );
    const groundedIds = new Set(artifact.models.map((model) => model.model_id));

    for (const [alias, target] of Object.entries(expectedAliases)) {
      expect(DEFAULT_FLEET_BENCHMARK_ALIASES[alias], alias).toBe(target);
      expect(artifact.aliases?.[alias], alias).toBe(target);
    }
    for (const retired of ['gpt-5', 'github-copilot/gpt-5']) {
      expect(DEFAULT_FLEET_BENCHMARK_ALIASES[retired], retired).toBeUndefined();
      expect(artifact.aliases?.[retired], retired).toBeUndefined();
    }

    // Lookup is direct (no alias-chain traversal); every target now has a row.
    for (const [alias, target] of Object.entries(artifact.aliases ?? {})) {
      expect(groundedIds.has(target), `${alias} -> ${target}`).toBe(true);
    }

    expect(DEFAULT_FLEET_BENCHMARK_ALIASES['github-copilot/claude-fable-5.2']).toBe(
      'claude-fable-5-2',
    );
    expect(artifact.aliases?.['github-copilot/claude-fable-5.2']).toBe('claude-fable-5-2');
  });

  it('keeps opaque fleet placeholders on an existing row, never a missing successor', () => {
    const artifact = parseBenchmarkProfilesArtifact(
      JSON.parse(readFileSync(CHECKED_IN_PROFILES_PATH, 'utf8')),
    );
    const groundedIds = new Set(artifact.models.map((model) => model.model_id));

    for (const alias of [
      'default',
      'cursor/auto',
      'composer-latest',
      'composer-1',
      'cursor/composer-latest',
    ]) {
      const target = DEFAULT_FLEET_BENCHMARK_ALIASES[alias];
      expect(target, alias).toBe('claude-opus-4-5');
      expect(groundedIds.has(target!), alias).toBe(true);
      expect(artifact.aliases?.[alias], alias).toBe(target);
    }
  });

  it('marks both MAI Code 2 registry forms ungrounded in defaults and artifact', () => {
    const artifact = parseBenchmarkProfilesArtifact(
      JSON.parse(readFileSync(CHECKED_IN_PROFILES_PATH, 'utf8')),
    );

    for (const id of [
      'mai-code-2',
      'mai-code-2-flash',
      'github-copilot/mai-code-2',
      'github-copilot/mai-code-2-flash',
    ]) {
      expect(DEFAULT_UNGROUNDED_FLEET_IDS, id).toContain(id);
      expect(artifact.provenance.ungrounded_fleet_ids, id).toContain(id);
      expect(DEFAULT_FLEET_BENCHMARK_ALIASES[id], id).toBeUndefined();
      expect(artifact.aliases?.[id], id).toBeUndefined();
    }
  });
});

describe('SP-334 Nov–Dec 2026 published flagship rows (#201)', () => {
  const PUBLISHED_ROWS = {
    'gpt-6.3-astra': { terminalBench4: 68.69, livebenchCoding: 88.6 },
    'gpt-6.2-sol': { terminalBench4: 60.61, livebenchCoding: 77.8 },
    'gpt-6.1-terra': { terminalBench4: 49.49, livebenchCoding: 77.7 },
    'gpt-6-luna': { terminalBench4: 13.64, livebenchCoding: 58.1 },
    'claude-fable-5-2': { terminalBench4: 65.15, livebenchCoding: 79.2 },
    'claude-opus-5-5': { terminalBench4: 65.15, livebenchCoding: 79.3 },
    'claude-sonnet-5-5': { terminalBench4: 64.14, livebenchCoding: 68.7 },
    'gemini-4-carbon': { terminalBench4: 63.13, livebenchCoding: 83.3 },
    'gemini-4-neon': { terminalBench4: 61.62, livebenchCoding: 79.0 },
    'gemini-4-hydrogen': { terminalBench4: 54.04, livebenchCoding: 68.6 },
    'glm-5.4': { terminalBench4: 41.92, livebenchCoding: 60.4 },
  } as const;

  it('ingests only published TB4 and date-frozen LiveBench Coding scores', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-12-26',
      scrapeDate: '2026-12-26',
    });

    expect(artifact.provenance.source_urls.livebench_coding).toBe(
      'https://livebench.ai/data/20261216/table.csv',
    );
    expect(artifact.provenance.ingest_notes?.join(' ')).toMatch(/livebench_coding/);
    for (const [modelId, scores] of Object.entries(PUBLISHED_ROWS)) {
      const row = artifact.models.find((model) => model.model_id === modelId);
      expect(row, modelId).toBeDefined();
      expect(row!.benchmark_sources.terminal_bench_4?.raw_score, modelId).toBe(
        scores.terminalBench4,
      );
      expect(row!.benchmark_sources.livebench_coding?.raw_score, modelId).toBe(
        scores.livebenchCoding,
      );
      expect(row!.capabilities.reasoning, modelId).toBeCloseTo(scores.terminalBench4 / 100, 10);
      expect(row!.capabilities.code_gen, modelId).toBeCloseTo(scores.livebenchCoding / 100, 10);
      expect(row!.capabilities.tool_use, modelId).toBeCloseTo(scores.terminalBench4 / 100, 10);
      // Do not mix benchmark versions or invent unavailable BFCL/LCB/SWE scores.
      expect(row!.benchmark_sources.terminal_bench, modelId).toBeUndefined();
      expect(row!.benchmark_sources.bfcl, modelId).toBeUndefined();
      expect(row!.benchmark_sources.livecodebench, modelId).toBeUndefined();
      expect(row!.benchmark_sources.swebench_verified, modelId).toBeUndefined();
    }
  });

  it('grounds newly published fleet forms and keeps MAI Code 2 ungrounded', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-12-26',
      scrapeDate: '2026-12-26',
    });
    const ungrounded = new Set(artifact.provenance.ungrounded_fleet_ids);
    const groundedIds = new Set(artifact.models.map((model) => model.model_id));

    for (const id of [
      'claude-fable-5-2',
      'github-copilot/claude-fable-5.2',
      'gemini-4-carbon',
      'google/gemini-4-carbon',
      'gemini-4-hydrogen',
      'google/gemini-4-hydrogen',
    ]) {
      expect(ungrounded, id).not.toContain(id);
    }
    for (const id of [
      'mai-code-2',
      'mai-code-2-flash',
      'github-copilot/mai-code-2',
      'github-copilot/mai-code-2-flash',
    ]) {
      expect(ungrounded, id).toContain(id);
      expect(artifact.aliases?.[id], id).toBeUndefined();
    }
    for (const [alias, target] of Object.entries(artifact.aliases ?? {})) {
      expect(groundedIds.has(target), `${alias} -> ${target}`).toBe(true);
    }
  });

  it('retargets stale preserved aliases and drops newly grounded ungrounded markers', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp334-reingest-'));
    const outputPath = join(dir, 'benchmark-profiles.json');
    try {
      const existing = aggregateBenchmarkProfiles(fullFixtureSet(), {
        catalogFreezeDate: '2026-12-25',
        aliases: {
          'claude-opus-5-5': 'claude-opus-4-5',
          'github-copilot/claude-sonnet-5.5': 'claude-sonnet-4-6',
        },
        ungroundedFleetIds: ['claude-fable-5-2', 'google/gemini-4-carbon'],
      });
      writeFileSync(outputPath, serializeBenchmarkProfilesArtifact(existing), 'utf8');

      await runIngestCli([
        '--output',
        outputPath,
        '--catalog-freeze-date',
        '2026-12-26',
        '--scrape-date',
        '2026-12-26',
      ]);
      const refreshed = parseBenchmarkProfilesArtifact(
        JSON.parse(readFileSync(outputPath, 'utf8')),
      );
      expect(refreshed.aliases?.['claude-opus-5-5']).toBe('claude-opus-5-5');
      expect(refreshed.aliases?.['github-copilot/claude-sonnet-5.5']).toBe(
        'claude-sonnet-5-5',
      );
      expect(refreshed.provenance.ungrounded_fleet_ids).not.toContain('claude-fable-5-2');
      expect(refreshed.provenance.ungrounded_fleet_ids).not.toContain('google/gemini-4-carbon');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('SP-311 scoped fleet grounding (#193)', () => {
  /** Scoped ids grounded via same-family / same-row aliases. */
  const SCOPED_GROUNDED_ALIASES: Readonly<Record<string, string>> = {
    'claude-opus-5-5': 'claude-opus-5-5',
    'claude-sonnet-5-5': 'claude-sonnet-5-5',
    'claude-haiku-5-5': 'claude-haiku-4-5',
    'anthropic/claude-opus-5-5': 'claude-opus-5-5',
    'anthropic/claude-sonnet-5-5': 'claude-sonnet-5-5',
    'anthropic/claude-haiku-5-5': 'claude-haiku-4-5',
    'google/gemini-3-pro-preview': 'gemini-3-pro-preview',
  };

  /** Scoped ids with no public leaderboard scores — SP-310 defaults by design. */
  const SCOPED_UNGROUNDED_IDS: readonly string[] = [
    'claude-fable-5-1',
    'anthropic/claude-fable-5-1',
    'gemini-3.1-pro-preview',
    'gemini-3.1-pro-preview-customtools',
    'google/gemini-3.1-pro-preview',
    'google/gemini-3.1-pro-preview-customtools',
    'gemini-4-argon',
    'google/gemini-4-argon',
    'gemini-flash-latest',
    'gemini-flash-lite-latest',
    'google/gemini-flash-latest',
    'google/gemini-flash-lite-latest',
  ];

  it('default aliases cover the grounded scoped Claude 5.x / Gemini 3 ids', () => {
    for (const [alias, target] of Object.entries(SCOPED_GROUNDED_ALIASES)) {
      expect(DEFAULT_FLEET_BENCHMARK_ALIASES[alias], alias).toBe(target);
    }
  });

  it('default ungrounded list covers the scoped ids without public scores', () => {
    for (const id of SCOPED_UNGROUNDED_IDS) {
      expect(DEFAULT_UNGROUNDED_FLEET_IDS, id).toContain(id);
    }
    // No overlap: an id is either grounded (alias) or ungrounded, never both.
    for (const id of DEFAULT_UNGROUNDED_FLEET_IDS) {
      expect(DEFAULT_FLEET_BENCHMARK_ALIASES[id], id).toBeUndefined();
    }
    // And no fleet alias may target an ungrounded id — an alias pointing at a
    // deliberately ungrounded id would ground nothing (constant-drift guard).
    for (const target of Object.values(DEFAULT_FLEET_BENCHMARK_ALIASES)) {
      expect(DEFAULT_UNGROUNDED_FLEET_IDS, `alias target ${target}`).not.toContain(target);
    }
  });

  it('checked-in artifact partitions every scoped id: aliased or listed ungrounded', () => {
    const artifactPath = CHECKED_IN_PROFILES_PATH;
    const artifact = parseBenchmarkProfilesArtifact(
      JSON.parse(readFileSync(artifactPath, 'utf8')),
    );
    const aliases = artifact.aliases ?? {};
    const directRows = new Set(artifact.models.map((model) => model.model_id));
    const ungrounded = new Set(artifact.provenance.ungrounded_fleet_ids ?? []);

    const scopedIds = [...Object.keys(SCOPED_GROUNDED_ALIASES), ...SCOPED_UNGROUNDED_IDS];
    for (const id of scopedIds) {
      const grounded = aliases[id] !== undefined || directRows.has(id);
      const listed = ungrounded.has(id);
      expect(grounded || listed, `${id} must be aliased or listed ungrounded`).toBe(true);
      expect(grounded && listed, `${id} cannot be both aliased and ungrounded`).toBe(false);
    }
  });

  it('ingests curated claude-haiku-4-5 and gemini-3-pro-preview rows from fixtures', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-11-01',
      scrapeDate: '2026-11-01',
    });

    const haiku = artifact.models.find((model) => model.model_id === 'claude-haiku-4-5');
    expect(haiku).toBeDefined();
    // SWE-bench Verified 66.6 (best Verified row) + BFCL 68.70 (best Overall Acc).
    expect(haiku!.benchmark_sources.swebench_verified?.raw_score).toBe(66.6);
    expect(haiku!.benchmark_sources.bfcl?.raw_score).toBe(68.7);
    expect(haiku!.capabilities.reasoning).toBeCloseTo(0.666, 4);
    expect(haiku!.capabilities.code_gen).toBeCloseTo(0.666, 4);
    expect(haiku!.capabilities.tool_use).toBeCloseTo(0.687, 4);

    const gemini = artifact.models.find((model) => model.model_id === 'gemini-3-pro-preview');
    expect(gemini).toBeDefined();
    // SWE-bench Verified 77.4 (best row) + BFCL 72.51 (best Overall Acc).
    expect(gemini!.benchmark_sources.swebench_verified?.raw_score).toBe(77.4);
    expect(gemini!.benchmark_sources.bfcl?.raw_score).toBe(72.51);
    expect(gemini!.capabilities.reasoning).toBeCloseTo(0.774, 4);
    expect(gemini!.capabilities.code_gen).toBeCloseTo(0.774, 4);
    expect(gemini!.capabilities.tool_use).toBeCloseTo(0.7251, 4);
  });

  it('emits default ungrounded fleet ids in provenance when none are supplied', () => {
    const artifact = aggregateBenchmarkProfiles(fullFixtureSet(), {
      catalogFreezeDate: '2026-07-09',
    });

    expect(artifact.provenance.ungrounded_fleet_ids).toEqual(
      [...DEFAULT_UNGROUNDED_FLEET_IDS].sort((a, b) => a.localeCompare(b)),
    );
  });

  it('serializes ungrounded_fleet_ids inside provenance (stable round-trip)', () => {
    const artifact = aggregateBenchmarkProfiles(fullFixtureSet(), {
      catalogFreezeDate: '2026-07-09',
    });
    const serialized = serializeBenchmarkProfilesArtifact(artifact);
    const parsed = parseBenchmarkProfilesArtifact(JSON.parse(serialized));

    expect(parsed.provenance.ungrounded_fleet_ids).toEqual(
      [...DEFAULT_UNGROUNDED_FLEET_IDS].sort((a, b) => a.localeCompare(b)),
    );
    // Serialize twice → identical bytes (stable ordering for checked-in diffs).
    expect(serializeBenchmarkProfilesArtifact(parsed)).toBe(serialized);
  });

  it('rejects artifacts where an ungrounded id is also aliased', () => {
    const artifact = aggregateBenchmarkProfiles(fullFixtureSet(), {
      catalogFreezeDate: '2026-07-09',
    });
    const bad = {
      ...JSON.parse(serializeBenchmarkProfilesArtifact(artifact)),
      provenance: {
        ...artifact.provenance,
        // claude-opus-4 is a default alias key — overlap must fail closed.
        ungrounded_fleet_ids: ['claude-opus-4'],
      },
    };

    expect(() => parseBenchmarkProfilesArtifact(bad)).toThrow(/ungrounded_fleet_ids/);
  });

  it('CLI merges seed aliases under operator-preserved aliases on re-ingest', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'benchmark-cli-alias-merge-'));
    const outputPath = join(dir, 'benchmark-profiles.json');
    try {
      // Pre-existing artifact with one operator alias (wins on conflict).
      const existing = aggregateBenchmarkProfiles(fullFixtureSet(), {
        catalogFreezeDate: '2026-07-09',
        aliases: { 'my-fleet-id': 'claude-opus-4-5' },
      });
      writeFileSync(outputPath, serializeBenchmarkProfilesArtifact(existing), 'utf8');

      await runIngestCli([
        '--output',
        outputPath,
        '--catalog-freeze-date',
        '2026-11-01',
        '--scrape-date',
        '2026-11-01',
      ]);

      const artifact = parseBenchmarkProfilesArtifact(
        JSON.parse(readFileSync(outputPath, 'utf8')),
      );
      expect(artifact.aliases?.['my-fleet-id']).toBe('claude-opus-4-5');
      // New SP-311 seed aliases land when re-ingesting an older artifact.
      expect(artifact.aliases?.['claude-opus-5-5']).toBe('claude-opus-5-5');
      expect(artifact.aliases?.['claude-haiku-5-5']).toBe('claude-haiku-4-5');
      // Ungrounded defaults are unioned with any preserved list.
      expect(artifact.provenance.ungrounded_fleet_ids).toContain('gemini-4-argon');
      expect(artifact.provenance.ungrounded_fleet_ids).toContain('claude-fable-5-1');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('SP-316 Kimi K3.1 Pro grounding (#197)', () => {
  const k31Aliases = [
    'k3.1-pro-highspeed',
    'kimi-k3.1-pro',
    'kimi-k3.1-pro-highspeed',
    'kimi-coding/k3.1-pro',
    'kimi-coding/k3.1-pro-highspeed',
    'kimi-coding/kimi-k3.1-pro',
    'kimi-coding/kimi-k3.1-pro-highspeed',
    'moonshotai/k3.1-pro',
    'moonshotai/k3.1-pro-highspeed',
    'moonshotai/kimi-k3.1-pro',
    'moonshotai/kimi-k3.1-pro-highspeed',
  ] as const;

  it('ingests independent Terminal-Bench and vendor-reported SWE-Marathon scores', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_BENCHMARK_FIXTURES_DIR, {
      catalogFreezeDate: '2026-11-16',
      scrapeDate: '2026-11-16',
    });
    const row = artifact.models.find((model) => model.model_id === 'k3.1-pro');

    expect(row).toBeDefined();
    // Legacy Terminal-Bench row remains unchanged; TB 4.0 uses its own key (SP-333).
    expect(row!.benchmark_sources.terminal_bench?.raw_score).toBe(59.7);
    expect(row!.benchmark_sources.terminal_bench_4?.raw_score).toBe(63.64);
    // Moonshot announcement, Claude Code harness; no third-party row was available.
    expect(row!.benchmark_sources.swe_marathon?.raw_score).toBe(51.7);
    expect(row!.benchmark_sources.swebench_verified).toBeUndefined();
    expect(row!.benchmark_sources.livecodebench).toBeUndefined();
    expect(row!.benchmark_sources.bfcl).toBeUndefined();
    expect(row!.capabilities.reasoning).toBe(0.5835);
    expect(row!.capabilities.code_gen).toBeCloseTo(0.517, 10);
    expect(row!.capabilities.tool_use).toBeCloseTo((0.597 + 0.6364) / 2, 10);

    const sweMarathonFixture = parseBenchmarkLeaderboardFixture(
      readFileSync(join(DEFAULT_BENCHMARK_FIXTURES_DIR, 'swe_marathon.json'), 'utf8'),
      'swe_marathon.json',
    );
    expect(sweMarathonFixture.source_url).toBe('https://www.kimi.ai/blog/kimi-k3-1-pro');
    expect(artifact.provenance.source_urls.swe_marathon).toBe(sweMarathonFixture.source_url);
  });

  it.each(k31Aliases)('resolves K3.1 Pro alias %s to the canonical row', (alias) => {
    expect(DEFAULT_FLEET_BENCHMARK_ALIASES[alias]).toBe('k3.1-pro');
  });

  it('ships every K3.1 Pro alias in the checked-in artifact', () => {
    const artifact = parseBenchmarkProfilesArtifact(
      JSON.parse(
        readFileSync(
          fileURLToPath(new URL('../../config/benchmark-profiles.json', import.meta.url)),
          'utf8',
        ),
      ),
    );

    for (const alias of k31Aliases) {
      expect(artifact.aliases?.[alias], alias).toBe('k3.1-pro');
      expect(artifact.provenance.ungrounded_fleet_ids, alias).not.toContain(alias);
    }
    expect(artifact.aliases?.['k3.1-pro']).toBeUndefined();
    expect(artifact.models.some((model) => model.model_id === 'k3.1-pro')).toBe(true);
  });

  it('documents K3 ids as ungrounded without aliasing them to K3.1 Pro', () => {
    const k3Ids = [
      'k3',
      'k3-256k',
      'kimi-k3',
      'kimi-coding/k3',
      'kimi-coding/k3-256k',
      'kimi-coding/kimi-k3',
    ] as const;
    const artifact = parseBenchmarkProfilesArtifact(
      JSON.parse(
        readFileSync(
          fileURLToPath(new URL('../../config/benchmark-profiles.json', import.meta.url)),
          'utf8',
        ),
      ),
    );

    for (const id of k3Ids) {
      expect(DEFAULT_UNGROUNDED_FLEET_IDS, id).toContain(id);
      expect(artifact.provenance.ungrounded_fleet_ids, id).toContain(id);
      expect(artifact.aliases?.[id], id).toBeUndefined();
    }
  });
});

describe('ingest-benchmark-profiles live/recorded (SP-179 / SP-181)', () => {
  it('documents --live, --recorded, and --record-dir in CLI help', () => {
    const help = buildUsageText();
    expect(help).toContain('--live');
    expect(help).toContain('--recorded');
    expect(help).toContain('--record-dir');
    expect(help).toContain('--live-url');
    expect(help).toMatch(/default = checked-in fixtures/i);
    expect(help).toMatch(/fallback/i);
  });

  it('defaults CLI mode to fixtures with no network flags', () => {
    const parsed = parseIngestCliArgs([]);
    expect(parsed.mode).toBe('fixtures');
    expect(parsed.fixturesDir).toBe(DEFAULT_BENCHMARK_FIXTURES_DIR);
  });

  it('parses --recorded to the checked-in recorded snapshot directory', () => {
    const parsed = parseIngestCliArgs(['--recorded']);
    expect(parsed.mode).toBe('recorded');
    expect(parsed.fixturesDir).toBe(DEFAULT_RECORDED_LEADERBOARDS_DIR);
  });

  it('replays checked-in recorded live snapshots offline with provenance', () => {
    const artifact = ingestBenchmarkProfilesFromDir(DEFAULT_RECORDED_LEADERBOARDS_DIR, {
      catalogFreezeDate: '2026-07-10',
      scrapeDate: '2026-07-10',
    });

    // Live mixes may skip models missing a capability dim (e.g. haiku only on TB recorded).
    expect(artifact.models.length).toBeGreaterThanOrEqual(4);
    expect(artifact.provenance.scrape_date).toBe('2026-07-10');
    expect(artifact.provenance.source_urls.swebench_verified).toBe(
      BENCHMARK_SOURCE_URLS.swebench_verified,
    );
    expect(artifact.aliases?.['claude-opus-4']).toBe('claude-opus-4-5');
    expect(artifact.aliases?.['cursor/auto']).toBe('claude-opus-4-5');

    for (const benchmark of BENCHMARK_IDS) {
      const text = readFileSync(
        join(DEFAULT_RECORDED_LEADERBOARDS_DIR, `${benchmark}.json`),
        'utf8',
      );
      const recorded = parseBenchmarkLeaderboardFixture(text, `${benchmark}.json`);
      // Recorded scrape_date advances on live refresh — assert shape, not a frozen day
      expect(recorded.scrape_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(recorded.source_url).toMatch(/^https?:\/\//);
      expect(recorded.entries.length).toBeGreaterThan(0);
    }
  });

  it('registry covers native, curated, and versioned Terminal-Bench adapters', () => {
    expect(Object.keys(LEADERBOARD_ADAPTERS).sort()).toEqual([...BENCHMARK_IDS].sort());
    expect(getDefaultLiveFetchUrls()).toEqual({
      swebench_verified:
        'https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json',
      livecodebench:
        'https://raw.githubusercontent.com/LiveCodeBench/livecodebench.github.io/main/src/mocks/performances_generation.json',
      bfcl: 'https://raw.githubusercontent.com/ShishirPatil/gorilla/gh-pages/data_overall.csv',
    });
    for (const benchmark of BENCHMARK_IDS) {
      const adapter = getLeaderboardAdapter(benchmark);
      expect(adapter.id).toBe(benchmark);
      expect(adapter.provenanceUrl).toBe(BENCHMARK_SOURCE_URLS[benchmark]);
      if (benchmark === 'swebench_verified') {
        expect(adapter.liveFetchUrl).toBe(
          'https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json',
        );
      } else if (benchmark === 'livecodebench') {
        expect(adapter.liveFetchUrl).toMatch(/performances_generation\.json$/);
      } else if (benchmark === 'bfcl') {
        expect(adapter.liveFetchUrl).toBe(
          'https://raw.githubusercontent.com/ShishirPatil/gorilla/gh-pages/data_overall.csv',
        );
      } else {
        expect(adapter.liveFetchUrl).toBeUndefined();
      }
    }
  });

  it('HTML live falls back to recorded/fixtures without corrupting output when all live fails', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp181-html-fallback-'));
    const outputPath = join(dir, 'benchmark-profiles.json');
    const recordDir = join(dir, 'recorded');
    writeFileSync(outputPath, '{"sentinel":true}\n', 'utf8');

    try {
      await runIngestCli(
        [
          '--live',
          '--record-dir',
          recordDir,
          '--output',
          outputPath,
          '--catalog-freeze-date',
          '2026-07-10',
          '--scrape-date',
          '2026-07-10',
        ],
        {
          fetchFn: async () =>
            new Response('<!DOCTYPE html><html><body>leaderboard</body></html>', {
              status: 200,
            }),
        },
      );

      const artifact = parseBenchmarkProfilesArtifact(JSON.parse(readFileSync(outputPath, 'utf8')));
      expect(artifact.provenance.scrape_date).toBe('2026-07-10');
      expect(artifact.models.length).toBeGreaterThan(0);
      const recordedFiles = readdirSync(recordDir).filter((name) => name.endsWith('.json')).sort();
      expect(recordedFiles).toEqual([
        'bfcl.json',
        'livecodebench.json',
        'swe_marathon.json',
        'swebench_verified.json',
        'terminal_bench.json',
        'terminal_bench_4.json',
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('preserves curated Claude/Gemini rows omitted by a mocked live refresh (SP-317)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp317-curated-rows-'));
    const outputPath = join(dir, 'benchmark-profiles.json');
    const recordDir = join(dir, 'recorded');
    writeFileSync(outputPath, readFileSync(CHECKED_IN_PROFILES_PATH, 'utf8'), 'utf8');
    const existing = parseBenchmarkProfilesArtifact(
      JSON.parse(readFileSync(outputPath, 'utf8')),
    );

    try {
      await runIngestCli(
        [
          '--live',
          '--record-dir',
          recordDir,
          '--output',
          outputPath,
          '--catalog-freeze-date',
          '2026-11-15',
          '--scrape-date',
          '2026-11-15',
        ],
        {
          // Force the checked-in recorded live mix, which omits both curated rows.
          fetchFn: async () =>
            new Response('<!DOCTYPE html><html><body>leaderboard</body></html>', {
              status: 200,
            }),
        },
      );

      const refreshed = parseBenchmarkProfilesArtifact(
        JSON.parse(readFileSync(outputPath, 'utf8')),
      );
      for (const modelId of ['claude-haiku-4-5', 'gemini-3-pro-preview']) {
        expect(refreshed.models.find((model) => model.model_id === modelId)).toEqual(
          existing.models.find((model) => model.model_id === modelId),
        );
      }
      expect(refreshed.models.some((model) => model.model_id === 'gpt-5.3-codex')).toBe(true);
      expect(refreshed.models.map((model) => model.model_id)).toEqual([
        'claude-3.5-haiku',
        'claude-fable-5-2',
        'claude-haiku-4-5',
        'claude-opus-4-5',
        'claude-opus-5-5',
        'claude-sonnet-4-6',
        'claude-sonnet-5-5',
        'gemini-2.5-flash',
        'gemini-3-pro-preview',
        'gemini-4-carbon',
        'gemini-4-hydrogen',
        'gemini-4-neon',
        'glm-5.4',
        'gpt-5.3-codex',
        'gpt-6-luna',
        'gpt-6.1-terra',
        'gpt-6.2-sol',
        'gpt-6.3-astra',
        'k3.1-pro',
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('live with --live-url records snapshots; empty fallback dirs fail without corrupting output', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp181-live-'));
    const outputPath = join(dir, 'benchmark-profiles.json');
    const recordDir = join(dir, 'recorded');
    const emptyFallback = join(dir, 'empty-fallback');
    writeFileSync(outputPath, '{"sentinel":true}\n', 'utf8');

    const mirrorBase = 'https://mirror.example/leaderboards';
    const liveUrlArgs = BENCHMARK_IDS.flatMap((benchmark) => [
      '--live-url',
      `${benchmark}=${mirrorBase}/${benchmark}.json`,
    ]);

    try {
      await expect(
        runIngestCli(
          ['--live', '--record-dir', recordDir, '--output', outputPath, ...liveUrlArgs],
          {
            fetchFn: async () =>
              new Response('<!DOCTYPE html><html><body>leaderboard</body></html>', {
                status: 200,
              }),
            liveFetchOptions: {
              recordedDir: emptyFallback,
              fixturesDir: emptyFallback,
            },
          },
        ),
      ).rejects.toThrow(/No leaderboard snapshot|HTML|Failed to resolve/);

      expect(readFileSync(outputPath, 'utf8')).toContain('sentinel');
      expect(() => readdirSync(recordDir)).toThrow();

      const bodies = new Map<string, string>(
        BENCHMARK_IDS.map((benchmark) => {
          if (benchmark === 'livecodebench') {
            // Native SP-183 adapter expects performances_generation.json shape.
            // Only emit models also present in stub mirrors so ingest covers all dims.
            const lcbPayload = {
              performances: [
                { model: 'Claude-Opus-4', 'pass@1': 80 },
                { model: 'Claude-Opus-4', 'pass@1': 80 },
              ],
              models: [
                { model_name: 'claude-opus-4-20250514_nothink', model_repr: 'Claude-Opus-4' },
              ],
            };
            return [`${mirrorBase}/${benchmark}.json`, JSON.stringify(lcbPayload)];
          }
          if (benchmark === 'bfcl') {
            // SP-184 native adapter expects Gorilla CSV, not fixture-shaped JSON
            const csv = [
              'Rank,Overall Acc,Model,Organization',
              '1,80%,Claude-Opus-4-5-20251101 (FC),Anthropic',
              '2,82%,gpt-5.3-codex (FC),OpenAI',
            ].join('\n');
            return [`${mirrorBase}/${benchmark}.json`, csv];
          }
          const payload: BenchmarkLeaderboardFixture = {
            benchmark,
            source_url: BENCHMARK_SOURCE_URLS[benchmark],
            scrape_date: '2026-07-10',
            entries: [
              { model_id: 'claude-opus-4-5', score: 80 },
              { model_id: 'gpt-5.3-codex', score: 82 },
            ],
          };
          return [`${mirrorBase}/${benchmark}.json`, JSON.stringify(payload)];
        }),
      );

      await runIngestCli(
        [
          '--live',
          '--record-dir',
          recordDir,
          '--output',
          outputPath,
          '--catalog-freeze-date',
          '2026-07-10',
          '--scrape-date',
          '2026-07-10',
          ...liveUrlArgs,
        ],
        {
          fetchFn: async (url) => {
            const body = bodies.get(url);
            if (body === undefined) {
              return new Response('not found', { status: 404 });
            }
            return new Response(body, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          },
          liveFetchOptions: {
            recordedDir: emptyFallback,
            fixturesDir: emptyFallback,
          },
        },
      );

      const recordedFiles = readdirSync(recordDir).filter((name) => name.endsWith('.json')).sort();
      expect(recordedFiles).toEqual([
        'bfcl.json',
        'livecodebench.json',
        'swe_marathon.json',
        'swebench_verified.json',
        'terminal_bench.json',
        'terminal_bench_4.json',
      ]);
      const recorded = parseBenchmarkLeaderboardFixture(
        readFileSync(join(recordDir, 'swebench_verified.json'), 'utf8'),
        'recorded',
      );
      expect(recorded.scrape_date).toBe('2026-07-10');
      expect(recorded.source_url).toBe(BENCHMARK_SOURCE_URLS.swebench_verified);

      const artifact = parseBenchmarkProfilesArtifact(JSON.parse(readFileSync(outputPath, 'utf8')));
      expect(artifact.provenance.scrape_date).toBe('2026-07-10');
      expect(artifact.models.length).toBe(2);
      expect(artifact.aliases?.['claude-opus-4']).toBe('claude-opus-4-5');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('mixed live success + live fail falls back per benchmark; siblings still present', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp181-mixed-'));
    const recordDir = join(dir, 'out-recorded');
    const mirrorBase = 'https://mirror.example/mixed';

    try {
      const result = await fetchAllLiveLeaderboards({
        scrapeDate: '2026-07-10',
        sourceUrls: {
          swebench_verified: `${mirrorBase}/swebench_verified.json`,
          livecodebench: `${mirrorBase}/livecodebench.json`,
          bfcl: `${mirrorBase}/bfcl.json`,
          terminal_bench: `${mirrorBase}/terminal_bench.json`,
        },
        recordedDir: DEFAULT_RECORDED_LEADERBOARDS_DIR,
        fixturesDir: DEFAULT_BENCHMARK_FIXTURES_DIR,
        fetchFn: async (url) => {
          if (url.endsWith('/swebench_verified.json')) {
            const payload: BenchmarkLeaderboardFixture = {
              benchmark: 'swebench_verified',
              source_url: BENCHMARK_SOURCE_URLS.swebench_verified,
              scrape_date: '2026-07-10',
              entries: [{ model_id: 'claude-opus-4-5', score: 91 }],
            };
            return new Response(JSON.stringify(payload), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response('<!DOCTYPE html><html></html>', { status: 200 });
        },
      });

      expect(result.fixtures).toHaveLength(BENCHMARK_IDS.length);
      expect(result.loads.map((load) => load.benchmark).sort()).toEqual([...BENCHMARK_IDS].sort());

      const byId = Object.fromEntries(
        result.loads.map((load) => [load.benchmark, load] as const),
      );
      expect(byId.swebench_verified?.source).toBe('live');
      expect(byId.swebench_verified?.fixture.entries[0]?.score).toBe(91);
      expect(byId.livecodebench?.source).not.toBe('live');
      expect(byId.bfcl?.source).not.toBe('live');
      expect(byId.terminal_bench?.source).not.toBe('live');
      expect(byId.livecodebench?.fixture.entries.length).toBeGreaterThan(0);

      writeRecordedLeaderboardSnapshots(result.fixtures, recordDir);
      expect(readdirSync(recordDir).filter((n) => n.endsWith('.json'))).toHaveLength(6);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fetchLiveLeaderboardSnapshot rejects network errors clearly', async () => {
    await expect(
      fetchLiveLeaderboardSnapshot('bfcl', {
        sourceUrls: { bfcl: 'https://mirror.example/bfcl.json' },
        fetchFn: async () => {
          throw new Error('ECONNREFUSED');
        },
      }),
    ).rejects.toThrow(/Live fetch failed for bfcl.*ECONNREFUSED/);
  });

  it('writeRecordedLeaderboardSnapshots persists scrape_date and source_url', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp179-record-'));
    try {
      const fixtures = BENCHMARK_IDS.map((benchmark) => ({
        benchmark,
        source_url: BENCHMARK_SOURCE_URLS[benchmark],
        scrape_date: '2026-07-10',
        entries: [{ model_id: 'gpt-5.3-codex', score: 80 }],
      }));
      const written = writeRecordedLeaderboardSnapshots(fixtures, dir);
      expect(written).toHaveLength(BENCHMARK_IDS.length);
      const parsed = parseBenchmarkLeaderboardFixture(
        readFileSync(join(dir, 'terminal_bench.json'), 'utf8'),
        'terminal_bench.json',
      );
      expect(parsed.scrape_date).toBe('2026-07-10');
      expect(parsed.source_url).toBe(BENCHMARK_SOURCE_URLS.terminal_bench);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
