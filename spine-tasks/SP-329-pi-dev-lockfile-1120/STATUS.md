# SP-329: bump dev pi packages lockfile to 1.12.0 — Status

**Current Step:** 2
**Status:** Complete
**Last Updated:** 2026-12-25
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** S

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm npm latest for pi-ai and pi-coding-agent is 1.12.0

---

### Step 1: Implementation
**Status:** ✅ Complete

- [x] Bump both devDependencies / lockfile to 1.12.0 and npm install
- [x] Fix typecheck/test drift if any

---

### Step 2: Testing & Verification
**Status:** ✅ Complete

- [x] Run Contract testCommand
- [x] Record pi.minPiVersion decision

---

## Discoveries

- npm registry confirmed both `@earendil-works/pi-ai` and `@earendil-works/pi-coding-agent` latest stable at 1.12.0.
- `npm run typecheck` passed after the bump; no type-drift source fixes were required.
- Initial Contract run failed four Kimi K3 mapper tests: pi 1.12.0 registry `maxTokens` values now match each model's context window instead of the prior 131072 output-token expectation. Updated the test to expect `model.maxTokens`; mapper remains unchanged.
- `npx vitest run tests/unit/pi-model-mapper.test.ts`: 91/91 tests passed after the drift fix.
- Contract `testCommand` passed: typecheck, lint, and release:check (158 test files, 2698 tests; coverage 92.13%; consumer pack and functional smoke green).
- `pi.minPiVersion` remains `0.85.1`: this is a development dependency/test-registry refresh and no 1.12.x-only runtime API is required.

---

## Completion Criteria

- [x] Dev pi packages resolve to 1.12.0
- [x] Contract green; minPiVersion decision recorded
