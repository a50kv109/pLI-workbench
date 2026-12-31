# B03_DESIGN_BINDING_GATE.md

- **Status:** `READY_FOR_HUMAN_OWNER_REVIEW` (`REQUIRED GATE BEFORE STEP 2 CODING`)
- **Package ID:** `PLI-B05-B03-TRANSFER-V2.2` (`Step 1 — M2 Design & Binding Gate`)
- **Baseline:** `PLI Foundation 0.6.2 + P0 + P0-FIX-001 + P1-core + P1-core-review-fix` (`schemaVersion: "0.6.2-draft"`)
- **Hard Rule:** Do **NOT** create `src/core/property-generators.ts` or `src/core/engine.properties.test.ts` until Human Owner explicitly approves this report.

---

## 1. Verified Types & Enums (`src/core/types.ts`, read directly)

Every generator and oracle in the future Step 2 **`CurrentModelGenerator`** MUST import and use only these exact exported types/unions (and MUST throw explicitly on unknown status values — never coerce silently):

| Exported Type / Interface | Line | Exact Allowed Values / Key Fields |
|---|---|---|
| `AxisId` | `1` | `'AX-EXEC' \| 'AX-TYPE' \| 'AX-MEM' \| 'AX-RES' \| 'AX-CTRL' \| 'AX-CONC' \| 'AX-MOD' \| 'AX-META' \| 'AX-INTEROP' \| 'AX-HOST'` |
| `ProjectionId` | `13` | `'PRJ-SAFETY' \| 'PRJ-PERF' \| 'PRJ-PREDICTABILITY' \| 'PRJ-PORTABILITY' \| 'PRJ-RELIABILITY'` |
| `DeterminacyState` | `20` | `'DETERMINATE' \| 'HYPOTHESIS' \| 'UNKNOWN' \| 'AMBIGUOUS' \| 'DISPUTED' \| 'INSUFFICIENT_DATA'` |
| `ClaimOrigin` | `28` | `'SPECIFICATION_STATEMENT' \| 'IMPLEMENTATION_DOC' \| 'RUNTIME_OBSERVATION' \| 'ANALYTICAL_DERIVATION' \| 'HYPOTHESIS_PROPOSAL'` |
| `JustificationMethod` | `35` | `'NORMATIVE_CITATION' \| 'FORMAL_DEDUCTION' \| 'EMPIRICAL_REPORT' \| 'STRUCTURAL_MAPPING' \| 'UNVERIFIED_HEURISTIC'` |
| `DataOriginTag` | `42` | `'VERIFIED' \| 'DEMO' \| 'DRAFT'` |
| `LigNodeType` | `44` | `'AXIS_REF' \| 'PARAM_NODE' \| 'MECHANISM_NODE' \| 'RULE_NODE' \| 'GUARANTEE_NODE' \| 'CONSTRAINT_NODE' \| 'CONSEQUENCE_NODE' \| 'COMBINATOR_NODE'` |
| `LigEdgeType` | `54` | `'REQUIRES' \| 'ENABLES' \| 'CONSTRAINS' \| 'CONFLICTS_WITH' \| 'DERIVES_TO' \| 'OVERRIDDEN_BY'` |
| `CombinatorKind` | `62` | `'ALL_OF' \| 'ANY_OF' \| 'GUARDED_BY_HOST'` |
| `DisputeStage` | `64` | `'OPENED' \| 'EVIDENCE_COLLECTING' \| 'SCOPE_ANALYSIS' \| 'INTERPRETATION_REVIEW' \| 'PROOF_PENDING' \| 'ADR_REFERENCED' \| 'RESOLVED_WITH_PROOF'` |
| `L6Contour` | `79` | `'STRUCTURAL' \| 'SEMANTIC' \| 'EVIDENCE' \| 'CONFORMANCE'` |
| `ValidationSeverity` | `81` | `'ERROR' \| 'WARNING' \| 'INFO' \| 'OPEN_QUESTION'` |
| `SourceRecord` | `160` | `id`, `title`, `kind` (`'LANGUAGE_SPEC' \| 'RFC_PROPOSAL' \| 'COMPILER_DOCS' \| 'PAPER' \| 'BENCHMARK_LOG'`), `reference`, `scopeBoundary`, `edition`, `dataTag` *(no `languageId` field)* |
| `EvidenceRecord` | `170` | `id`, `claimId`, `sourceId`, `kind` (`'NORMATIVE_CLAUSE' \| 'FORMAL_PROOF' \| 'EMPIRICAL_TEST' \| 'DOC_EXCERPT'`), `summary`, `scopeCoverage: string[]`, `observedAt`, `dataTag` |
| `ClaimVariant` | `181` | `id`, `label`, `statement`, `origin`, `justification`, `determinacy`, `interpretationNote`, `sourceIds: string[]` *(no `anchorScope` or `evidenceIds`)* |
| `ClaimRecord` | `199` | `id`, `languageId`, `subject`, `predicate`, `anchorScope`, `statement`, `origin`, `justification`, `determinacy`, `contextLevel` (`'NORMATIVE' \| 'IMPLEMENTATION'`), `sourceIds`, `evidenceIds`, `variants`, `revisions`, `disputeSetId?`, `driftFlag?`, `dataTag` |
| `DisputeSetRecord` | `223` | `id`, `title`, `languageId`, `claimIds: string[]`, `stage: DisputeStage`, `summary`, `blockingReason`, `adrRef?`, `dataTag` |
| `PliWorkspaceState` | `350` | 17 arrays + `schemaVersion`, `foundationVersion`, `lastUpdated` |

Confirmed **absent** in `src/core/types.ts` and `src/core/seed.ts` (deferred to `P1-strict`):
- `lifecycleStatus`, `WITHDRAWN`, `SUPERSEDED` (on `EvidenceRecord`)
- `supersededById` (on `EvidenceRecord`)
- `scopeAlignment`, `scopeAlignmentNote` (on `EvidenceRecord`)
- `resolutionKind`, `resolutionEvidenceIds`, `resolutionNote` (on `DisputeSetRecord`)
- `anchorScope`, `evidenceIds` (on `ClaimVariant`)

---

## 2. Verified Engine Exports (`src/core/engine.ts`, read-only binding)

Confirmed via live read of `src/core/engine.ts` (`1666` lines):

| Exported Symbol | Line | Used By Invariants |
|---|---|---|
| `getClaimIdentityKey(claim)` | `18` | P-06 (indirectly via `detectDuplicateClaimKeys`) |
| `detectDuplicateClaimKeys(claims)` | `25` | P-06 (`STR-DUPLICATE-KEY`) |
| `evaluateAnyOfCoverage(targetScope, branchScopes)` | `56` | Supporting combinator check |
| `evaluateAnyOfDetailed(targetScope, branches)` | `132` | P-03 (epistemic branch states) |
| `evaluateAllOf(states)` | `246` | P-03 (epistemic composition) |
| `runL6Validation(state, languageId?)` | `418` | P-01, P-02, P-03, P-05, P-06 |
| `classifySourceScopePrefix(scopeBoundary)` | `1157` | P-02 (source layer breakdown) |
| `computeAxisComparisonStats(state, languageId, axisId)` | `1183` | P-01, P-02 |
| `GuardResult` (`{ allowed, reasons, caveats? }`) | `1241` | P-01, P-05 |
| `canVerifyClaim(state, claimId)` | `1279` | P-01, P-05 |
| `canVerifyAxisEntry(state, languageId, axisId, nextState?)` | `1329` | P-01, P-02 |
| `canResolveDisputeSet(state, disputeId)` | `1385` | P-05 |
| `AxisSupportStatus`, `ProfileThreeDimensions` | `1440`, `1456` | P-01 |
| `computeProfileThreeDimensions(state, languageId)` | `1483` | P-01 |
| `validateImportBundle(raw)` | `1584` | P-06 |

*Internal helper NOT exported (cannot be imported directly by tests):*
- `hasVerifiedEvidenceRecordWithScopeCoverage(state, evidenceId, expectedClaimId?)` (`line 1257`) — internal only; B-03 oracles must inspect `state.evidence`/`state.sources` directly and independently (never call internal helpers).

---

## 3. FutureModelGenerator Exclusion

- **`FutureModelGenerator` is EXCLUDED from MVP Step 2 code.**
- Future `P1-strict` concepts (`WITHDRAWN`, `SUPERSEDED`, `supersededById`, `scopeAlignment`, `resolutionKind`, `resolutionEvidenceIds`, `ClaimVariant.anchorScope`) remain strictly documentation-only until `P1-strict` is explicitly approved.
- Step 2 generators may produce **only** valid/adversarial `PliWorkspaceState` instances conforming to `schemaVersion: "0.6.2-draft"` (`CurrentModelGenerator`).

---

## 4. Content-Based Coverage Buckets & `diversityOk`

To prevent fake coverage (e.g., `i % N` labels detached from generated data), Step 2 MUST classify every generated `PliWorkspaceState` by **inspecting actual generated content** into these 6 required buckets:

| Bucket ID | Exact Content Predicate (evaluated on actual generated `state`) |
|---|---|
| `single_language` | `state.languages.length === 1` |
| `multi_language_cross_link` | `state.languages.length >= 2` AND at least one `MechanismRecord.linkedClaimIds` contains a `claimId` whose `ClaimRecord.languageId !== mechanism.languageId` |
| `complete_refs` | Zero dangling `languageId`, `axisId`, `mechanismId`, `sourceId`, `evidenceId`, `claimId`, or `LigEdge` endpoints across `state` |
| `missing_or_dangling_refs` | At least one reference in `mechanisms`, `claims`, `evidence`, `disputeSets`, `ligNodes`, or `ligEdges` points to a non-existent ID |
| `overlapping_scope_dispute` | At least one `DisputeSetRecord` has `>= 2` valid `claimIds` (or `>= 1` `Claim` with `>= 1` `ClaimVariant`) whose `anchorScope` values overlap/share scope while holding differing `determinacy` or `statement` |
| `disjoint_source_present` | At least one `SourceRecord` exists whose `id` is NOT referenced by any `EvidenceRecord.sourceId`, `ClaimRecord.sourceIds`, or `MechanismRecord.linkedSourceIds` |

- **`diversityOk` threshold (bound to F-01 `stateFingerprint`; see `docs/transfer/B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md` §1.8):**

  | Profile | Total Runs | Minimum Unique `stateFingerprint` per Required Bucket |
  |---|---:|---:|
  | **`fast`** | `200` | `3` |
  | **`deep`** | `500` | `10` |

  - Uniqueness is measured strictly by the canonical structural **`stateFingerprint`** (`fp:v1:sha256:<64-hex>`), **NOT** by raw object identity, random IDs, `seed`, or timestamps. Repeating the same structural state with new IDs/`seed`/timestamps counts **once** inside each bucket's `Set`.
  - Report the **percentage of runs** hitting each bucket as a **separate informational metric**; do **not** mix run percentage into the minimum unique-state threshold.
  - If any state cannot be classified deterministically into buckets, record it as `UNCLASSIFIABLE`, **never** count it as valid coverage, and force `diversityOk = false`.
  - `diversityOk = true` **if and only if** `unclassifiableStateCount === 0` AND EVERY one of the 6 required content-based buckets satisfies the profile's minimum unique `stateFingerprint` count above.
  - Additional epistemic sub-counters (informational): `has_verified_claim_candidate`, `has_whitespace_scope_coverage`, `has_runtime_obs_normative`, `has_unknown_without_ev`, `has_hypothesis_without_ev`, `has_active_dispute_with_verified_ev`.
  - **Zero invariant failures without `diversityOk === true` is NOT a quality certificate.**
  - *Note:* Refinement of the 6 bucket predicates above (**W-07**, **W-08**, **W-09**) remains **OPEN for Phase 2**.

---

## 5. Shrinking, Deduplication, Repro Command & Artifact Cap

Full specification: **`docs/transfer/B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md` §2** *(design spec only — NOT yet implemented).*

- **Shrinking stance (`v0.1`):** **Deferred in `v0.1` (explicit).** Step 2 counterexample artifacts MUST include `"shrunkCase": null` and `"shrinkingNote": "Shrinking deferred in B-03 v0.1; no counterexample reduction was performed."` — never silently pretend a case is shrunk.
- **Canonical signature & deduplication key (bound to F-01 `stateFingerprint`):**
  ```text
  canonicalSignature = "sig:v1:sha256:" + sha256(canonicalJson({ invariantId, violationCodes, coverageBuckets, stateFingerprint }))
  dedupKey = <invariantId>:<generatorVersion>:<canonicalSignature>
  ```
  *(Independent of `seed`, `iteration`, `profile`, random IDs, and timestamps. Optional `defectClassKey` may summarize `<invariantId>:<sortedViolationCodes>` for grouping.)*
- **Artifact schema (persisted ONLY on real invariant violations; never fabricate):**
  - `schemaVersion` (`"b03-counterexample/v0.1"`), `invariantId`, `generatorVersion`, `seed`, `iteration` (0-based run index), `profile` (`"fast" | "deep"`), `stateFingerprint` (`fp:v1:sha256:<64-hex>`), `canonicalSignature` (`sig:v1:sha256:<64-hex>`), `dedupKey`, optional `defectClassKey`, `coverageBuckets`, `shrunkCase` (`null` in `v0.1`), `shrinkingNote`, `reproCommand`, `oracleSummary`, `engineSummary`.
- **Repro command format (future Step 2 harness contract — NOT yet implemented):**
  ```bash
  B03_SEED=<seed> B03_PROFILE=<fast|deep> B03_ITERATION=<iteration> B03_INVARIANT=<invariantId> npx tsx --test src/core/engine.properties.test.ts
  ```
- **Artifact cap:** Max **`20`** deduplicated counterexample JSON files under `tests/properties/counterexamples/` (max **`64 KB`** per file). Additional violations beyond the cap are counted in the summary without overflowing the repo.

---

## 6. Mandatory 6-Point Design & Binding Report (`P-01`, `P-02`, `P-03`, `P-05`, `P-06`)

### P-01 — VERIFIED Integrity

1. **Actual symbol & file:**
   - `canVerifyClaim(state, claimId)` — `src/core/engine.ts:1279`
   - `canVerifyAxisEntry(state, languageId, axisId, nextState?)` — `src/core/engine.ts:1329`
   - `computeProfileThreeDimensions(state, languageId)` — `src/core/engine.ts:1483`
   - `runL6Validation(state, languageId?)` — `src/core/engine.ts:418` (`EV-UNSUPPORTED-VERIFIED-CLAIM` line `925`, `EV-UNSUPPORTED-VERIFIED-AXIS` line `948`, `EV-AXIS-CLAIM-NOT-VERIFIABLE` line `986`, `EV-AXIS-UNSUPPORTED-DETERMINACY` line `966`, `EV-AXIS-DEMO-OR-DRAFT-ONLY` line `998`)
2. **Inputs:**
   - `state: PliWorkspaceState`, `claimId: string`, `languageId: string`, `axisId: AxisId`, optional `nextState?: DeterminacyState`.
3. **Return value:**
   - `GuardResult`: `{ allowed: boolean; reasons: string[]; caveats?: string[] }`
   - `ProfileThreeDimensions`: `{ totalAxes, determinedCount, ..., determinateWithVerifiedEvidenceCount, blockedByClaimDeterminateCount, demoOrDraftDeterminateCount, axes: AxisSupportStatus[] }`
   - `Record<L6Contour, ContourSummary>` (specifically `EVIDENCE` contour).
4. **Function constraints:**
   - Pure, read-only over `state` (no mutation).
   - `canVerifyClaim` requires `determinacy === 'DETERMINATE'`, NOT (`contextLevel === 'NORMATIVE' && origin === 'RUNTIME_OBSERVATION'`), no active `DisputeSet` (`stage !== 'RESOLVED_WITH_PROOF'`), and `>= 1` linked `Evidence` with matching `claimId`, `dataTag === 'VERIFIED'`, `Source.dataTag === 'VERIFIED'`, and `>= 1` trimmed non-empty `scopeCoverage` string.
   - `canVerifyAxisEntry` additionally requires effective axis state `=== 'DETERMINATE'` and `>= 1` same-language `Claim` (via `computeAxisComparisonStats`) passing `canVerifyClaim()`.
   - `computeProfileThreeDimensions` sets `supportLevel = 'VERIFIED'` **only** inside the `if (st === 'DETERMINATE')` branch (`src/core/engine.ts:1524–1534`) **and** when `verifiedClaimCount > 0` (otherwise `supportLevel` remains `'NOT_DETERMINATE'` for non-`DETERMINATE` axes, or `'CLAIM_NOT_VERIFIABLE'` / `'DEMO_OR_DRAFT'` / `'UNSUPPORTED'`).
5. **What it can detect:**
   - Forced `dataTag: 'VERIFIED'` on `Claim` or `AxisCoordinateEntry` backed only by `DEMO`/`DRAFT` Evidence or Source, missing Evidence, whitespace-only `scopeCoverage`, mismatched `ev.claimId`, active `DisputeSet`, non-`DETERMINATE` state, or `RUNTIME_OBSERVATION` on `NORMATIVE`.
   - Profile Verification over-reporting when raw `VERIFIED` Evidence exists on a blocked Claim (`CLAIM_NOT_VERIFIABLE` / `EV-AXIS-CLAIM-NOT-VERIFIABLE`).
   - Cross-language claim used to justify another language's axis `VERIFIED` status.
6. **What remains unverifiable without modifying `engine.ts` (scoped for future M4 / `P1-strict`):**
   - Formal `Evidence.scopeCoverage` ↔ `Claim.anchorScope` alignment (not modeled in `0.6.2-draft`).
   - `Evidence` lifecycle (`WITHDRAWN` / `SUPERSEDED`) applicability.
   - Validation of `dataTag: 'VERIFIED'` directly on `EvidenceRecord`, `SourceRecord`, `MechanismRecord`, or `LanguageProfile` metadata records when imported via JSON (only `Claim` and `AxisCoordinateEntry` are guarded).
   - Mutation-detection proof (requires temporary mutation of `engine.ts` inside an isolated M4 copy/branch).

---

### P-02 — Language Isolation (`P0-FIX-001`)

1. **Actual symbol & file:**
   - `computeAxisComparisonStats(state, languageId, axisId)` — `src/core/engine.ts:1183` (`langClaimIds` filter at lines `1191–1193`, `1200`, `1226`)
   - `canVerifyAxisEntry(state, languageId, axisId, nextState?)` — `src/core/engine.ts:1329` (calls `computeAxisComparisonStats` at line `1350`)
   - `computeProfileThreeDimensions(state, languageId)` — `src/core/engine.ts:1483` (calls `computeAxisComparisonStats` at line `1509`)
   - `runL6Validation(state, languageId?)` — `src/core/engine.ts:418` (`STR-ORPHAN-LANG-REF` lines `462–489`; axis checks line `958`)
   - *UI consumer (out of B-03 unit scope, read-only confirmed):* `src/components/modules/CompareModule.tsx:97`
2. **Inputs:**
   - `state: PliWorkspaceState`, `languageId: string`, `axisId: AxisId`.
3. **Return value:**
   - `AxisComparisonStats`: `{ mechanismIds: string[]; uniqueClaimIds: string[]; uniqueEvidenceIds: string[]; uniqueSourceIds: string[]; sourcesByKind; sourcesByScopeLayer; totalLanguageClaims: number; totalLanguageEvidence: number }`.
4. **Function constraints:**
   - Pure, read-only over `state`.
   - `SourceRecord` has no `languageId` field in `src/core/types.ts:160–168`; therefore direct `MechanismRecord.linkedSourceIds` are checked only against global `sourceMap` (lines `1202–1204`).
   - Only `Claims` (`m.linkedClaimIds`), `Evidence` (`ev.claimId`), and **evidence-derived** `Sources` (`ev.sourceId` where `claimIdSet.has(ev.claimId)`) are isolated by `langClaimIds`.
   - In `runL6Validation(state, languageId?)`, `STR-ORPHAN-LANG-REF` runs only when `languageId` is omitted (`lines 462–489`).
5. **What it can detect:**
   - Leakage of foreign-language `ClaimRecord.id` into `uniqueClaimIds`.
   - Leakage of foreign-language `EvidenceRecord.id` into `uniqueEvidenceIds` or `totalLanguageEvidence`.
   - Leakage of foreign-language evidence-derived `SourceRecord.id` into `uniqueSourceIds` (when NOT directly listed in `m.linkedSourceIds`).
   - Duplicate counting of shared same-language `claimIds`/`evidenceIds`/`sourceIds` across multiple mechanisms on the same axis.
   - Cross-language `Claim` falsely making another language's axis pass `canVerifyAxisEntry()`.
6. **What remains unverifiable without modifying `engine.ts` (scoped for future M4 / `P1-strict`):**
   - Language-scoping of direct `MechanismRecord.linkedSourceIds` (no `SourceRecord.languageId` in `types.ts`).
   - Orphan `languageId` detection on `disputeSets`, `ligNodes`, and `ligEdges` (`runL6Validation` checks only `mechanisms` and `claims` at lines `463–488`).
   - Cross-language `claimIds` inside `DisputeSetRecord.claimIds` (checked for existence only, not `claim.languageId === dispute.languageId`).
   - Mutation proof dropping `langClaimIds` filter (isolated M4 copy/branch only).

---

### P-03 — Epistemic Integrity

1. **Actual symbol & file:**
   - `evaluateAllOf(states)` — `src/core/engine.ts:246`
   - `evaluateAnyOfDetailed(targetScope, branches)` — `src/core/engine.ts:132`
   - `runL6Validation(state, languageId?)` — `src/core/engine.ts:418`:
     - `EV-MISSING-FOR-DETERMINATE` (`WARNING`, line `844`)
     - `EV-HYPOTHESIS-UNSUPPORTED` (`INFO`, line `855`, `isInformationalOnly: true`)
     - `EV-UNKNOWN-ALLOWED` (`INFO`, line `867`, `isInformationalOnly: true`)
     - `EV-INSUFFICIENT-DECLARED` (`OPEN_QUESTION`, line `879`)
     - `EV-OBS-PROMOTED-TO-NORM` (`ERROR`, line `896`)
     - `EV-IMPL-DOC-CHECK-SCOPE` (`WARNING`, line `910`)
2. **Inputs:**
   - `states: DeterminacyState[]` (for `evaluateAllOf`).
   - `targetScope: string[]`, `branches: AnyOfBranchInput[]` (for `evaluateAnyOfDetailed`).
   - `state: PliWorkspaceState`, optional `languageId?: string` (for `runL6Validation`).
3. **Return value:**
   - `AllOfEvalResult`: `{ outcome: 'DETERMINATE' | 'CONDITIONAL_HYPOTHESIS' | 'UNKNOWN' | 'DISPUTED' | 'INSUFFICIENT_DATA'; explanation: string }`.
   - `AnyOfDetailedResult`: `{ isComplete, coveredRegions, uncoveredRegions, overlappingRegions, statusLabel, verdict, issues }`.
   - `Record<L6Contour, ContourSummary>` (Rule 2.1: `INFO` findings do NOT change `EVIDENCE.status` away from `CLEAN`).
4. **Function constraints:**
   - Pure, read-only.
   - `UNKNOWN` and `HYPOTHESIS` without `Evidence` MUST yield `INFO` only (zero `ERROR`/`WARNING`).
   - `evaluateAllOf` maps **both** `INSUFFICIENT_DATA` and `AMBIGUOUS` to outcome `'INSUFFICIENT_DATA'` (lines `265–269`), with precedence `DISPUTED > UNKNOWN > INSUFFICIENT_DATA/AMBIGUOUS > HYPOTHESIS > DETERMINATE`.
   - `evaluateAnyOfDetailed` operates on abstract `AnyOfBranchInput[]` rather than `PliWorkspaceState` claims directly.
   - `EV-MISSING-FOR-DETERMINATE` checks `c.evidenceIds.length === 0` (line `837`), not whether referenced IDs actually resolve in `state.evidence`.
5. **What it can detect:**
   - Coercion of `UNKNOWN` or `HYPOTHESIS` into defects/errors/warnings when Evidence is absent.
   - `ALL_OF` incorrectly collapsing `DISPUTED` / `UNKNOWN` / `HYPOTHESIS` into `DETERMINATE`.
   - `ANY_OF` ignoring partial coverage, empty branches, disputed/unknown branches, unproven transitions, or declared incompatible overlaps.
   - `RUNTIME_OBSERVATION` promoted to `NORMATIVE` (`ERROR`) and `IMPLEMENTATION_DOC` on `NORMATIVE` (`WARNING`).
6. **What remains unverifiable without modifying `engine.ts` (scoped for future M4 / `P1-strict`):**
   - Distinguishing `AMBIGUOUS` vs `INSUFFICIENT_DATA` as separate outcomes in `evaluateAllOf()`.
   - Detecting a `DETERMINATE` Claim whose `evidenceIds` is non-empty solely with dangling IDs inside the `EVIDENCE` contour (caught as `STR-BROKEN-EV-REF` in `STRUCTURAL`, not `EV-MISSING-FOR-DETERMINATE` in `EVIDENCE`).
   - `GUARDED_BY_HOST` formal predicate evaluation (not implemented in `engine.ts`; remains visual in `LIG`).
   - Mutation proof mapping `UNKNOWN -> FALSE` or `INFO -> ERROR` (isolated M4 copy/branch only).

---

### P-05 — Dispute Integrity

1. **Actual symbol & file:**
   - `canResolveDisputeSet(state, disputeId)` — `src/core/engine.ts:1385`
   - `canVerifyClaim(state, claimId)` — `src/core/engine.ts:1279` (active dispute check at lines `1292–1299`)
   - `runL6Validation(state, languageId?)` — `src/core/engine.ts:418`:
     - `SEM-DISPUTE-ACTIVE` (`OPEN_QUESTION`, line `745`)
     - `SEM-DISPUTE-NO-ADR` (`WARNING`, line `757`)
     - `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` (`ERROR`, line `771`)
     - `SEM-DISPUTE-RESOLUTION-UNATTESTED` (`WARNING`, line `782`)
2. **Inputs:**
   - `state: PliWorkspaceState`, `disputeId: string` (or full `state` for `runL6Validation`).
3. **Return value:**
   - `GuardResult` with `caveats` populated whenever `allowed === true` (lines `1429–1436`), explicitly noting the absence of `resolutionKind`/`resolutionEvidenceIds` and formal `anchorScope` matching.
   - `Record<L6Contour, ContourSummary>` (`SEMANTIC` contour).
4. **Function constraints:**
   - Pure, read-only; never mutates `Claim.determinacy` or `ClaimVariant.determinacy`.
   - Rejects `RESOLVED_WITH_PROOF` when `claimIds` is empty, contains broken IDs, has a dangling `adrRef`, or any linked `Claim` lacks a `VERIFIED` Evidence (`VERIFIED` Source, non-empty trimmed `scopeCoverage`, matching `ev.claimId`).
   - Even when `allowed === true`, `runL6Validation` ALWAYS emits `SEM-DISPUTE-RESOLUTION-UNATTESTED` (`WARNING`) rather than silently reporting `SEMANTIC` as `CLEAN`.
5. **What it can detect:**
   - Premature closing (`RESOLVED_WITH_PROOF`) on empty `claimIds`, broken `claimIds`/`adrRef`, `DEMO`/`DRAFT` Evidence, missing Source `VERIFIED`, empty/whitespace `scopeCoverage`, or ADR-only justification.
   - Active `DisputeSet` (`stage !== 'RESOLVED_WITH_PROOF'`) failing to block `canVerifyClaim()` or `canVerifyAxisEntry()`.
   - Silent `CLEAN` status on a `RESOLVED_WITH_PROOF` dispute under `0.6.2-draft` schema (must emit `SEM-DISPUTE-RESOLUTION-UNATTESTED`).
   - Unexpected auto-mutation of `Claim.determinacy` or `ClaimVariant.determinacy` when evaluating resolution.
6. **What remains unverifiable without modifying `engine.ts` (scoped for future M4 / `P1-strict`):**
   - Whether a logical contradiction between two `VERIFIED`-backed Claims is actually resolved (`resolutionKind`, `resolutionEvidenceIds`, `resolutionNote` absent in `0.6.2-draft`).
   - Whether `DisputeSetRecord.claimIds` all share `dispute.languageId` (not enforced in `engine.ts`).
   - `adrRef` existence check while a dispute is NOT yet in `RESOLVED_WITH_PROOF` (checked only inside `canResolveDisputeSet()` at line `1407`, not in `STRUCTURAL`).
   - Mutation proof auto-closing disputes on `DEMO` Evidence or dropping `SEM-DISPUTE-RESOLUTION-UNATTESTED` (isolated M4 copy/branch only).

---

### P-06 — Referential Integrity

1. **Actual symbol & file:**
   - `runL6Validation(state, languageId?)` — `src/core/engine.ts:418` (`STRUCTURAL` contour lines `441–733`):
     - `STR-AXIS-MISSING` (`451`), `STR-ORPHAN-LANG-REF` (`469`, `482`), `STR-MECH-NOAXIS` (`497`), `STR-MECH-BADAXIS` (`510`), `STR-MECH-BAD-SRC` (`524`), `STR-MECH-BAD-CLAIM` (`538`), `STR-CLAIM-IDENTITY` (`554`), `STR-BROKEN-SRC-REF` (`567`), `STR-BROKEN-EV-REF` (`581`), `STR-EV-BAD-CLAIM` (`600`), `STR-EV-BAD-SRC` (`613`), `STR-DISPUTE-BAD-CLAIM` (`629`), `STR-NODE-BAD-AXIS` (`647`, `659`), `STR-NODE-BAD-MECH` (`673`, `685`), `STR-NODE-BAD-CLAIM` (`698`), `STR-EDGE-DANGLING` (`713`), `STR-DUPLICATE-KEY` (`WARNING`, `728`).
   - `detectDuplicateClaimKeys(claims)` — `src/core/engine.ts:25`
   - `validateImportBundle(raw)` — `src/core/engine.ts:1584`
2. **Inputs:**
   - `state: PliWorkspaceState`, optional `languageId?: string`.
   - `raw: string` (for `validateImportBundle`).
3. **Return value:**
   - `Record<L6Contour, ContourSummary>` (`STRUCTURAL` contour).
   - `{ ok: boolean; error?: string; state?: PliWorkspaceState }` (for `validateImportBundle`).
4. **Function constraints:**
   - Pure, read-only.
   - `LigNode` reference checks are typed: `AXIS_REF` requires `axisId`, `MECHANISM_NODE` requires `mechanismId`, other node types validate optional refs only when present (`lines 640–705`).
   - `Evidence` orphan checks respect the `languageId` filter only when `ev.claimId` resolves to a known Claim (`lines 593–594`); dangling `ev.claimId` is always surfaced.
   - `validateImportBundle` checks top-level JSON syntax, presence of all 17 required arrays, and non-empty string `foundationVersion` / `schemaVersion`.
5. **What it can detect:**
   - Dangling `axisId`, `mechanismId`, `sourceId`, `evidenceId`, `claimId`, `LigNode` typed/optional refs, and `LigEdge` endpoints across all validated entities.
   - Orphan `languageId` on `mechanisms` and `claims` during full-workspace validation (`!languageId`).
   - Missing required `axis` slots in `LanguageProfile.axes`.
   - Incomplete `Claim` identity (`subject`, `predicate`, or `anchorScope` blank) and duplicate `Subject+Predicate+AnchorScope` keys (`WARNING`).
   - Malformed JSON or missing top-level snapshot arrays in `validateImportBundle`.
6. **What remains unverifiable without modifying `engine.ts` (scoped for future M4 / `P1-strict`):**
   - Bidirectionality/symmetry between `ClaimRecord.evidenceIds` and `EvidenceRecord.claimId`.
   - Orphan `languageId` on `disputeSets`, `ligNodes`, and `ligEdges` (not checked at lines `462–489`).
   - Dangling `ClaimVariant.sourceIds`, `Claim.disputeSetId`, and open-stage `DisputeSetRecord.adrRef`.
   - Per-item field/enum schema validation inside `validateImportBundle()`.
   - Duplicate record IDs within the same array (e.g., two `ClaimRecord` entries sharing the same `id`).
   - Mutation proof ignoring dangling IDs (isolated M4 copy/branch only).

---

## 7. Gate Decision Request

- Step 1 deliverables (`AGENTS_CONTRACT.md`, `VERIFICATION_HANDOFF.md`, `docs/transfer/B03_DESIGN_BINDING_GATE.md`, `docs/transfer/B03_INVARIANT_VERIFICATION_MATRIX.md`) are ready for Verification Agent audit and **Human Owner GO / NO-GO**.
- **Step 2 (`M2 Coding`) remains LOCKED.** No implementation code for `property-generators.ts` or `engine.properties.test.ts` has been written.
