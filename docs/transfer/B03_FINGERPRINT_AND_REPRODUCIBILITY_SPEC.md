# B03_FINGERPRINT_AND_REPRODUCIBILITY_SPEC.md

- **Status:** `PHASE_2_1_READY_FOR_REAUDIT` (`PLI-B05-B03 — Phase 1 F-01/F-02 + Phase 2 W-11/W-12 + Phase 2.1 F-01 Consistency`)
- **Baseline:** `PLI Foundation 0.6.2-draft` + `P1-core Freeze` (read-only; zero source edits)
- **Scope:** Resolves **F-01** (`stateFingerprint` & `diversityOk` uniqueness, including `statementClass` & canonical tie-handling), **F-02** (counterexample artifact schema, `iteration`/`profile`), **W-11** (`canonicalSignature` binding & ID/timestamp invariance), and **W-12** (`reproCommand` & `deriveIterationSeed` contract)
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
| Raw wording of `Claim.subject`, `Claim.predicate`, `Claim.anchorScope`, `Claim.statement`, `ClaimVariant.statement` | Replaced by `{ shape, eqClass }` equivalence-class tokens (`S*`, `P*`, `SC*`, `ST*`), `keyClass` (`K*`), and `W-08` overlap flags (Section 1.4); raw text MUST NOT enter canonical payload |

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
2. **Equivalence-Class Partitioning for Key, Scope & Statement Strings (Zero Raw Wording):**
   - Compute deterministic equivalence classes *within the state* (independent of arbitrary wording, sensitive strictly to equality/difference/shape):
     - `Claim.subject`, `Claim.predicate`, `Claim.anchorScope` → each produces `{ shape, eqClass }` (`'S0'..'Sn'`, `'P0'..'Pn'`, `'SC0'..'SCn'`; `'EMPTY'` and `'WHITESPACE_ONLY'` get `eqClass: null`).
     - **`Claim.statement` and `ClaimVariant.statement` (`F-01` ↔ `W-08`):** each produces `statementClass: { shape, eqClass }` (`'ST0'..'STn'`, or `null` when empty/whitespace) over canonical normalized statement text (`NFC -> trim -> collapse \s+ -> toLowerCase`). Two identical statements (across Claims or ClaimVariants) MUST receive the same `'ST*'` token; two differing statements MUST receive distinct `'ST*'` tokens; changing words uniformly across a state while preserving equality/difference topology MUST yield identical `'ST*'` assignment!
     - Canonical `getClaimIdentityKey` groups (`subject::predicate::anchorScope` normalized as in `src/core/engine.ts:18`) → recorded as `keyClass` (`'K0'..'Kn'`) plus `duplicateClaimKeyGroupSizes` (separated into `sameLanguage` and `crossLanguage`).
     - **Equivalence-class ordering (independent of input array order & raw IDs):** class numbers (`S0..`, `P0..`, `SC0..`, `ST0..`, `K0..`) are assigned ONLY after sorting distinct canonical values by `(frequency desc, structuralRoleSignature asc)` using strictly structural attributes (containing entity's `determinacy`/`origin`/`contextLevel`/degree — **never** raw wording hash, input index, or raw `id`); remaining ties receive shared structural tie-class tokens without input-order bias.
     - `Evidence.scopeCoverage` entries → each entry retains `{ shape: 'EMPTY' | 'WHITESPACE_ONLY' | 'NON_EMPTY', eqClassOrNull }` (preserving duplicates!), where `NON_EMPTY` entries sharing canonical normalized text with a `Claim.anchorScope` reuse that same `'SC*'` class; otherwise assigned `'EC0'..'ECn'`.
     - `Source.scopeBoundary` → mapped to `SourceLayerPrefix` (`'CORE' | 'STDLIB_SPEC' | 'STDLIB_API_DOC' | 'RUNTIME' | 'UNCLASSIFIED'`, matching `classifySourceScopePrefix`, `engine.ts:1157`) plus whitespace `shape`.
     - `LigNode.scopeRegions` → sorted multiset of `{ shape, eqClass }` sharing the `'SC*'`/`'EC*'` namespace.
3. **Reference Class Taxonomy (no raw IDs):**
   Every reference slot emits its exact resolution class:
   - `'VALID_SAME_LANG'` — target exists and has matching `languageId`
   - `'VALID_CROSS_LANG'` — target exists and has `target.languageId !== owner.languageId`
   - `'VALID_GLOBAL'` — target exists in a global registry without `languageId` (`Source`, `Axis`, `Adr`)
   - `'DANGLING'` — non-empty reference string pointing to no existing record in the target registry
   - `'ABSENT'` — optional field is omitted / `undefined` / `null` (distinct from `'DANGLING'`!)
   - `'EMPTY_STRING'` — reference field is `''` or whitespace-only
   - `'SELF_REF'` — graph edge `from === to` or self-referential target
4. **Canonical Node Indexing & Honest Tie-Handling (Option B — No GI-Completeness Claim):**
   - For entity registries (`languages`, `mechanisms`, `sources`, `evidence`, `claims`, `disputeSets`, `ligNodes`, `adrs`):
     1. Compute each entity's **local structural feature tuple** (enums, state, `shape`/`eqClass` tokens, degrees, ref-classes — strictly **excluding** raw `id`, input array index, timestamps, and free-text wording).
     2. Run iterative WL-style neighborhood refinement (`r = 1..maxRounds`, stopping at fixed point or `maxRounds = min(N, 6)`), at each round augmenting every entity with the sorted ASCII multiset of typed neighbor signatures from round `r - 1`.
     3. **Strict rule when two nodes STILL tie after fixed point / `maxRounds`:**
        - **NEVER** break ties using input array order, raw `id`, or timestamps (this guarantees renaming IDs or permuting arrays **never** alters `stateFingerprint`).
        - All entities sharing an indistinguishable post-refinement signature form a **structural twin equivalence group** and receive the **same shared group token** (e.g., `C_G3` instead of arbitrary `C3`/`C4`), so every reference pointing to either member emits the exact same canonical multiset token.
        - Record explicit tie diagnostics in the fingerprint envelope: `canonicalTieDetected: boolean` (`tiedGroups.length > 0`) and `tiedGroupSizes: sorted({ collection, groupSize }[])`.
     4. Rewrite every **valid** reference to `["<refClass>", "<canonToken>"]` and every dangling reference to `["DANGLING", "<DX*>" | null]` (`'DX0'..'DXn'` assigned purely by multiplicity/structural consumer signature).
5. **Per-Collection Canonical Projections (all `0.6.2-draft` entities — NO raw `subject`/`predicate`/`anchorScope`/`statement`):**
   - **`languages[]`:** `{ canonToken, dataTag, normativeSourcesCount, implKinds: sorted(kind[]), implDataTags: sorted(dataTag[]), axes: map<AxisId, { present: boolean, state: DeterminacyState|null, dataTag: DataOriginTag|null }> }`
   - **`mechanisms[]`:** `{ canonToken, langRef, axisRefs: sorted(refClass+AxisId[]), contextKind, dataTag, linkedClaimRefs: sorted(ref tuple[]), linkedSourceRefs: sorted(ref tuple[]), duplicateAxisRefCount, duplicateClaimRefCount, duplicateSourceRefCount }`
   - **`sources[]`:** `{ canonToken, kind, layerPrefix, scopeBoundaryShape, dataTag, incomingRefCounts: { evidence, claim, claimVariant, mechanism } }` *(explicitly captures `disjoint_source_present` including `ClaimVariant.sourceIds` per `W-09`!)*
   - **`evidence[]`:** `{ canonToken, claimRef, sourceRef, kind, dataTag, scopeCoverage: sorted({ shape, eqClass }[]), hasAnyTrimmedScope: boolean, matchesClaimEvidenceIdsBacklink: boolean }`
   - **`claims[]`:** `{ canonToken, langRef, subjectClass: { shape, eqClass }, predicateClass: { shape, eqClass }, anchorScopeClass: { shape, eqClass }, statementClass: { shape, eqClass }, keyClass, origin, justification, determinacy, contextLevel, dataTag, sourceRefs: sorted(ref tuple[]), evidenceRefs: sorted(ref tuple[]), disputeSetRef, hasDrift: boolean|null, revisionCount, variants: sorted({ origin, justification, determinacy, statementClass: { shape, eqClass }, sourceRefs: sorted(ref tuple[]) }[]), duplicateSourceRefCount, duplicateEvidenceRefCount }`
   - **`disputeSets[]`:** `{ canonToken, langRef, stage, dataTag, adrRef, claimRefs: sorted(ref tuple[]), backlinkClaimRefs: sorted(ref tuple[]), hasLanguageMismatchInUnion: boolean, w08OverlapPresent: boolean, hasStatementOrDeterminacyConflict: boolean, duplicateClaimRefCount }`
   - **`ligNodes[]`:** `{ canonToken, langRef, type, combinatorKind|null, determinacy|null, dataTag, axisRef, mechanismRef, claimRef, scopeRegions: sorted({ shape, eqClass }[]) }`
   - **`ligEdges[]`:** `{ langRef, type, hasCondition: boolean, fromRef, toRef, isSelfLoop: boolean, hasCrossLangEndpoint: boolean }`
   - **`adrs[]`:** `{ canonToken, status, linkedDocsCount }`
   - **Other top-level arrays** (`openQuestions`, `foundationDocs`, `auditItems`, `scenarios`, `epistemicChecks`): sorted multisets of their enum/status fields (`severity`/`status`/`verdict`/`layer`) plus `OpenQuestionRecord.linkedAdr` refClass.
6. **Explicit Duplicate, Asymmetry & Canonical Tie Summary Block:**
   - `duplicateIdsByCollection`: count of duplicate raw `id` entries inside each registry (never collapsed by a `Map`!)
   - `duplicateClaimKeyGroups`: `{ sameLanguageSizes: sorted(number[]), crossLanguageSizes: sorted(number[]) }`
   - `evidenceBacklinkAsymmetry`: `{ evClaimNotInClaimEvidenceIds: number, claimEvidenceIdMissingOrMismatch: number }`
   - `canonicalTieSummary`: `{ canonicalTieDetected: boolean, tiedGroupSizes: sorted({ collection, groupSize }[]) }`
7. **Coverage-Relevant Structural Flags:**
   - Directly aligned with the finalized Phase 2 bucket predicates in `docs/transfer/B03_DESIGN_BINDING_GATE.md` §4.1–4.3 (`W-07`, `W-08`, `W-09`) plus epistemic sub-counters (`has_verified_claim_candidate`, `has_whitespace_scope_coverage`, `has_runtime_obs_normative`, `has_unknown_without_ev`, `has_hypothesis_without_ev`, `has_active_dispute_with_verified_ev`).

### 1.5 Exact Normalization Pipeline (8 Steps)

1. Validate input shape; reject non-finite numbers and unknown enum values with an explicit error (no silent coercion).
2. Classify all relevant strings as `'EMPTY' | 'WHITESPACE_ONLY' | 'NON_EMPTY'`; apply `NFC` + `trim` + collapse `\s+` + `toLowerCase` for `'NON_EMPTY'` equivalence keys.
3. Build duplicate-ID and duplicate-reference counters **before** indexing registries.
4. Build equivalence classes (`SC*`, `EC*`, `S*`, `P*`, `ST*`, `K*`, `DX*`) purely from structural frequency/role signatures (zero raw wording, raw IDs, or array-index dependence).
5. Run iterative WL neighborhood refinement (to fixed point / `maxRounds`) and assign order-independent `canonToken` values (shared twin-group tokens + explicit `canonicalTieSummary` on residual ties).
6. Assemble canonical projection object containing explicit keys (absent/`undefined` → `null`, empty arrays → `[]`, multisets sorted in ASCII code-unit order preserving duplicates).
7. Serialize via canonical JSON serializer (keys sorted by ASCII code-unit order recursively, compact, UTF-8, no BOM).
8. Compute `SHA-256` hex digest (lowercase, 64 chars) and prefix with `fp:v1:sha256:`.

### 1.6 Determinism & Guarantees

- **Same structure, different noise → identical `stateFingerprint`:** changing `seed`, `iteration`, `lastUpdated`, `updatedAt`, `observedAt`, `ClaimRevision.timestamp`/`author`, arbitrary display wording, permuting array element order, performing a consistent renaming of all entity `id`s, or uniformly renaming `subject`/`predicate`/`anchorScope`/`statement` strings while preserving their equality/overlap topology yields the **exact same** `fp:v1:sha256:...`.
- **Same counts, different structure → distinct `stateFingerprint`:** e.g. swapping `determinacy`, changing `VALID_SAME_LANG` to `VALID_CROSS_LANG`, flipping `dataTag` (`VERIFIED` ↔ `DEMO`), turning `EMPTY` into `WHITESPACE_ONLY`, making two `Claim`/`ClaimVariant` `statementClass` tokens equal vs distinct (`W-08`), detaching an `Evidence` backlink, changing `DisputeSet.stage`, or making one `Source` unreferenced (`W-09`) changes the canonical JSON and produces a **different** digest.

### 1.7 Explicit Limitations of `stateFingerprint`

1. **Projection equality ≠ universal semantic equivalence:** two states differing in concrete prose wording (`statement`, `subject`, `predicate`, `anchorScope`, `title`, `summary`) with identical equivalence-class topology (`S*`, `P*`, `SC*`, `ST*`), enums, and link graph intentionally produce the same `stateFingerprint`. It measures **structural/epistemic diversity under `fp:v1`**, not natural-language meaning.
2. **No GI-completeness / absolute injectivity guarantee:** iterative WL refinement (`fp:v1`) handles practical PLI graphs deterministically without input-order/ID leakage, but does **not** guarantee full graph-isomorphism completeness on arbitrary symmetric/regular graphs. Any unresolved symmetry is explicitly flagged via `canonicalTieSummary.canonicalTieDetected === true` rather than silently broken by input order.
3. **SHA-256 collision assumption:** relies on standard cryptographic collision resistance of SHA-256 (negligible practical risk, not a mathematical proof of injectivity over infinite inputs).
4. **Prose-only `anchorScope` semantics:** equivalence classes and `W-08` flags detect normalized lexical/token matching and `statementClass` / `determinacy` differences, not informal natural-language semantic subset/contradiction meanings (deferred to `P1-strict`).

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

