# Task: SP-334 — Nov–Dec 2026 benchmark rows and artifact regenerate

**Created:** 2026-12-25
**Size:** M

## Review Level: 1

**Assessment:** Enhancement — checked-in benchmark artifact grounds none of the current Nov–Dec 2026 flagships; new rows shift family cohort max.
**Score:** 4/8 — Blast radius: 2, Pattern novelty: 1, Security: 0, Reversibility: 1

## Source

- GitHub: beettlle/pi-smart-router#201
- Release: v1.6.0
- Bucket: enhancement
- Closes: #201

## Mission

Closes #201 — After SP-333 lands `terminal_bench_4`, add rows only where a **published** score exists. Collect BFCL and LiveCodeBench where published. Never invent a score.

Candidate rows (issue #201): GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna, Claude Fable 5.2, Opus 5.5, Sonnet 5.5, Gemini 4 Carbon, Neon, Hydrogen, GLM-5.4. Write Terminal-Bench 4.x scores under `terminal_bench_4` only.

Then:

1. Remove ids that gained rows from `DEFAULT_UNGROUNDED_FLEET_IDS`. Keep `mai-code-2` / `mai-code-2-flash` ungrounded unless a public score appears.
2. Regenerate `config/benchmark-profiles.json` with `npm run routing:ingest-benchmarks`. Set new `scrape_date` and `catalog_freeze_date`.
3. Run `npm run routing:verify-benchmark-profiles` and `npm run routing:verify-calibration -- --skip-embed`.

GitNexus: new rows shift `computeFamilyCohortMax` (SP-312 fairness rescale). Re-run impact on `withBenchmarkCapabilities` and `computeFamilyCohortMax` before editing the artifact.

Mapper pattern rules belong to SP-330 / SP-331 / SP-332. `config/models.yaml.example` belongs to SP-336.

## Dependencies

- **Task:** SP-330 (GPT-6 pattern families exist before cohort grouping)
- **Task:** SP-332 (Gemini 4 / Gemma mapper families exist)
- **Task:** SP-333 (`terminal_bench_4` key and alias pass)

## Context to Read First

- `scripts/ingest-benchmark-profiles.ts`
- `config/benchmark-profiles.json`
- `docs/capability-profile-coverage.md`
- Issue beettlle/pi-smart-router#201

## Environment

- **Workspace:** pi-smart-router
- **Services required:** Leaderboard fixtures; live fetch only if recorded fixtures are insufficient and a public score can be cited

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `config/benchmark-profiles.json`, `scripts/ingest-benchmark-profiles.ts`, `tests/unit/ingest-benchmark-profiles.test.ts` |
| May change | `tests/fixtures/benchmark-leaderboards/**`, `tests/unit/pi-model-mapper-capability-scale.test.ts`, `tests/unit/pi-model-mapper.test.ts`, `tests/unit/pi-model-mapper-coverage.test.ts` |
| Must NOT change | `src/config/pi-model-mapper.ts`, `package.json`, `config/models.yaml.example`, `src/domain/**`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts tests/unit/pi-model-mapper.test.ts tests/unit/pi-model-mapper-coverage.test.ts && npm run routing:verify-benchmark-profiles` |
| reviewCommand | `bash scripts/spine-stet-contract-run.sh default SP-334` |
| fileScopeMustChange | `config/benchmark-profiles.json`, `scripts/ingest-benchmark-profiles.ts` |
| fileScopeMustNotChange | `src/config/pi-model-mapper.ts`, `package.json`, `config/models.yaml.example`, `.review/` |
| completionCriteria | Published-score rows added under versioned keys; ungrounded list updated; artifact regenerated; verify-benchmark-profiles green |

## Steps

### Step 0: Preflight

- [ ] Confirm SP-333 `terminal_bench_4` key exists
- [ ] List which candidate ids have published scores vs must stay ungrounded

### Step 1: Rows and fixtures

- [ ] Add fixture/leaderboard rows using published scores only
- [ ] Move newly grounded ids off the ungrounded list

### Step 2: Regenerate artifact

- [ ] Run ingest; update scrape_date and catalog_freeze_date

### Step 3: Testing & Verification

- [ ] Run Contract `testCommand`
- [ ] Run `npm run routing:verify-calibration -- --skip-embed`
- [ ] Update mapper tests so newly grounded ids expect `benchmark` capabilities instead of `pattern_default`

## Do NOT

- Invent scores
- Mix `terminal_bench_4` scores into `terminal_bench`
- Edit mapper pattern rules
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] #201 closed by grounded rows + regenerated artifact
- [ ] Contract green

## Amendments

- **2026-12-26 contract retry:** Adding published rows makes candidate ids resolve through `lookupBenchmarkRow`, so `capability_source` becomes `benchmark` and capabilities leave the pattern-family defaults. Contract `testCommand` already runs `tests/unit/pi-model-mapper.test.ts` and `tests/unit/pi-model-mapper-coverage.test.ts`. Those files were omitted from File Scope, which blocked a green contract after otherwise complete ingest work. Permit updates to those two mapper test files so grounded ids (including prefixed Gemini 4 / `openai-codex/` forms and healthcare Luna parity) assert grounded capabilities, and so intentional `pattern_default` lists drop ids that now have rows. Keep mapper **source** (`src/config/pi-model-mapper.ts`) forbidden. Keep tier assertions. Prefer existing `expectedBenchmarkCaps` / `toBeCloseTo` helpers over hardcoded pattern scores.
- Ingest still skips models that lack a full reasoning / code_gen / tool_use vector. Official BFCL and LiveCodeBench currently publish no candidate rows, so a curated published coding board may fill `code_gen` when the score is cited. Do not invent BFCL or LiveCodeBench numbers.

## Git Commit Convention

- `feat(SP-334): complete Step N — description`
