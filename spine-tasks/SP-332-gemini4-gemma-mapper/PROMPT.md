# Task: SP-332 — Gemini 4 tests and cloud-hosted Gemma ids

**Created:** 2026-12-25
**Size:** S

## Review Level: 1

**Assessment:** Enhancement — Gemini 4 Carbon/Neon/Hydrogen already match the Gemini 4+ frontier rule; cloud-hosted Gemma ids are unrecognized. Operator decided Hydrogen stays frontier.
**Score:** 3/8 — Blast radius: 2, Pattern novelty: 0, Security: 0, Reversibility: 1

## Source

- GitHub: beettlle/pi-smart-router#203
- Release: v1.6.0
- Bucket: enhancement
- Closes: #203

## Mission

Closes #203 — Operator decision (2026-12-25): **keep `gemini-4-hydrogen` frontier** and let benchmark grounding rank it below Neon and Carbon. Do **not** add an economical Hydrogen rule.

Work:

1. Tests covering `gemini-4-{carbon,neon,hydrogen}` with `google/`, `github-copilot/`, and `google-ai-ultra/` prefixes; `gemini-3.5-flash-lite` stays economical; document the Hydrogen-stays-frontier choice in a test name or comment.
2. Recognize `gemma-*` ids on **cloud** providers (`google`, `nvidia`, `huggingface`, and others). Map them to economical instead of `UNKNOWN_DEFAULTS`. Local providers (`lmstudio`, `ollama`) keep zero-tier because the `LOCAL_PROVIDERS` check runs first.
3. Test `gemma-4-31b-it` on a cloud provider is economical and on `lmstudio` / `ollama` is zero-tier.

Benchmark rows for Carbon/Neon/Hydrogen belong to SP-334. Do not invent scores.

GitNexus: re-run impact on `mapPiModelToProfile` before editing; UNKNOWN requires text-search corroboration.

## Dependencies

- **Task:** SP-330 (shared mapper; GPT-6 rules land first)

## Context to Read First

- `src/config/pi-model-mapper.ts` (`LOCAL_PROVIDERS`, Gemini 4+ rule, flash/lite order)
- `tests/unit/pi-model-mapper.test.ts`
- Issue beettlle/pi-smart-router#203

## Environment

- **Workspace:** pi-smart-router
- **Services required:** None

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `src/config/pi-model-mapper.ts`, `tests/unit/pi-model-mapper.test.ts` |
| May change | `tests/unit/pi-model-mapper-coverage.test.ts` |
| Must NOT change | `package.json`, `config/benchmark-profiles.json`, `scripts/**`, `src/domain/**`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `npm run lint && npm run typecheck && npx vitest run tests/unit/pi-model-mapper.test.ts tests/unit/pi-model-mapper-coverage.test.ts` |
| reviewCommand | `bash scripts/spine-stet-contract-run.sh lenient SP-332` |
| fileScopeMustChange | `src/config/pi-model-mapper.ts`, `tests/unit/pi-model-mapper.test.ts` |
| fileScopeMustNotChange | `package.json`, `config/benchmark-profiles.json`, `src/domain/`, `.review/` |
| completionCriteria | Carbon/Neon/Hydrogen frontier including Hydrogen; cloud gemma economical; local gemma zero-tier; tests green |

## Steps

### Step 0: Preflight

- [ ] Confirm Gemini 4 carbon/neon/hydrogen already frontier via existing 4+ rule
- [ ] Confirm cloud `gemma-*` currently UNKNOWN_DEFAULTS

### Step 1: Implementation

- [ ] Add cloud `gemma-*` economical rule after local-provider handling
- [ ] Add Gemini 4 prefix tests; document Hydrogen stays frontier

### Step 2: Testing & Verification

- [ ] Run Contract `testCommand`

## Do NOT

- Add an economical rule for `gemini-4-hydrogen`
- Add benchmark rows
- Change local zero-tier mapping
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] #203 closed; Hydrogen remains frontier; cloud Gemma mapped
- [ ] Contract green

## Git Commit Convention

- `feat(SP-332): complete Step N — description`
