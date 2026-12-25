# Release manifest — v1.6.0

**Created:** 2026-12-25
**Current version:** 1.5.1 (npm `latest` 1.5.1; tag `v1.5.1`)
**Target version:** v1.6.0
**Bump type:** minor
**Profile:** minor
**Theme:** Nov–Dec 2026 new-model coverage — GPT-6 / GPT-5.6 mapper defaults, Copilot MAI Code 2, Gemini 4 / cloud Gemma tiering, and the shared benchmark-profile refresh.
**Operator approved scope:** yes (2026-12-25 — Hydrogen stays frontier and grounding ranks it; Terminal-Bench uses versioned key `terminal_bench_4`)

---

## Composition audit

| Bucket | Selected | Profile limit | Status |
|--------|----------|---------------|--------|
| Theme | Nov–Dec 2026 new-model coverage (GPT-6 / GPT-5.6, MAI Code 2, Gemini 4 / Gemma, benchmark refresh) | required | PASS |
| Documentation | 1 (operator-facing fleet note for newly mapped ids) | minor theme docs | PASS |
| Bug fixes | 2 (#202 P1, #204 P2) | soft; 0 OK | PASS |
| Enhancements | 2 (#201, #203) — sibling new-model cluster | minor 1–3 related | PASS |
| **Total tasks** | 8 proposed packets (incl. 1 lockfile hygiene) | minor ≤15 | PASS |

**Profile audit:** PASS

**Hygiene:** Size-S lockfile bump of `@earendil-works/pi-ai` + `@earendil-works/pi-coding-agent` to 1.12.0. Declared caret `^1.5.2` already admits 1.12.0 (in-range lag, not caret-behind peer drift). Included because #201 needs the current pi registry ids in tests and fixtures. Not an enhancement; counts toward the total-task cap only.

**Why this theme (not a patch of #202/#204 alone):** v1.5.1 deferred #202/#204 as patch candidates, but the operator asked for **v1.6.0** (minor). #201 and #203 are capability work that complete the same sibling cluster. Shipping only the mapper bugs as a patch would leave flagship ids ungrounded. Mixing typed-judgment (#189/#190/#191) or toolchain majors would violate anti-feature-magnet.

Open bugs **not** in theme: none. Both open bugs (#202, #204) are selected.

---

## Dependency freshness (Phase 1 — required)

Inventory on 2026-12-25: `npm outdated --long`, `npm view @earendil-works/pi-ai version` (1.12.0), `npm view @earendil-works/pi-coding-agent version` (1.12.0). Declared ranges from `package.json`; lockfile currents from `npm outdated`.

| Package | Declared | npm latest | Action this train |
|---------|----------|------------|-------------------|
| `@earendil-works/pi-ai` | peer `*` + dev `^1.5.2` (lockfile 1.5.2) | 1.12.0 | **Include SP-329** (in-range lockfile lag; theme-adjacent — #201 needs 1.10+ registry ids) |
| `@earendil-works/pi-coding-agent` | peer `*` + dev `^1.5.2` (lockfile 1.5.2) | 1.12.0 | **Include SP-329** (same bump) |
| `@huggingface/transformers` | `^4.2.0` (4.2.0) | 4.3.2 | no bump (in-range; operator did not request) |
| `better-sqlite3` | `^12.11.1` (12.11.1) | 13.2.0 | Defer #162 (major) |
| `yaml` | `^2.9.0` (2.9.0) | 2.9.1 | no bump (in-range) |
| `zod` | `^4.4.3` (4.5.4) | 4.6.7 | no bump (in-range) |
| `typescript` | `^5.8.3` (5.9.3) | 7.1.2 | Defer #163 (major) |
| `vitest` / `@vitest/coverage-v8` | `^3.2.3` (3.2.6) | 5.1.2 | Defer #163 (major) |
| `eslint` | `^8.57.1` | 10.17.0 | Defer #157 (major / flat config) |
| `tsx` | `^4.23.0` (4.23.12) | 4.23.16 | no bump (in-range) |
| `@types/node` | `^22.15.21` (22.20.0) | 26.6.12 | Defer #163 (major) |
| `@types/better-sqlite3` | `^7.6.13` | 9.6.0 | Defer #162 (with better-sqlite3 major) |

---

## Selected tasks

All selected GitHub work is a **gap** (no pending SP-*; Next Task ID = SP-329). Packets to author in Phase 3 **after** scope approval. #201 is L if taken whole — split below. Mapper packets serialize on `src/config/pi-model-mapper.ts`. Grounding packets serialize on `config/benchmark-profiles.json`.

| SP-ID | Issue | Bucket | Size | Title | Notes |
|-------|-------|--------|------|-------|-------|
| SP-329 | #201 (Partial) | dep | S | Align `@earendil-works/pi-ai` + `pi-coding-agent` lockfile to 1.12.0 | Theme-adjacent hygiene; Contract includes `npm run release:check` |
| SP-330 | #202 | bug | M | GPT-6 family `MODEL_PATTERN_RULES` + GPT-5.6 Luna/Terra economical + `gpt-*-nano` | Closes #202; serialize mapper |
| SP-331 | #204 | bug | S | Copilot MAI Code 2 / Flash / 1.1-flash mapper rules + tests | Closes #204; depends SP-330 |
| SP-332 | #203 | enh | S | Gemini 4 Carbon/Neon/Hydrogen tests + cloud-hosted `gemma-*` economical rule | Closes #203; depends SP-330. Operator: Hydrogen stays frontier; grounding ranks it |
| SP-333 | #201 | enh | M | Versioned `terminal_bench_4` key + aliases (Copilot dotted / retired gpt-5) + ungrounded ids | Partial #201; depends SP-329. Operator: versioned key, do not mix 4.0 scores into `terminal_bench` |
| SP-334 | #201 | enh | M | New benchmark rows for Nov–Dec 2026 flagships + regenerate artifact | Closes #201; depends SP-333, SP-330, SP-332 |
| SP-335 | — | doc | S | Operator docs: newly covered GPT-6 / MAI / Gemini 4 / Gemma fleet | Theme docs; depends SP-330, SP-331, SP-332, SP-334 |
| SP-336 | #201 (Partial) | doc | S | Refresh `config/models.yaml.example` current ids | Partial #201 example catalog; can follow SP-329 |

**Release scope ID:** `SP-329,SP-330,SP-331,SP-332,SP-333,SP-334,SP-335,SP-336`

### Dependency edges (planned)

| Task | Depends on | Why |
|------|------------|-----|
| SP-329 | — | Lockfile / registry; disjoint from mapper |
| SP-330 | — | GPT-6 / GPT-5.6 pattern foundation |
| SP-331 | SP-330 | MAI rules share `pi-model-mapper.ts` |
| SP-332 | SP-330 | Gemma / Gemini tests share mapper; Hydrogen tier decision |
| SP-333 | SP-329 | Aliases / ingest after registry ids exist |
| SP-334 | SP-333, SP-330, SP-332 | Rows after mapper families + alias pass |
| SP-335 | SP-330, SP-331, SP-332, SP-334 | Docs after shipped coverage |
| SP-336 | SP-329 | Example catalog after current registry ids |

**Hot-file serialization:** `src/config/pi-model-mapper.ts` (SP-330 → SP-331 → SP-332); `config/benchmark-profiles.json` + ingest scripts (SP-333 → SP-334).

---

## Sequence runner (Phase 4)

The manifest is the operator contract; the CLI takes the **scope ID string**, not the manifest file path.

```bash
spine tasks validate SP-329 SP-330 SP-331 SP-332 SP-333 SP-334 SP-335 SP-336
spine plan SP-329,SP-330,SP-331,SP-332,SP-333,SP-334,SP-335,SP-336
spine run sequence SP-329,SP-330,SP-331,SP-332,SP-333,SP-334,SP-335,SP-336 --dry-run
export SPINE_STET_NO_AUTO_FINISH=1
spine batch start <release-scope> --wave N    # detached — omit --attached
```

Per-wave manual loop (alternative to full sequence):

```bash
spine batch start <release-scope-id> --wave N
spine status --diagnose
spine gate approve && spine integrate && npm install && spine batch complete
```

**Regression gate** (after each integrate, before next wave):

```bash
npm run release:check 2>&1 | tee /tmp/pi-smart-router-post-integrate-v160-wave-${WAVE:-main}.log
test "${PIPESTATUS[0]}" -eq 0
```

Do **not** use `| tail` alone for pass/fail — verify exit code.

**Operator gates** (human only):

1. Approve this manifest (operator sign-off on scope + theme)
2. `spine gate approve` per integrate wave
3. Publish approval before **exactly one** `npm version minor` (after `release:assert-content` PASS)

---

## Gaps requiring new packets

| Issue | Bucket | Proposed SP-ID | Author with |
|-------|--------|----------------|-------------|
| #201 (Partial — lockfile) | dep | SP-329 | create-spine-tasks (lean) |
| #202 | bug | SP-330 | create-spine-tasks (lean) |
| #204 | bug | SP-331 | create-spine-tasks (lean) |
| #203 | enh | SP-332 | create-spine-tasks (lean) |
| #201 (Partial — aliases / TB version) | enh | SP-333 | create-spine-tasks (lean) |
| #201 (rows + regenerate) | enh | SP-334 | create-spine-tasks (lean) |
| (theme docs) | doc | SP-335 | create-spine-tasks (lean) |
| #201 (Partial — models.yaml.example) | doc | SP-336 | create-spine-tasks (lean) |

---

## Wave plan snapshot

```text
Spine plan — ids
8 task(s) · 4 wave(s) · maxParallel 2

Wave 0 · 2 tasks · 2 lanes in parallel
  Lane 1: SP-329 — bump dev pi packages lockfile to 1.12.0
  Lane 2: SP-330 — GPT-6 / GPT-5.6 / gpt-*-nano mapper rules

Wave 1 · 4 tasks · 2 rounds (queued by maxParallel)
  Round 1: SP-332, SP-333
  Round 2: SP-331, SP-336

Wave 2 · 1 task
  Lane 1: SP-334 — Nov–Dec 2026 benchmark rows and artifact regenerate

Wave 3 · 1 task
  Lane 1: SP-335 — operator docs for v1.6.0 new-model fleet
```

Validated 8/8; analyze 0 blocking.

---

## Intake inventory (Phase 1)

| Issue # | Labels | Mapped SP-* | Bucket | Intake | Theme fit | Profile fit | Notes |
|---------|--------|-------------|--------|--------|-----------|-------------|-------|
| #202 | bug, P1 | — (gap) | bug | Ready | new-model ✓ | minor ✓ | GPT-6 UNKNOWN_DEFAULTS; GPT-5.6 Luna/Terra mis-tiered |
| #204 | bug, P2 | — (gap) | bug | Ready | new-model ✓ | minor ✓ | MAI Code 2 sibling of #202 |
| #201 | enh, P1 | — (gap) | enh | Funnel → split | new-model ✓ | minor ✓ | L if whole; split SP-329/333/334/336 |
| #203 | enh, P2 | — (gap) | enh | Ready | new-model ✓ | minor ✓ | Gemini 4 differentiation + cloud Gemma |
| #183 | enh epic, P1 | SP-309/326/327/328 Partial | enh | Funnel | typed-judgment | minor (other theme) | Sprint 2 remains #189/#190/#191 |
| #189 | enh, P2 | — | enh | Funnel | typed-judgment | minor (other theme) | HyDRA requirements_source |
| #190 | enh, P2 | — | enh | Funnel | typed-judgment | minor (other theme) | adaptive reasoning |
| #191 | enh, P1 | — | eval | Funnel | typed-judgment eval | minor (other theme) | needs operator judgment cache |
| #110 | enh, P1 | SP-206/271 Closes claimed | enh | Funnel | calibration | any | still open; leftover dogfood floors |
| #95 | enh, P0 | SP-196/266/267 | enh | Funnel | shadow dogfood | any | still open after claimed close |
| #96 | enh, P2 | — | enh | Funnel | encoder enablement | any | measurement / default-flip |
| #167 | enh, P2 | SP-295 Closes claimed | enh | Funnel | Granite dogfood | any | still open; human dogfood remaining |
| #172 | enh, P3 | — | eval | Funnel | baseline refresh | any | operator-approved |
| #151 | enh, P2 | — | enh | Ready | hardware tests | hygiene | not this theme |
| #162 | enh, P2 | — | chore | Funnel | deps major | hygiene theme | better-sqlite3 13 |
| #163 | enh, P3 | — | chore | Funnel | toolchain majors | hygiene theme | TS 7 / vitest 5 / @types/node 26 |
| #157 | enh, P3 | — | chore | Funnel | ESLint 9+ | hygiene theme | flat config |
| #156 | enh, P3 | — | chore | Funnel | spine hygiene | hygiene | STATUS/.DONE |
| #1 / #25 / #26 | enh epic | — | epic | Parked | hardware | any ✗ | physical access |

Open-issue count (21) does **not** raise enhancement or total-task caps.

---

## Deferred backlog

| Item | Type | Intake | Rationale |
|------|------|--------|-----------|
| #189, #190, #191 | enh / eval | Funnel | Typed-judgment Sprint 2 — separate minor theme |
| #183 | epic | Funnel | Leave open until Sprint 2 lands |
| #110, #95, #96, #167, #172 | enh / eval | Funnel | Calibration / encoder / dogfood track |
| #151 | enh | Ready | Hardware-probe unit tests — hygiene, not new-model |
| #162, #163, #157, #156 | chore/deps | Funnel | Toolchain majors / hygiene theme |
| #1, #25, #26 | epic | Parked | Hardware — blocked on physical access |

## Next-train slate (3–7 items)

| Issue | Candidate theme | Intake |
|-------|-----------------|--------|
| #189, #190 | Typed-judgment HyDRA requirements + adaptive reasoning | Funnel |
| #191 | Typed-judgment vs MiniLM counterfactual eval (after #189) | Funnel |
| #162, #163, #157 | Toolchain hygiene (sqlite 13, TS/vitest majors, ESLint flat) | Funnel |
| #151 | Hardware-probe SystemInfoPort unit tests | Ready |
| #110, #95 | Behavioral calibration + shadow dogfood evidence | Funnel |
| #167 | Granite opt-in dogfood remaining AC | Funnel |

Open-issue count must **not** raise this release’s enhancement or total-task caps.

---

## Risks and blockers

- **Operator decisions (2026-12-25):** #203 Hydrogen stays frontier; grounding ranks it below Neon/Carbon. #201 uses versioned key `terminal_bench_4`; do not write 4.0/4.1 scores into the existing `terminal_bench` key.
- **#201 Terminal-Bench 4.0 vs existing `terminal_bench` key:** mixing versions would make new models look weaker. SP-333 lands `terminal_bench_4` before SP-334 adds rows.
- **pi 1.12.0 lockfile bump:** v1.5.1 deferred this because PR #206 noted mapper-test drift on pi 1.10.0. SP-329 Contract must run mapper tests + `npm run release:check`. If 1.12.0 breaks mapper tests, stop and fix on that packet — do not skip the bump while #201 needs current registry ids.
- **Hot files:** `src/config/pi-model-mapper.ts` (SP-330/331/332); `config/benchmark-profiles.json` + ingest (SP-333/334).
- **Never invent benchmarks:** ungrounded ids (`mai-code-2`, `mai-code-2-flash`, others without public scores) stay in `ungrounded_fleet_ids`.
- **GitNexus:** index was stale at Phase 0 (`Indexed commit 2c87b78` vs `HEAD 1846083`); rebuild started. Re-run impact on `mapPiModelToProfile` / `MODEL_PATTERN_RULES` before mapper edits.
- **stet:** export `SPINE_STET_NO_AUTO_FINISH=1`; keep `lanes.maxParallel` at 2.
- **No pending SP-*:** Phase 3 authoring is required after scope approval; do not start a batch on an empty scope.

---

## Publish checklist (Phase 5–6)

- [ ] All release-scoped tasks `.DONE` on `main`
- [ ] Post-integrate `release:check` green after **each wave** (log paths recorded)
- [ ] `spine preflight` green
- [ ] `npm run release:check` green on final `HEAD` (exit 0 verified)
- [ ] `npm run release:assert-content` green (substantive delta vs last release tag)
- [ ] Manifest target == expected next version from `package.json` + bump type (`1.5.1` + minor → `1.6.0`)
- [ ] No existing git tag `v1.6.0`
- [ ] CI workflow green on `HEAD` (`gh run list` / `gh run watch`)
- [ ] `git status` clean
- [ ] Operator approved publish bump type: minor (matches Phase 2)
- [ ] **Exactly one** `npm version minor` then `git push && git push --tags` — then **STOP** (no second bump)
- [ ] `release.yml` succeeded; `npm view` `latest` matches target (else Publish recovery, do not re-bump)
