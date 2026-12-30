import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectDuplicateClaimKeys,
  detectLigCycles,
  evaluateAllOf,
  evaluateAnyOfCoverage,
  evaluateAnyOfDetailed,
  getClaimIdentityKey,
  getNextAdrId,
  runL6Validation,
  validateImportBundle,
} from './engine';
import { INITIAL_SEED_STATE } from './seed';
import type { PliWorkspaceState } from './types';

function cloneSeed(): PliWorkspaceState {
  return JSON.parse(JSON.stringify(INITIAL_SEED_STATE)) as PliWorkspaceState;
}

test('Claim identity key normalizes Subject + Predicate + AnchorScope', () => {
  const k1 = getClaimIdentityKey({
    subject: '  Safe Rust ',
    predicate: 'guarantees_drop',
    anchorScope: 'safe-rust::2021',
  });
  const k2 = getClaimIdentityKey({
    subject: 'safe rust',
    predicate: 'GUARANTEES_DROP',
    anchorScope: 'safe-rust::2021',
  });
  assert.equal(k1, k2);
});

test('detectDuplicateClaimKeys flags duplicate identity keys', () => {
  const state = cloneSeed();
  const base = state.claims[0];
  state.claims.push({ ...base, id: 'CLM-DUP-1' });
  const dups = detectDuplicateClaimKeys(state.claims);
  assert.equal(dups.length, 1);
  assert.deepEqual(dups[0].claimIds, [base.id, 'CLM-DUP-1']);
});

test('Rule 2.1: UNKNOWN and HYPOTHESIS without Evidence do NOT cause Evidence defect warnings', () => {
  const state = cloneSeed();
  const report = runL6Validation(state);
  assert.equal(report.EVIDENCE.warnings, 0);
  assert.equal(report.EVIDENCE.errors, 0);
  assert.equal(report.EVIDENCE.status, 'CLEAN');
  assert.ok(report.EVIDENCE.infoCount >= 2);
});

test('Rule 2.1: DETERMINATE claim without Evidence DOES mark Evidence contour INCOMPLETE', () => {
  const state = cloneSeed();
  state.claims.push({
    id: 'CLM-NO-EV-DET',
    languageId: 'lang-rust',
    subject: 'Test Subject',
    predicate: 'test_pred',
    anchorScope: 'safe-rust',
    statement: 'Test determinate claim without evidence',
    origin: 'SPECIFICATION_STATEMENT',
    justification: 'NORMATIVE_CITATION',
    determinacy: 'DETERMINATE',
    contextLevel: 'NORMATIVE',
    sourceIds: [],
    evidenceIds: [],
    variants: [],
    revisions: [],
    dataTag: 'DRAFT',
  });
  const report = runL6Validation(state);
  assert.equal(report.EVIDENCE.warnings, 1);
  assert.equal(report.EVIDENCE.status, 'INCOMPLETE');
  assert.equal(report.STRUCTURAL.errors, 0);
});

test('Rule 14: RUNTIME_OBSERVATION marked as NORMATIVE triggers Evidence ERROR', () => {
  const state = cloneSeed();
  state.claims.push({
    id: 'CLM-BAD-NORM',
    languageId: 'lang-python',
    subject: 'Python',
    predicate: 'bad_normative_obs',
    anchorScope: 'python-3.x',
    statement: 'Observed on CPython promoted to language guarantee',
    origin: 'RUNTIME_OBSERVATION',
    justification: 'EMPIRICAL_REPORT',
    determinacy: 'DETERMINATE',
    contextLevel: 'NORMATIVE',
    sourceIds: [],
    evidenceIds: [],
    variants: [],
    revisions: [],
    dataTag: 'DRAFT',
  });
  const report = runL6Validation(state);
  assert.ok(report.EVIDENCE.findings.some((f) => f.code === 'EV-OBS-PROMOTED-TO-NORM'));
});

test('ADR-009: DisputeSet marked RESOLVED_WITH_PROOF without Evidence triggers ERROR', () => {
  const state = cloneSeed();
  state.disputeSets.push({
    id: 'DSP-UNPROVEN',
    title: 'Unproven resolution test',
    languageId: 'lang-java',
    claimIds: ['CLM-JAVA-01'], // has 0 evidence
    stage: 'RESOLVED_WITH_PROOF',
    summary: 'Closed without proof',
    blockingReason: 'Missing evidence',
    adrRef: 'ADR-009',
    dataTag: 'DRAFT',
  });
  const report = runL6Validation(state);
  assert.ok(
    report.SEMANTIC.findings.some((f) => f.code === 'SEM-DISPUTE-RESOLVED-WITHOUT-PROOF')
  );
  assert.equal(report.SEMANTIC.status, 'ERROR');
});

test('Structural validation detects orphan languageId references', () => {
  const state = cloneSeed();
  state.claims.push({
    id: 'CLM-ORPHAN',
    languageId: 'lang-nonexistent',
    subject: 'Orphan',
    predicate: 'pred',
    anchorScope: 'scope',
    statement: 'stmt',
    origin: 'SPECIFICATION_STATEMENT',
    justification: 'NORMATIVE_CITATION',
    determinacy: 'UNKNOWN',
    contextLevel: 'NORMATIVE',
    sourceIds: [],
    evidenceIds: [],
    variants: [],
    revisions: [],
    dataTag: 'DRAFT',
  });
  const report = runL6Validation(state);
  assert.ok(report.STRUCTURAL.findings.some((f) => f.code === 'STR-ORPHAN-LANG-REF'));
});

test('ANY_OF coverage checks FULL, PARTIAL, EMPTY, and overlap regions', () => {
  const full = evaluateAnyOfCoverage(
    ['normal-exit', 'exception-unwind'],
    [['normal-exit'], ['exception-unwind']]
  );
  assert.equal(full.statusLabel, 'FULL');
  assert.equal(full.isComplete, true);
  assert.deepEqual(full.uncoveredRegions, []);

  const partial = evaluateAnyOfCoverage(
    ['normal-exit', 'exception-unwind', 'signal-abort'],
    [['normal-exit'], ['exception-unwind']]
  );
  assert.equal(partial.statusLabel, 'PARTIAL');
  assert.equal(partial.isComplete, false);
  assert.deepEqual(partial.uncoveredRegions, ['signal-abort']);

  const overlap = evaluateAnyOfCoverage(
    ['r1', 'r2'],
    [['r1', 'r2'], ['r2']]
  );
  assert.equal(overlap.statusLabel, 'FULL');
  assert.deepEqual(overlap.overlappingRegions, ['r2']);

  const empty = evaluateAnyOfCoverage(['r1'], [['unrelated']]);
  assert.equal(empty.statusLabel, 'EMPTY');
});

test('ANY_OF detailed evaluator covers all 7 audit conditions', () => {
  // 1. Single branch covers scope
  assert.equal(
    evaluateAnyOfDetailed(['a', 'b'], [
      { id: 'B1', scopeRegions: ['a', 'b'], determinacy: 'DETERMINATE', hasProvenTransition: true },
    ]).verdict,
    'VALID_SINGLE_BRANCH'
  );
  // 2. Union covers scope
  assert.equal(
    evaluateAnyOfDetailed(['a', 'b'], [
      { id: 'B1', scopeRegions: ['a'], determinacy: 'DETERMINATE', hasProvenTransition: true },
      { id: 'B2', scopeRegions: ['b'], determinacy: 'DETERMINATE', hasProvenTransition: true },
    ]).verdict,
    'VALID_UNION'
  );
  // 3. Partial coverage
  assert.equal(
    evaluateAnyOfDetailed(['a', 'b', 'c'], [
      { id: 'B1', scopeRegions: ['a'], determinacy: 'DETERMINATE', hasProvenTransition: true },
      { id: 'B2', scopeRegions: ['b'], determinacy: 'DETERMINATE', hasProvenTransition: true },
    ]).verdict,
    'PARTIAL_COVERAGE'
  );
  // 4. Disputed branch
  assert.equal(
    evaluateAnyOfDetailed(['a', 'b'], [
      { id: 'B1', scopeRegions: ['a'], determinacy: 'DISPUTED', hasProvenTransition: true },
      { id: 'B2', scopeRegions: ['b'], determinacy: 'DETERMINATE', hasProvenTransition: true },
    ]).verdict,
    'BLOCKED_DISPUTED_BRANCH'
  );
  // 5. Empty alternatives
  assert.equal(
    evaluateAnyOfDetailed(['a'], []).verdict,
    'EMPTY_ALTERNATIVES'
  );
  // 6. Unproven branch-to-result transition
  assert.equal(
    evaluateAnyOfDetailed(['a'], [
      { id: 'B1', scopeRegions: ['a'], determinacy: 'DETERMINATE', hasProvenTransition: false },
    ]).verdict,
    'BLOCKED_UNPROVEN_TRANSITION'
  );
  // 7. Overlapping incompatible branches
  assert.equal(
    evaluateAnyOfDetailed(['a', 'b'], [
      { id: 'B1', scopeRegions: ['a', 'b'], determinacy: 'DETERMINATE', hasProvenTransition: true, contradictsWith: ['B2'] },
      { id: 'B2', scopeRegions: ['b'], determinacy: 'DETERMINATE', hasProvenTransition: true },
    ]).verdict,
    'BLOCKED_INCOMPATIBLE_OVERLAP'
  );
});

test('ALL_OF preserves UNKNOWN, DISPUTED, and HYPOTHESIS semantics', () => {
  assert.equal(evaluateAllOf(['DETERMINATE', 'DETERMINATE']).outcome, 'DETERMINATE');
  assert.equal(evaluateAllOf(['DETERMINATE', 'HYPOTHESIS']).outcome, 'CONDITIONAL_HYPOTHESIS');
  assert.equal(evaluateAllOf(['DETERMINATE', 'UNKNOWN']).outcome, 'UNKNOWN');
  assert.equal(evaluateAllOf(['UNKNOWN', 'DISPUTED']).outcome, 'DISPUTED');
});

test('detectLigCycles finds directed cycle accurately', () => {
  const nodes = [
    { id: 'A', languageId: 'l', type: 'RULE_NODE' as const, label: 'A', x: 0, y: 0, dataTag: 'DEMO' as const },
    { id: 'B', languageId: 'l', type: 'RULE_NODE' as const, label: 'B', x: 0, y: 0, dataTag: 'DEMO' as const },
    { id: 'C', languageId: 'l', type: 'RULE_NODE' as const, label: 'C', x: 0, y: 0, dataTag: 'DEMO' as const },
  ];
  const edges = [
    { id: 'e1', languageId: 'l', from: 'A', to: 'B', type: 'REQUIRES' as const, dataTag: 'DEMO' as const },
    { id: 'e2', languageId: 'l', from: 'B', to: 'C', type: 'DERIVES_TO' as const, dataTag: 'DEMO' as const },
    { id: 'e3', languageId: 'l', from: 'C', to: 'A', type: 'CONSTRAINS' as const, dataTag: 'DEMO' as const },
  ];
  const cycles = detectLigCycles(nodes, edges);
  assert.equal(cycles.length, 1);
  assert.equal(cycles[0][0], cycles[0][cycles[0].length - 1]);
});

test('validateImportBundle enforces all 17 required arrays and preserves round-trip', () => {
  const validJson = JSON.stringify(INITIAL_SEED_STATE);
  const res = validateImportBundle(validJson);
  assert.equal(res.ok, true);
  assert.deepEqual(res.state, INITIAL_SEED_STATE);

  // Removing adrs must be rejected now
  const partial = cloneSeed() as Partial<PliWorkspaceState>;
  delete partial.adrs;
  assert.equal(validateImportBundle(JSON.stringify(partial)).ok, false);

  assert.equal(validateImportBundle('{not valid json').ok, false);
  assert.equal(validateImportBundle('{"axes": []}').ok, false);
});

test('getNextAdrId avoids collisions regardless of array length or gaps', () => {
  assert.equal(getNextAdrId([{ id: 'ADR-008' }, { id: 'ADR-010' }]), 'ADR-011');
  assert.equal(getNextAdrId([{ id: 'ADR-001' }, { id: 'ADR-002' }, { id: 'ADR-012' }]), 'ADR-013');
  assert.equal(getNextAdrId([]), 'ADR-001');
});
