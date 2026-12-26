# SP-334: Nov–Dec 2026 benchmark rows and artifact regenerate — Status

**Current Step:** Complete
**Status:** Complete
**Last Updated:** 2026-12-26
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** M

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm terminal_bench_4 key exists
- [x] List published vs ungrounded candidate ids

---

### Step 1: Rows and fixtures
**Status:** ✅ Complete

- [x] Add published-score rows only
- [x] Update ungrounded list

---

### Step 2: Regenerate artifact
**Status:** ✅ Complete

- [x] Ingest and refresh scrape/catalog freeze dates

---

### Step 3: Testing & Verification
**Status:** ✅ Complete

- [x] Run Contract testCommand
- [x] Run routing:verify-calibration --skip-embed
- [x] Update mapper tests for newly grounded benchmark capabilities

---

## Discoveries

- 2026-12-26: first Wave 2 attempt implemented ingest rows, then contract failed because mapper tests still expected `pattern_default` for newly grounded ids. Packet amended to allow those test updates on retry.
- SP-333 landed `terminal_bench_4` in `BENCHMARK_IDS`, tool-use weights, provenance, and fixtures; the K3.1 Pro TB4 row is 63.64 under the versioned key.
- Published Vals Terminal-Bench 4.0 / LiveBench Coding 2026-12-16 rows (TB4 / coding): `gpt-6.3-astra` 68.69 / 88.6; `gpt-6.2-sol` 60.61 / 77.8; `gpt-6.1-terra` 49.49 / 77.7; `gpt-6-luna` 13.64 / 58.1; `claude-fable-5-2` 65.15 / 79.2; `claude-opus-5-5` 65.15 / 79.3; `claude-sonnet-5-5` 64.14 / 68.7; `gemini-4-carbon` 63.13 / 83.3; `gemini-4-neon` 61.62 / 79.0; `gemini-4-hydrogen` 54.04 / 68.6; `glm-5.4` 41.92 / 60.4. Sources: https://www.vals.ai/benchmarks/terminal-bench-4 and https://livebench.ai/data/20261216/table.csv.
- Official BFCL V4 (`data_overall.csv`) and LiveCodeBench (`performances_generation.json`) contain none of the candidate ids; do not substitute third-party BFCL-V3 or estimated LiveCodeBench scores. LiveBench is the maintained coding-board supplement contemplated by #201 and supplies the otherwise-missing code_gen dimension without invented scores.
- `mai-code-2` / `mai-code-2-flash` have no public Terminal-Bench, BFCL, or LiveCodeBench score and remain ungrounded. `claude-fable-5-1`, Gemini 3.1/rolling flash ids, K3 ids, and retired/out-of-scope `gemini-4-argon` also remain on the existing ungrounded list.
- Step 3 evidence: lint and typecheck passed; all 56 ingest tests passed; `routing:verify-benchmark-profiles` passed; `routing:verify-calibration -- --skip-embed` passed 2 targeted tests; all 16 capability-scale tests passed after updating the economical cohort invariant for lift-only raw scores above the pattern default. Full Contract remains blocked only by the out-of-scope stale assertions listed below.
- Step 2 regenerated `config/benchmark-profiles.json` with `npm run routing:ingest-benchmarks -- --scrape-date 2026-12-26 --catalog-freeze-date 2026-12-26`: 19 models, both provenance dates 2026-12-26. All 11 new rows carry exact TB4 + LiveBench Coding scores. Step 3 added Luna healthcare aliases and regenerated again, producing 79 aliases.
- Step 1 added 11 exact TB4 rows plus the new curated `livebench_coding` fixture. `BENCHMARK_IDS` / the live adapter registry remain unchanged; `PROFILE_BENCHMARK_IDS` admits the date-frozen curated source in fixtures and artifacts. Re-ingest retargets temporary SP-333 Claude aliases and filters newly grounded ids out of preserved ungrounded metadata. `npm run typecheck` passed after the fixture/schema changes.
- Pre-edit GitNexus impact: `withBenchmarkCapabilities` LOW (direct caller `mapPiModelToProfile`); `computeFamilyCohortMax` LOW (7 upstream symbols across Config/Unit, including `loadBenchmarkProfilesCache`, `lookupBenchmarkRow`, `withBenchmarkCapabilities`). `mapPiModelToProfile` returned UNKNOWN with zero resolved callers, so text search confirmed its broad test/runtime use; no mapper source edits are planned.

---

## Blockers

- None. The 2026-12-26 amendment permitted the mapper test updates; `gpt-6-luna-healthcare` and its Codex form now alias to Luna's published row so healthcare parity remains benchmark-grounded. Final Contract, calibration (2 targeted tests), and capability-scale (16 tests) verification all passed.

## Completion Criteria

- [x] #201 closed by grounded rows + regenerated artifact
- [x] Contract green
