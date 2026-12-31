# B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md

- **Status:** `PHASE_2_3_1_READY_FOR_REAUDIT` (`PLI-B05-B03 — Phase 2.3 + Targeted Phase 2.3.1: OpenQuestionRecord WL Node & Acyclic Post-WL ownerRoleMultiset`)
- **Baseline:** `PLI Foundation 0.6.2-draft` + `P1-core Freeze` (read-only; zero source edits)
- **Scope:** Resolves **F-01** (`stateFingerprint` & `diversityOk` uniqueness, including `ClaimVariant`, `LigEdge`, and `OpenQuestionRecord` WL nodes, `DX` dangling classes in `stringEquivalenceClasses`, formal `L0`/edge/post-WL `ownerRoleMultiset` schemas, and `K_struct` vs `K_engine` reconciliation), **F-02** (counterexample artifact schema, `iteration`/`profile`), **W-11** (`canonicalSignature` binding & ID/timestamp invariance), and **W-12** (`reproCommand` & `deriveIterationSeed` contract)
- **Related Phase 2/2.1 Specs:** `docs/transfer/B03_DESIGN_BINDING_GATE.md` (`W-05`, `W-07..W-09`), `docs/transfer/B03_INVARIANT_VERIFICATION_MATRIX.md` (`W-10` independent oracles & `outcomeClass` taxonomy)
- **Explicitly Out of Scope (Deferred):**
  - Implementation (`src/core/property-generators.ts`, `src/core/engine.properties.test.ts`, `tests/properties/**`) — **LOCKED** (`M2 Coding` not started)
  - Shrinking (`v0.1` deferred), `M3`, `M4`, `P1-strict`, `FutureModelGenerator`

---

## 1. F-01 — Canonical Structural `stateFingerprint`

### 1.1 Purpose & Output Format

`stateFingerprint` produces a deterministic, content-addressed structural digest of a `PliWorkspaceState` (`src/core/types.ts:350`) so `diversityOk` measures **genuinely distinct test states**, not distinct random IDs, seeds, or timestamps.

- **Output format:**
  ```text
  fp:v1:sha256:<64-lowercase-hex-chars>
  ```
- **Hash algorithm:** SHA-256 over compact UTF-8 canonical JSON bytes using Node.js built-in `node:crypto` (`createHash('sha256')`). Zero external dependencies.
- **Version prefix:** `fp:v1:` binds the digest to this normalization specification; any future breaking change to normalization rules MUST bump to `fp:v2:`.

### 1.2 Explicit Exclusion List (Technical / Non-Semantic Noise)

The following fields MUST NEVER enter the canonical fingerprint payload:

| Excluded Field / Value | Reason |
|---|---|
| `seed`, `iteration`, `profile`, `generatorVersion` | Run-envelope metadata, not workspace structure |
| `PliWorkspaceState.lastUpdated` | Volatile timestamp |
| `LanguageProfile.updatedAt`, `AxisCoordinateEntry.updatedAt` | Volatile timestamps |
| `EvidenceRecord.observedAt` | Volatile timestamp |
| `ClaimRevision.timestamp`, `ClaimRevision.author` | Volatile actor/time metadata (only `revisions.length` is retained) |
| Raw generated `id` strings of `LanguageProfile`, `MechanismRecord`, `SourceRecord`, `EvidenceRecord`, `ClaimRecord`, `ClaimVariant`, `DisputeSetRecord`, `LigNode`, `LigEdge`, `AdrRecord`, `OpenQuestionRecord`, `ImplementationContext` | Random/arbitrary identifiers; replaced by structural reference classes and canonical graph indices (Section 1.4) |
| Free-text prose (`title`, `titleRu`, `name`, `summary`, `note`, `description`, `label`, `interpretationNote`, `blockingReason`, `reference`, `paradigmSummary`, `dialect`, `edition`, `l0ScopeNote`, `shortDesc`, `normativeNote`, `implementationNote`, `normativeStatement`, `implementationStatement`, `targetHost`, `notes`, `category`, `languageVersion`) | Cosmetic wording noise unless explicitly mapped to a structural feature below |
| Raw wording of `Claim.subject`, `Claim.predicate`, `Claim.anchorScope`, `Claim.statement`, `ClaimVariant.statement`, and raw dangling reference ID strings | Replaced by unmerged **String Equivalence Class** records (`stringEquivalenceClasses` across `S`, `P`, `SC`, `EC`, `ST`, `K`, `DX`), `{ shape, wlOrbitToken, classCardinality }` descriptors, `K_struct`/`K_engine` summaries, container equality/dangling-multiplicity patterns, and `W-08` flags computed prior to text disposal (Section 1.4); raw text MUST NOT enter canonical payload |

*Retained domain catalog identifiers:* `AxisId` (`'AX-EXEC'..'AX-HOST'`, `src/core/types.ts:1`) and `ProjectionId` (`'PRJ-SAFETY'..'PRJ-RELIABILITY'`, `types.ts:13`) are fixed normative vocabulary values, NOT random IDs, and **are** retained.

### 1.3 String Normalization & Presence Rules

Before assigning tokens or comparing strings, apply these rules in exact order:

1. **Null / missing / undefined normalization:**
   - Omitted optional object properties and `undefined` values serialize as explicit JSON `null`.
   - Empty arrays `[]` remain `[]` and are **distinct** from `null`.
   - Non-finite numbers (`NaN`, `Infinity`, `-Infinity`) MUST throw an explicit error — never coerce to `null` or `0`.
2. **Whitespace-shape classification (BEFORE trimming!):**
   - `raw === ''` → shape `'EMPTY'`
   - `raw.length > 0 && raw.trim() === ''` → shape `'WHITESPACE_ONLY'` *(critical for P-01 `scopeCoverage` checks)*
   - `raw.trim().length > 0` → shape `'NON_EMPTY'`
3. **Canonical text form (only for `'NON_EMPTY'` strings used in equivalence partitioning):**
   - Unicode `NFC` normalization → `.trim()` → collapse internal `\s+` to single ASCII space `' '` → `.toLowerCase()`.
4. **Lexicographical ordering:**
   - All string/key comparisons MUST use deterministic ASCII/UTF-16 code-unit order (`a < b ? -1 : a > b ? 1 : 0`).
   - **Never** use locale-sensitive `localeCompare`.

### 1.4 Structural Features Included (Grounded in `src/core/types.ts` `0.6.2-draft`)

Counts alone are **prohibited**. The canonical projection captures the **relational graph structure** and **per-entity semantic tuples** across all relevant `0.6.2-draft` collections:

1. **Envelope & Catalog:**
   - `schemaVersion` shape (`'0.6.2-draft'` vs other normalized string)
   - `axes`: sorted by `AxisId`, retaining `{ id, status, intersections: sorted(AxisId[]) }`
   - `parameters`: sorted multiset of `{ axisId, valueKind, originTag }`
   - `projections`: sorted by `ProjectionId`, retaining `{ status, sourceAxes: sorted(AxisId[]) }`
2. **Two Strictly Separated Equivalence Mechanisms (Phase 2.2 + 2.3 Structural Completeness):**
   To eliminate any contradiction between preserving string differences, preserving order/ID invariance, preserving entity-to-class incidence, and handling WL symmetry ties, `fp:v1` strictly separates **String Equivalence ($\equiv_{\text{str}}$)** from **Structural Graph Equivalence ($\equiv_{\text{WL}}$)**:
   - **A. String Equivalence Class ($\equiv_{\text{str}}$ — Unmerged Exact Equality Partition):**
     - Evaluated per namespace over canonical normalized `'NON_EMPTY'` strings (`NFC -> trim -> collapse \s+ -> toLowerCase`, except `DX` which uses exact raw ID match per target registry):
       - `S` (`Claim.subject`), `P` (`Claim.predicate`), `SC` (`Claim.anchorScope`, reused by `Evidence.scopeCoverage` and `LigNode.scopeRegions` on exact normalized match), `EC` (remaining `'NON_EMPTY'` `Evidence.scopeCoverage` / `LigNode.scopeRegions` not matching any `Claim.anchorScope`), `ST` (shared across `Claim.statement` and `ClaimVariant.statement`).
       - **`K` (`K_struct` vs `K_engine` Reconciliation — Zero Engine Edits):**
         - Structural triple equivalence class **`K` (`STR_CLASS:K`)** is partitioned over the **structured 3-tuple** `(normNFC(subject), normNFC(predicate), normNFC(anchorScope))` using Section 1.3 `NFC` normalization (**never** concatenated with unescaped `"::"`, preventing delimiter collisions such as `("a::b","c","d")` vs `("a","b::c","d")`).
         - Separately, **`K_engine` (`engineDuplicateClaimKeyGroups`)** evaluates frozen `getClaimIdentityKey(c)` (`src/core/engine.ts:18`, which omits `.normalize('NFC')` and joins with `"::"`) read-only to capture exact Engine `0.6.2` `STR-DUPLICATE-KEY` behavior, and sets `hasEngineKeyNormalizationDivergence: boolean` (`true` iff the `K_struct` partition differs from the `K_engine` partition).
       - **`DX` (Dangling Reference Target Classes — Phase 2.3 Fix):**
         - Every non-empty non-whitespace dangling reference string (`ref.trim().length > 0` pointing to no existing record in its target registry) is partitioned into unmerged **Dangling Target Equivalence Classes** `STR_CLASS:DX` keyed by **`(targetRegistry, exactRawRefId)`** (matching `engine.ts` exact `Set.has(id)` lookups without case folding).
         - Empty/whitespace-only reference strings (`ref.trim() === ''`) have `refClass: 'EMPTY_STRING'`, `wlOrbitToken: null`, `classCardinality: null` (no `DX` node).
         - Distinct dangling target IDs **NEVER** merge into one `DX` class, even when they have identical frequency and symmetric owners!
     - **Inviolable Rules:**
       1. Two positions receive the **same** String Equivalence Class $q \in \mathcal{Q}_{\text{ns}}$ **if and only if** both are `'NON_EMPTY'` (or non-blank dangling in the same `targetRegistry` for `DX`) and their canonical keys are identical.
       2. **Two distinct keys ALWAYS remain two distinct String Equivalence Classes ($q_1 \neq q_2$)** — they are **NEVER** merged into one class, even when they have identical frequency and identical structural neighborhood roles!
       3. `'EMPTY'` and `'WHITESPACE_ONLY'` strings receive no equivalence class (`wlOrbitToken: null`, `classCardinality: null`) and are distinguished solely by `shape`.
   - **B. Structural Graph Equivalence ($\equiv_{\text{WL}}$ — WL Refinement Twin Orbit):**
     - Each distinct unmerged String Equivalence Class $q \in \mathcal{Q}_{\text{ns}}$ (across `S`, `P`, `SC`, `EC`, `ST`, `K`, `DX`) becomes a **first-class bipartite graph node** (`STR_CLASS:<ns>`) linked by typed edges to every entity slot (including **`ClaimVariant`** and **`LigEdge`**!) that holds $q$, carrying purely structural attributes (**never** raw wording, raw IDs, or text hashes).
     - Iterative WL neighborhood refinement runs jointly over all entity nodes and all `STR_CLASS` nodes (Section 1.4.4).
     - **Inviolable Separation Rule:** When two distinct String Equivalence Classes $q_1 \neq q_2$ share the exact same WL neighborhood signature (e.g., two different statements or two different dangling IDs with identical frequency and symmetric owners), WL assigns them the **same structural orbit token** (e.g., `ST_G0`, `DX_G0`). This `wlOrbitToken` expresses **structural graph indistinguishability under bounded WL ($q_1 \equiv_{\text{WL}} q_2$)** — it MUST **NEVER** be interpreted or used as string equality ($q_1 = q_2$)!
   - **C. Safe Canonical Representation Strategy (Preserving Equality Topology Without Unsound Guarantees):**
     - *Mathematical impossibility note:* If two distinct String Equivalence Classes $q_1 \neq q_2$ lie in the same structural automorphism orbit of $(V, E, \mathcal{P}_{\text{str}})$, no deterministic algorithm independent of raw text, raw IDs, and input array order can assign distinct, individually pinned scalar names (`ST0` vs `ST1`, `DX0` vs `DX1`) to $q_1$ and $q_2$ across symmetric subgraphs without arbitrary symmetry breaking.
     - *Safe 3-part representation in `fp:v1`:*
       1. **`stringEquivalenceClasses.<ns>[]` (including `DX`):** Emit **one distinct entry per unmerged String Equivalence Class $q$** (`{ wlOrbitToken, targetRegistryOrNull, occurrenceCount, distinctOwnerEntityCount, distinctOwnerDisputeCount, ownerRoleMultiset }`), sorted purely by structural fields (ASCII order). Thus two tied **different** statements of frequency `1` produce **two** entries (`occurrenceCount: 1`, `wlOrbitToken: 'ST_G0'`), two **identical** statements produce **one** entry (`occurrenceCount: 2`, `wlOrbitToken: 'ST0'`), and in Counterexample E (`[a],[a],[b],[b]` vs `[a],[b],[c],[d]`), `DX` produces **two** entries (`occurrenceCount: 2`) vs **four** entries (`occurrenceCount: 1`)!
       2. **Slot descriptors + Container Equality/Dangling-Topology Patterns (computed directly on unmerged $\mathcal{P}_{\text{str}}$ BEFORE text/ID disposal):**
          - String slots emit `{ shape, wlOrbitToken, classCardinality }`; dangling ref slots emit `["DANGLING", wlOrbitToken, classCardinality]`.
          - On `claims[]`: `sameStatementAsVariantCount`, `distinctVariantStatementClassCount`, `variantStatementPairwiseMultiplicity: sorted(number[])`, plus per-variant `canonToken` (`CV*`/`CV_G*`) and dangling ref summaries (`danglingSourceRefSummary: { distinctClassCount, multiplicityPattern: sorted(number[]) }`).
          - On `disputeSets[]`: `distinctStatementClassCount`, `statementClassMultiplicityPattern: sorted(number[])`, `distinctAnchorScopeClassCount`, `w08OverlapPresent`, `hasStatementOrDeterminacyConflict`, `danglingClaimRefSummary: { distinctClassCount, multiplicityPattern: sorted(number[]) }`.
          - On `mechanisms[]`: `danglingClaimRefSummary`, `danglingSourceRefSummary`; on `claims[]`: `danglingSourceRefSummary`, `danglingEvidenceRefSummary`.
          - Global `duplicateClaimKeyGroups`: `{ structuralTriple: { sameLanguageSizes, crossLanguageSizes }, engineIdentityKey: { sameLanguageSizes, crossLanguageSizes }, hasEngineKeyNormalizationDivergence }`.
       3. **`canonicalTieSummary`:** Explicitly flags any unresolved entity twin groups (`entityTiedGroups`) AND any unresolved string-class WL orbit ties (`stringOrbitTiedGroups`, including `DX`).
   - **D. `W-08` Scope & Statement Separation Rule:**
     - `statementClass` / `stringEquivalenceClasses.ST` preserves assertion equality vs difference without merging.
     - `anchorScopeClass` (`SC*` / `{ shape, wlOrbitToken, classCardinality }`) captures **only** exact normalized string equality (`norm(scopeA) === norm(scopeB)`). It does **NOT** capture prefix or token overlap (e.g., `"heap/alloc"` vs `"heap/free"` have distinct `SC` classes).
     - Therefore `anchorScopeClass` MUST **NEVER** substitute for lexical overlap: **`w08OverlapPresent` MUST be computed directly from the real normalized `anchorScope` (and inherited `parentClaim.anchorScope` for `ClaimVariant`) and real normalized `statement` during Step 4**, before normalized text is discarded!
3. **Reference Class Taxonomy (no raw IDs):**
   Every reference slot emits its exact resolution class:
   - `'VALID_SAME_LANG'` — target exists and has matching `languageId`
   - `'VALID_CROSS_LANG'` — target exists and has `target.languageId !== owner.languageId`
   - `'VALID_GLOBAL'` — target exists in a global registry without `languageId` (`Source`, `Axis`, `Adr`)
   - `'DANGLING'` — non-empty reference string pointing to no existing record in the target registry (linked to `STR_CLASS:DX`)
   - `'ABSENT'` — optional field is omitted / `undefined` / `null` (distinct from `'DANGLING'`!)
   - `'EMPTY_STRING'` — reference field is `''` or whitespace-only (no `DX` node)
   - `'SELF_REF'` — graph edge `from === to` or self-referential target
4. **Canonical Node Indexing, Formal WL Schemas & Honest Tie-Handling (No GI-Completeness Claim):**
   - Build a unified bipartite structural graph containing **all 11 entity node kinds** (`languages`, `mechanisms`, `sources`, `evidence`, `claims`, **`claimVariants`**, `disputeSets`, `ligNodes`, **`ligEdges`**, `adrs`, **`openQuestions`**) and **all 7 `STR_CLASS` namespaces** (`S`, `P`, `SC`, `EC`, `ST`, `K`, `DX`):
     1. **Formal Initial Local Feature Tuple `L0(node)` (strictly excluding raw `id`, input index, timestamps, raw text, and raw wording hashes):**
        - `LanguageProfile` (`L*`): `["LANG", dataTag, normativeSourcesCount, sorted(implKinds), sorted(implDataTags), sorted([axisId, present, state, dataTag])]`
        - `MechanismRecord` (`M*`): `["MECH", contextKind, dataTag, sorted(axisRefTuples), duplicateAxisRefCount, duplicateClaimRefCount, duplicateSourceRefCount, danglingClaimRefSummary, danglingSourceRefSummary]`
        - `SourceRecord` (`SRC*`): `["SRC", kind, layerPrefix, scopeBoundaryShape, dataTag]`
        - `EvidenceRecord` (`EV*`): `["EV", kind, dataTag, hasAnyTrimmedScope, matchesClaimEvidenceIdsBacklink, claimRefClass, sourceRefClass, sorted(scopeCoverageShapes)]`
        - `ClaimRecord` (`C*`): `["CLAIM", origin, justification, determinacy, contextLevel, dataTag, hasDrift, revisionCount, subjectShape, predicateShape, anchorScopeShape, statementShape, sameStatementAsVariantCount, distinctVariantStatementClassCount, sorted(variantStatementPairwiseMultiplicity), duplicateSourceRefCount, duplicateEvidenceRefCount, danglingSourceRefSummary, danglingEvidenceRefSummary]`
        - `ClaimVariant` (`CV*`): `["VARIANT", origin, justification, determinacy, statementShape, sourceRefCount, duplicateSourceRefCount, danglingSourceRefSummary]`
        - `DisputeSetRecord` (`D*`): `["DISP", stage, dataTag, adrRefClass, hasLanguageMismatchInUnion, distinctStatementClassCount, sorted(statementClassMultiplicityPattern), distinctAnchorScopeClassCount, w08OverlapPresent, hasStatementOrDeterminacyConflict, duplicateClaimRefCount, danglingClaimRefSummary]`
        - `LigNode` (`LN*`): `["LIGNODE", type, combinatorKind, determinacy, dataTag, axisRefClass, mechanismRefClass, claimRefClass, sorted(scopeRegionShapes)]`
        - `LigEdge` (`LE*`): `["LIGEDGE", type, hasCondition, isSelfLoop, hasCrossLangEndpoint, langRefClass]`
        - `AdrRecord` (`ADR*`): `["ADR", status, linkedDocsCount]`
        - `OpenQuestionRecord` (`OQ*`): `["OPEN_QUESTION", severity, status, linkedAdrRefClass, componentShape]`
        - `STR_CLASS` (`S*`, `P*`, `SC*`, `EC*`, `ST*`, `K*`, `DX*`): `["STR_CLASS", namespace, targetRegistryOrNull, occurrenceCount, distinctOwnerEntityCount, distinctOwnerDisputeCount]`
     2. **Formal Typed Directed Edge Labels `E(u -> v)`:**
        For every directed edge `(u, edgeLabel, v)`, WL round `r` augments `u` with `("OUT", edgeLabel, sig_{r-1}(v))` and `v` with `("IN", edgeLabel, sig_{r-1}(u))` (keeping exact multiplicity for duplicate array edges!):
        - Entity ↔ Entity: `IN_LANG`, `LINKED_CLAIM`, `LINKED_SOURCE`, `EVIDENCE_CLAIM`, `EVIDENCE_SOURCE`, `DISPUTE_MEMBER`, `CLAIM_DISPUTE_BACKLINK`, `DISPUTE_ADR`, `VARIANT_OF`, `LIG_NODE_MECH`, `LIG_NODE_CLAIM`, `LIG_EDGE_FROM`, `LIG_EDGE_TO`, **`LINKED_ADR`** (`OpenQuestionRecord -> AdrRecord`).
        - Entity → `STR_CLASS`: `HAS_SUBJECT`, `HAS_PREDICATE`, `HAS_ANCHOR_SCOPE`, `HAS_CLAIM_STATEMENT`, `HAS_VARIANT_STATEMENT`, `HAS_KEY`, `HAS_SCOPE_COVERAGE`, `HAS_SCOPE_REGION`, and `HAS_DANGLING_REF:<slotName>` (`langId`, `mech.claimIds`, `mech.sourceIds`, `ev.claimId`, `ev.sourceId`, `claim.sourceIds`, `claim.evidenceIds`, `claim.disputeSetId`, `variant.sourceIds`, `disp.claimIds`, `disp.adrRef`, `ligNode.axisId`, `ligNode.mechanismId`, `ligNode.claimId`, `ligEdge.from`, `ligEdge.to`, `openQ.linkedAdr`).
     3. **Iterative WL Refinement, Strictly Acyclic Post-WL Token Assignment & Tie Handling (`r = 1..min(N, 6)` or fixed point):**
        - **Strict acyclicity rule:** WL refinement (`Step 5`) depends **ONLY** on `L0(node)` and propagated edge-incidence multisets `("OUT"|"IN", edgeLabel, sig_{r-1}(neighbor))`. Neither `ownerCanonToken` nor `ownerRoleMultiset` ever enters `L0` or any WL round `r`. Both `canonToken` / `wlOrbitToken` and `ownerRoleMultiset` are derived **strictly AFTER WL refinement completes**: `L0 + E -> Step 5 WL colors -> assign canonToken & wlOrbitToken -> Step 6 materialize ownerRoleMultiset`.
        - **NEVER** break ties using input array order, raw `id`, raw text, or timestamps.
        - **NEVER** merge two distinct `STR_CLASS` records into one record: assign shared `wlOrbitToken` (`ST_G*`, `DX_G*`, etc.) on WL ties while retaining separate unmerged entries in `stringEquivalenceClasses.<ns>[]` and container multiplicity summaries.
        - Assign shared twin group tokens (`C_G*`, `CV_G*`, `D_G*`, `LE_G*`, `OQ_G*`, etc.) to entity nodes sharing identical post-refinement signatures, and record explicit tie diagnostics in `canonicalTieSummary` (`entityTiedGroups` + `stringOrbitTiedGroups`).
     4. Rewrite every **valid** entity reference to `["<refClass>", "<canonToken>"]` and every dangling reference to `["DANGLING", "<DX*>" | null, classCardinality | null]` (linked to its unmerged `STR_CLASS:DX` node).
5. **Per-Collection Canonical Projections (all `0.6.2-draft` entities — NO raw `subject`/`predicate`/`anchorScope`/`statement`/dangling IDs):**
   - **`languages[]`:** `{ canonToken, dataTag, normativeSourcesCount, implKinds: sorted(kind[]), implDataTags: sorted(dataTag[]), axes: map<AxisId, { present: boolean, state: DeterminacyState|null, dataTag: DataOriginTag|null }> }`
   - **`mechanisms[]`:** `{ canonToken, langRef, axisRefs: sorted(refClass+AxisId[]), contextKind, dataTag, linkedClaimRefs: sorted(ref tuple[]), linkedSourceRefs: sorted(ref tuple[]), duplicateAxisRefCount, duplicateClaimRefCount, duplicateSourceRefCount, danglingClaimRefSummary, danglingSourceRefSummary }`
   - **`sources[]`:** `{ canonToken, kind, layerPrefix, scopeBoundaryShape, dataTag, incomingRefCounts: { evidence, claim, claimVariant, mechanism } }` *(explicitly captures `disjoint_source_present` including `ClaimVariant.sourceIds` per `W-09`!)*
   - **`evidence[]`:** `{ canonToken, claimRef, sourceRef, kind, dataTag, scopeCoverage: sorted({ shape, wlOrbitToken, classCardinality }[]), hasAnyTrimmedScope: boolean, matchesClaimEvidenceIdsBacklink: boolean }`
   - **`claims[]`:** `{ canonToken, langRef, subjectClass: { shape, wlOrbitToken, classCardinality }, predicateClass: { shape, wlOrbitToken, classCardinality }, anchorScopeClass: { shape, wlOrbitToken, classCardinality }, statementClass: { shape, wlOrbitToken, classCardinality }, keyClass: { wlOrbitToken, classCardinality }, origin, justification, determinacy, contextLevel, dataTag, sourceRefs: sorted(ref tuple[]), evidenceRefs: sorted(ref tuple[]), disputeSetRef, hasDrift: boolean|null, revisionCount, sameStatementAsVariantCount, distinctVariantStatementClassCount, variantStatementPairwiseMultiplicity: sorted(number[]), variants: sorted({ canonToken, origin, justification, determinacy, statementClass: { shape, wlOrbitToken, classCardinality }, sourceRefs: sorted(ref tuple[]), danglingSourceRefSummary }[]), duplicateSourceRefCount, duplicateEvidenceRefCount, danglingSourceRefSummary, danglingEvidenceRefSummary }`
   - **`disputeSets[]`:** `{ canonToken, langRef, stage, dataTag, adrRef, claimRefs: sorted(ref tuple[]), backlinkClaimRefs: sorted(ref tuple[]), hasLanguageMismatchInUnion: boolean, distinctStatementClassCount: number, statementClassMultiplicityPattern: sorted(number[]), distinctAnchorScopeClassCount: number, w08OverlapPresent: boolean, hasStatementOrDeterminacyConflict: boolean, duplicateClaimRefCount, danglingClaimRefSummary }`
   - **`ligNodes[]`:** `{ canonToken, langRef, type, combinatorKind|null, determinacy|null, dataTag, axisRef, mechanismRef, claimRef, scopeRegions: sorted({ shape, wlOrbitToken, classCardinality }[]) }`
   - **`ligEdges[]`:** `{ canonToken, langRef, type, hasCondition: boolean, fromRef, toRef, isSelfLoop: boolean, hasCrossLangEndpoint: boolean }`
   - **`adrs[]`:** `{ canonToken, status, linkedDocsCount }`
   - **`openQuestions[]`:** `{ canonToken, severity, status, componentShape, linkedAdrRef }` *(first-class WL entity `OQ*` / `OQ_G*`; `linkedAdrRef` resolves to `["VALID_GLOBAL", "<ADR*>"]`, `["DANGLING", "<DX*>", classCardinality]`, `["ABSENT", null]`, or `["EMPTY_STRING", null]`)*
   - **`stringEquivalenceClasses`:** `{ S: [], P: [], SC: [], EC: [], ST: [], K: [], DX: [] }` where each distinct unmerged equivalence class emits `{ wlOrbitToken, targetRegistryOrNull, occurrenceCount, distinctOwnerEntityCount, distinctOwnerDisputeCount, ownerRoleMultiset: sorted({ edgeLabel: string, ownerKind: string, ownerCanonToken: string, ownerDeterminacy: DeterminacyState|null, ownerContextLevel: 'NORMATIVE'|'IMPLEMENTATION'|null }[]) }` sorted deterministically by all fields in ASCII order. **`ownerRoleMultiset` is strictly a post-WL derived projection** populated in Step 6 only after Step 5 WL refinement has finalized all `ownerCanonToken` and `wlOrbitToken` values (zero cyclic feedback into WL).
   - **Other top-level arrays** (`foundationDocs`, `auditItems`, `scenarios`, `epistemicChecks`): sorted multisets of their enum/status fields (`severity`/`status`/`verdict`/`layer`).
6. **Explicit Duplicate, Asymmetry & Canonical Tie Summary Block:**
   - `duplicateIdsByCollection`: count of duplicate raw `id` entries inside each registry (never collapsed by a `Map`!)
   - `duplicateClaimKeyGroups`: `{ structuralTriple: { sameLanguageSizes: sorted(number[]), crossLanguageSizes: sorted(number[]) }, engineIdentityKey: { sameLanguageSizes: sorted(number[]), crossLanguageSizes: sorted(number[]) }, hasEngineKeyNormalizationDivergence: boolean }`
   - `evidenceBacklinkAsymmetry`: `{ evClaimNotInClaimEvidenceIds: number, claimEvidenceIdMissingOrMismatch: number }`
   - `canonicalTieSummary`: `{ canonicalTieDetected: boolean, entityTiedGroups: sorted({ collection, groupSize }[]), stringOrbitTiedGroups: sorted({ namespace, targetRegistryOrNull, groupSize, occurrenceCounts: sorted(number[]) }[]) }` — confirms structural twin groups are **raw-ID-invariant**, **array-permutation-invariant**, **never collapse distinct String Equivalence Classes**, and **explicitly report unresolved WL symmetry**.
7. **Coverage-Relevant Structural Flags:**
   - Directly aligned with the finalized Phase 2 bucket predicates in `docs/transfer/B03_DESIGN_BINDING_GATE.md` §4.1–4.3 (`W-07`, `W-08`, `W-09`) plus epistemic sub-counters (`has_verified_claim_candidate`, `has_whitespace_scope_coverage`, `has_runtime_obs_normative`, `has_unknown_without_ev`, `has_hypothesis_without_ev`, `has_active_dispute_with_verified_ev`).

### 1.5 Exact Normalization Pipeline (8 Steps)

1. Validate input shape; reject non-finite numbers and unknown enum values with an explicit error (no silent coercion).
2. Classify all relevant strings as `'EMPTY' | 'WHITESPACE_ONLY' | 'NON_EMPTY'`; compute canonical `NFC`-normalized forms (`NFC` + `trim` + collapse `\s+` + `toLowerCase`) for `'NON_EMPTY'` strings, and compute read-only `getClaimIdentityKey(c)` (`engine.ts:18`) for `K_engine` divergence comparison.
3. Build duplicate-ID and duplicate-reference counters **before** indexing registries.
4. Build unmerged **String Equivalence Classes** (`S`, `P`, `SC`, `EC`, `ST`, structured-tuple `K`, and `(targetRegistry, exactRawRefId)` `DX`) plus `W-08` lexical overlap (`w08OverlapPresent`), container equality/dangling-multiplicity summaries, and `hasEngineKeyNormalizationDivergence` directly from the real strings and unmerged classes **before discarding all raw text and raw IDs**.
5. Run bipartite iterative WL neighborhood refinement over all 11 entity node kinds (including **`ClaimVariant`**, **`LigEdge`**, and **`OpenQuestionRecord`**) and all 7 unmerged `STR_CLASS` namespaces (to fixed point or `maxRounds = min(N, 6)`), using **only** `L0` and typed edges `E(u -> v)`; then assign order/ID-independent `canonToken` and `wlOrbitToken` values plus explicit `canonicalTieSummary` (`entityTiedGroups` and `stringOrbitTiedGroups`).
6. Assemble canonical projection object (deriving `ownerRoleMultiset` strictly post-WL from the finalized `canonToken`s of Step 5) containing explicit keys (absent/`undefined` → `null`, empty arrays → `[]`, multisets sorted in ASCII code-unit order preserving duplicates).
7. Serialize via canonical JSON serializer (keys sorted by ASCII code-unit order recursively, compact, UTF-8, no BOM).
8. Compute `SHA-256` hex digest (lowercase, 64 chars) and prefix with `fp:v1:sha256:`.

### 1.6 Determinism & Guarantees

- **Same structure, different noise → identical `stateFingerprint`:** changing `seed`, `iteration`, `lastUpdated`, `updatedAt`, `observedAt`, `ClaimRevision.timestamp`/`author`, arbitrary display wording, permuting array element order, performing a consistent renaming of all entity `id`s (and consistently renaming dangling IDs while preserving `(targetRegistry, danglingId)` equality!), or uniformly renaming `subject`/`predicate`/`anchorScope`/`statement` strings while preserving **both** their string equality topology ($\mathcal{P}_{\text{str}}$) **and** their `W-08` lexical scope-overlap topology (`w08OverlapPresent`) yields the **exact same** `fp:v1:sha256:...`.
- **Same counts, different equality/graph structure → distinct `stateFingerprint`:**
  - Two **different** normalized statements with equal frequency and symmetric claim roles (Case A vs Case B) ALWAYS produce **distinct** `stateFingerprint`s!
  - Cross-claim agreement vs disagreement of `ClaimVariant`s carrying distinct `determinacy`/`origin`/`justification`/`sourceIds` (Counterexample **C**: $V_3$ vs $V_4$) ALWAYS produce **distinct** `stateFingerprint`s via `ClaimVariant` WL nodes!
  - Distinct multiplicity distributions of symmetric dangling reference IDs (Counterexample **E**: $D_1$ `[2, 2]` vs $D_2$ `[1, 1, 1, 1]`) ALWAYS produce **distinct** `stateFingerprint`s via `STR_CLASS:DX`!
  - Changing `determinacy`, changing `VALID_SAME_LANG` to `VALID_CROSS_LANG`, flipping `dataTag` (`VERIFIED` ↔ `DEMO`), turning `EMPTY` into `WHITESPACE_ONLY`, toggling `w08OverlapPresent` via hierarchical/token scope overlap, detaching an `Evidence` backlink, changing `DisputeSet.stage`, or making one `Source` unreferenced (`W-09`) changes the canonical JSON and produces a **different** digest.

### 1.7 Explicit Limitations of `stateFingerprint`

1. **Projection equality ≠ universal semantic equivalence:** two states differing in concrete prose wording (`statement`, `subject`, `predicate`, `anchorScope`, `title`, `summary`) with identical String Equivalence Class topology ($\mathcal{P}_{\text{str}}$), identical `W-08` lexical overlap flags, identical enums, and identical link graph intentionally produce the same `stateFingerprint`. It measures **structural/epistemic diversity under `fp:v1`**, not natural-language meaning.
2. **No GI-completeness / No exponential graph-canonical-labeling guarantee:** bounded iterative WL refinement (`fp:v1`, `maxRounds = min(N, 6)`) handles practical PLI graphs deterministically without input-order/ID leakage and preserves all local/bipartite equality topology without merging distinct String Equivalence Classes, but does **not** guarantee full graph-isomorphism completeness on arbitrary higher-order regular symmetric graphs (e.g., non-isomorphic WL-equivalent incidence topologies). Any unresolved entity or string-class orbit symmetry is explicitly flagged via `canonicalTieSummary.canonicalTieDetected === true` rather than silently broken by input order or raw text.
3. **SHA-256 collision assumption:** relies on standard cryptographic collision resistance of SHA-256 (negligible practical risk, not a mathematical proof of injectivity over infinite inputs).
4. **Prose-only `anchorScope` semantics:** equivalence classes and `W-08` flags detect normalized exact/prefix/token lexical overlap and `statementClass` / `determinacy` differences, not informal natural-language semantic subset/contradiction meanings (deferred to `P1-strict`).

### 1.8 Revised `diversityOk` Rule (Bound to `stateFingerprint`)

| Profile | Total Runs | Minimum Unique `stateFingerprint` per Required Bucket |
|---|---:|---:|
| **`fast`** | `200` | `3` |
| **`deep`** | `500` | `10` |

- Track a `Set<string>` of `stateFingerprint` values **separately for each of the 6 required buckets** (`single_language`, `multi_language_cross_link`, `complete_refs`, `missing_or_dangling_refs`, `overlapping_scope_dispute`, `disjoint_source_present`).
- One `stateFingerprint` is counted **at most once** inside each bucket's `Set`. Re-generating the same structural state with new random IDs, `seed`, or timestamps yields the same `stateFingerprint` and **does NOT increase diversity**.
- **Run share (%)** per bucket (e.g., `bucketRunHits / totalRuns * 100`) MUST be reported as a **separate informational metric** — never mixed into the minimum unique-state threshold.
- **Unclassifiable bucket guard:** if bucket classification throws or fails to evaluate a state deterministically, record that state under `UNCLASSIFIABLE` (with explicit error count > 0), **never** count it as valid bucket coverage, and force **`diversityOk = false`**.
- **`diversityOk = true`** **if and only if**:
  1. `unclassifiableStateCount === 0`, **AND**
  2. For **every one** of the 6 required buckets, `uniqueFingerprintsInBucket.size >= minRequiredForProfile` (`3` for `fast`, `10` for `deep`).
- Zero invariant failures without `diversityOk === true` is **NOT** a quality certificate.

### 1.9 Mandatory Future B-03 Regression Cases *(for Step 2 `M2 Coding`, Currently LOCKED)*

Once Human Owner grants **GO** for Step 2, the B-03 property/fingerprint test suite MUST include deterministic regression cases verifying:
1. **Case A vs B (Distinct vs Identical Statements):** two different statements vs two identical statements on symmetric claims yield **distinct** `stateFingerprint`s, while array permutation and consistent ID/wording renaming preserve `stateFingerprint`.
2. **Case C (`ClaimVariant` WL Connectivity — $V_3$ vs $V_4$):** two symmetric `Claim`s each holding `DETERMINATE` and `HYPOTHESIS` variants (`(DETERMINATE:"A", HYPOTHESIS:"B")` on both vs `(DETERMINATE:"A", HYPOTHESIS:"B")` + `(DETERMINATE:"B", HYPOTHESIS:"A")`) MUST produce **distinct** `stateFingerprint`s via `ClaimVariant` WL nodes and typed edges.
3. **Case E (`DX` Dangling Equivalence & Multiplicity — $D_1$ vs $D_2$):** four symmetric `DisputeSet`s with dangling `claimIds` (`["missing-a"], ["missing-a"], ["missing-b"], ["missing-b"]` vs `["missing-a"], ["missing-b"], ["missing-c"], ["missing-d"]`) MUST produce **distinct** `stateFingerprint`s via `STR_CLASS:DX` entries and multiplicity patterns.
4. **Case D (WL Regular Symmetry Boundary — $R_1$ vs $R_2$):** WL-equivalent regular bipartite incidence graphs must execute deterministically without errors and surface `canonicalTieSummary.canonicalTieDetected === true` cleanly.

---

## 2. F-02 — Counterexample Artifact Schema & Reproducibility Contract

### 2.1 JSON Schema (Persisted ONLY on Real Invariant Violations)

Never fabricate, synthesize, or pre-seed counterexample files. On an actual violation in future Step 2 (`tests/properties/counterexamples/`), persist JSON matching this schema:

| Field | Type | Required | Exact Semantics |
|---|---|---|---|
| `schemaVersion` | `"b03-counterexample/v0.1"` | Yes | Artifact JSON schema version |
| `invariantId` | `"P-01" \| "P-02" \| "P-03" \| "P-05" \| "P-06"` | Yes | Violated invariant identifier |
| `outcomeClass` | `"IMPLEMENTATION_BUG" \| "MODEL_LIMITATION" \| "SPEC_AMBIGUITY" \| "INSUFFICIENT_DATA"` | Yes | Primary discrepancy classification per `B03_INVARIANT_VERIFICATION_MATRIX.md` §3 (`W-10`) |
| `generatorVersion` | `string` (semver, e.g. `"0.1.0"`) | Yes | Exact version of `CurrentModelGenerator`; bump whenever generation logic/PRNG order changes |
| `seed` | `number` (uint32 integer) | Yes | Root deterministic PRNG seed used for the sweep |
| `iteration` | `number` (integer, `0 <= iteration < totalRuns`) | Yes | **Exact 0-based run index** within `(seed, profile)` at which the violation occurred |
| `profile` | `"fast" \| "deep"` | Yes | Generation profile used (`fast` = `200` runs, `deep` = `500` runs) |
| `stateFingerprint` | `string` (`fp:v1:sha256:<64-hex>`) | Yes | Exact **F-01** canonical structural fingerprint of the violating state |
| `canonicalSignature` | `string` (`sig:v1:sha256:<64-hex>`) | Yes | Deterministic signature bound to **F-01** (formula in Section 2.2) |
| `dedupKey` | `string` | Yes | `<invariantId>:<generatorVersion>:<canonicalSignature>` |
| `defectClassKey` | `string` | Optional (info) | `<invariantId>:<sortedViolationCodes>` for grouping similar failures in reports (does NOT replace `dedupKey`) |
| `coverageBuckets` | `string[]` | Yes | Sorted bucket IDs assigned to this violating state (or `["UNCLASSIFIABLE"]` if classification failed) |
| `shrunkCase` | `null` (in `v0.1`) | Yes | Always `null` in MVP `v0.1` — shrinking is explicitly deferred |
| `shrinkingNote` | `string` | Yes | Honest explicit note confirming shrinking was NOT performed |
| `reproCommand` | `string` | Yes | Copy-pasteable command addressing `(seed, profile, iteration, invariantId)` (Section 2.3) |
| `oracleSummary` | `string` | Yes | Concise factual summary of what the independent oracle expected |
| `engineSummary` | `string` | Yes | Concise factual summary of what the read-only `engine.ts` function actually returned |

### 2.2 W-11 — Canonical Signature & Deduplication Rule (Bound to F-01)

To bind deduplication directly to **F-01** (`stateFingerprint`) with zero dependence on `seed`, `iteration`, `profile`, random entity IDs, or timestamps:

1. **Exact Input Object & Fixed Key Serialization Order:**
   ```json
   {
     "coverageBuckets": ["<sorted unique ASCII bucket IDs>"],
     "invariantId": "<P-01|P-02|P-03|P-05|P-06>",
     "outcomeClass": "<IMPLEMENTATION_BUG|MODEL_LIMITATION|SPEC_AMBIGUITY|INSUFFICIENT_DATA>",
     "stateFingerprint": "fp:v1:sha256:<64-hex>",
     "violationCodes": ["<sorted unique normalized symbolic codes>"]
   }
   ```
   - All keys MUST be serialized recursively in **deterministic ASCII code-unit order** (`coverageBuckets`, `invariantId`, `outcomeClass`, `stateFingerprint`, `violationCodes`), compact UTF-8 JSON without BOM.
2. **Normalization Rules for `violationCodes` (No ID/Timestamp Leakage!):**
   - Each element MUST be a **symbolic machine code** (e.g., `'EV-UNSUPPORTED-VERIFIED-CLAIM'`, `'P05_NON_DETERMINATE_PARTICIPANT'`, `'P02_FOREIGN_CLAIM_LEAK'`), normalized via `Unicode NFC -> trim -> toUpperCase -> sortUniqueAscii`.
   - Raw entity IDs (`claim-92`, `d-7`), random suffixes, `seed`, `iteration`, `observedAt`, `updatedAt`, `lastUpdated`, and free-text error sentences MUST **NEVER** be interpolated into `violationCodes` or `coverageBuckets` (they remain strictly in human-readable `oracleSummary`/`engineSummary`, outside `canonicalSignature`).
3. **Hashing & Deduplication Key:**
   ```text
   canonicalSignature = "sig:v1:sha256:" + sha256(canonicalJson(canonicalInputObject))
   dedupKey           = `${invariantId}:${generatorVersion}:${canonicalSignature}`
   ```
4. **Isomorphic-State Invariance Guarantee:**
   - Given two runs `(seedA, iterA)` and `(seedB, iterB)` that construct structurally isomorphic `PliWorkspaceState` objects differing **only** in `seed`, `iteration`, `lastUpdated`/`updatedAt`/`observedAt`, and consistently renamed technical entity IDs, failing with the same `outcomeClass` and symbolic `violationCodes`:
     - Both yield identical `stateFingerprint` (Section 1.6), identical `coverageBuckets` (`W-07..W-09`), and identical normalized `violationCodes`.
     - Therefore both produce the **exact same `canonicalSignature`** and **`dedupKey`** — stored **once** under `tests/properties/counterexamples/` (max **`20`** files, max **`64 KB`** per file).

### 2.3 Illustrative Example Artifact *(NOT a real violation!)*

> **Notice:** The JSON below is a **schema format illustration only** (`ILLUSTRATIVE_EXAMPLE_ONLY`). The hex digests are literal placeholders (`0000...` / `1111...`), NOT real SHA-256 outputs or real observed failures.

```json
{
  "schemaVersion": "b03-counterexample/v0.1",
  "invariantId": "P-05",
  "outcomeClass": "SPEC_AMBIGUITY",
  "generatorVersion": "0.1.0",
  "seed": 20261231,
  "iteration": 347,
  "profile": "deep",
  "stateFingerprint": "fp:v1:sha256:0000000000000000000000000000000000000000000000000000000000000000",
  "canonicalSignature": "sig:v1:sha256:1111111111111111111111111111111111111111111111111111111111111111",
  "dedupKey": "P-05:0.1.0:sig:v1:sha256:1111111111111111111111111111111111111111111111111111111111111111",
  "defectClassKey": "P-05:ORACLE_DISPUTE_PRECONDITION_MISMATCH",
  "coverageBuckets": [
    "complete_refs",
    "overlapping_scope_dispute",
    "single_language"
  ],
  "shrunkCase": null,
  "shrinkingNote": "Shrinking deferred in B-03 v0.1; no counterexample reduction was performed.",
  "reproCommand": "B03_SEED=20261231 B03_PROFILE=deep B03_ITERATION=347 B03_INVARIANT=P-05 npx tsx --test src/core/engine.properties.test.ts",
  "oracleSummary": "ILLUSTRATIVE_EXAMPLE_ONLY — placeholder text describing expected invariant result.",
  "engineSummary": "ILLUSTRATIVE_EXAMPLE_ONLY — placeholder text describing observed engine result."
}
```

### 2.4 W-12 — `reproCommand` & Future Harness Contract *(Design Spec — NOT Yet Implemented)*

> **Important:** The environment variables and helper signature below are **NOT an existing implemented API** and have **NOT been executed**. They define the mandatory design contract that future Step 2 (`src/core/property-generators.ts` and `src/core/engine.properties.test.ts`) MUST implement once Human Owner grants GO.

```bash
B03_SEED=<seed> B03_PROFILE=<fast|deep> B03_ITERATION=<iteration> B03_INVARIANT=<invariantId> npx tsx --test src/core/engine.properties.test.ts
```

Deterministic per-iteration seed derivation contract (`deriveIterationSeed`):

```text
deriveIterationSeed(generatorVersion: string, profile: 'fast' | 'deep', seed: number, iteration: number): number
  = uint32_be(sha256(`b03-iter:v1:${generatorVersion}:${profile}:${seed}:${iteration}`)[0..4])
```

- Because iteration `k`'s PRNG state depends ONLY on `(generatorVersion, profile, seed, k)` and never on mutations/skips from iterations `0..k-1`, setting `B03_ITERATION=k` runs in `O(1)` and generates the **exact same `PliWorkspaceState`** (and `stateFingerprint`) as iteration `k` of a full sweep.
- Required environment variable validation rules in future Step 2:

| Env Var | Accepted Values | Required Behavior |
|---|---|---|
| `B03_SEED` | Unsigned 32-bit integer (`0..4294967295`) | Root deterministic seed; if omitted in default sweep, use a logged default seed and print it. Throw explicitly on non-integer/out-of-range values. |
| `B03_PROFILE` | `'fast'` (`200` runs) \| `'deep'` (`500` runs) | Selects run count and `diversityOk` threshold (`3` vs `10`). Default `'fast'` when omitted; **always emitted explicitly** in `reproCommand`. Throw on unknown values. |
| `B03_ITERATION` | Optional integer `0 <= n < totalRuns` | Uses `deriveIterationSeed(generatorVersion, profile, seed, iteration)` to execute ONLY iteration `n`. When set in single-case repro mode, `diversityOk` sweep thresholds are marked `SINGLE_ITERATION_REPRO` rather than failing on count `1 < 3/10`. Throw explicitly if out of range. |
| `B03_INVARIANT` | Optional `'P-01' \| 'P-02' \| 'P-03' \| 'P-05' \| 'P-06'` | Filters invariant oracle assertions to the named invariant while still generating the exact state for `(seed, profile, iteration)`. Throw on unknown values. |

### 2.5 Reproducibility Caveats

- Reproducibility holds **only for the exact same `generatorVersion`**: any change to `CurrentModelGenerator` PRNG consumption order or distribution MUST bump `generatorVersion` (semver) so stale `(seed, iteration)` repro commands are immediately identifiable.
- Setting `B03_ITERATION` isolates a single failing case for debugging (`SINGLE_ITERATION_REPRO`); full `diversityOk` (`fast` ≥ 3, `deep` ≥ 10 per bucket) applies only to full-profile sweeps.
- **`reproCommand` and `deriveIterationSeed` have NOT been implemented or executed yet** because `src/core/property-generators.ts` and `src/core/engine.properties.test.ts` remain locked until Human Owner GO.

