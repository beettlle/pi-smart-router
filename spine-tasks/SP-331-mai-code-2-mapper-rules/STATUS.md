# SP-331: Copilot MAI Code 2 mapper rules — Status

**Current Step:** 2
**Status:** Complete
**Last Updated:** 2026-12-26
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** S

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm MAI ids currently UNKNOWN_DEFAULTS
- [x] Read SP-330 mapper rules

---

### Step 1: Implementation
**Status:** ✅ Complete

- [x] Flash-then-non-flash MAI rules and tests for the three ids

---

### Step 2: Testing & Verification
**Status:** ✅ Complete

- [x] Run Contract testCommand

---

## Discoveries

- Preflight: `mai-code-2`, `mai-code-2-flash`, and `mai-code-1.1-flash` all resolve to UNKNOWN_DEFAULTS (`0.6/0.65/0.6`).
- GitNexus impact on `mapPiModelToProfile`: HIGH risk, 89 direct callers/tests, no affected execution flows reported; implementation stays additive and scoped to MAI rules/tests.
- The first Contract run exposed three stale SP-333 coverage assertions for retired `gpt-5` aliases. Removed those obsolete grounded-list entries/assertion from the in-scope coverage test; no benchmark rows changed.
- Contract passed: lint, typecheck, and 129/129 tests across both mapper test files.

---

## Completion Criteria

- [x] #204 closed by MAI mapper rules + tests
- [x] Contract green
