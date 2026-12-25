# Task: SP-335 — operator docs for v1.6.0 new-model fleet

**Created:** 2026-12-25
**Size:** S

## Review Level: 0

**Assessment:** Docs-only — document GPT-6 / MAI / Gemini 4 / Gemma mapping and the benchmark refresh after implementation lands.
**Score:** 1/8 — Blast radius: 0, Pattern novelty: 0, Security: 0, Reversibility: 0

## Source

- Release: v1.6.0
- Bucket: documentation

## Mission

Operator-facing docs for the v1.6.0 new-model theme after SP-330 / SP-331 / SP-332 / SP-334 land:

1. `README.md` — short note that GPT-6 Astra/Sol map frontier, Terra/Luna economical; GPT-5.6 Luna/Terra are economical; MAI Code 2 maps frontier and Flash economical; Gemini 4 Carbon/Neon/Hydrogen stay frontier (Hydrogen ranked by grounding); cloud `gemma-*` map economical. Link capability coverage.
2. `docs/capability-profile-coverage.md` — add rows or a short subsection for ids actually shipped. Only claim grounding for ids that have artifact rows after SP-334.
3. `docs/routing-roadmap.md` — mark #201/#202/#203/#204 as landed for v1.6.0.

Read merged mapper and artifact after deps land. Do not invent ids or claim grounding that STATUS for SP-334 marked ungrounded.

## Dependencies

- **Task:** SP-330
- **Task:** SP-331
- **Task:** SP-332
- **Task:** SP-334

## Context to Read First

- `README.md`
- `docs/capability-profile-coverage.md`, `docs/routing-roadmap.md`
- Merged `src/config/pi-model-mapper.ts` and `config/benchmark-profiles.json` after deps

## Environment

- **Workspace:** pi-smart-router
- **Services required:** None

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `README.md`, `docs/capability-profile-coverage.md`, `docs/routing-roadmap.md` |
| May change | none |
| Must NOT change | `src/**`, `.pi/**`, `tests/**`, `package.json`, `config/benchmark-profiles.json`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `true` |
| fileScopeMustChange | `README.md`, `docs/capability-profile-coverage.md`, `docs/routing-roadmap.md` |
| fileScopeMustNotChange | `src/`, `.pi/`, `tests/`, `package.json`, `config/benchmark-profiles.json`, `.review/` |
| completionCriteria | README + coverage + roadmap mention GPT-6, MAI, Gemini 4 Hydrogen frontier, and v1.6.0 accurately |

## Steps

### Step 0: Preflight

- [ ] Read merged mapper rules and benchmark aliases/ungrounded lists from deps

### Step 1: Docs

- [ ] Update README, capability-profile-coverage, routing-roadmap to match shipped behavior

### Step 2: Testing & Verification

- [ ] `rg -n "gpt-6|mai-code-2|gemini-4-hydrogen|v1.6.0" README.md docs/capability-profile-coverage.md docs/routing-roadmap.md`
- [ ] Run Contract `testCommand` (`true`)

## Do NOT

- Claim benchmark grounding for ids still listed ungrounded
- Edit source or config artifacts
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] Operator docs reflect shipped v1.6.0 fleet coverage
- [ ] Contract green

## Git Commit Convention

- `docs(SP-335): complete Step N — description`
