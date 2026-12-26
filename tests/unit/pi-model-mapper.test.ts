import { afterEach, describe, expect, it } from 'vitest';
import { KIMI_CODING_MODELS } from '@earendil-works/pi-ai/providers/kimi-coding.models';

import {
  DEFAULT_BENCHMARK_PROFILES_PATH,
  DEFAULT_CURSOR_QUOTA_COST_PER_1M,
  getBenchmarkFamilyCohortMax,
  getCapabilitySource,
  mapFleetFromRegistry,
  mapPiModelToProfile,
  resetBenchmarkProfilesCacheForTests,
  resolveBenchmarkModelId,
  scaleBenchmarkCapabilitiesToFamily,
  setBenchmarkProfilesPathForTests,
  type PiModelInput,
} from '../../src/config/pi-model-mapper.js';
import {
  ingestBenchmarkProfilesFromDir,
  parseBenchmarkProfilesArtifact,
  serializeBenchmarkProfilesArtifact,
} from '../../scripts/ingest-benchmark-profiles.js';
import {
  matchesDeepSeekAdapter,
  matchesZaiAdapter,
} from '../../src/domain/pricing/peak-pricing.js';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function makeInput(overrides: PiModelInput): PiModelInput {
  return overrides;
}

/** Pattern-family capability defaults mirrored from the mapper for SP-312 expectations. */
const FRONTIER_CAPS = { reasoning: 0.95, code_gen: 0.95, tool_use: 0.95 } as const;
const ECONOMICAL_CAPS = { reasoning: 0.7, code_gen: 0.75, tool_use: 0.7 } as const;
const CURSOR_AUTO_CAPS = { reasoning: 0.9, code_gen: 0.9, tool_use: 0.95 } as const;
const COMPOSER_CAPS = { reasoning: 0.85, code_gen: 0.95, tool_use: 0.9 } as const;

/**
 * Expected capabilities from the committed live/fixture artifact after the
 * SP-312 fairness rescale (`scaleBenchmarkCapabilitiesToFamily`) anchored at
 * the caller's pattern-family default — avoids hardcoding scores that drift on
 * refresh. The rescale invariants themselves are pinned with hand-computed
 * numbers in pi-model-mapper-capability-scale.test.ts.
 */
function expectedBenchmarkCaps(
  modelOrAlias: string,
  familyDefault: { reasoning: number; code_gen: number; tool_use: number },
): {
  reasoning: number;
  code_gen: number;
  tool_use: number;
} {
  const artifact = parseBenchmarkProfilesArtifact(
    JSON.parse(readFileSync(DEFAULT_BENCHMARK_PROFILES_PATH, 'utf8')),
  );
  const canonical = resolveBenchmarkModelId(modelOrAlias) ?? modelOrAlias;
  const row = artifact.models.find((model) => model.model_id === canonical);
  if (row === undefined) {
    throw new Error(`missing benchmark row for ${modelOrAlias} (canonical ${canonical})`);
  }
  const cohortMax = getBenchmarkFamilyCohortMax(modelOrAlias);
  if (cohortMax === undefined) {
    throw new Error(`missing family cohort max for ${modelOrAlias}`);
  }
  return scaleBenchmarkCapabilitiesToFamily(row.capabilities, familyDefault, cohortMax);
}

afterEach(() => {
  resetBenchmarkProfilesCacheForTests();
});

describe('mapPiModelToProfile', () => {
  describe('Claude family', () => {
    it('maps claude-opus to frontier tier', () => {
      const expected = expectedBenchmarkCaps('claude-opus-4', FRONTIER_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-opus-4' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      // Alias → claude-opus-4-5 benchmark row (not pattern 0.95)
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.pricing.fallback_cost_per_1m).toBe(3.0);
    });

    it('maps claude-sonnet to frontier tier', () => {
      const expected = expectedBenchmarkCaps('claude-3.5-sonnet', FRONTIER_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-3.5-sonnet' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      // Alias → claude-sonnet-4-6 benchmark row
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capability_source).toBe('benchmark');
    });

    it('maps claude-haiku to economical tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-3.5-haiku' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      // SP-311: checked-in artifact matches fixture ingest, which carries a
      // complete claude-3.5-haiku row → benchmark-grounded capabilities.
      const expected = expectedBenchmarkCaps('claude-3.5-haiku', ECONOMICAL_CAPS);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.8);
    });
  });

  describe('GPT family', () => {
    it('maps gpt-5.5 to frontier tier', () => {
      const expected = expectedBenchmarkCaps('gpt-5.5', FRONTIER_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'gpt-5.5' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      // Alias → gpt-5.3-codex benchmark row
      expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
      expect(profile.capability_source).toBe('benchmark');
    });

    it('maps gpt-5.1 to economical tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'gpt-5.1' }),
      );

      expect(profile.tier).toBe('economical-cloud');
    });

    it('maps gpt-5-mini to economical tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'gpt-5-mini' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.8);
    });

    it('maps gpt-5.6 to frontier tier (B: latest flagship)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'gpt-5.6' }),
      );
      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capability_source).toBe('pattern_default');
    });

    it.each(['gpt-5.6-luna', 'gpt-5.6-terra'])(
      'maps %s to economical tier ahead of the GPT-5.5+ frontier rule (SP-330)',
      (id) => {
        const profile = mapPiModelToProfile(makeInput({ provider: 'openai', id }));

        expect(profile.tier).toBe('economical-cloud');
        expect(profile.capabilities).toEqual(ECONOMICAL_CAPS);
        expect(profile.capability_source).toBe('pattern_default');
      },
    );

    it('maps gpt-5.6-sol to frontier tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'gpt-5.6-sol' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities).toEqual(FRONTIER_CAPS);
    });

    it('maps gpt-5.7 to frontier tier (B: forward-compatible)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'gpt-5.7' }),
      );
      expect(profile.tier).toBe('frontier-cloud');
    });

    it.each(['gpt-5.4-nano', 'gpt-4o-nano', 'gpt-6-nano', 'gpt-6.2-nano'])(
      'maps %s to economical defaults (SP-330)',
      (id) => {
        const profile = mapPiModelToProfile(makeInput({ provider: 'openai', id }));

        expect(profile.tier).toBe('economical-cloud');
        expect(profile.capabilities).toEqual(ECONOMICAL_CAPS);
      },
    );

    describe('GPT-6+ generation rules (SP-330 / #202)', () => {
      it.each([
        { id: 'gpt-6-astra', tier: 'frontier-cloud', capabilities: FRONTIER_CAPS },
        { id: 'gpt-7-astra', tier: 'frontier-cloud', capabilities: FRONTIER_CAPS },
        { id: 'gpt-6-terra', tier: 'economical-cloud', capabilities: ECONOMICAL_CAPS },
        { id: 'gpt-6.2-terra', tier: 'economical-cloud', capabilities: ECONOMICAL_CAPS },
        { id: 'gpt-10-luna', tier: 'economical-cloud', capabilities: ECONOMICAL_CAPS },
      ] as const)('maps $id to $tier with generation-aware defaults', (testCase) => {
        const profile = mapPiModelToProfile(
          makeInput({ provider: 'openai', id: testCase.id }),
        );

        expect(profile.tier).toBe(testCase.tier);
        expect(profile.capabilities).toEqual(testCase.capabilities);
        expect(profile.capability_source).toBe('pattern_default');
      });

      it('maps published gpt-6-luna scores to economical benchmark capabilities', () => {
        const expected = expectedBenchmarkCaps('gpt-6-luna', ECONOMICAL_CAPS);
        const profile = mapPiModelToProfile(
          makeInput({ provider: 'openai', id: 'gpt-6-luna' }),
        );

        expect(profile.tier).toBe('economical-cloud');
        expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 10);
        expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 10);
        expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 10);
        expect(profile.capability_source).toBe('benchmark');
      });

      it.each(['gpt-6.2-sol', 'openai-codex/gpt-6.2-sol'] as const)(
        'maps %s to frontier with published benchmark capabilities',
        (id) => {
          const expected = expectedBenchmarkCaps(id, FRONTIER_CAPS);
          const profile = mapPiModelToProfile(makeInput({ provider: 'openai', id }));

          expect(profile.tier).toBe('frontier-cloud');
          expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 10);
          expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 10);
          expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 10);
          expect(profile.capability_source).toBe('benchmark');
        },
      );

      it.each(['gpt-6', 'gpt-6.2', 'gpt-6-quantum'])(
        'maps unsuffixed or unknown-suffix id %s to frontier, not UNKNOWN_DEFAULTS',
        (id) => {
          const profile = mapPiModelToProfile(makeInput({ provider: 'openai', id }));

          expect(profile.tier).toBe('frontier-cloud');
          expect(profile.capabilities).toEqual(FRONTIER_CAPS);
        },
      );

      it.each([
        { id: 'gpt-6-astra-cyber', baseId: 'gpt-6-astra' },
        { id: 'gpt-6-sol-healthcare', baseId: 'gpt-6-sol' },
        { id: 'gpt-6-terra-cyber', baseId: 'gpt-6-terra' },
        { id: 'gpt-6-luna-healthcare', baseId: 'gpt-6-luna' },
        { id: 'gpt-5.6-sol-cyber', baseId: 'gpt-5.6-sol' },
        { id: 'gpt-5.6-luna-healthcare', baseId: 'gpt-5.6-luna' },
      ])('maps $id to the same tier and capabilities as $baseId', ({ id, baseId }) => {
        const variant = mapPiModelToProfile(makeInput({ provider: 'openai', id }));
        const base = mapPiModelToProfile(makeInput({ provider: 'openai', id: baseId }));

        expect(variant.tier).toBe(base.tier);
        expect(variant.capabilities).toEqual(base.capabilities);
        expect(variant.capability_source).toBe(base.capability_source);
      });

      it.each([
        { id: 'openai/gpt-6-astra', tier: 'frontier-cloud' },
        { id: 'github-copilot/gpt-6-terra', tier: 'economical-cloud' },
        { id: 'azure/gpt-6-luna', tier: 'economical-cloud' },
        { id: 'openai.gpt-6.2-sol', tier: 'frontier-cloud' },
        { id: 'us.openai.gpt-6.2-terra', tier: 'economical-cloud' },
      ] as const)('maps prefixed or Bedrock-style id $id to $tier', ({ id, tier }) => {
        const profile = mapPiModelToProfile(makeInput({ provider: 'openai', id }));

        expect(profile.tier).toBe(tier);
        expect(profile.capabilities).toEqual(
          tier === 'frontier-cloud' ? FRONTIER_CAPS : ECONOMICAL_CAPS,
        );
      });
    });
  });

  describe('Gemini family', () => {
    it('maps gemini-2.5-pro to frontier tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-2.5-pro' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
    });

    it('maps gemini-flash to economical tier', () => {
      const expected = expectedBenchmarkCaps('gemini-2.5-flash', ECONOMICAL_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-2.5-flash' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capabilities.reasoning).toBeLessThan(0.7);
      expect(profile.capability_source).toBe('benchmark');
    });

    it('maps gemini-3.1-pro-preview to frontier tier (SP-085)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-3.1-pro-preview' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      // No alias / row yet — pattern frontier defaults
      expect(profile.capabilities.reasoning).toBeGreaterThanOrEqual(0.9);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('maps generic gemini pro variants to frontier tier (SP-085)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini_3_pro_experimental' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
    });

    it('keeps gemini-3.5-flash-lite economical', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google-ai-ultra', id: 'gemini-3.5-flash-lite' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities).toEqual(ECONOMICAL_CAPS);
      expect(profile.capability_source).toBe('pattern_default');
    });
  });

  describe('Gemini 4 frontier variants (SP-332 / #203)', () => {
    it.each(['google', 'github-copilot', 'google-ai-ultra'] as const)(
      'maps %s-prefixed Carbon, Neon, and Hydrogen to frontier; Hydrogen stays frontier by operator decision',
      (provider) => {
        // Operator decision (2026-12-25): no economical Hydrogen rule. SP-334
        // benchmark grounding differentiates Hydrogen below Neon and Carbon.
        for (const modelId of [
          'gemini-4-carbon',
          'gemini-4-neon',
          'gemini-4-hydrogen',
        ] as const) {
          const profile = mapPiModelToProfile(
            makeInput({ provider, id: `${provider}/${modelId}` }),
          );

          const fleetId = `${provider}/${modelId}`;
          const expected = expectedBenchmarkCaps(fleetId, FRONTIER_CAPS);
          expect(profile.tier, fleetId).toBe('frontier-cloud');
          expect(profile.capabilities.reasoning, fleetId).toBeCloseTo(expected.reasoning, 10);
          expect(profile.capabilities.code_gen, fleetId).toBeCloseTo(expected.code_gen, 10);
          expect(profile.capabilities.tool_use, fleetId).toBeCloseTo(expected.tool_use, 10);
          expect(profile.capability_source, fleetId).toBe('benchmark');
        }
      },
    );
  });

  describe('cloud-hosted Gemma family (SP-332 / #203)', () => {
    it.each(['google', 'nvidia', 'huggingface', 'custom-cloud'] as const)(
      'maps gemma-4-31b-it on cloud provider %s to economical pattern defaults',
      (provider) => {
        const profile = mapPiModelToProfile(
          makeInput({ provider, id: 'gemma-4-31b-it' }),
        );

        expect(profile.tier).toBe('economical-cloud');
        expect(profile.capabilities).toEqual(ECONOMICAL_CAPS);
        expect(profile.capability_source).toBe('pattern_default');
        expect(profile.pricing.fallback_cost_per_1m).toBe(0.8);
      },
    );

    it.each(['lmstudio', 'ollama'] as const)(
      'keeps gemma-4-31b-it on local provider %s at zero-tier',
      (provider) => {
        const profile = mapPiModelToProfile(
          makeInput({ provider, id: 'gemma-4-31b-it' }),
        );

        expect(profile.tier).toBe('zero-tier');
        expect(profile.capabilities).toEqual({ reasoning: 0.3, code_gen: 0.6, tool_use: 0.1 });
        expect(profile.pricing.fallback_cost_per_1m).toBe(0);
        expect(profile.endpoint).toBe('http://localhost:1234/v1');
      },
    );
  });

  describe('SP-310 scoped fleet family rules (#193)', () => {
    // Operator scoped fleet (2026-10-24, ~/.pi/agent/settings.json enabledModels).
    const SCOPED_FLEET_CASES: ReadonlyArray<{
      readonly provider: string;
      readonly id: string;
      readonly tier: string;
    }> = [
      { provider: 'anthropic', id: 'claude-fable-5-1', tier: 'frontier-cloud' },
      { provider: 'anthropic', id: 'claude-haiku-5-5', tier: 'economical-cloud' },
      { provider: 'anthropic', id: 'claude-opus-5-5', tier: 'frontier-cloud' },
      { provider: 'anthropic', id: 'claude-sonnet-5-5', tier: 'frontier-cloud' },
      { provider: 'google', id: 'gemini-4-argon', tier: 'frontier-cloud' },
      { provider: 'google', id: 'gemini-4-carbon', tier: 'frontier-cloud' },
      { provider: 'google', id: 'gemini-4-hydrogen', tier: 'frontier-cloud' },
      { provider: 'google', id: 'gemini-3.1-pro-preview', tier: 'frontier-cloud' },
      { provider: 'google', id: 'gemini-3.1-pro-preview-customtools', tier: 'frontier-cloud' },
      { provider: 'google', id: 'gemini-flash-latest', tier: 'economical-cloud' },
      { provider: 'google', id: 'gemini-flash-lite-latest', tier: 'economical-cloud' },
    ];

    it.each(SCOPED_FLEET_CASES)('maps $provider/$id to $tier', ({ provider, id, tier }) => {
      const profile = mapPiModelToProfile(makeInput({ provider, id }));

      expect(profile.tier).toBe(tier);
    });

    it('no scoped Claude or Gemini id falls to UNKNOWN_DEFAULTS', () => {
      for (const { provider, id } of SCOPED_FLEET_CASES) {
        const profile = mapPiModelToProfile(makeInput({ provider, id }));

        // UNKNOWN_DEFAULTS fingerprint: 0.6 / 0.65 / 0.6
        const isUnknown =
          profile.capabilities.reasoning === 0.6 &&
          profile.capabilities.code_gen === 0.65 &&
          profile.capabilities.tool_use === 0.6;
        expect(isUnknown, `${provider}/${id} must not use UNKNOWN_DEFAULTS`).toBe(false);
      }
    });

    it('maps claude-fable-* to frontier with pattern defaults', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-fable-5-1' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBe(0.95);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('keeps claude-haiku-* economical ahead of the generic Claude rule', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-haiku-5-5' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      // SP-311: claude-haiku-5-5 aliases onto the grounded claude-haiku-4-5 row.
      const expected = expectedBenchmarkCaps('claude-haiku-5-5', ECONOMICAL_CAPS);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
    });

    it('maps a hypothetical future Claude family to frontier (claude-newfamily-6)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-newfamily-6' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBe(0.95);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('does not promote non-Anthropic ids that merely contain "claude" as a substring', () => {
      // Stet contract finding 7a99d4a: the generic Claude rule is anchored to
      // the id start (or provider/ prefix) — 'openai-claude-bridge' is not a
      // Claude model and must not inherit frontier defaults.
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'openai', id: 'openai-claude-bridge' }),
      );

      // Assert the fix directly: this id must NOT inherit the frontier
      // Claude defaults, and specifically falls back to UNKNOWN_DEFAULTS.
      expect(profile.tier).not.toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).not.toBe(0.95);
      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities.reasoning).toBe(0.6);
      expect(profile.capabilities.code_gen).toBe(0.65);
      expect(profile.capabilities.tool_use).toBe(0.6);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('still maps provider-prefixed Claude ids to frontier (anthropic/claude-newfamily-6)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'anthropic/claude-newfamily-6' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBe(0.95);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('resolves gemini-3.1-pro-preview-customtools exactly like its base id', () => {
      const base = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-3.1-pro-preview' }),
      );
      const customtools = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-3.1-pro-preview-customtools' }),
      );

      expect(customtools.tier).toBe(base.tier);
      expect(customtools.capabilities).toEqual(base.capabilities);
      expect(customtools.capability_source).toBe(base.capability_source);
    });

    it('maps gemini-4-argon to frontier with pattern defaults', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-4-argon' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBe(0.95);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it.each(['gemini-4-carbon', 'gemini-4-hydrogen'] as const)(
      'maps %s to frontier with published benchmark capabilities',
      (id) => {
        const expected = expectedBenchmarkCaps(id, FRONTIER_CAPS);
        const profile = mapPiModelToProfile(makeInput({ provider: 'google', id }));

        expect(profile.tier).toBe('frontier-cloud');
        expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 10);
        expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 10);
        expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 10);
        expect(profile.capability_source).toBe('benchmark');
      },
    );

    it('maps gemini-4-flash to economical (flash rule ahead of Gemini 4+ rule)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-4-flash' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities.reasoning).toBe(0.7);
    });

    it('maps gemini-4-lite to economical (lite rule ahead of Gemini 4+ rule)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-4-lite' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities.reasoning).toBe(0.7);
    });

    it('keeps gemini-flash-lite-latest economical', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-flash-lite-latest' }),
      );

      expect(profile.tier).toBe('economical-cloud');
    });
  });

  describe('SP-311 scoped fleet grounding (#193)', () => {
    it('grounds scoped Claude 5.x ids via same-family aliases', () => {
      setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);

      const cases = [
        { id: 'claude-opus-5-5', tier: 'frontier-cloud', family: FRONTIER_CAPS },
        { id: 'claude-sonnet-5-5', tier: 'frontier-cloud', family: FRONTIER_CAPS },
        { id: 'claude-haiku-5-5', tier: 'economical-cloud', family: ECONOMICAL_CAPS },
      ] as const;
      for (const { id, tier, family } of cases) {
        const expected = expectedBenchmarkCaps(id, family);
        const profile = mapPiModelToProfile(makeInput({ provider: 'anthropic', id }));

        expect(profile.tier, id).toBe(tier);
        expect(profile.capability_source, id).toBe('benchmark');
        expect(profile.capabilities.reasoning, id).toBeCloseTo(expected.reasoning, 4);
        expect(profile.capabilities.code_gen, id).toBeCloseTo(expected.code_gen, 4);
        expect(profile.capabilities.tool_use, id).toBeCloseTo(expected.tool_use, 4);
      }

      // Grounded scores differentiate the 5.x family instead of collapsing onto 0.95.
      const opus = mapPiModelToProfile(makeInput({ provider: 'anthropic', id: 'claude-opus-5-5' }));
      expect(opus.capabilities.reasoning).not.toBe(0.95);
      expect(resolveBenchmarkModelId('claude-haiku-5-5')).toBe('claude-haiku-4-5');
    });

    it('keeps ungrounded scoped ids on SP-310 pattern defaults', () => {
      setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);

      const fable = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-fable-5-1' }),
      );
      expect(fable.tier).toBe('frontier-cloud');
      expect(fable.capability_source).toBe('pattern_default');
      expect(fable.capabilities.reasoning).toBe(0.95);

      const argon = mapPiModelToProfile(makeInput({ provider: 'google', id: 'gemini-4-argon' }));
      expect(argon.tier).toBe('frontier-cloud');
      expect(argon.capability_source).toBe('pattern_default');

      // 3.1 preview ids stay pattern_default (coverage test pins this); customtools
      // parity keeps the variant on the same source as its base id.
      for (const id of ['gemini-3.1-pro-preview', 'gemini-3.1-pro-preview-customtools']) {
        const profile = mapPiModelToProfile(makeInput({ provider: 'google', id }));
        expect(profile.tier, id).toBe('frontier-cloud');
        expect(profile.capability_source, id).toBe('pattern_default');
      }

      for (const id of ['gemini-flash-latest', 'gemini-flash-lite-latest']) {
        const profile = mapPiModelToProfile(makeInput({ provider: 'google', id }));
        expect(profile.tier, id).toBe('economical-cloud');
        expect(profile.capability_source, id).toBe('pattern_default');
      }
    });

    it('documents ungrounded scoped ids in artifact provenance', () => {
      setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);
      const artifact = parseBenchmarkProfilesArtifact(
        JSON.parse(readFileSync(DEFAULT_BENCHMARK_PROFILES_PATH, 'utf8')),
      );
      const ungrounded = new Set(artifact.provenance.ungrounded_fleet_ids ?? []);

      for (const id of [
        'claude-fable-5-1',
        'gemini-4-argon',
        'gemini-3.1-pro-preview',
        'gemini-flash-latest',
        'gemini-flash-lite-latest',
      ]) {
        expect(ungrounded.has(id), `${id} listed in provenance.ungrounded_fleet_ids`).toBe(true);
        expect(getCapabilitySource(id), id).toBe('pattern_default');
      }
    });
  });

  describe('local providers', () => {
    it('maps lmstudio provider to zero-tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'lmstudio', id: 'local-gemma-4-7b' }),
      );

      expect(profile.tier).toBe('zero-tier');
      expect(profile.endpoint).toBe('http://localhost:1234/v1');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.0);
      expect(profile.capabilities.tool_use).toBe(0.1);
    });

    it('maps ollama provider to zero-tier', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'ollama', id: 'llama3.2:3b' }),
      );

      expect(profile.tier).toBe('zero-tier');
      expect(profile.provider).toBe('ollama');
      expect(profile.pricing.registry_key).toBe('local/free');
    });
  });

  describe('Cursor family (SP-086)', () => {
    it('maps cursor/auto to frontier tier with benchmark-grounded capabilities (SP-174)', () => {
      const expected = expectedBenchmarkCaps('cursor/auto', CURSOR_AUTO_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'cursor', id: 'cursor/auto' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      // SP-333: opaque Cursor alias → existing claude-opus-4-5 row.
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.0);
      expect(profile.pricing.quota_cost_per_1m).toBe(DEFAULT_CURSOR_QUOTA_COST_PER_1M);
      expect(profile.provider).toBe('cursor');
    });

    it('maps composer-latest to frontier tier with benchmark-grounded code_gen (SP-174)', () => {
      const expected = expectedBenchmarkCaps('composer-latest', COMPOSER_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'cursor', id: 'composer-latest' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.0);
      expect(profile.pricing.quota_cost_per_1m).toBe(DEFAULT_CURSOR_QUOTA_COST_PER_1M);
    });

    it('maps cursor/composer-latest via cursor/* rule with alias grounding', () => {
      const expected = expectedBenchmarkCaps('cursor/composer-latest', CURSOR_AUTO_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'cursor', id: 'cursor/composer-latest' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capability_source).toBe('benchmark');
    });

    it('keeps zero API fallback but virtual quota cost for cursor models (SP-096)', () => {
      const profile = mapPiModelToProfile(
        makeInput({
          provider: 'cursor',
          id: 'cursor/auto',
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.0);
      expect(profile.pricing.quota_cost_per_1m).toBe(DEFAULT_CURSOR_QUOTA_COST_PER_1M);
    });

    it('does not use UNKNOWN_DEFAULTS for cursor/auto', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'cursor', id: 'cursor/auto' }),
      );

      expect(profile.capabilities.reasoning).not.toBe(0.6);
      expect(profile.capabilities.code_gen).not.toBe(0.65);
    });

    it('maps opaque fleet id default to frontier tier with virtual quota cost (SP-098)', () => {
      const expected = expectedBenchmarkCaps('default', CURSOR_AUTO_CAPS);
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'cursor', id: 'default' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.0);
      expect(profile.pricing.quota_cost_per_1m).toBe(DEFAULT_CURSOR_QUOTA_COST_PER_1M);
    });

    it('maps default id from non-cursor providers (SP-098)', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'pi', id: 'default' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).not.toBe(0.6);
      expect(profile.capability_source).toBe('benchmark');
      expect(profile.pricing.quota_cost_per_1m).toBe(DEFAULT_CURSOR_QUOTA_COST_PER_1M);
    });
  });

  describe('peak-pricing vendor families (SP-244 / #165)', () => {
    it('maps glm-4.6 to economical tier (recognized Z.ai family, not UNKNOWN_DEFAULTS)', () => {
      const profile = mapPiModelToProfile(makeInput({ provider: 'zai', id: 'glm-4.6' }));

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capability_source).toBe('pattern_default');
      // ECONOMICAL_DEFAULTS (0.7/0.75/0.7), not UNKNOWN_DEFAULTS (0.6/0.65/0.6)
      expect(profile.capabilities.reasoning).toBe(0.7);
      expect(profile.capabilities.code_gen).toBe(0.75);
      expect(profile.capabilities.tool_use).toBe(0.7);
      expect(profile.pricing.registry_key).toBe('zai/glm-4.6');
    });

    it('maps glm-5.3-flash-style numbered ids via the glm rule', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'zai', id: 'glm-5.3-flash' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities.code_gen).toBe(0.75);
    });

    it('maps deepseek ids to economical tier (recognized DeepSeek family)', () => {
      const chat = mapPiModelToProfile(
        makeInput({ provider: 'deepseek', id: 'deepseek-chat' }),
      );
      const reasoner = mapPiModelToProfile(
        makeInput({ provider: 'deepseek', id: 'deepseek-reasoner' }),
      );

      for (const profile of [chat, reasoner]) {
        expect(profile.tier).toBe('economical-cloud');
        expect(profile.capabilities.reasoning).toBe(0.7);
        expect(profile.capability_source).toBe('pattern_default');
      }
      expect(chat.pricing.registry_key).toBe('deepseek/deepseek-chat');
    });

    it('mapped profiles satisfy the SP-243 peak-pricing adapter matching', () => {
      const glm = mapPiModelToProfile(makeInput({ provider: 'zai', id: 'glm-4.6' }));
      const deepseek = mapPiModelToProfile(
        makeInput({ provider: 'deepseek', id: 'deepseek-chat' }),
      );

      expect(matchesZaiAdapter(glm)).toBe(true);
      expect(matchesDeepSeekAdapter(deepseek)).toBe(true);
      expect(matchesZaiAdapter(deepseek)).toBe(false);
      expect(matchesDeepSeekAdapter(glm)).toBe(false);
    });
  });

  describe('MAI Code family (SP-331 / #204)', () => {
    it.each([
      { id: 'mai-code-2', tier: 'frontier-cloud', capabilities: FRONTIER_CAPS },
      {
        id: 'github-copilot/mai-code-2',
        tier: 'frontier-cloud',
        capabilities: FRONTIER_CAPS,
      },
      { id: 'mai-code-3.1', tier: 'frontier-cloud', capabilities: FRONTIER_CAPS },
      { id: 'mai-code-2-flash', tier: 'economical-cloud', capabilities: ECONOMICAL_CAPS },
      {
        id: 'github-copilot/mai-code-2-flash',
        tier: 'economical-cloud',
        capabilities: ECONOMICAL_CAPS,
      },
      { id: 'mai-code-1.1-flash', tier: 'economical-cloud', capabilities: ECONOMICAL_CAPS },
      { id: 'mai-code-1.1', tier: 'economical-cloud', capabilities: ECONOMICAL_CAPS },
    ] as const)('maps $id to $tier with MAI pattern defaults', ({ id, tier, capabilities }) => {
      const profile = mapPiModelToProfile(makeInput({ provider: 'github-copilot', id }));

      expect(profile.tier).toBe(tier);
      expect(profile.capabilities).toEqual(capabilities);
      expect(profile.capability_source).toBe('pattern_default');
    });
  });

  describe('Kimi K3 family (SP-314 / #195)', () => {
    it.each([
      { id: 'k3', fallbackCost: 9, maxInputTokens: 1_048_576, grounded: false },
      { id: 'k3-256k', fallbackCost: 9, maxInputTokens: 262_144, grounded: false },
      { id: 'k3.1-pro', fallbackCost: 6, maxInputTokens: 1_048_576, grounded: true },
      {
        id: 'k3.1-pro-highspeed',
        fallbackCost: 12,
        maxInputTokens: 1_048_576,
        grounded: true,
      },
    ] as const)(
      'maps $id to frontier tier with installed registry cost and limits',
      ({ id, fallbackCost, maxInputTokens, grounded }) => {
        const model = KIMI_CODING_MODELS[id];
        const profile = mapPiModelToProfile(
          makeInput({
            provider: model.provider,
            id: model.id,
            cost: model.cost,
            contextWindow: model.contextWindow,
            maxTokens: model.maxTokens,
          }),
        );

        expect(profile.tier).toBe('frontier-cloud');
        if (grounded) {
          const expected = expectedBenchmarkCaps(id, FRONTIER_CAPS);
          expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 10);
          expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 10);
          expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 10);
        } else {
          expect(profile.capabilities).toEqual(FRONTIER_CAPS);
        }
        expect(profile.capability_source).toBe(grounded ? 'benchmark' : 'pattern_default');
        expect(profile.pricing.fallback_cost_per_1m).toBe(
          (model.cost.input + model.cost.output) / 2,
        );
        expect(profile.pricing.fallback_cost_per_1m).toBe(fallbackCost);
        expect(profile.pi_registry_limits).toEqual({
          max_input_tokens: maxInputTokens,
          max_output_tokens: model.maxTokens,
        });
      },
    );

    it.each([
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
    ])('resolves K3.1 Pro fleet alias %s to benchmark capabilities', (id) => {
      expect(resolveBenchmarkModelId(id)).toBe('k3.1-pro');
      expect(getCapabilitySource(id)).toBe('benchmark');
    });

    it('maps the optional kimi- prefix in kimi-k3 to frontier pattern defaults', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'kimi-coding', id: 'kimi-k3' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities).toEqual(FRONTIER_CAPS);
      expect(profile.capability_source).toBe('pattern_default');
      expect(profile.pricing.fallback_cost_per_1m).toBe(3.0);
      expect(profile.pi_registry_limits).toBeUndefined();
    });

    it.each(['foo-k30', 'k30'])('keeps non-K3 id %s on UNKNOWN_DEFAULTS', (id) => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'custom-vendor', id }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities).toEqual({ reasoning: 0.6, code_gen: 0.65, tool_use: 0.6 });
      expect(profile.capability_source).toBe('pattern_default');
    });

    it.each([
      { id: 'kimi-for-coding', fallbackCost: 2.475, maxInputTokens: 1_048_576 },
      { id: 'kimi-for-coding-highspeed', fallbackCost: 4.95, maxInputTokens: 262_144 },
    ] as const)('keeps legacy id $id on UNKNOWN_DEFAULTS', ({ id, fallbackCost, maxInputTokens }) => {
      const model = KIMI_CODING_MODELS[id];
      const profile = mapPiModelToProfile(
        makeInput({
          provider: model.provider,
          id: model.id,
          cost: model.cost,
          contextWindow: model.contextWindow,
          maxTokens: model.maxTokens,
        }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities).toEqual({ reasoning: 0.6, code_gen: 0.65, tool_use: 0.6 });
      expect(profile.capability_source).toBe('pattern_default');
      expect(profile.pricing.fallback_cost_per_1m).toBe((model.cost.input + model.cost.output) / 2);
      expect(profile.pricing.fallback_cost_per_1m).toBe(fallbackCost);
      expect(profile.pi_registry_limits).toEqual({
        max_input_tokens: maxInputTokens,
        max_output_tokens: model.maxTokens,
      });
    });
  });

  describe('unknown models', () => {
    it('assigns conservative economical-cloud defaults', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'custom-vendor', id: 'mystery-model-v9' }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.capabilities.reasoning).toBeLessThan(0.7);
      expect(profile.capabilities.code_gen).toBeLessThan(0.75);
      expect(profile.pricing.fallback_cost_per_1m).toBe(1.0);
      expect(profile.id).toBe('mystery-model-v9');
      expect(profile.provider).toBe('custom-vendor');
    });
  });

  describe('benchmark-grounded capabilities (SP-136 / SP-174)', () => {
    it('uses ingest artifact scores for known benchmark model ids', () => {
      setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);
      const expected = expectedBenchmarkCaps('claude-opus-4-5', FRONTIER_CAPS);

      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-opus-4-5' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
      expect(profile.capabilities.reasoning).not.toBe(0.95);
      expect(profile.capability_source).toBe('benchmark');
    });

    it('resolves scoped-fleet alias to benchmark row (not pattern-default-only)', () => {
      setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);
      const expected = expectedBenchmarkCaps('cursor/auto', CURSOR_AUTO_CAPS);

      // Real dogfood Cursor fleet id — SP-333 keeps this opaque alias on the
      // existing claude-opus-4-5 row after retiring its gpt-5.3-codex target.
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'cursor', id: 'cursor/auto' }),
      );

      expect(profile.capability_source).toBe('benchmark');
      expect(resolveBenchmarkModelId('cursor/auto')).toBe('claude-opus-4-5');
      expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
      expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
      expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
    });

    it('falls back to regex defaults when benchmark row and alias are missing', () => {
      setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);

      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-sonnet-experimental-99' }),
      );

      expect(profile.tier).toBe('frontier-cloud');
      expect(profile.capabilities.reasoning).toBe(0.95);
      expect(profile.capabilities.code_gen).toBe(0.95);
      expect(profile.capabilities.tool_use).toBe(0.95);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('falls back to regex defaults when benchmark artifact is disabled', () => {
      setBenchmarkProfilesPathForTests(null);

      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-3.5-haiku' }),
      );

      expect(profile.capabilities.reasoning).toBe(0.7);
      expect(profile.capabilities.code_gen).toBe(0.75);
      expect(profile.capabilities.tool_use).toBe(0.7);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('falls back to regex defaults when benchmark artifact path is missing', () => {
      setBenchmarkProfilesPathForTests(join(tmpdir(), 'missing-benchmark-profiles.json'));

      const profile = mapPiModelToProfile(
        makeInput({ provider: 'google', id: 'gemini-2.5-flash' }),
      );

      expect(profile.capabilities.code_gen).toBe(0.75);
      expect(profile.capability_source).toBe('pattern_default');
    });

    it('loads custom benchmark artifact from an override path', () => {
      const dir = mkdtempSync(join(tmpdir(), 'sp136-benchmark-'));
      const artifactPath = join(dir, 'benchmark-profiles.json');
      try {
        const artifact = ingestBenchmarkProfilesFromDir('tests/fixtures/benchmark-leaderboards', {
          catalogFreezeDate: '2026-07-09',
        });
        writeFileSync(artifactPath, serializeBenchmarkProfilesArtifact(artifact), 'utf8');
        setBenchmarkProfilesPathForTests(artifactPath);

        const profile = mapPiModelToProfile(
          makeInput({ provider: 'anthropic', id: 'claude-3.5-haiku' }),
        );

        // SP-312: grounded row is rescaled onto the economical family default
        // (raw 0.5685 lifted by 0.7/cohortMax) — compare via the override cache
        const expected = expectedBenchmarkCaps('claude-3.5-haiku', ECONOMICAL_CAPS);
        expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
        expect(profile.capability_source).toBe('benchmark');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  });

  describe('profile shape', () => {
    it('preserves input id and provider on mapped profile', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-3.5-haiku', name: 'Haiku' }),
      );

      expect(profile.id).toBe('claude-3.5-haiku');
      expect(profile.provider).toBe('anthropic');
      expect(profile.pricing.registry_key).toBe('anthropic/claude-3.5-haiku');
    });
  });

  describe('registry cost pricing (SP-046)', () => {
    // Pi registry `Model.cost` is denominated per 1M tokens (SP-298), not per-token.
    const registryCost = {
      input: 0.15,
      output: 0.6,
      cacheRead: 0,
      cacheWrite: 0,
    };

    it('overrides pattern default when registry provides non-zero input/output rates', () => {
      const profile = mapPiModelToProfile(
        makeInput({
          provider: 'anthropic',
          id: 'claude-3.5-haiku',
          cost: registryCost,
        }),
      );

      expect(profile.tier).toBe('economical-cloud');
      expect(profile.pricing.fallback_cost_per_1m).toBeCloseTo(0.375, 5);
    });

    it('treats registry cost as per-1M without scaling (gpt-4o-mini, SP-298)', () => {
      const profile = mapPiModelToProfile(
        makeInput({
          provider: 'openai',
          id: 'gpt-4o-mini',
          cost: { input: 0.15, output: 0.6, cacheRead: 0, cacheWrite: 0 },
        }),
      );

      // Average of per-1M rates directly — no 1,000,000× scaling (would be 375,000).
      expect(profile.pricing.fallback_cost_per_1m).toBeCloseTo(0.375, 5);
    });

    it('keeps cost unknown when registry rates are negative sentinels (SP-298)', () => {
      const profile = mapPiModelToProfile(
        makeInput({
          provider: 'openai',
          id: 'gpt-4o-mini',
          cost: { input: -1, output: -1, cacheRead: -1, cacheWrite: -1 },
        }),
      );

      // Negative rates are unknown/sentinel — fall back to pattern default
      // (gpt-4o-mini matches no rule, so safe default FRONTIER = 1.0).
      expect(profile.pricing.fallback_cost_per_1m).toBe(1.0);
    });

    it('keeps pattern default when cost is omitted', () => {
      const profile = mapPiModelToProfile(
        makeInput({ provider: 'anthropic', id: 'claude-3.5-haiku' }),
      );

      expect(profile.pricing.fallback_cost_per_1m).toBe(0.8);
    });

    it('keeps pattern default when registry input and output are both zero', () => {
      const profile = mapPiModelToProfile(
        makeInput({
          provider: 'openai',
          id: 'gpt-5-mini',
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        }),
      );

      expect(profile.pricing.fallback_cost_per_1m).toBe(0.8);
    });

    it('leaves zero-cost local models free even when cost is present', () => {
      const profile = mapPiModelToProfile(
        makeInput({
          provider: 'ollama',
          id: 'llama3.2:3b',
          cost: registryCost,
        }),
      );

      expect(profile.tier).toBe('zero-tier');
      expect(profile.pricing.fallback_cost_per_1m).toBe(0.0);
    });
  });
});

describe('mapFleetFromRegistry', () => {
  it('maps a mixed model set to a fleet catalog', () => {
    const models: PiModelInput[] = [
      { provider: 'anthropic', id: 'claude-3.5-sonnet' },
      { provider: 'openai', id: 'gpt-5-mini' },
      { provider: 'lmstudio', id: 'local-gemma' },
      { provider: 'unknown-co', id: 'model-x' },
    ];

    const fleet = mapFleetFromRegistry(models);

    expect(fleet).toHaveLength(4);
    expect(fleet[0]!.tier).toBe('frontier-cloud');
    expect(fleet[0]!.capability_source).toBe('benchmark');
    expect(fleet[1]!.tier).toBe('economical-cloud');
    expect(fleet[1]!.capability_source).toBe('pattern_default');
    expect(fleet[2]!.tier).toBe('zero-tier');
    expect(fleet[3]!.tier).toBe('economical-cloud');
    expect(fleet.map((m) => m.id)).toEqual([
      'claude-3.5-sonnet',
      'gpt-5-mini',
      'local-gemma',
      'model-x',
    ]);
  });
});

describe('fleet benchmark aliases (SP-174)', () => {
  it('resolves common scoped-fleet ids to canonical ingest model_ids', () => {
    setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);

    expect(resolveBenchmarkModelId('claude-opus-4')).toBe('claude-opus-4-5');
    expect(resolveBenchmarkModelId('cursor/auto')).toBe('claude-opus-4-5');
    expect(resolveBenchmarkModelId('gemini-2.5-flash-preview')).toBe('gemini-2.5-flash');
    expect(resolveBenchmarkModelId('claude-opus-4-5')).toBe('claude-opus-4-5');
  });

  it('exposes capability_source via getCapabilitySource for operators', () => {
    setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);

    expect(getCapabilitySource('cursor/auto')).toBe('benchmark');
    expect(getCapabilitySource('claude-opus-4-5')).toBe('benchmark');
    expect(getCapabilitySource('mystery-model-v9')).toBe('pattern_default');
  });
});

describe('ingested fleet floors smoke (SP-180)', () => {
  it('scoped fleet ID frontier/tool_use floors reflect ingested benchmark scores', () => {
    setBenchmarkProfilesPathForTests(DEFAULT_BENCHMARK_PROFILES_PATH);
    const expected = expectedBenchmarkCaps('cursor/auto', CURSOR_AUTO_CAPS);

    // cursor/auto aliases → claude-opus-4-5 row in config/benchmark-profiles.json
    const profile = mapPiModelToProfile(
      makeInput({ provider: 'cursor', id: 'cursor/auto' }),
    );

    expect(profile.tier).toBe('frontier-cloud');
    expect(profile.capability_source).toBe('benchmark');
    // SP-312: cohort-best rows anchor at the family default — floors now
    // reflect the SP-312 rescale of ingested scores (see capability-scale tests)
    expect(profile.capabilities.tool_use).toBeCloseTo(expected.tool_use, 4);
    expect(profile.capabilities.reasoning).toBeCloseTo(expected.reasoning, 4);
    expect(profile.capabilities.code_gen).toBeCloseTo(expected.code_gen, 4);
    expect(resolveBenchmarkModelId('cursor/auto')).toBe('claude-opus-4-5');
  });
});
