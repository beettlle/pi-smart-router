# SP-332: Gemini 4 tests and cloud-hosted Gemma ids — Status

**Current Step:** 2
**Status:** In Progress
**Last Updated:** 2026-12-26
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** S

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm Gemini 4 ids already frontier
- [x] Confirm cloud gemma ids currently UNKNOWN_DEFAULTS

---

### Step 1: Implementation
**Status:** ✅ Complete

- [x] Cloud gemma economical rule
- [x] Gemini 4 prefix tests; Hydrogen stays frontier

---

### Step 2: Testing & Verification
**Status:** 🔄 In Progress

- [ ] Run Contract testCommand

---

## Discoveries

- Preflight with benchmark grounding disabled confirmed `gemini-4-{carbon,neon,hydrogen}` use frontier pattern defaults and cloud `gemma-4-31b-it` uses UNKNOWN_DEFAULTS (`0.6/0.65/0.6`).
- GitNexus impact: `mapPiModelToProfile` HIGH (89 direct callers, primarily tests); `MODEL_PATTERN_RULES` UNKNOWN, corroborated by text search as used by `matchPatternRules` and benchmark cohort grouping.

---

## Completion Criteria

- [ ] #203 closed; Hydrogen remains frontier; cloud Gemma mapped
- [ ] Contract green
