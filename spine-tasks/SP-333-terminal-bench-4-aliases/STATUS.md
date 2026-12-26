# SP-333: terminal_bench_4 key, aliases, ungrounded ids — Status

**Current Step:** 3
**Status:** Complete
**Last Updated:** 2026-12-26
**Review Level:** 2
**Review Counter:** 0
**Iteration:** 0
**Size:** M

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm mixed-era terminal_bench scores
- [x] List retired gpt-5 aliases

---

### Step 1: Versioned key
**Status:** ✅ Complete

- [x] Add terminal_bench_4 without rewriting terminal_bench rows

---

### Step 2: Aliases and ungrounded ids
**Status:** ✅ Complete

- [x] Update aliases
- [x] Add mai-code ungrounded ids

---

### Step 3: Testing & Verification
**Status:** ✅ Complete

- [x] Run Contract testCommand

---

## Discoveries

- `terminal_bench` mixes pre-4.x rows (for example `gpt-5.3-codex` 74.2 and `claude-opus-4-5` 72.5) with K3.1 Pro's published Terminal-Bench 4.0 score (59.7); 4.x scores need an isolated key.
- Retired-id aliases: `gpt-5` and `github-copilot/gpt-5` target `gpt-5.3-codex`. Other aliases targeting that still-grounded legacy row are `gpt-5.5`, `gpt-5.3`, `gpt-5-codex`, `github-copilot/gpt-5-codex`, `default`, `cursor/auto`, `cursor/composer-latest`, `composer-latest`, and `composer-1`.
- GitNexus impact for `BENCHMARK_IDS`, `DEFAULT_FLEET_BENCHMARK_ALIASES`, and `DEFAULT_UNGROUNDED_FLEET_IDS` is `UNKNOWN` with zero resolved callers; text search confirmed ingest, adapter, artifact, test, and mapper consumers.
- `tests/unit/pi-model-mapper-coverage.test.ts` still asserts the retired Copilot GPT-5 alias, but that file is outside this packet's File Scope. The required contract does not run that stale assertion; SP-330 owns that test file.
- Adding a required `source_urls` enum key makes pre-SP-333 artifacts fail strict parsing; `loadBenchmarkProfilesFile` now backfills missing registered source URLs before parsing so re-ingest retains curated rows and operator settings. A CLI regression test simulates the legacy artifact.
- Step 1 verification: `npm run typecheck`, `npx vitest run tests/unit/ingest-benchmark-profiles.test.ts` (48/48), and `npm run routing:verify-benchmark-profiles` passed.
- Step 2 verification: `npm run typecheck` and `npx vitest run tests/unit/ingest-benchmark-profiles.test.ts` (51/51) passed. Re-ingest removes only the two retired seed mappings when they still target `gpt-5.3-codex`; custom operator aliases remain preserved.
- Step 3 Contract passed: `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts && npm run routing:verify-benchmark-profiles` (51/51 focused tests).
- `npm run coverage:check` ran 2,729 tests: 2,726 passed and three failed only in the out-of-scope `tests/unit/pi-model-mapper-coverage.test.ts`, whose primary/multi-fleet lists and explicit assertion still expect the removed retired `github-copilot/gpt-5` grounding. SP-330 owns that test file; post-integrate release verification must confirm its update removes these stale assertions.

---

## Completion Criteria

- [x] Versioned terminal_bench_4 key landed; aliases and ungrounded ids updated
- [x] Contract green
