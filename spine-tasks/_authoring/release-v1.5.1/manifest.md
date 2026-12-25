# Release manifest — v1.5.1

**Created:** 2026-12-25
**Current version:** 1.5.0
**Target version:** v1.5.1
**Bump type:** patch
**Profile:** patch
**Theme:** Restore scoped `enabledModels` fleet discovery on pi ≥ 1.6.0 so dogfood sessions keep routing.
**Operator approved scope:** yes (2026-12-25 — operator asked to create the next release and include PR #206)
**Code land:** PR #206 merged 2026-12-25 (`9dc3d80c`)
**Publish:** tag `v1.5.1` pushed; `release.yml` succeeded; npm stage `b95513cc-3a13-4dd4-803e-238e1cb58902` awaiting 2FA (`latest` still `1.5.0`)

---

## Composition audit

| Bucket | Selected | Profile limit | Status |
|--------|----------|---------------|--------|
| Theme | Restore scoped `enabledModels` on pi ≥ 1.6.0 | required | PASS |
| Documentation | 0 | patch 0–2 | PASS |
| Bug fixes | 1 (#205 via PR #206) | soft 1–5 | PASS |
| Enhancements | 0 | patch **0** | PASS |
| **Total tasks** | PR #206 only (no new SP-* packets) | patch ≤8 | PASS |

**Profile audit:** PASS

**Hygiene (patch only):** live `release:check` rewrote scrape/catalog freeze dates from 2026-11-16 to 2026-12-25 with no score or row changes. Committed so the unskipped release gate can pass. Dev pi packages stay at lockfile 1.5.2; caret `^1.5.2` already admits 1.12.0 (in-range lag). A lockfile bump is not required to ship the compatibility fix, and PR #206 notes unrelated mapper-test drift on pi 1.10.0.

---

## Dependency freshness (Phase 1 — required)

Inventory on 2026-12-25: `npm outdated --long`, `npm view @earendil-works/pi-ai version` (1.12.0), `npm view @earendil-works/pi-coding-agent version` (1.12.0).

| Package | Declared | npm latest | Action this train |
|---------|----------|------------|-------------------|
| `@earendil-works/pi-ai` | dev ^1.5.2 + peer `*` (optional) | 1.12.0 | no bump (in-range lockfile lag) |
| `@earendil-works/pi-coding-agent` | dev ^1.5.2 + peer `*` (optional) | 1.12.0 | no bump (in-range lockfile lag) |
| `@huggingface/transformers` | ^4.2.0 | 4.3.2 | no bump (in-range) |
| `better-sqlite3` | ^12.11.1 | 13.2.0 | Defer #162 (major) |
| `yaml` | ^2.9.0 | 2.9.1 | no bump (in-range) |
| `zod` | ^4.4.3 | 4.6.7 | no bump (in-range) |
| `typescript` | ^5.8.3 | 7.1.2 | Defer #163 (major) |
| `vitest` / `@vitest/coverage-v8` | ^3.2.3 | 5.1.2 | Defer #163 (major) |
| `eslint` | ^8.57.1 | 10.17.0 | Defer #157 (major / flat config) |
| `tsx` | ^4.23.0 | 4.23.16 | no bump (in-range) |
| `@types/node` | ^22.15.21 | 26.6.12 | Defer #163 (major) |
| `@types/better-sqlite3` | ^7.6.13 | 9.6.0 | Defer #162 (major) |

---

## Selected tasks

| SP-ID | Issue | Bucket | Size | Title | Notes |
|-------|-------|--------|------|-------|-------|
| — | PR #206 / #205 | bug | S | Resolve `enabledModels` on newer pi | **Merged 2026-12-25** (`9dc3d80c`). Standards review: typecheck, lint, `coverage:check` green on the PR worktree (158 files, 2698 tests). No coding-standards fix required before merge. |

**Release scope ID:** *(none — community PR landed by merge; no pending SP-* packets)*

---

## Sequence runner (Phase 4)

No spine batch. Scope is the merged PR.

```bash
spine preflight
# git-clean requires a tree without untracked files; local `reports/` is operator-only and stays untracked
```

**Regression gate** (after land, before publish):

```bash
npm run release:check 2>&1 | tee /tmp/pi-smart-router-post-integrate-wave-main.log
test "${PIPESTATUS[0]}" -eq 0
```

**Operator gates** (human only):

1. Approve this manifest (scope + theme) — treated as approved by the release request that named PR #206
2. `spine gate approve` — not applicable (no batch)
3. Publish approval before **exactly one** `npm version patch` (after `release:assert-content` PASS)

---

## Gaps requiring new packets

None. #205 is closed by merged PR #206; no SP-* packet needed (same pattern as PR #192 in v1.2.1).

---

## Wave plan snapshot

```text
spine plan pending — 0 task(s); 327 excluded (.DONE on disk)
PR #206 merged to main at 9dc3d80c
```

---

## Deferred backlog

| Item | Type | Intake | Rationale |
|------|------|--------|-----------|
| #202 | bug (P1) | Ready | GPT-6 / GPT-5.6 mapper defaults — routing-quality cluster, not this host-compat hotfix |
| #204 | bug (P2) | Ready | Copilot MAI Code 2 UNKNOWN_DEFAULTS — same mapper cluster as #202 |
| #201 | enh (P1) | Funnel | Benchmark-profile refresh — enhancement; patch forbids |
| #203 | enh (P2) | Funnel | Gemini 4 / Gemma tiering — enhancement; patch forbids |
| #183, #189, #190, #191 | enh / epic | Funnel | Typed-judgment remainder — minor scope |
| #110, #95, #96, #167, #172, #151 | enh | Funnel | Routing/eval enhancements — minor scope |
| #162, #163, #157, #156 | chore/deps | Funnel | Toolchain majors / hygiene theme |
| #1, #25, #26 | epic | Parked | Hardware — needs physical access |

## Next-train slate (3–7 items)

| Issue | Candidate theme | Intake |
|-------|-----------------|--------|
| #202 | New-model mapper defaults (GPT-6 / GPT-5.6) — patch | Ready |
| #204 | Copilot MAI Code 2 mapper coverage — patch (sibling of #202) | Ready |
| #201 | Nov–Dec 2026 benchmark-profile refresh — minor | Funnel |
| #203 | Gemini 4 Carbon/Neon/Hydrogen + Gemma ids — minor | Funnel |
| #189, #190 | Typed-judgment HyDRA / adaptive reasoning — minor | Funnel |
| #162, #163, #157 | Toolchain hygiene — dedicated hygiene train | Funnel |

Open-issue count must **not** raise this release’s enhancement or total-task caps.

---

## Risks and blockers

- GitNexus graph currently omits `.pi/extensions/**` symbols (`resolveModelScope` lookup UNKNOWN). Caller confirmed by text search: `discoverFleet` in `.pi/extensions/smart-router/fleet-bootstrap.ts`.
- Local `reports/` is untracked operator research from 2026-11-25; `spine preflight` git-clean fails until those files are moved or ignored. They are not part of this release.
- PR #206 GitHub checks showed only GitGuardian (fork PR). Local CI-equivalent (`verify:script-artifacts`, `build`, `typecheck`, `lint`, `coverage:check`) passed on the PR worktree. Main CI is the post-merge gate.
- In-range pi 1.12.0 lockfile lag stays deferred; shipping it on this hotfix would mix host-compat with mapper drift noted on 1.10.0.

---

## Publish checklist (Phase 5–6)

- [x] Release-scoped code on `main` (PR #206 merged)
- [x] Post-land `release:check` green (`/tmp/pi-smart-router-release-check-v151-publish.log`, exit 0)
- [ ] `spine preflight` green — blocked only by untracked local `reports/`
- [x] `npm run release:check` green on pre-bump `HEAD` `e3d8396e` (exit 0 verified)
- [x] `npm run release:assert-content` green (substantive delta vs `v1.5.0`)
- [x] Manifest target 1.5.1 == `package.json` 1.5.0 + patch
- [x] No existing git tag `v1.5.1` before bump
- [x] CI workflow green on pre-bump `HEAD` and on tag commit `f007f925`
- [ ] `git status` clean — untracked local `reports/` remains
- [x] Operator approved publish bump type: patch (matches Phase 2)
- [x] **Exactly one** `npm version patch` then `git push && git push --tags` — then **STOP** (`f007f925`, tag `v1.5.1`)
- [ ] `release.yml` succeeded; `npm view` `latest` matches 1.5.1 — workflow succeeded and staged `b95513cc-3a13-4dd4-803e-238e1cb58902`; `latest` still `1.5.0` pending 2FA approve
