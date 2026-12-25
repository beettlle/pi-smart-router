# Task: SP-329 — bump dev pi packages lockfile to 1.12.0

**Created:** 2026-12-25
**Size:** S

## Review Level: 1

**Assessment:** In-range lockfile lag — declared `^1.5.2` admits 1.12.0; #201 needs current pi registry ids in tests and fixtures.
**Score:** 3/8 — Blast radius: 2, Pattern novelty: 0, Security: 0, Reversibility: 1

## Source

- GitHub: beettlle/pi-smart-router#201
- Release: v1.6.0
- Bucket: dependency hygiene
- Partial: #201 (lockfile / registry ids)

## Mission

Partial #201 — Bump `devDependencies` `@earendil-works/pi-ai` and `@earendil-works/pi-coding-agent` so the lockfile resolves **1.12.0** (current npm latest). Prefer raising the declared caret to `^1.12.0` if that is the smallest honest range. Peers stay `*`. Refresh the lockfile. Fix type drift or test breakage with the smallest change that preserves behavior.

Do not raise `pi.minPiVersion` unless a 1.12.x-only API is now required; if raised, record why in STATUS. Do not bump unrelated packages (majors deferred to #162 / #163 / #157). Do not add mapper rules or benchmark rows.

## Dependencies

- **None**

## Context to Read First

- `package.json`
- `spine-tasks/SP-313-pi-dev-peer-bump-152/PROMPT.md` (prior peer-bump pattern)
- `src/config/pi-model-mapper.ts` (read-only — later packets own mapper rules)

## Environment

- **Workspace:** pi-smart-router
- **Services required:** npm registry access

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `package.json`, `package-lock.json` |
| May change | `.pi/extensions/smart-router/**`, `src/**`, `tests/**` (type-drift / compile fixes only) |
| Must NOT change | `src/config/pi-model-mapper.ts`, `config/benchmark-profiles.json`, `config/models.yaml.example`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `npm run typecheck && npm run lint && SMART_ROUTER_SKIP_LIVE_BENCHMARK_REFRESH=1 npm run release:check` |
| reviewCommand | `bash scripts/spine-stet-contract-run.sh lenient SP-329` |
| fileScopeMustChange | `package.json`, `package-lock.json` |
| fileScopeMustNotChange | `src/config/pi-model-mapper.ts`, `config/benchmark-profiles.json`, `config/models.yaml.example`, `.review/` |
| completionCriteria | lockfile pi-ai / pi-coding-agent at 1.12.0; typecheck/lint/release:check green; minPiVersion decision recorded |

## Steps

### Step 0: Preflight

- [ ] `npm view @earendil-works/pi-ai version` and `@earendil-works/pi-coding-agent version`; confirm 1.12.0 is latest stable

### Step 1: Implementation

- [ ] Bump both devDependencies / lockfile to 1.12.0; `npm install`
- [ ] Fix typecheck/test drift (record each fix in STATUS)

### Step 2: Testing & Verification

- [ ] Run Contract `testCommand`
- [ ] Record `pi.minPiVersion` decision in STATUS

## Do NOT

- Add host-provided packages to `dependencies`
- Bump better-sqlite3 / typescript / vitest / eslint majors
- Edit mapper rules or benchmark artifacts
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] Dev pi packages resolve to 1.12.0
- [ ] Contract green; minPiVersion decision recorded

## Git Commit Convention

- `feat(SP-329): complete Step N — description`
