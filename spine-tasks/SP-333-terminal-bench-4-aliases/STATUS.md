# SP-333: terminal_bench_4 key, aliases, ungrounded ids — Status

**Current Step:** 3
**Status:** Complete
**Last Updated:** 2026-12-26
**Review Level:** 2
**Review Counter:** 1
**Iteration:** 1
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
- [x] Apply contract-retry amendment: direct Copilot aliases to existing rows; keep Fable ungrounded
- [x] Update checked-in artifact aliases and ungrounded ids

---

### Step 3: Testing & Verification
**Status:** ✅ Complete

- [x] Re-run Contract testCommand after contract-retry amendment
- [x] Update mapper test expectations from engine REVISE feedback
- [x] Re-run Contract testCommand and coverage gate
- [x] Re-run coverage gate after contract-retry amendment

---

## Discoveries

- Existing `terminal_bench` scores (for example GPT-5.3 Codex 74.2 and Claude Opus 4.5 72.5) predate the Terminal-Bench 4.0 evidence in #201; 4.x scores must use a separate key.
- Retired-target aliases: `gpt-5.5`, `gpt-5.3`, `gpt-5`, `gpt-5-codex`, `github-copilot/gpt-5`, `github-copilot/gpt-5-codex`, and the opaque `default` / Cursor / Composer aliases targeting `gpt-5.3-codex`.
- GitNexus impact for `BENCHMARK_IDS`, `DEFAULT_FLEET_BENCHMARK_ALIASES`, and `DEFAULT_UNGROUNDED_FLEET_IDS` is UNKNOWN (no resolved callers); text search confirms ingest, adapter, artifact, and mapper-test consumers.
- Step 1 targeted verification: `npx vitest run tests/unit/ingest-benchmark-profiles.test.ts --silent` — 50 tests passed. TB4 provenance uses the Vals AI source from #201 and records the SWE-bench Verified freeze in `provenance.ingest_notes`.
- Step 2 targeted verification: `npx vitest run tests/unit/ingest-benchmark-profiles.test.ts --silent` — 53 tests passed. Removed retired `gpt-5` aliases; opaque fleet placeholders use the existing `claude-opus-4-5` row; SP-334 successor aliases are explicit; bare and Copilot-prefixed MAI Code 2 ids are ungrounded.
- Step 3 Contract verification passed: `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts && npm run routing:verify-benchmark-profiles`.
- Additional `npm run coverage:check`: 2,742 tests passed across 156 files; six assertions in two mapper test files still hard-code the retired aliases changed by this packet.
- Engine REVISE feedback (`.reviews/3-20261226T051513.md`) explicitly directs updates to `tests/unit/pi-model-mapper.test.ts` and `tests/unit/pi-model-mapper-coverage.test.ts`; this review-directed test-only scope expansion is documented here per worker File Scope discipline. No mapper implementation files will change.
- GitNexus impact for `PRIMARY_DOGFOOD_FLEET_IDS`, `MULTI_FLEET_DOGFOOD_IDS`, and `resolveBenchmarkModelId` is UNKNOWN; text search confirms the affected test assertions and cursor alias comments.
- REVISE follow-up: focused mapper tests passed (142 tests); both bare and Copilot-prefixed retired `gpt-5` ids are explicit pattern-default gaps, while Cursor aliases expect `claude-opus-4-5`.
- REVISE follow-up Contract verification passed: `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts && npm run routing:verify-benchmark-profiles`.
- REVISE follow-up `npm run coverage:check` passed: 2,748 tests across 158 files; 92.14% line coverage.
- Contract-retry amendment: Copilot Opus/Sonnet 5.5 aliases now point directly to existing `claude-opus-4-5` / `claude-sonnet-4-6` rows; Fable 5.2 ids are explicitly ungrounded. Direct-target audit found no missing alias rows except the four permitted SP-334 OpenAI Codex self-aliases and no alias/ungrounded overlap. Targeted ingest tests passed (53 tests).
- Contract-retry amendment Contract verification passed: `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts && npm run routing:verify-benchmark-profiles` (53 ingest tests).
- Contract-retry amendment `npm run coverage:check` passed: 2,748 tests across 158 files; 92.14% line coverage.
- Stet `2bf5371` dismissed `already_correct`: OpenAI Codex GPT-6 self-aliases canonicalize prefix ids to the same unprefixed ids SP-334 will add; probes show both forms stay `pattern_default` with no invented scores. Packet amendment permits these four self-aliases until SP-334.
- Stet `851f670` dismissed `false_positive`: `github-copilot/claude-fable-5.2` and `claude-fable-5-2` are both listed ungrounded separately, matching the existing Fable 5.1 dotted/hyphen pattern; neither is aliased.
- Stet `670c301` dismissed `already_correct`: MAI mapper rules set pattern-default tiers only; they do not create benchmark rows, so `mai-code-2` / `mai-code-2-flash` remain ungrounded as this packet requires.
- Stet `c35f50d` dismissed `false_positive`: `terminal_bench_4` is in `BENCHMARK_IDS`, so the recorded-files assertion matches the ingest loop.

---

## Completion Criteria

- [x] Versioned terminal_bench_4 key landed; aliases and ungrounded ids updated
- [x] Contract green
