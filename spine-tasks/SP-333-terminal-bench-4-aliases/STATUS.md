# SP-333: terminal_bench_4 key, aliases, ungrounded ids — Status

**Current Step:** 3
**Status:** Complete
**Last Updated:** 2026-12-25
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

- Existing `terminal_bench` scores (for example GPT-5.3 Codex 74.2 and Claude Opus 4.5 72.5) predate the Terminal-Bench 4.0 evidence in #201; 4.x scores must use a separate key.
- Retired-target aliases: `gpt-5.5`, `gpt-5.3`, `gpt-5`, `gpt-5-codex`, `github-copilot/gpt-5`, `github-copilot/gpt-5-codex`, and the opaque `default` / Cursor / Composer aliases targeting `gpt-5.3-codex`.
- GitNexus impact for `BENCHMARK_IDS`, `DEFAULT_FLEET_BENCHMARK_ALIASES`, and `DEFAULT_UNGROUNDED_FLEET_IDS` is UNKNOWN (no resolved callers); text search confirms ingest, adapter, artifact, and mapper-test consumers.
- Step 1 targeted verification: `npx vitest run tests/unit/ingest-benchmark-profiles.test.ts --silent` — 50 tests passed. TB4 provenance uses the Vals AI source from #201 and records the SWE-bench Verified freeze in `provenance.ingest_notes`.
- Step 2 targeted verification: `npx vitest run tests/unit/ingest-benchmark-profiles.test.ts --silent` — 53 tests passed. Removed retired `gpt-5` aliases; opaque fleet placeholders use the existing `claude-opus-4-5` row; SP-334 successor aliases are explicit; bare and Copilot-prefixed MAI Code 2 ids are ungrounded.
- Step 3 Contract verification passed: `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts && npm run routing:verify-benchmark-profiles`.
- Additional `npm run coverage:check`: 2,742 tests passed across 156 files; six assertions in two out-of-scope mapper test files still hard-code the retired aliases changed by this packet. Those files are not in SP-333 File Scope; the required ingest Contract is green.

---

## Completion Criteria

- [x] Versioned terminal_bench_4 key landed; aliases and ungrounded ids updated
- [x] Contract green
