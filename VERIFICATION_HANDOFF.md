# VERIFICATION_HANDOFF.md

- **Status:** `PROPOSED` (Standalone B-05 verification protocol — does NOT retroactively modify `PLI Foundation 0.6.2`)
- **Package ID:** `PLI-B05-B03-TRANSFER-V2.2` (`Step 1 / M1`)
- **Baseline:** `PLI Foundation 0.6.2 + P0 + P0-FIX-001 + P1-core + P1-core-review-fix` (`pli-checkpoint-0.6.2-p0-p1-core-freeze`, `FROZEN_WITH_KNOWN_LIMITATIONS`)

---

## 1. Mandatory Verification Packet (Fact-First Handoff)

Every handoff to the **Verification Agent** MUST contain:

1. **Original Task Brief** with explicit `allowlist` and `denylist` paths.
2. **Actual File Changes & Diff Evidence:**
   - When `.git` is available: raw `git diff --name-only` and full per-file `git diff` (including all `*.test.ts` files).
   - When `.git` is absent in the workspace container: explicitly state `git diff: NOT_RUN (not a git repository)`, list every created/modified file, and include live `sha256sum` comparison against `docs/PLI_CHECKPOINT_MANIFEST.json` for all frozen files.
3. **Raw Command Outputs** (exact command, exit code, `stdout`/`stderr` summary) explicitly separating `PASSED`, `FAILED`, and `NOT_RUN`.
4. **B-03 Coverage Report & Deduplicated Counterexamples** *(Step 2+ only; explicitly marked `NOT_APPLICABLE_IN_STEP_1` during Step 1)*.
5. **Known Unverified / External Checks** (e.g., whether browser checks were rerun or omitted, whether independent external reproduction is still pending).

---

## 2. Gate Enforcement (Anti-Self-Promotion)

### Step 1 Gate (`M1 Docs + M2 Design & Binding Gate`)
Verification Agent MUST **REJECT** Step 1 if ANY of the following holds:
- `src/core/property-generators.ts` or `src/core/engine.properties.test.ts` (or any file under `tests/properties/`) was created or contains implementation code.
- Any file on the Hard Denylist (`src/core/types.ts`, `src/core/seed.ts`, `src/core/engine.ts`, `src/components/**`, `docs/PLI_CHECKPOINT_P1_CORE_FREEZE.md`, `docs/PLI_CHECKPOINT_MANIFEST.json`, `docs/adr/ADR-008..010*.md`, `package.json`, `package-lock.json`, `bun.lock`) was modified.
- Any binding in `docs/transfer/B03_DESIGN_BINDING_GATE.md` or `docs/transfer/B03_INVARIANT_VERIFICATION_MATRIX.md` claims an unconfirmed symbol/export without marking it `TO BE BOUND`.
- Any of the 5 invariants (`P-01`, `P-02`, `P-03`, `P-05`, `P-06`) lacks the mandatory 6-point report.
- `git diff` or test execution was fabricated or omitted without explicit `NOT_RUN`.

### Step 2 Gate (`M2 Coding` — LOCKED until explicit Human Owner GO)
Verification Agent MUST **REJECT** Step 2 if ANY of the following holds:
- Any denylisted file was edited in the main workspace or Freeze.
- Any invariant uses hardcoded pass stubs (e.g., `invariantFailures: 0` or unconditional `assert.ok(true)`).
- Fake coverage generation (e.g., `i % N` bucket labels detached from actual state content) is used.
- `FutureModelGenerator` or future `P1-strict` states (`WITHDRAWN`, `SUPERSEDED`, `scopeAlignment`, `resolutionKind`, `resolutionEvidenceIds`) appear in current-model MVP generators or tests.
- Unverified API claims, unapproved `engine.ts` mutations, or unrecorded `PASSED` claims are present.
- Counterexamples are synthesized rather than recorded from actual violations.

---

## 3. Risk-Tiered Verification Policy (Read-Only Core Rule)

During **Step 1** and **Step 2**, `src/core/engine.ts` remains strictly on the **Hard Denylist** (read-only imports/calls only; zero edits in the main workspace or Freeze):

| Risk Tier | Scope | Required Checks | `engine.ts` Policy |
|---|---|---|---|
| **Tier 1** | Docs / non-core standalone files (`AGENTS_CONTRACT.md`, `VERIFICATION_HANDOFF.md`, `docs/transfer/**`) | Path/denylist check + frozen file SHA-256 verification + `npm run lint` / `npm test` if tooling available | Read-only (no edits) |
| **Tier 2** | Core-impacting audit / B-03 fast seed run (isolated copy) | Full unit suite (`npm test`) + B-03 fast seed run + diff review | Mutation of `engine.ts` allowed **ONLY** in a separate repository copy or temporary branch outside Freeze; never merge mutations into main/Freeze |
| **Tier 3** | Epistemic / `L6` / `DisputeSet` / cross-language changes | Full unit suite + B-03 deep run + saved deduplicated counterexamples + independent Verification Agent sign-off + Human Owner GO | Zero edits to frozen `engine.ts` on main; controlled mutation tests isolated to M4 copy/branch only |

---

## 4. Anti-Tampering & Audit Checklist

Before approving any gate transition, Verification Agent verifies:
1. Checksums of frozen baseline files match `docs/PLI_CHECKPOINT_MANIFEST.json`.
2. Only `allowlist` files were added or changed.
3. No fake commit hash, git tag, benchmark, or test count was introduced.
4. No unrelated attachment or external project material (e.g., third-party language fact-check PDFs) leaked into repository artifacts.
5. `M3` (workflow integration) and `M4` (controlled mutation testing) remain explicitly **DEFERRED / LOCKED**.
