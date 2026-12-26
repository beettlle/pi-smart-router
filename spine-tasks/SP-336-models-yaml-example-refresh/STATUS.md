# SP-336: refresh config/models.yaml.example current ids — Status

**Current Step:** 2
**Status:** Complete
**Last Updated:** 2026-12-26
**Review Level:** 0
**Review Counter:** 0
**Iteration:** 0
**Size:** S

---

### Step 0: Preflight
**Status:** ✅ Complete

- [x] Read current example catalog and lint tier check

---

### Step 1: Refresh example ids
**Status:** ✅ Complete

- [x] Replace stale ids; keep one model per required tier

---

### Step 2: Testing & Verification
**Status:** ✅ Complete

- [x] Run Contract testCommand

---

## Discoveries

- pi 1.12.0 registry confirms `claude-haiku-5-5`, `claude-sonnet-5-5`, `gpt-6-sol`, `gpt-6.3-astra`, `gemini-4-carbon`, and `gemma-4-31b-it`; issue #201 requests this example-only refresh.
- Contract `npm run lint` passed, including the example catalog tier validation.

---

## Completion Criteria

- [x] config/models.yaml.example lists current ids and all three tiers
- [x] Contract green
