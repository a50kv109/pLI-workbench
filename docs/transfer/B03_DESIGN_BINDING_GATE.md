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
| `multi_language_cross_link` | `state.languages.length >= 2` AND at least one `MechanismRecord.linkedClaimIds` contains a `cid` where the resolved `ClaimRecord` exists (`claim !== undefined`) AND `claim.languageId !== mechanism.languageId` |
| `complete_refs` | **Exact complement of `missing_or_dangling_refs` (W-07):** every reference field in the Complete Reference Catalog (§4.1) passes its validity rule (`danglingRefCount === 0 && missingRequiredSlotCount === 0`). |
| `missing_or_dangling_refs` | **Exact complement of `complete_refs` (W-07):** at least one reference field in the Complete Reference Catalog (§4.1) is dangling, empty/whitespace where an ID is required, or missing a required slot (`danglingRefCount > 0 \|\| missingRequiredSlotCount > 0`). |
| `overlapping_scope_dispute` | **W-08 (§4.2):** at least one `DisputeSetRecord` has `>= 2` resolved `claimIds` (or `>= 1` `Claim` with `>= 1` `ClaimVariant`, where each variant inherits its parent `Claim.anchorScope`) whose normalized effective scopes match/share canonical scope token(s) **while** holding differing `determinacy` or differing normalized `statement`. *(Lexical/token match ONLY — NOT formal semantic scope intersection.)* |
| `disjoint_source_present` | **W-09 (§4.3):** at least one `SourceRecord` exists in `state.sources` whose `id` is NOT referenced by ANY of: `EvidenceRecord.sourceId`, `ClaimRecord.sourceIds`, `ClaimVariant.sourceIds`, or `MechanismRecord.linkedSourceIds`. |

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

### 4.1 W-07 — Complete Reference Catalog (`src/core/types.ts` `0.6.2-draft`, NO invented fields)

Strict mutually exclusive partition across every generated `PliWorkspaceState`:
- `complete_refs` ⇔ `danglingRefCount === 0 && missingRequiredSlotCount === 0`
- `missing_or_dangling_refs` ⇔ `danglingRefCount > 0 || missingRequiredSlotCount > 0`
- Thus for every classifiable state: **`complete_refs` ⊕ `missing_or_dangling_refs` = `true`** (never both, never neither).

| Entity (`src/core/types.ts`) | Real Reference Field | Ref Type | Valid Target | Absent / Empty Condition | Dangling / Invalid Condition |
|---|---|---|---|---|---|
| `UplcmAxis` (`:83`) | `intersections` | `AxisId[]` (required array) | `state.axes[].id` | `[]` allowed (no intersections) | Any item not in `state.axes` |
| `UplcmParameter` (`:94`) | `axisId` | `AxisId` (required) | `state.axes[].id` | N/A (required) | Empty/not in `state.axes` |
| `UplcmProjection` (`:103`) | `sourceAxes` | `AxisId[]` (required array) | `state.axes[].id` | `[]` allowed (informational) | Any item not in `state.axes` |
| `LanguageProfile` (`:132`) | `axes` | `Record<AxisId, AxisCoordinateEntry>` | All `axis.id` in `state.axes` | **Missing required slot** if `!lang.axes[axis.id]` | Key absent in `state.axes` or `entry.axisId !== key` |
| `LanguageProfile` (`:132`) | `implementations` | `ImplementationContext[]` (embedded) | None (embedded value objects) | `[]` allowed (`CONF-NO-IMPL-CONTEXT` info only) | No outbound FK |
| `MechanismRecord` (`:146`) | `languageId` | `string` (required) | `state.languages[].id` | Blank/missing → invalid | Not in `state.languages` |
| `MechanismRecord` (`:146`) | `axisIds` | `AxisId[]` (required non-empty for L6) | `state.axes[].id` | `[]` → **missing required slot** (`STR-MECH-NOAXIS`) | Any item not in `state.axes` |
| `MechanismRecord` (`:146`) | `linkedClaimIds` | `string[]` (required array) | `state.claims[].id` | `[]` allowed (unlinked mechanism) | Any item not in `state.claims` |
| `MechanismRecord` (`:146`) | `linkedSourceIds` | `string[]` (required array) | `state.sources[].id` | `[]` allowed | Any item not in `state.sources` |
| `SourceRecord` (`:160`) | *(none)* | — | — | No outbound FK fields in `0.6.2-draft` (no `languageId`!) | — |
| `EvidenceRecord` (`:170`) | `claimId` | `string` (required) | `state.claims[].id` | Blank/missing → invalid | Not in `state.claims` |
| `EvidenceRecord` (`:170`) | `sourceId` | `string` (required) | `state.sources[].id` | Blank/missing → invalid | Not in `state.sources` |
| `ClaimRecord` (`:199`) | `languageId` | `string` (required) | `state.languages[].id` | Blank/missing → invalid | Not in `state.languages` |
| `ClaimRecord` (`:199`) | `sourceIds` | `string[]` (required array) | `state.sources[].id` | `[]` allowed structurally | Any item not in `state.sources` |
| `ClaimRecord` (`:199`) | `evidenceIds` | `string[]` (required array) | `state.evidence[].id` | `[]` allowed structurally (epistemic rule is P-03) | Any item not in `state.evidence` |
| `ClaimRecord` (`:199`) | `disputeSetId?` | `string \| undefined` (optional) | `state.disputeSets[].id` | `undefined` / omitted → valid absent | Non-`undefined` string blank or not in `state.disputeSets` *(not checked by `engine.ts` — flagged in P-06!)* |
| `ClaimVariant` (`:181`) | `sourceIds` | `string[]` (required array) | `state.sources[].id` | `[]` allowed | Any item not in `state.sources` *(not checked by `engine.ts` — flagged in P-06!)* |
| `DisputeSetRecord` (`:223`) | `languageId` | `string` (required) | `state.languages[].id` | Blank/missing → invalid *(not checked by `engine.ts` — flagged in P-06!)* | Not in `state.languages` |
| `DisputeSetRecord` (`:223`) | `claimIds` | `string[]` (required array) | `state.claims[].id` | `[]` allowed structurally (blocked on resolution by P-05) | Any item not in `state.claims` |
| `DisputeSetRecord` (`:223`) | `adrRef?` | `string \| undefined` (optional) | `state.adrs[].id` | `undefined` / omitted → valid absent | Non-`undefined` string blank or not in `state.adrs` *(open-stage not checked by `engine.ts` — flagged in P-05/P-06!)* |
| `AdrRecord` (`:285`) | `linkedDocs` | `string[]` (doc path labels, non-FK) | Free-form document filenames | `[]` allowed | Not treated as FK in `0.6.2-draft` |
| `LigNode` (`:235`) | `languageId` | `string` (required) | `state.languages[].id` | Blank/missing → invalid *(not checked by `engine.ts` — flagged in P-06!)* | Not in `state.languages` |
| `LigNode` (`:235`) | `axisId?` | `AxisId \| undefined` (typed req.) | `state.axes[].id` | Required iff `type === 'AXIS_REF'` (**missing required slot** if absent on `AXIS_REF`); else optional | Present and not in `state.axes` |
| `LigNode` (`:235`) | `mechanismId?` | `string \| undefined` (typed req.) | `state.mechanisms[].id` | Required iff `type === 'MECHANISM_NODE'` (**missing required slot** if absent on `MECHANISM_NODE`); else optional | Present and not in `state.mechanisms` |
| `LigNode` (`:235`) | `claimId?` | `string \| undefined` (optional) | `state.claims[].id` | `undefined` / omitted → valid absent | Present and not in `state.claims` |
| `LigEdge` (`:252`) | `languageId` | `string` (required) | `state.languages[].id` | Blank/missing → invalid *(not checked by `engine.ts` — flagged in P-06!)* | Not in `state.languages` |
| `LigEdge` (`:252`) | `from` | `string` (required) | `state.ligNodes[].id` *(note: `engine.ts` filters `validNodeIds` by `edge.languageId`, so cross-language `LigNode` targets emit `STR-EDGE-DANGLING`)* | Blank/missing → invalid | Not in `state.ligNodes` *(cross-language endpoint `node.languageId !== edge.languageId` is tracked as a language-scope mismatch flag rather than a missing ID)* |
| `LigEdge` (`:252`) | `to` | `string` (required) | `state.ligNodes[].id` *(same note as `from`)* | Blank/missing → invalid | Not in `state.ligNodes` |
| `OpenQuestionRecord` (`:296`) | `linkedAdr?` | `string \| undefined` (optional) | `state.adrs[].id` | `undefined` / omitted → valid absent | Present and not in `state.adrs` *(not checked by `engine.ts`!)* |

*Zero invented fields:* `ClaimVariant` has no `anchorScope`, `evidenceIds`, or `languageId`; `SourceRecord` has no `languageId`; `DisputeSetRecord` has no `resolutionKind` or `resolutionEvidenceIds`; `EvidenceRecord` has no `lifecycleStatus` or `scopeAlignment`.

### 4.2 W-08 — Scope Inheritance & Formal Scope Overlap Rule

- **`ClaimVariant` inheritance rule (`src/core/types.ts:181–190`):** `ClaimVariant` has **no** own `anchorScope` field. Therefore its effective scope is strictly defined as:
  ```text
  effectiveScope(variant) := normalizeScope(parentClaim.anchorScope)
  ```
- **Normalization:** `normalizeScope(raw) = raw.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()`. If `raw.trim().length === 0`, effective scope is `null` (never matches or overlaps another empty scope!).
- **Formal lexical scope-overlap predicate** for two non-null normalized scopes `a`, `b`:
  1. **Exact normalized equality:** `a === b`, **OR**
  2. **Hierarchical prefix match** (when delimited by `/`, `::`, or `.`): `a` starts with `b + delim` or `b` starts with `a + delim`, **OR**
  3. **Non-trivial token intersection:** tokenized on `/[\s\/:,.;()]+/`, filtering stop-words / tokens of length `< 3`, sharing `>= 1` domain token *(flagged explicitly as `LEXICAL_TOKEN_OVERLAP`, weakest tier)*.
- **Bucket `overlapping_scope_dispute`:** `true` iff there exists a `DisputeSetRecord` with either:
  - `>= 2` resolved `claimIds` where `effectiveScope(cA)` and `effectiveScope(cB)` satisfy rule (1), (2), or (3) AND `(cA.determinacy !== cB.determinacy || normalize(cA.statement) !== normalize(cB.statement))`; **OR**
  - `>= 1` resolved `claimId` having `>= 1` `ClaimVariant` (inheriting `effectiveScope(parentClaim)`) where `(v.determinacy !== parentClaim.determinacy || normalize(v.statement) !== normalize(parentClaim.statement))` (or two variants differing from each other).
- **Phase 2.2 Fingerprint Consistency (`F-01` ↔ `W-08`):** `w08OverlapPresent` MUST be evaluated directly on the **real normalized `anchorScope` (or inherited `parentClaim.anchorScope`) and real normalized `statement`** before raw text is discarded in `stateFingerprint`. `anchorScopeClass` (`SC*`) captures exact normalized equality only and MUST NEVER substitute for `W-08` lexical overlap; `wlOrbitToken` (`ST_G*`) denotes WL structural orbit symmetry only and MUST NEVER merge distinct normalized statements.
- **Explicit limitation:** String/token overlap of unstructured `anchorScope` is **NOT** a proof of formal semantic intersection or logical contradiction. Never report lexical overlap as `VERIFIED` semantic conflict resolution; structured scope modeling remains deferred to `P1-strict`.

### 4.3 W-09 — `disjoint_source_present` (Including `ClaimVariant.sourceIds`)

- **Effective source usage per `Claim`:**
  ```text
  sourcesUsedByClaim(c) = set(c.sourceIds)
    ∪ union(for v in c.variants: set(v.sourceIds))
    ∪ { ev.sourceId | ev in state.evidence where ev.claimId === c.id }
  ```
- **Global referenced source set across the workspace:**
  ```text
  usedSourceIds =
    { ev.sourceId | ev in state.evidence }
    ∪ union(for c in state.claims: sourcesUsedByClaim(c))
    ∪ union(for m in state.mechanisms: set(m.linkedSourceIds))
  ```
- **Bucket `disjoint_source_present`:** `true` iff `exists s in state.sources` such that `!usedSourceIds.has(s.id)`.
- **Independent source-overlap helper (for cross-check/oracle):** two Claims `c1`, `c2` share sources iff `sourcesUsedByClaim(c1) ∩ sourcesUsedByClaim(c2) ≠ ∅` (distinct from a `Source` referenced **only** by `ClaimVariant.sourceIds`, which MUST NOT be misclassified as disjoint!).

---

## 5. Shrinking, Deduplication, Repro Command & Artifact Cap

Full specification: **`docs/transfer/B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md` §2** *(design spec only — NOT yet implemented).*

- **Shrinking stance (`v0.1`):** **Deferred in `v0.1` (explicit).** Step 2 counterexample artifacts MUST include `"shrunkCase": null` and `"shrinkingNote": "Shrinking deferred in B-03 v0.1; no counterexample reduction was performed."` — never silently pretend a case is shrunk.
- **Canonical signature & deduplication key (bound to F-01 `stateFingerprint`, W-11):**
  ```text
  canonicalSignature = "sig:v1:sha256:" + sha256(canonicalJson({ coverageBuckets, invariantId, outcomeClass, stateFingerprint, violationCodes }))
  dedupKey = <invariantId>:<generatorVersion>:<canonicalSignature>
  ```
  *(Independent of `seed`, `iteration`, `profile`, random IDs, and timestamps. Optional `defectClassKey` may summarize `<invariantId>:<sortedViolationCodes>` for grouping.)*
- **Artifact schema (persisted ONLY on real invariant violations; never fabricate):**
  - `schemaVersion` (`"b03-counterexample/v0.1"`), `invariantId`, `outcomeClass`, `generatorVersion`, `seed`, `iteration` (0-based run index), `profile` (`"fast" | "deep"`), `stateFingerprint` (`fp:v1:sha256:<64-hex>`), `canonicalSignature` (`sig:v1:sha256:<64-hex>`), `dedupKey`, optional `defectClassKey`, `coverageBuckets`, `shrunkCase` (`null` in `v0.1`), `shrinkingNote`, `reproCommand`, `oracleSummary`, `engineSummary`.
- **Repro command format (future Step 2 harness contract — NOT yet implemented):**
  ```bash
  B03_SEED=<seed> B03_PROFILE=<fast|deep> B03_ITERATION=<iteration> B03_INVARIANT=<invariantId> npx tsx --test src/core/engine.properties.test.ts
  ```
- **Artifact cap:** Max **`20`** deduplicated counterexample JSON files under `tests/properties/counterexamples/` (max **`64 KB`** per file). Additional violations beyond the cap are counted in the summary without overflowing the repo.
- **Mandatory Step 2 fingerprint regression cases (Phase 2.3):** future `engine.properties.test.ts` (still **LOCKED**) MUST include deterministic assertions covering **Case C** (`ClaimVariant` WL connectivity $V_3$ vs $V_4$) and **Case E** (`DX` dangling multiplicity & incidence $D_1$ vs $D_2$) alongside **Case A/B** and **Case D** (`B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md` §1.9).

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
   - `canVerifyClaim` requires `determinacy === 'DETERMINATE'`, NOT (`contextLevel === 'NORMATIVE' && origin === 'RUNTIME_OBSERVATION'`), no active `DisputeSet` (`stage !== 'RESOLVED_WITH_PROOF'` matched via **`d.claimIds.includes(claim.id) || claim.disputeSetId === d.id`**, `src/core/engine.ts:1292–1299`), and `>= 1` linked `Evidence` (inside `claim.evidenceIds`) with matching `ev.claimId === claim.id`, `dataTag === 'VERIFIED'`, `Source.dataTag === 'VERIFIED'`, and `>= 1` trimmed non-empty `scopeCoverage` string.
   - `canVerifyAxisEntry` additionally requires effective axis state `=== 'DETERMINATE'` and `>= 1` same-language `Claim` (via `computeAxisComparisonStats`) passing `canVerifyClaim()`.
   - `computeProfileThreeDimensions` sets `supportLevel = 'VERIFIED'` **only** inside the `if (st === 'DETERMINATE')` branch (`src/core/engine.ts:1524–1534`) **and** when `verifiedClaimCount > 0` (otherwise `supportLevel` remains `'NOT_DETERMINATE'` for non-`DETERMINATE` axes, or `'CLAIM_NOT_VERIFIABLE'` / `'DEMO_OR_DRAFT'` / `'UNSUPPORTED'`).
5. **What it can detect:**
   - Forced `dataTag: 'VERIFIED'` on `Claim` or `AxisCoordinateEntry` backed only by `DEMO`/`DRAFT` Evidence or Source, missing Evidence, whitespace-only `scopeCoverage`, mismatched `ev.claimId`, active `DisputeSet`, non-`DETERMINATE` state, or `RUNTIME_OBSERVATION` on `NORMATIVE`.
   - Profile Verification over-reporting when raw `VERIFIED` Evidence exists on a blocked Claim (`CLAIM_NOT_VERIFIABLE` / `EV-AXIS-CLAIM-NOT-VERIFIABLE`).
   - Cross-language claim used to justify another language's axis `VERIFIED` status.
6. **What remains unverifiable without modifying `engine.ts` (scoped for future M4 / `P1-strict`):**
   - Formal `Evidence.scopeCoverage` ↔ `Claim.anchorScope` alignment (not modeled in `0.6.2-draft`).
   - `Evidence` lifecycle (`WITHDRAWN` / `SUPERSEDED`) applicability.
   - Asymmetry cross-effect (**W-02**): `computeAxisComparisonStats()` gathers `Evidence` by scanning `ev.claimId` (`:1208–1213`), whereas `canVerifyClaim()` scans only `claim.evidenceIds` (`:1301–1310`); if a `VERIFIED` `Evidence` points to `claim.id` via `ev.claimId` without being listed in `claim.evidenceIds`, the axis lands on `CLAIM_NOT_VERIFIABLE` even though `verifiedEvidenceCount > 0`.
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
   - `LigNode` / `LigEdge` cross-language asymmetry (**W-03**, `engine.ts:428, 436, 667–720`): in filtered mode `runL6Validation(state, languageId)`, `validNodeIds` is filtered by `languageId` so cross-language `LigEdge` endpoints report `STR-EDGE-DANGLING`, whereas `LigNode.claimId` / `LigNode.mechanismId` check against global `validClaimIds` / `validMechanismIds` (not filtered by `node.languageId`). B-03 must NOT confuse this with a `P0-FIX-001` stats leak.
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
   - `UNKNOWN` and `HYPOTHESIS` without `Evidence` MUST yield `INFO` only (zero `ERROR`/`WARNING`). When `c.evidenceIds.length === 0`, `AMBIGUOUS` and `DISPUTED` Claims emit **no** finding in the `EVIDENCE` contour (`engine.ts:836–886`; `DISPUTED` is flagged via `DisputeSet` in `SEMANTIC` if linked). (**W-04**)
   - `evaluateAllOf([])` returns `'INSUFFICIENT_DATA'` (`engine.ts:247–251`); for non-empty arrays it maps **both** `INSUFFICIENT_DATA` and `AMBIGUOUS` to outcome `'INSUFFICIENT_DATA'` (lines `265–269`), with precedence `DISPUTED > UNKNOWN > INSUFFICIENT_DATA/AMBIGUOUS > HYPOTHESIS > DETERMINATE`.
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

#### W-05 Deep Analysis — `canResolveDisputeSet()` vs `canVerifyClaim()`

Comparison verified directly against `src/core/engine.ts:1279–1323` and `:1385–1438`:

| Precondition | `canVerifyClaim()` | `canResolveDisputeSet()` |
|---|---|---|
| Record exists | Yes (`state.claims`) | Yes (`state.disputeSets`) |
| `claimIds` non-empty & all valid | N/A | Yes (`:1395–1405`) |
| `claim.disputeSetId === d.id` included | Yes (`:1295`) | **No** (checks `d.claimIds` only!) |
| `claim.languageId === d.languageId` | N/A | **No** |
| `claim.determinacy === 'DETERMINATE'` | **Yes** (`:1286`) | **No** |
| Reject `NORMATIVE + RUNTIME_OBSERVATION` (Rule 14) | **Yes** (`:1289`) | **No** |
| No active `DisputeSet` (`stage !== 'RESOLVED_WITH_PROOF'`) | **Yes** (`:1292–1299`) *(intentionally circular if called before closing!)* | N/A (would deadlock if calling `canVerifyClaim()` verbatim) |
| `adrRef` (if present) exists in `state.adrs` | N/A | Yes (`:1407`) |
| `>= 1` `VERIFIED` Evidence (`VERIFIED` Source, trimmed non-empty `scopeCoverage`, matching `ev.claimId`) inside `claim.evidenceIds` | Yes (`:1301–1310`) | Yes (`:1413–1415`) |

- **Exact scenarios where `canResolveDisputeSet()` allows closing while Claims fail non-dispute preconditions of `canVerifyClaim()`:**
  1. A participant `Claim` has `determinacy` in `{ 'HYPOTHESIS', 'UNKNOWN', 'AMBIGUOUS', 'DISPUTED', 'INSUFFICIENT_DATA' }` **and** carries a `VERIFIED` Evidence record.
  2. A participant `Claim` has `contextLevel === 'NORMATIVE' && origin === 'RUNTIME_OBSERVATION'` (Rule 14 violation) **and** carries a `VERIFIED` Evidence record.
  3. A participant `Claim` belongs to a different `languageId` than `dispute.languageId`.
  4. A `Claim` references the dispute via `claim.disputeSetId === dispute.id` without being listed in `dispute.claimIds` (excluded from resolution check!).
- **4-way classification (do NOT modify `engine.ts` in Phase 2):**
  1. **Confirmed `Engine 0.6.2` behavior:** `canResolveDisputeSet()` checks structural existence, non-empty `claimIds`, `adrRef`, and `hasVerifiedEvidenceRecordWithScopeCoverage()` per claim — intentionally NOT calling `canVerifyClaim()` verbatim.
  2. **Architectural limitation (`0.6.2-draft`):** no `resolutionKind`, `resolutionEvidenceIds`, `resolutionNote`, or formal `scopeAlignment`; logical contradiction resolution is unprovable under current schema (always emits `SEM-DISPUTE-RESOLUTION-UNATTESTED`).
  3. **Potential defect:** allowing `RESOLVED_WITH_PROOF` on a `NORMATIVE + RUNTIME_OBSERVATION` Claim or a non-`DETERMINATE` Claim (`HYPOTHESIS`/`UNKNOWN`/`INSUFFICIENT_DATA`/`AMBIGUOUS`) even when `VERIFIED` Evidence exists, and ignoring `claim.disputeSetId`-only participants and cross-language `claimIds`.
  4. **Independent Oracle P-05 rule (no deadlock, no copying `canResolveDisputeSet()`):** gather the union of participants `P(d) = { c in state.claims | d.claimIds.includes(c.id) || c.disputeSetId === d.id }`. Check **all five linkage cases** explicitly:
     - *(i) In `d.claimIds` only*, *(ii) Linked via `claim.disputeSetId === d.id` only*, *(iii) Linked both ways (evaluated once)*, *(iv) Foreign `c.languageId !== d.languageId` anywhere in `P(d)`*, *(v) Missing/dangling Claim ref in `d.claimIds` (or dangling `claim.disputeSetId`)*.
     - A dispute is **epistemically eligible for resolution** iff:
       - (a) `d.claimIds.length > 0`, every ID in `d.claimIds` resolves to an existing `Claim`, **AND every `c ∈ P(d)` (including `claim.disputeSetId`-only participants!) satisfies `c.languageId === d.languageId`**;
       - (b) if `d.adrRef` is set, it resolves in `state.adrs`;
       - (c) **every** `c ∈ P(d)` satisfies non-dispute preconditions: `c.determinacy === 'DETERMINATE'` AND NOT (`c.contextLevel === 'NORMATIVE' && c.origin === 'RUNTIME_OBSERVATION'`);
       - (d) **every** `c ∈ P(d)` has `>= 1` usable `VERIFIED` Evidence backed by `VERIFIED` Source with non-empty trimmed `scopeCoverage` and `ev.claimId === c.id`;
       - (e) **Outcome separation (`W-10`):** Engine violations of agreed `0.6.2-draft` rules (empty/broken `d.claimIds`, dangling `d.adrRef`, `DEMO`/`DRAFT` Evidence, mutating `Claim.determinacy`, active dispute failing to block `canVerifyClaim()`, or omitting `SEM-DISPUTE-RESOLUTION-UNATTESTED`) are classified as **`IMPLEMENTATION_BUG`**. Divergences where `canResolveDisputeSet()` returns `allowed: true` while `c ∈ P(d)` fails (a)-language check on `P(d)`, `(c)` (`determinacy`/`NORMATIVE + RUNTIME_OBSERVATION`), or `(ii)` `disputeSetId`-only coverage MUST be classified as **`SPEC_AMBIGUITY`** until Human Owner explicitly ratifies the stricter rule (never auto-classified as `IMPLEMENTATION_BUG`!);
       - (f) Absence of `resolutionKind`/`resolutionEvidenceIds`/`scopeAlignment` is classified separately as **`MODEL_LIMITATION`**.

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
   - Dangling `ClaimVariant.sourceIds`, `Claim.disputeSetId`, `OpenQuestionRecord.linkedAdr`, and open-stage `DisputeSetRecord.adrRef`.
   - Per-item field/enum schema validation inside `validateImportBundle()`.
   - Duplicate record IDs within the same array (e.g., two `ClaimRecord`, `UplcmAxis`, or `LanguageProfile` entries sharing the same `id`, or blank axis/language IDs — **W-06**).
   - Cross-language key collisions (**W-06**, `engine.ts:722–733`): in full-workspace mode `runL6Validation(state)`, `detectDuplicateClaimKeys(claims)` runs globally across all languages, so two different languages with the same `(subject, predicate, anchorScope)` trigger `STR-DUPLICATE-KEY` (`WARNING`).
   - Mutation proof ignoring dangling IDs (isolated M4 copy/branch only).

---

## 7. Gate Decision Request

- Correction Phases 1 (`F-01 / F-02`), 2 (`W-05`, `W-07..W-12`, `W-01..W-04`, `W-06`), 2.1–2.2 (`F-01` projection/`statementClass`, `W-05` `P(d)` language check, `W-10` governance separation, unmerged String Equivalence Classes vs WL Structural Twin Orbits), and **2.3 / 2.3.1 (`F-01` Structural Completeness Correction**: `ClaimVariant`, `LigEdge`, and `OpenQuestionRecord` as first-class WL nodes, `DX` dangling classes in `stringEquivalenceClasses`, formal `L0`/typed-edge/strictly post-WL `ownerRoleMultiset` schemas, `K_struct` vs `K_engine` reconciliation without touching frozen `engine.ts`, and mandatory future regression cases C & E) are now cross-aligned across `docs/transfer/B03_DESIGN_BINDING_GATE.md`, `docs/transfer/B03_INVARIANT_VERIFICATION_MATRIX.md`, and `docs/transfer/B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md`.
- Ready for independent re-audit and **Human Owner GO / NO-GO**.
- **Step 2 (`M2 Coding`), `M3`, `M4`, and `P1-strict` remain LOCKED.** No implementation code for `property-generators.ts` or `engine.properties.test.ts` has been written.
