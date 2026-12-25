# Task: SP-336 — refresh config/models.yaml.example current ids

**Created:** 2026-12-25
**Size:** S

## Review Level: 0

**Assessment:** Docs/config example — `models.yaml.example` still lists `claude-3.5-haiku`, `claude-3.5-sonnet`, and `local-gemma-4-7b`.
**Score:** 1/8 — Blast radius: 0, Pattern novelty: 0, Security: 0, Reversibility: 1

## Source

- GitHub: beettlle/pi-smart-router#201
- Release: v1.6.0
- Bucket: documentation
- Partial: #201 (`models.yaml.example` refresh)

## Mission

Partial #201 — Refresh `config/models.yaml.example` so the example catalog lists current ids (at least one model per tier: zero-tier, economical-cloud, frontier-cloud). Replace stale `claude-3.5-*` examples with current Claude / GPT-6 / Gemini ids that exist in the pi 1.12.0 registry after SP-329. Keep local zero-tier as a current local Gemma or equivalent id. Do not change runtime defaults or `src/config/defaults.ts`.

`npm run lint` already validates that the example lists at least one model per required tier.

## Dependencies

- **Task:** SP-329 (pi 1.12.0 registry ids)

## Context to Read First

- `config/models.yaml.example`
- `package.json` lint script that validates the example
- Issue beettlle/pi-smart-router#201 (models.yaml.example checkbox)

## Environment

- **Workspace:** pi-smart-router
- **Services required:** None

## File Scope

| Scope | Paths |
|-------|-------|
| Must change | `config/models.yaml.example` |
| May change | none |
| Must NOT change | `src/**`, `package.json`, `config/benchmark-profiles.json`, `.review/**` |

## Contract

| Field | Value |
|-------|-------|
| testCommand | `npm run lint` |
| fileScopeMustChange | `config/models.yaml.example` |
| fileScopeMustNotChange | `src/`, `package.json`, `config/benchmark-profiles.json`, `.review/` |
| completionCriteria | example catalog uses current ids; lint still sees all three tiers; stale claude-3.5 examples gone |

## Steps

### Step 0: Preflight

- [ ] Read current example catalog and lint tier check

### Step 1: Refresh example ids

- [ ] Replace stale ids with current registry ids; keep one model per required tier

### Step 2: Testing & Verification

- [ ] Run Contract `testCommand` (`npm run lint`)

## Do NOT

- Change runtime operator defaults
- Edit mapper or benchmark artifacts
- Modify `.spine/`, `AGENTS.md`, `CLAUDE.md`, or `.gitnexus/`

## Completion Criteria

- [ ] `config/models.yaml.example` lists current ids and all three tiers
- [ ] Contract green

## Git Commit Convention

- `docs(SP-336): complete Step N — description`
