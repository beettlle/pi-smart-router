# SP-333: terminal_bench_4 key, aliases, ungrounded ids — Status

**Current Step:** 1
**Status:** In Progress
**Last Updated:** 2026-12-26
**Review Level:** 2
**Review Counter:** 0
**Iteration:** 0
**Size:** M

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm mixed-era terminal_bench scores
- [x] List retired gpt-5 aliases

---

### Step 1: Versioned key
**Status:** 🔄 In Progress

- [ ] Add terminal_bench_4 without rewriting terminal_bench rows

---

### Step 2: Aliases and ungrounded ids
**Status:** ⬜ Not Started

- [ ] Update aliases
- [ ] Add mai-code ungrounded ids

---

### Step 3: Testing & Verification
**Status:** ⬜ Not Started

- [ ] Run Contract testCommand

---

## Discoveries

- `terminal_bench` mixes pre-4.x rows (for example `gpt-5.3-codex` 74.2 and `claude-opus-4-5` 72.5) with K3.1 Pro's published Terminal-Bench 4.0 score (59.7); 4.x scores need an isolated key.
- Retired-id aliases: `gpt-5` and `github-copilot/gpt-5` target `gpt-5.3-codex`. Other aliases targeting that still-grounded legacy row are `gpt-5.5`, `gpt-5.3`, `gpt-5-codex`, `github-copilot/gpt-5-codex`, `default`, `cursor/auto`, `cursor/composer-latest`, `composer-latest`, and `composer-1`.
- GitNexus impact for `BENCHMARK_IDS`, `DEFAULT_FLEET_BENCHMARK_ALIASES`, and `DEFAULT_UNGROUNDED_FLEET_IDS` is `UNKNOWN` with zero resolved callers; text search confirmed ingest, adapter, artifact, test, and mapper consumers.
- `tests/unit/pi-model-mapper-coverage.test.ts` still asserts the retired Copilot GPT-5 alias, but that file is outside this packet's File Scope. The required contract does not run that stale assertion; SP-330 owns that test file.

---

## Completion Criteria

- [ ] Versioned terminal_bench_4 key landed; aliases and ungrounded ids updated
- [ ] Contract green
