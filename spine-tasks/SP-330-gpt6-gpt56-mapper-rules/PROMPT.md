# Task: SP-330 — GPT-6 / GPT-5.6 / gpt-*-nano mapper rules

**Created:** 2026-12-25
**Size:** M

## Review Level: 1

**Assessment:** Bug — GPT-6 family falls through to UNKNOWN_DEFAULTS; GPT-5.6 Luna/Terra are mis-tiered as frontier by the gpt-5.5+ rule.
**Score:** 4/8 — Blast radius: 2, Pattern novelty: 1, Security: 0, Reversibility: 1
**Problem theory:** `MODEL_PATTERN_RULES` only knows `gpt-5.x`. Suffix meaning changed: GPT-5.6 Sol is flagship while Terra/Luna are mini/nano; GPT-6 Astra is flagship, Sol is mid, Terra/Luna are small. A suffix-only rule is wrong for one generation.

## Source

- GitHub: beettlle/pi-smart-router#202
- Release: v1.6.0
- Bucket: bug
- Closes: #202

## Mission

Closes #202 — Add generation-aware `MODEL_PATTERN_RULES` in `src/config/pi-model-mapper.ts` so:

1. GPT-6+ `astra` maps to `FRONTIER_DEFAULTS`.
2. GPT-6+ `sol` maps to `FRONTIER_DEFAULTS` (OpenAI recommended default; document in a test).
3. GPT-6+ `terra` and `luna` map to `ECONOMICAL_DEFAULTS`.
4. `cyber` and `healthcare` variants inherit their base model tier.
5. Unsuffixed or unknown `gpt-6*` ids map to frontier.
6. GPT-5.6 `-luna` and `-terra` map to economical; `-sol` stays frontier. These suffix rules **must** come before the existing `/gpt[-_.]?5\.(?:[5-9]|\d{2,})|gpt-5-[5-9]/i` frontier rule.
7. `gpt-5.4-nano` and any `gpt-*-nano` map to economical next to the existing `gpt-*-mini` rule.

Accept prefixes `openai/`, `openai-codex/`, `github-copilot/`, `azure/`, plus Bedrock-style `openai.gpt-6.2-sol` and `us.openai.…`.

GitNexus impact (authoring): `mapPiModelToProfile` upstream is **UNKNOWN** (0 graph callers). Text search confirms callers in `tests/unit/pi-model-mapper.test.ts`, `tests/unit/pi-model-mapper-coverage.test.ts`, `tests/unit/pi-model-mapper-capability-scale.test.ts`, `tests/integration/pi-extension.test.ts`, `tests/unit/smart-router-extension.test.ts`, `tests/unit/price-broker.test.ts`. File-level impact on `src/config/pi-model-mapper.ts` is LOW (4 direct). Re-run impact before editing.

Do not add benchmark rows (SP-333 / SP-334). Do not add MAI or Gemma rules (SP-331 / SP-332).

## Dependencies

- **None**

## Context to Read First

- `src/config/pi-model-mapper.ts` (`MODEL_PATTERN_RULES`, `FRONTIER_DEFAULTS`, `ECONOMICAL_DEFAULTS`, `UNKNOWN_DEFAULTS`)
- `tests/unit/pi-model-mapper.test.ts`
- `tests/unit/pi-model-mapper-coverage.test.ts`
- Issue beettlle/pi-smart-router#202

## Environment

- **Workspace:** pi-smart-router
- **Services required:** None

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `src/config/pi-model-mapper.ts`, `tests/unit/pi-model-mapper.test.ts`, `tests/unit/pi-model-mapper-coverage.test.ts` |
| May change | `tests/unit/pi-model-mapper-capability-scale.test.ts`, `tests/integration/pi-extension.test.ts` |
| Must NOT change | `package.json`, `config/benchmark-profiles.json`, `scripts/**`, `src/domain/**`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `npm run lint && npm run typecheck && npx vitest run tests/unit/pi-model-mapper.test.ts tests/unit/pi-model-mapper-coverage.test.ts` |
| reviewCommand | `bash scripts/spine-stet-contract-run.sh default SP-330` |
| fileScopeMustChange | `src/config/pi-model-mapper.ts`, `tests/unit/pi-model-mapper.test.ts` |
| fileScopeMustNotChange | `package.json`, `config/benchmark-profiles.json`, `src/domain/`, `.review/` |
| completionCriteria | GPT-6 Astra/Sol frontier; Terra/Luna economical; GPT-5.6 Luna/Terra not frontier; gpt-*-nano economical; prefix and Bedrock ids covered; existing mapper tests green |

## Steps

### Step 0: Preflight

- [ ] GitNexus impact on `mapPiModelToProfile` / `MODEL_PATTERN_RULES`; corroborate UNKNOWN with text search
- [ ] Confirm GPT-6 ids currently UNKNOWN_DEFAULTS and `gpt-5.6-luna` currently frontier

### Step 1: Pattern rules

- [ ] Add GPT-6 generation rules and GPT-5.6 suffix rules in first-match order
- [ ] Add `gpt-*-nano` economical rule beside the mini rule

### Step 2: Tests

- [ ] Cover each tier, prefixes, Bedrock shapes, and negatives (`gpt-5.6-luna` not frontier; `gpt-6-luna` not unknown)

### Step 3: Testing & Verification

- [ ] Run Contract `testCommand`

## Do NOT

- Add benchmark rows or aliases
- Change Claude / Gemini / Kimi / GLM rules
- Invent Terminal-Bench scores
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] #202 closed by generation-aware mapper rules + tests
- [ ] Contract green

## Git Commit Convention

- `fix(SP-330): complete Step N — description`
