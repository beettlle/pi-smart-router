# SP-331: Copilot MAI Code 2 mapper rules — Status

**Current Step:** 1
**Status:** In Progress
**Last Updated:** 2026-12-25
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
**Status:** 🔄 In Progress

- [ ] Flash-then-non-flash MAI rules and tests for the three ids

---

### Step 2: Testing & Verification
**Status:** ⬜ Not Started

- [ ] Run Contract testCommand

---

## Discoveries

- Preflight: `mai-code-2`, `mai-code-2-flash`, and `mai-code-1.1-flash` all resolve to UNKNOWN_DEFAULTS (`0.6/0.65/0.6`).
- GitNexus impact on `mapPiModelToProfile`: HIGH risk, 89 direct callers/tests, no affected execution flows reported; implementation stays additive and scoped to MAI rules/tests.

---

## Completion Criteria

- [ ] #204 closed by MAI mapper rules + tests
- [ ] Contract green
