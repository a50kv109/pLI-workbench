export type AxisId =
  | 'AX-EXEC'
  | 'AX-TYPE'
  | 'AX-MEM'
  | 'AX-RES'
  | 'AX-CTRL'
  | 'AX-CONC'
  | 'AX-MOD'
  | 'AX-META'
  | 'AX-INTEROP'
  | 'AX-HOST';

export type ProjectionId =
  | 'PRJ-SAFETY'
  | 'PRJ-PERF'
  | 'PRJ-PREDICTABILITY'
  | 'PRJ-PORTABILITY'
  | 'PRJ-RELIABILITY';

export type DeterminacyState =
  | 'DETERMINATE'
  | 'HYPOTHESIS'
  | 'UNKNOWN'
  | 'AMBIGUOUS'
  | 'DISPUTED'
  | 'INSUFFICIENT_DATA';

export type ClaimOrigin =
  | 'SPECIFICATION_STATEMENT'
  | 'IMPLEMENTATION_DOC'
  | 'RUNTIME_OBSERVATION'
  | 'ANALYTICAL_DERIVATION'
  | 'HYPOTHESIS_PROPOSAL';

export type JustificationMethod =
  | 'NORMATIVE_CITATION'
  | 'FORMAL_DEDUCTION'
  | 'EMPIRICAL_REPORT'
  | 'STRUCTURAL_MAPPING'
  | 'UNVERIFIED_HEURISTIC';

export type DataOriginTag = 'VERIFIED' | 'DEMO' | 'DRAFT';

export type LigNodeType =
  | 'AXIS_REF'
  | 'PARAM_NODE'
  | 'MECHANISM_NODE'
  | 'RULE_NODE'
  | 'GUARANTEE_NODE'
  | 'CONSTRAINT_NODE'
  | 'CONSEQUENCE_NODE'
  | 'COMBINATOR_NODE';

export type LigEdgeType =
  | 'REQUIRES'
  | 'ENABLES'
  | 'CONSTRAINS'
  | 'CONFLICTS_WITH'
  | 'DERIVES_TO'
  | 'OVERRIDDEN_BY';

export type CombinatorKind = 'ALL_OF' | 'ANY_OF' | 'GUARDED_BY_HOST';

export type DisputeStage =
  | 'OPENED'
  | 'EVIDENCE_COLLECTING'
  | 'SCOPE_ANALYSIS'
  | 'INTERPRETATION_REVIEW'
  | 'PROOF_PENDING'
  | 'ADR_REFERENCED'
  | 'RESOLVED_WITH_PROOF';

export type AuditVerdict =
  | 'PASS'
  | 'NON-BLOCKING ISSUE'
  | 'BLOCKING ISSUE'
  | 'OPEN_QUESTION';

export type L6Contour = 'STRUCTURAL' | 'SEMANTIC' | 'EVIDENCE' | 'CONFORMANCE';

export type ValidationSeverity = 'ERROR' | 'WARNING' | 'INFO' | 'OPEN_QUESTION';

export interface UplcmAxis {
  id: AxisId;
  titleRu: string;
  shortDesc: string;
  scopeBoundary: string;
  strictSeparationNote: string;
  intersections: AxisId[];
  status: 'ACTIVE' | 'OPEN_ISSUE';
  coreQuestions: string[];
}

export interface UplcmParameter {
  id: string;
  axisId: AxisId;
  name: string;
  description: string;
  valueKind: 'ENUM' | 'BOOLEAN' | 'QUALITATIVE' | 'SET';
  originTag: DataOriginTag;
}

export interface UplcmProjection {
  id: ProjectionId;
  titleRu: string;
  description: string;
  sourceAxes: AxisId[];
  notes: string;
  status: 'PROPOSED' | 'DRAFT';
}

export interface AxisCoordinateEntry {
  axisId: AxisId;
  state: DeterminacyState;
  summary: string;
  normativeNote: string;
  implementationNote: string;
  dataTag: DataOriginTag;
  updatedAt: string;
}

export interface ImplementationContext {
  id: string;
  name: string;
  kind: 'COMPILER' | 'VM_RUNTIME' | 'INTERPRETER' | 'TOOLCHAIN';
  version: string;
  targetHost: string;
  notes: string;
  dataTag: DataOriginTag;
}

export interface LanguageProfile {
  id: string;
  name: string;
  edition: string;
  dialect: string;
  paradigmSummary: string;
  normativeSourcesCount: number;
  l0ScopeNote: string;
  axes: Record<AxisId, AxisCoordinateEntry>;
  implementations: ImplementationContext[];
  dataTag: DataOriginTag;
  updatedAt: string;
}

export interface MechanismRecord {
  id: string;
  languageId: string;
  languageVersion: string;
  name: string;
  category: string;
  description: string;
  axisIds: AxisId[];
  contextKind: 'NORMATIVE' | 'IMPLEMENTATION' | 'MIXED';
  linkedClaimIds: string[];
  linkedSourceIds: string[];
  dataTag: DataOriginTag;
}

export interface SourceRecord {
  id: string;
  title: string;
  kind: 'LANGUAGE_SPEC' | 'RFC_PROPOSAL' | 'COMPILER_DOCS' | 'PAPER' | 'BENCHMARK_LOG';
  reference: string;
  scopeBoundary: string;
  edition: string;
  dataTag: DataOriginTag;
}

export interface EvidenceRecord {
  id: string;
  claimId: string;
  sourceId: string;
  kind: 'NORMATIVE_CLAUSE' | 'FORMAL_PROOF' | 'EMPIRICAL_TEST' | 'DOC_EXCERPT';
  summary: string;
  scopeCoverage: string[];
  observedAt: string;
  dataTag: DataOriginTag;
}

export interface ClaimVariant {
  id: string;
  label: string;
  statement: string;
  origin: ClaimOrigin;
  justification: JustificationMethod;
  determinacy: DeterminacyState;
  interpretationNote: string;
  sourceIds: string[];
}

export interface ClaimRevision {
  version: number;
  timestamp: string;
  author: string;
  note: string;
}

export interface ClaimRecord {
  id: string;
  languageId: string;
  subject: string;
  predicate: string;
  anchorScope: string;
  statement: string;
  origin: ClaimOrigin;
  justification: JustificationMethod;
  determinacy: DeterminacyState;
  contextLevel: 'NORMATIVE' | 'IMPLEMENTATION';
  sourceIds: string[];
  evidenceIds: string[];
  variants: ClaimVariant[];
  revisions: ClaimRevision[];
  disputeSetId?: string;
  driftFlag?: {
    hasDrift: boolean;
    normativeStatement: string;
    implementationStatement: string;
  };
  dataTag: DataOriginTag;
}

export interface DisputeSetRecord {
  id: string;
  title: string;
  languageId: string;
  claimIds: string[];
  stage: DisputeStage;
  summary: string;
  blockingReason: string;
  adrRef?: string;
  dataTag: DataOriginTag;
}

export interface LigNode {
  id: string;
  languageId: string;
  type: LigNodeType;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  axisId?: AxisId;
  mechanismId?: string;
  claimId?: string;
  combinatorKind?: CombinatorKind;
  scopeRegions?: string[];
  determinacy?: DeterminacyState;
  dataTag: DataOriginTag;
}

export interface LigEdge {
  id: string;
  languageId: string;
  from: string;
  to: string;
  type: LigEdgeType;
  condition?: string;
  dataTag: DataOriginTag;
}

export interface ValidationFinding {
  id: string;
  contour: L6Contour;
  severity: ValidationSeverity;
  code: string;
  title: string;
  description: string;
  entityRef?: string;
  languageId?: string;
  isInformationalOnly?: boolean;
}

export interface ContourSummary {
  contour: L6Contour;
  titleRu: string;
  status: 'CLEAN' | 'WARNING' | 'INCOMPLETE' | 'DRIFT' | 'ERROR';
  errors: number;
  warnings: number;
  infoCount: number;
  openQuestions: number;
  findings: ValidationFinding[];
}

export interface AdrRecord {
  id: string;
  title: string;
  status: 'ACCEPTED' | 'PROPOSED' | 'OPEN_ISSUE' | 'SUPERSEDED';
  date: string;
  context: string;
  decision: string;
  rationale: string;
  linkedDocs: string[];
}

export interface OpenQuestionRecord {
  id: string;
  title: string;
  component: string;
  severity: 'BLOCKING' | 'NON_BLOCKING' | 'RESEARCH';
  status: 'OPEN' | 'IN_REVIEW' | 'DEFERRED';
  description: string;
  linkedAdr?: string;
}

export interface FoundationDocRecord {
  id: string;
  filename: string;
  titleRu: string;
  role: string;
  status: 'RESTORED' | 'DRAFT_0_6_2' | 'NEEDS_REVIEW';
  note: string;
}

export interface AuditItem {
  id: string;
  section: string;
  verdict: AuditVerdict;
  title: string;
  analysis: string;
  proposedAction: string;
  roundNoteRef?: string;
}

export interface ScenarioVerificationRecord {
  id: string;
  number: number;
  title: string;
  initialConditions: string;
  entities: string[];
  logicalFlow: string[];
  scope: string;
  evidenceSummary: string;
  result: string;
  diagnosticFlags: string[];
  contradictions: string;
  status: 'VERIFIED_CONCEPTUAL' | 'PARTIAL_COVERAGE' | 'NEEDS_FORMALIZATION';
}

export interface EpistemicOverlapCase {
  id: string;
  pair: [string, string];
  layer: string;
  boundaryRule: string;
  exampleA: string;
  exampleB: string;
  riskIfMerged: string;
}

export interface PliWorkspaceState {
  schemaVersion: string;
  foundationVersion: string;
  lastUpdated: string;
  axes: UplcmAxis[];
  parameters: UplcmParameter[];
  projections: UplcmProjection[];
  languages: LanguageProfile[];
  mechanisms: MechanismRecord[];
  sources: SourceRecord[];
  evidence: EvidenceRecord[];
  claims: ClaimRecord[];
  disputeSets: DisputeSetRecord[];
  ligNodes: LigNode[];
  ligEdges: LigEdge[];
  adrs: AdrRecord[];
  openQuestions: OpenQuestionRecord[];
  foundationDocs: FoundationDocRecord[];
  auditItems: AuditItem[];
  scenarios: ScenarioVerificationRecord[];
  epistemicChecks: EpistemicOverlapCase[];
}

export type NavModuleId =
  | 'overview'
  | 'uplcm'
  | 'profiles'
  | 'lku'
  | 'mechanisms'
  | 'lig'
  | 'claims'
  | 'validation'
  | 'compare'
  | 'architecture';
