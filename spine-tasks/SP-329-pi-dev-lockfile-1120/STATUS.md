# SP-329: bump dev pi packages lockfile to 1.12.0 — Status

**Current Step:** 2
**Status:** In Progress
**Last Updated:** 2026-12-25
**Review Level:** 1
**Review Counter:** 0
**Iteration:** 0
**Size:** S

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Confirm npm latest for pi-ai and pi-coding-agent is 1.12.0

---

### Step 1: Implementation
**Status:** ✅ Complete

- [x] Bump both devDependencies / lockfile to 1.12.0 and npm install
- [x] Fix typecheck/test drift if any

---

### Step 2: Testing & Verification
**Status:** 🔄 In Progress

- [ ] Run Contract testCommand
- [ ] Record pi.minPiVersion decision

---

## Discoveries

- npm registry confirmed both `@earendil-works/pi-ai` and `@earendil-works/pi-coding-agent` latest stable at 1.12.0.
- `npm run typecheck` passed after the bump; no type-drift source or test fixes were required.

---

## Completion Criteria

- [x] Dev pi packages resolve to 1.12.0
- [ ] Contract green; minPiVersion decision recorded
