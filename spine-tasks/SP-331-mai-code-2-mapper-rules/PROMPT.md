# Task: SP-331 — Copilot MAI Code 2 mapper rules

**Created:** 2026-12-25
**Size:** S

## Review Level: 1

**Assessment:** Bug — `mai-*` ids fall through to UNKNOWN_DEFAULTS; MAI Code 2 is a frontier-class coding model at an economical price.
**Score:** 3/8 — Blast radius: 2, Pattern novelty: 0, Security: 0, Reversibility: 1
**Problem theory:** No `MODEL_PATTERN_RULES` entry matches `mai-*`, so `mai-code-2`, `mai-code-2-flash`, and `mai-code-1.1-flash` inherit economical UNKNOWN_DEFAULTS. Flash landing economical is accidental.

## Source

- GitHub: beettlle/pi-smart-router#204
- Release: v1.6.0
- Bucket: bug
- Closes: #204

## Mission

Closes #204 — Add MAI rules near the GLM and DeepSeek entries in `src/config/pi-model-mapper.ts`:

- `mai-code-*-flash` (and `mai-*-flash`) maps to economical.
- `mai-code-2` and later non-flash ids map to frontier.
- `mai-code-1.x` stays economical.
- Put the flash rule **before** the non-flash rule, matching Gemini flash/lite ordering.

Tests for `github-copilot/mai-code-2`, `github-copilot/mai-code-2-flash`, and `mai-code-1.1-flash`.

Do not map `github-copilot/grok-4.5` / `grok-4.7` (out of scope). Do not add benchmark rows; ungrounded listing is SP-333.

GitNexus: same mapper blast radius as SP-330 — re-run impact on `mapPiModelToProfile` before editing; UNKNOWN requires text-search corroboration.

## Dependencies

- **Task:** SP-330 (GPT-6 / GPT-5.6 rules land first on the shared mapper)

## Context to Read First

- `src/config/pi-model-mapper.ts`
- `tests/unit/pi-model-mapper.test.ts`
- `tests/unit/pi-model-mapper-coverage.test.ts`
- Issue beettlle/pi-smart-router#204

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
| reviewCommand | `bash scripts/spine-stet-contract-run.sh lenient SP-331` |
| fileScopeMustChange | `src/config/pi-model-mapper.ts`, `tests/unit/pi-model-mapper.test.ts` |
| fileScopeMustNotChange | `package.json`, `config/benchmark-profiles.json`, `src/domain/`, `.review/` |
| completionCriteria | mai-code-2 frontier; flash and 1.x economical; flash rule ordered before non-flash; tests green |

## Steps

### Step 0: Preflight

- [ ] Confirm MAI ids currently UNKNOWN_DEFAULTS
- [ ] Read SP-330 mapper rules so new entries do not collide

### Step 1: Implementation

- [ ] Add flash-then-non-flash MAI rules; tests for the three ids

### Step 2: Testing & Verification

- [ ] Run Contract `testCommand`

## Do NOT

- Add Grok mapper rules
- Add benchmark rows
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] #204 closed by MAI mapper rules + tests
- [ ] Contract green

## Git Commit Convention

- `fix(SP-331): complete Step N — description`
