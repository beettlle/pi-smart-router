# SP-335: operator docs for v1.6.0 new-model fleet — Status

**Current Step:** Complete
**Status:** Complete
**Last Updated:** 2026-12-26
**Review Level:** 0
**Review Counter:** 0
**Iteration:** 0
**Size:** S

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Read merged mapper rules and artifact lists

---

### Step 1: Docs
**Status:** ✅ Complete

- [x] Update README, capability-profile-coverage, routing-roadmap

---

### Step 2: Testing & Verification
**Status:** ✅ Complete

- [x] rg for shipped ids and v1.6.0
- [x] Run Contract testCommand

---

## Discoveries

- MAI Code 2 / Code 2 Flash remain `pattern_default` and are documented as ungrounded; only artifact-backed GPT-6 and Gemini 4 ids are claimed as benchmark-grounded.
- Verification: required `rg` found the shipped ids and v1.6.0 references; Contract `testCommand` (`true`) exited 0; `git diff --check` passed.

---

## Completion Criteria

- [x] Operator docs reflect shipped v1.6.0 fleet coverage
- [x] Contract green
