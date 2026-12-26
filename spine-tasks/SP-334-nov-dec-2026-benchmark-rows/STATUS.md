# SP-334: Nov–Dec 2026 benchmark rows and artifact regenerate — Status

**Current Step:** 0
**Status:** Not Started
**Last Updated:** 2026-12-25
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** M

---

### Step 0: Preflight
**Status:** ⬜ Not Started

- [ ] Confirm terminal_bench_4 key exists
- [ ] List published vs ungrounded candidate ids

---

### Step 1: Rows and fixtures
**Status:** ⬜ Not Started

- [ ] Add published-score rows only
- [ ] Update ungrounded list

---

### Step 2: Regenerate artifact
**Status:** ⬜ Not Started

- [ ] Ingest and refresh scrape/catalog freeze dates

---

### Step 3: Testing & Verification
**Status:** ⬜ Not Started

- [ ] Run Contract testCommand
- [ ] Run routing:verify-calibration --skip-embed
- [ ] Update mapper tests for newly grounded ids

---

## Discoveries

- 2026-12-26: first Wave 2 attempt implemented ingest rows, then contract failed because mapper tests still expected `pattern_default` for newly grounded ids. Packet amended to allow those test updates on retry.

---

## Completion Criteria

- [ ] #201 closed by grounded rows + regenerated artifact
- [ ] Contract green
