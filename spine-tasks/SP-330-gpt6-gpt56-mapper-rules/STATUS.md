# SP-330: GPT-6 / GPT-5.6 / gpt-*-nano mapper rules — Status

**Current Step:** 3
**Status:** Complete
**Last Updated:** 2026-12-25
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** M

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] GitNexus impact + text-search corroboration
- [x] Confirm current GPT-6 UNKNOWN_DEFAULTS and gpt-5.6-luna frontier mis-tier

---

### Step 1: Pattern rules
**Status:** ✅ Complete

- [x] GPT-6 generation rules and GPT-5.6 suffix rules in first-match order
- [x] gpt-*-nano economical rule

---

### Step 2: Tests
**Status:** ✅ Complete

- [x] Tier, prefix, Bedrock, and negative cases

---

### Step 3: Testing & Verification
**Status:** ✅ Complete

- [x] Run Contract testCommand

---

## Discoveries

- GitNexus impact for `mapPiModelToProfile` and `MODEL_PATTERN_RULES` is UNKNOWN (0 graph callers); text search found direct mapper callers in the mapper, capability-scale, integration, smart-router-extension, and price-broker tests. Baseline probe confirmed GPT-6 ids use UNKNOWN_DEFAULTS and `gpt-5.6-luna` incorrectly uses FRONTIER_DEFAULTS.
- Contract lint/typecheck/targeted tests passed (125 tests). `npm run coverage:check` passed all 2,726 tests; `pi-model-mapper.ts` line coverage is 96.75%.

---

## Completion Criteria

- [x] #202 closed by generation-aware mapper rules + tests
- [x] Contract green
