# Task: SP-333 — terminal_bench_4 key, aliases, ungrounded ids

**Created:** 2026-12-25
**Size:** M

## Review Level: 2

**Assessment:** Enhancement — ingest artifact schema gains a versioned Terminal-Bench key so 4.0/4.1 scores are not mixed with older `terminal_bench` rows.
**Score:** 6/8 — Blast radius: 2, Pattern novelty: 1, Security: 0, Reversibility: 2

## Source

- GitHub: beettlle/pi-smart-router#201
- Release: v1.6.0
- Bucket: enhancement
- Partial: #201 (versioned key, aliases, ungrounded ids)

## Mission

Partial #201 — Operator decision (2026-12-25): use a **versioned key**. Add `terminal_bench_4` to `BENCHMARK_IDS` and related ingest/provenance/tool-use lists. Keep existing `terminal_bench` rows unchanged. Do **not** write Terminal-Bench 4.0 or 4.1 scores into the `terminal_bench` key.

Also:

1. Record the version-key decision in artifact provenance comments or ingest notes.
2. Stop relying on new `swebench_verified` rows for models that will never receive that score; do not invent a replacement board in this packet unless an existing adapter already covers it. Document the SWE-bench Verified freeze in provenance if ingest already has a provenance note field.
3. Update `DEFAULT_FLEET_BENCHMARK_ALIASES`: add `github-copilot/` dotted Claude forms and `openai-codex/` ids that already have or will have rows; repoint or remove aliases for retired `gpt-5`, `github-copilot/gpt-5`. Leave `default` / `cursor/auto` / `composer-*` aliases unless they still point at a retired model with no successor row — if they do, retarget only to an existing grounded row, never a missing id.
4. Update `DEFAULT_UNGROUNDED_FLEET_IDS`: add `mai-code-2` and `mai-code-2-flash` (no public Terminal-Bench / BFCL / LiveCodeBench score found). Keep other new ids ungrounded until SP-334 adds real rows.

New flagship **rows** are SP-334. Do not invent scores.

## Dependencies

- **Task:** SP-329 (pi 1.12.0 registry ids available to tests)

## Context to Read First

- `scripts/ingest-benchmark-profiles.ts` (`BENCHMARK_IDS`, `DEFAULT_FLEET_BENCHMARK_ALIASES`, `DEFAULT_UNGROUNDED_FLEET_IDS`, `TOOL_USE_BENCHMARK_IDS`)
- `tests/unit/ingest-benchmark-profiles.test.ts`
- `config/benchmark-profiles.json` (read current keys; do not mix versions)
- Issue beettlle/pi-smart-router#201

## Environment

- **Workspace:** pi-smart-router
- **Services required:** None for fixture ingest; live fetch optional

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `scripts/ingest-benchmark-profiles.ts`, `tests/unit/ingest-benchmark-profiles.test.ts` |
| May change | `config/benchmark-profiles.json`, `tests/fixtures/benchmark-leaderboards/**`, `scripts/lib/**`, `scripts/release-refresh-benchmark-profiles.ts` |
| Must NOT change | `src/config/pi-model-mapper.ts`, `package.json`, `src/domain/**`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `npm run lint && npm run typecheck && npx vitest run tests/unit/ingest-benchmark-profiles.test.ts && npm run routing:verify-benchmark-profiles` |
| reviewCommand | `bash scripts/spine-stet-contract-run.sh default SP-333` |
| fileScopeMustChange | `scripts/ingest-benchmark-profiles.ts`, `tests/unit/ingest-benchmark-profiles.test.ts` |
| fileScopeMustNotChange | `src/config/pi-model-mapper.ts`, `package.json`, `.review/` |
| completionCriteria | `terminal_bench_4` exists as its own key; old `terminal_bench` rows unchanged; aliases updated; mai-code ids ungrounded; ingest tests green |

## Steps

### Step 0: Preflight

- [ ] Read current `BENCHMARK_IDS` and confirm `terminal_bench` scores are mixed-era
- [ ] List aliases that still target retired `gpt-5` / `gpt-5.3-codex`

### Step 1: Versioned key

- [ ] Add `terminal_bench_4` through ingest, adapters, fixtures, and provenance
- [ ] Keep existing `terminal_bench` key and rows intact

### Step 2: Aliases and ungrounded ids

- [ ] Update aliases for Copilot dotted / openai-codex / retired gpt-5
- [ ] Add mai-code-2 and mai-code-2-flash to ungrounded ids

### Step 3: Testing & Verification

- [ ] Run Contract `testCommand`

## Do NOT

- Mix Terminal-Bench 4.x scores into `terminal_bench`
- Invent benchmark scores or new flagship rows (SP-334)
- Edit mapper pattern rules
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] Versioned `terminal_bench_4` key landed; aliases and ungrounded ids updated
- [ ] Contract green

## Amendments

- **2026-12-26 contract retry:** `resolveBenchmarkModelId` / `lookupBenchmarkRow` do **not** follow alias chains. Every alias target must be an **existing** `models[].model_id` in the current artifact. Do not point `github-copilot/claude-opus-5.5`, `github-copilot/claude-sonnet-5.5`, or `github-copilot/claude-fable-5.2` at `claude-opus-5-5` / `claude-sonnet-5-5` / `claude-fable-5-2` until SP-334 adds those rows. Use the same-family grounded rows already used by the unprefixed 5.x aliases (`claude-opus-4-5`, `claude-sonnet-4-6`, and an existing Fable policy that does not invent a missing row). `openai-codex/gpt-6*` self-aliases may stay ungrounded until SP-334; they must not silently unground a Copilot id that already has a same-family grounded successor.

## Git Commit Convention

- `feat(SP-333): complete Step N — description`
