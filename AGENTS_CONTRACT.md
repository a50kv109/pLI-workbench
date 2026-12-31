# AGENTS_CONTRACT.md

- **Status:** `PROPOSED` (Standalone B-05 artifact — does NOT retroactively modify `PLI Foundation 0.6.2`)
- **Package ID:** `PLI-B05-B03-TRANSFER-V2.2` (`Step 1 / M1`)
- **Baseline:** `PLI Foundation 0.6.2 + P0 + P0-FIX-001 + P1-core + P1-core-review-fix` (`pli-checkpoint-0.6.2-p0-p1-core-freeze`, `FROZEN_WITH_KNOWN_LIMITATIONS`)
- **Scope:** Operational contract for AI agents and reviewers working on `pli-workbench`

---

## 1. Roles & Non-Escalation

- **Implementation Agent**
  - Operates strictly inside the task `allowlist`.
  - MUST NOT touch any path in the task `denylist` (Hard Denylist below).
  - MUST NOT self-certify verification, widen scope, or declare a gate passed on its own prose.
  - MUST NOT advance from `Step 1` (M1 docs + M2 Design & Binding Gate) to `Step 2` (M2 coding) without explicit **Human Owner GO**.
  - MUST NOT execute `M3` (workflow integration) or `M4` (controlled mutation testing) without separate explicit approval.

- **Verification Agent**
  - Independently audits raw diff output (or SHA-256 checksums & file listing when `.git` is absent), test edits, exact command outputs (`stdout`/`stderr`/exit codes), and architectural invariants.
  - MUST NOT rely solely on Implementation Agent prose or `SELF_REPORT`.
  - May reject a handoff immediately if any denylisted file was modified, any Step 2 implementation file was created during Step 1, or any unverified claim is marked `PASSED`/`VERIFIED`.

- **Human Owner**
  - Sole authority for approving architectural changes, new ADRs, `types.ts`/`seed.ts` schema changes (`P1-strict`), gate transitions (`Step 1 -> Step 2`, `M1/M2 -> M3 -> M4`), and final acceptance.

---

## 2. Hard Denylist (Frozen Baseline — `Step 1` & `Step 2`)

Never modify these paths under `PLI-B05-B03-TRANSFER-V2.2` (Step 1 or Step 2):

- `src/core/types.ts`
- `src/core/seed.ts`
- `src/core/engine.ts` *(read-only imports/calls only; mutation testing in future M4 allowed ONLY in an isolated repository copy or temporary branch outside Freeze)*
- `src/components/**` (all UI modules)
- `UPLCM-Grid`, `LKU`, `LIG` definitions
- `docs/PLI_CHECKPOINT_P1_CORE_FREEZE.md`
- `docs/PLI_CHECKPOINT_MANIFEST.json`
- `docs/adr/ADR-008*.md`, `docs/adr/ADR-009*.md`, `docs/adr/ADR-010*.md`
- `package.json`, `package-lock.json`, `bun.lock`

Additionally locked during **`Step 1`**:
- `src/core/property-generators.ts` *(MUST NOT exist in Step 1)*
- `src/core/engine.properties.test.ts` *(MUST NOT exist in Step 1)*
- `tests/properties/**` *(MUST NOT exist in Step 1)*

---

## 3. Mandatory Execution Cycle

1. Read the task brief, explicit `allowlist`, `denylist`, and all referenced source files before editing.
2. Confirm the active freeze/checkpoint constraints (`docs/PLI_CHECKPOINT_P1_CORE_FREEZE.md`, `docs/PLI_CHECKPOINT_MANIFEST.json`).
3. Plan minimal, localized changes (zero unrequested refactoring or cosmetic edits).
4. Edit/create files strictly inside the `allowlist`.
5. Run exact verification commands available in the environment; explicitly record `NOT_RUN` where a tool or repository feature (e.g., `.git`) is unavailable.
6. Emit a factual `SELF_REPORT` separating `PASSED`, `FAILED`, and `NOT_RUN`.
7. Hand off the complete fact-first evidence packet to the Verification Agent and stop at the gate.

---

## 4. Epistemic & Reporting Rules

- `SELF_REPORT` is an **actor summary**, NEVER independent `Evidence` or proof of `VERIFIED`.
- Never fabricate commit hashes, git tags, test counts, command outputs, benchmarks, or counterexamples.
- Where a repository has no `.git` directory, record `NOT_RUN (no .git repository)` instead of fabricating `git diff`, and provide SHA-256 verification against `docs/PLI_CHECKPOINT_MANIFEST.json` for frozen files.
- Any modification to `*.test.ts`, `package.json`, `package-lock.json`, or `bun.lock` MUST be explicitly justified and flagged (and lockfiles/manifests remain forbidden under `PLI-B05-B03-TRANSFER-V2.2`).
- Keep `FutureModelGenerator` (future `P1-strict` states such as `WITHDRAWN`, `SUPERSEDED`, `scopeAlignment`, `resolutionKind`, `resolutionEvidenceIds`) strictly out of current-model MVP code.

---

## 5. Required `SELF_REPORT` Sections

Every handoff from Implementation Agent MUST include:

1. **Task & Gate** (`Step 1` / `Step 2`, package ID, status: stopped at gate / awaiting GO).
2. **File Diff Summary** (`git diff --name-only` & per-file diff, or explicit `NOT_RUN` if no `.git` + list of created/modified files + SHA-256 verification of frozen files).
3. **Exact Commands & Raw Status** separating `PASSED`, `FAILED`, and `NOT_RUN` (with exact command string and exit code / summary).
4. **Generator Class Coverage & `diversityOk`** *(applicable when B-03 runs in Step 2+; mark `NOT_APPLICABLE_IN_STEP_1` in Step 1)*.
5. **Deduplicated Real Counterexamples** *(omit if none; never synthesize or fabricate)*.
6. **Open Limitations & Unverified Checks** (including environment limitations and unrelated attachments left untouched).

---

## 6. Relation to PLI Foundation 0.6.2

`AGENTS_CONTRACT.md` belongs to the **Engineering Verification Layer** (`B-05`) that protects `PLI Foundation 0.6.2` during future changes. It does NOT redefine `UPLCM-Grid`, `LKU L0–L6`, `LIG`, `Claim`, `Evidence`, `DisputeSet`, or the four independent `L6` contours.
