import type {
  AxisId,
  ClaimRecord,
  ContourSummary,
  DeterminacyState,
  L6Contour,
  LigEdge,
  LigNode,
  PliWorkspaceState,
  SourceRecord,
  ValidationFinding,
} from './types';

/**
 * Canonical claim identity key: Subject + Predicate + AnchorScope
 * (Round 6.2 architectural improvement)
 */
export function getClaimIdentityKey(
  claim: Pick<ClaimRecord, 'subject' | 'predicate' | 'anchorScope'>
): string {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${norm(claim.subject)}::${norm(claim.predicate)}::${norm(claim.anchorScope)}`;
}

export function detectDuplicateClaimKeys(
  claims: ClaimRecord[]
): Array<{ key: string; claimIds: string[] }> {
  const map = new Map<string, string[]>();
  for (const c of claims) {
    const key = getClaimIdentityKey(c);
    const list = map.get(key) ?? [];
    list.push(c.id);
    map.set(key, list);
  }
  const duplicates: Array<{ key: string; claimIds: string[] }> = [];
  for (const [key, claimIds] of map.entries()) {
    if (claimIds.length > 1) {
      duplicates.push({ key, claimIds });
    }
  }
  return duplicates;
}

export interface AnyOfCoverageResult {
  isComplete: boolean;
  coveredRegions: string[];
  uncoveredRegions: string[];
  overlappingRegions: string[];
  statusLabel: 'FULL' | 'PARTIAL' | 'EMPTY';
}

/**
 * Evaluates ANY_OF coverage rule: union(Scope(branches)) ⊇ Scope(target)
 * Also reports overlapping regions where adjacent-region contradictions must be checked.
 */
export function evaluateAnyOfCoverage(
  targetScope: string[],
  branchScopes: string[][]
): AnyOfCoverageResult {
  const clean = (arr: string[]) => arr.map((r) => r.trim()).filter(Boolean);
  const target = Array.from(new Set(clean(targetScope)));
  const counts = new Map<string, number>();

  for (const branch of branchScopes) {
    const uniqueBranch = new Set(clean(branch));
    for (const region of uniqueBranch) {
      counts.set(region, (counts.get(region) ?? 0) + 1);
    }
  }

  const coveredRegions = target.filter((r) => (counts.get(r) ?? 0) > 0);
  const uncoveredRegions = target.filter((r) => (counts.get(r) ?? 0) === 0);
  const overlappingRegions = target.filter((r) => (counts.get(r) ?? 0) > 1);

  if (coveredRegions.length === 0) {
    return {
      isComplete: false,
      coveredRegions,
      uncoveredRegions,
      overlappingRegions,
      statusLabel: 'EMPTY',
    };
  }
  if (uncoveredRegions.length > 0) {
    return {
      isComplete: false,
      coveredRegions,
      uncoveredRegions,
      overlappingRegions,
      statusLabel: 'PARTIAL',
    };
  }
  return {
    isComplete: true,
    coveredRegions,
    uncoveredRegions,
    overlappingRegions,
    statusLabel: 'FULL',
  };
}

export interface AnyOfBranchInput {
  id: string;
  scopeRegions: string[];
  determinacy: DeterminacyState;
  hasProvenTransition: boolean;
  contradictsWith?: string[];
}

export interface AnyOfDetailedResult extends AnyOfCoverageResult {
  verdict:
    | 'VALID_SINGLE_BRANCH'
    | 'VALID_UNION'
    | 'PARTIAL_COVERAGE'
    | 'BLOCKED_DISPUTED_BRANCH'
    | 'BLOCKED_UNPROVEN_TRANSITION'
    | 'BLOCKED_INCOMPATIBLE_OVERLAP'
    | 'EMPTY_ALTERNATIVES';
  issues: string[];
}

/**
 * Evaluates all 7 ANY_OF audit conditions:
 * 1. Single branch covers target scope
 * 2. Multiple branches jointly cover target scope
 * 3. Partial coverage (gap)
 * 4. Disputed / unknown alternative branch
 * 5. Incomplete / empty alternative set
 * 6. Unproven branch-to-result transition
 * 7. Overlapping branches with incompatible assertions
 */
export function evaluateAnyOfDetailed(
  targetScope: string[],
  branches: AnyOfBranchInput[]
): AnyOfDetailedResult {
  const cleanTarget = Array.from(new Set(targetScope.map((r) => r.trim()).filter(Boolean)));
  const cleanedBranches = branches.map((b) => ({
    ...b,
    scopeRegions: Array.from(new Set(b.scopeRegions.map((r) => r.trim()).filter(Boolean))),
  }));
  const base = evaluateAnyOfCoverage(
    cleanTarget,
    cleanedBranches.map((b) => b.scopeRegions)
  );
  const issues: string[] = [];

  if (cleanedBranches.length === 0 || base.statusLabel === 'EMPTY') {
    issues.push('Набор альтернативных ветвей пуст или не пересекается с целевой областью.');
    return { ...base, verdict: 'EMPTY_ALTERNATIVES', issues };
  }

  // Check disputed/unknown/insufficient branches covering target
  for (const b of cleanedBranches) {
    const touchesTarget = b.scopeRegions.some((r) => cleanTarget.includes(r));
    if (!touchesTarget) continue;
    if (b.determinacy === 'DISPUTED') {
      issues.push(`Ветвь ${b.id} находится в состоянии DISPUTED.`);
    } else if (b.determinacy === 'UNKNOWN' || b.determinacy === 'INSUFFICIENT_DATA' || b.determinacy === 'AMBIGUOUS') {
      issues.push(`Ветвь ${b.id} имеет неопределённый статус (${b.determinacy}).`);
    }
    if (!b.hasProvenTransition) {
      issues.push(`Переход от ветви ${b.id} к итоговому выводу не доказан.`);
    }
  }

  // Check incompatible overlapping branches
  const incompatiblePairs: string[] = [];
  for (let i = 0; i < cleanedBranches.length; i += 1) {
    for (let j = i + 1; j < cleanedBranches.length; j += 1) {
      const a = cleanedBranches[i];
      const b = cleanedBranches[j];
      const overlap = a.scopeRegions.filter(
        (r) => cleanTarget.includes(r) && b.scopeRegions.includes(r)
      );
      const declaredConflict =
        (a.contradictsWith?.includes(b.id) ?? false) ||
        (b.contradictsWith?.includes(a.id) ?? false);
      if (overlap.length > 0 && declaredConflict) {
        incompatiblePairs.push(`${a.id} ↔ ${b.id} (${overlap.join(', ')})`);
      }
    }
  }
  if (incompatiblePairs.length > 0) {
    issues.push(`Несовместимые пересечения ветвей: ${incompatiblePairs.join('; ')}.`);
    return { ...base, verdict: 'BLOCKED_INCOMPATIBLE_OVERLAP', issues };
  }

  const hasUnproven = cleanedBranches.some(
    (b) => b.scopeRegions.some((r) => cleanTarget.includes(r)) && !b.hasProvenTransition
  );
  if (hasUnproven) {
    return { ...base, verdict: 'BLOCKED_UNPROVEN_TRANSITION', issues };
  }

  const hasDisputedOrUnknown = cleanedBranches.some(
    (b) =>
      b.scopeRegions.some((r) => cleanTarget.includes(r)) &&
      (b.determinacy === 'DISPUTED' ||
        b.determinacy === 'UNKNOWN' ||
        b.determinacy === 'INSUFFICIENT_DATA' ||
        b.determinacy === 'AMBIGUOUS')
  );
  if (hasDisputedOrUnknown) {
    return { ...base, verdict: 'BLOCKED_DISPUTED_BRANCH', issues };
  }

  if (!base.isComplete) {
    issues.push(`Непокрытые регионы Scope(C): ${base.uncoveredRegions.join(', ')}.`);
    return { ...base, verdict: 'PARTIAL_COVERAGE', issues };
  }

  const singleCovering = cleanedBranches.some((b) =>
    cleanTarget.every((r) => b.scopeRegions.includes(r))
  );
  return {
    ...base,
    verdict: singleCovering ? 'VALID_SINGLE_BRANCH' : 'VALID_UNION',
    issues,
  };
}

/**
 * Generates next monotonic ADR identifier based on max existing numeric suffix.
 */
export function getNextAdrId(adrs: Array<{ id: string }>): string {
  let maxNum = 0;
  for (const a of adrs) {
    const match = /^ADR-(\d+)$/.exec(a.id.trim());
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `ADR-${String(maxNum + 1).padStart(3, '0')}`;
}

export interface AllOfEvalResult {
  outcome: 'DETERMINATE' | 'CONDITIONAL_HYPOTHESIS' | 'UNKNOWN' | 'DISPUTED' | 'INSUFFICIENT_DATA';
  explanation: string;
}

/**
 * Evaluates ALL_OF combinator preserving epistemic states:
 * UNKNOWN is NOT false, HYPOTHESIS yields conditional conclusion, DISPUTED blocks determinism.
 */
export function evaluateAllOf(states: DeterminacyState[]): AllOfEvalResult {
  if (states.length === 0) {
    return {
      outcome: 'INSUFFICIENT_DATA',
      explanation: 'У комбинатора ALL_OF нет входных операндов.',
    };
  }
  if (states.includes('DISPUTED')) {
    return {
      outcome: 'DISPUTED',
      explanation: 'Один из операндов находится в состоянии DISPUTED — вывод не может считаться определённым.',
    };
  }
  if (states.includes('UNKNOWN')) {
    return {
      outcome: 'UNKNOWN',
      explanation: 'Присутствует UNKNOWN: незнание не является ложью, но общий вывод остаётся неопределённым.',
    };
  }
  if (states.includes('INSUFFICIENT_DATA') || states.includes('AMBIGUOUS')) {
    return {
      outcome: 'INSUFFICIENT_DATA',
      explanation: 'Есть операнд с AMBIGUOUS или INSUFFICIENT_DATA — требуется уточнение области или данных.',
    };
  }
  if (states.includes('HYPOTHESIS')) {
    return {
      outcome: 'CONDITIONAL_HYPOTHESIS',
      explanation: 'Все ветви известны, но часть из них имеет статус HYPOTHESIS — вывод условный.',
    };
  }
  return {
    outcome: 'DETERMINATE',
    explanation: 'Все ветви имеют статус DETERMINATE.',
  };
}

/**
 * Detects directed cycles in a LIG subgraph using DFS coloring.
 */
export function detectLigCycles(nodes: LigNode[], edges: LigEdge[]): string[][] {
  const validNodeIds = new Set(nodes.map((n) => n.id));
  const adjacency = new Map<string, string[]>();
  for (const n of nodes) {
    adjacency.set(n.id, []);
  }
  for (const e of edges) {
    if (validNodeIds.has(e.from) && validNodeIds.has(e.to)) {
      adjacency.get(e.from)?.push(e.to);
    }
  }

  const state = new Map<string, 0 | 1 | 2>(); // 0 unvisited, 1 visiting, 2 done
  const stack: string[] = [];
  const cycles: string[][] = [];
  const seenKeys = new Set<string>();

  function dfs(u: string) {
    state.set(u, 1);
    stack.push(u);

    for (const v of adjacency.get(u) ?? []) {
      const st = state.get(v) ?? 0;
      if (st === 1) {
        const idx = stack.indexOf(v);
        if (idx !== -1) {
          const cycle = [...stack.slice(idx), v];
          const canonical = cycle.slice(0, -1).sort().join('->');
          if (!seenKeys.has(canonical)) {
            seenKeys.add(canonical);
            cycles.push(cycle);
          }
        }
      } else if (st === 0) {
        dfs(v);
      }
    }

    stack.pop();
    state.set(u, 2);
  }

  for (const n of nodes) {
    if ((state.get(n.id) ?? 0) === 0) {
      dfs(n.id);
    }
  }

  return cycles;
}

/**
 * Traces all outgoing DERIVES_TO chains starting from a given node ID.
 */
export function traceDerivesToChains(
  startNodeId: string,
  edges: LigEdge[],
  maxDepth = 8
): string[][] {
  const derivesEdges = edges.filter((e) => e.type === 'DERIVES_TO');
  const results: string[][] = [];

  function dfs(current: string, path: string[]) {
    if (path.length >= maxDepth) {
      results.push(path);
      return;
    }
    const nexts = derivesEdges
      .filter((e) => e.from === current && !path.includes(e.to))
      .map((e) => e.to);

    if (nexts.length === 0) {
      if (path.length > 1) {
        results.push(path);
      }
      return;
    }
    for (const n of nexts) {
      dfs(n, [...path, n]);
    }
  }

  dfs(startNodeId, [startNodeId]);
  return results;
}

export function findConflictPairs(edges: LigEdge[]): Array<{ from: string; to: string; edgeId: string }> {
  return edges
    .filter((e) => e.type === 'CONFLICTS_WITH')
    .map((e) => ({ from: e.from, to: e.to, edgeId: e.id }));
}

function summarizeContour(
  contour: L6Contour,
  titleRu: string,
  findings: ValidationFinding[]
): ContourSummary {
  const errors = findings.filter((f) => f.severity === 'ERROR').length;
  const warnings = findings.filter((f) => f.severity === 'WARNING').length;
  const infoCount = findings.filter((f) => f.severity === 'INFO').length;
  const openQuestions = findings.filter((f) => f.severity === 'OPEN_QUESTION').length;

  let status: ContourSummary['status'] = 'CLEAN';
  if (errors > 0) {
    status = 'ERROR';
  } else if (contour === 'EVIDENCE' && warnings > 0) {
    status = 'INCOMPLETE';
  } else if (contour === 'CONFORMANCE' && findings.some((f) => f.code === 'CONF-DRIFT')) {
    status = 'DRIFT';
  } else if (warnings > 0) {
    status = 'WARNING';
  }

  return {
    contour,
    titleRu,
    status,
    errors,
    warnings,
    infoCount,
    openQuestions,
    findings,
  };
}

/**
 * Computes L6 Validation strictly across FOUR INDEPENDENT contours.
 * Crucial Round 6.2 Rule 2.1:
 *   - Missing evidence on DETERMINATE claims -> Evidence contour defect (WARNING/INCOMPLETE)
 *   - Missing evidence on HYPOTHESIS -> Informational note ONLY (not a defect!)
 *   - Missing evidence on UNKNOWN -> Informational note ONLY (honest ignorance is NOT an error!)
 */
export function runL6Validation(
  state: PliWorkspaceState,
  languageId?: string
): Record<L6Contour, ContourSummary> {
  const langs = languageId
    ? state.languages.filter((l) => l.id === languageId)
    : state.languages;
  const langIds = new Set(langs.map((l) => l.id));
  const claims = state.claims.filter((c) => langIds.has(c.languageId));
  const mechanisms = state.mechanisms.filter((m) => langIds.has(m.languageId));
  const ligNodes = state.ligNodes.filter((n) => langIds.has(n.languageId));
  const ligEdges = state.ligEdges.filter((e) => langIds.has(e.languageId));
  const disputes = state.disputeSets.filter((d) => langIds.has(d.languageId));

  const allLangIds = new Set(state.languages.map((l) => l.id));
  const validSourceIds = new Set(state.sources.map((s) => s.id));
  const validEvidenceIds = new Set(state.evidence.map((e) => e.id));
  const validAxisIds = new Set(state.axes.map((a) => a.id));
  const validNodeIds = new Set(ligNodes.map((n) => n.id));
  const validClaimIds = new Set(state.claims.map((c) => c.id));
  const validMechanismIds = new Set(state.mechanisms.map((m) => m.id));
  const claimLangMap = new Map(state.claims.map((c) => [c.id, c.languageId]));

  // 1. STRUCTURAL VALIDATION
  const structural: ValidationFinding[] = [];

  for (const l of langs) {
    for (const axis of state.axes) {
      if (!l.axes[axis.id]) {
        structural.push({
          id: `str-axis-missing-${l.id}-${axis.id}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-AXIS-MISSING',
          title: `Отсутствует координата ${axis.id}`,
          description: `В профиле ${l.name} отсутствует обязательный слот оси ${axis.id}.`,
          entityRef: `${l.id}/${axis.id}`,
          languageId: l.id,
        });
      }
    }
  }

  // Check orphan languageId references across full dataset
  if (!languageId) {
    for (const m of state.mechanisms) {
      if (!allLangIds.has(m.languageId)) {
        structural.push({
          id: `str-mech-badlang-${m.id}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-ORPHAN-LANG-REF',
          title: `Несуществующий язык у механизма ${m.id}`,
          description: `Механизм «${m.name}» ссылается на отсутствующий профиль ${m.languageId}.`,
          entityRef: m.id,
        });
      }
    }
    for (const c of state.claims) {
      if (!allLangIds.has(c.languageId)) {
        structural.push({
          id: `str-claim-badlang-${c.id}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-ORPHAN-LANG-REF',
          title: `Несуществующий язык у Claim ${c.id}`,
          description: `Утверждение ссылается на отсутствующий профиль ${c.languageId}.`,
          entityRef: c.id,
        });
      }
    }
  }

  for (const m of mechanisms) {
    if (m.axisIds.length === 0) {
      structural.push({
        id: `str-mech-noaxis-${m.id}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-MECH-NOAXIS',
        title: `Механизм без привязки к UPLCM`,
        description: `Механизм «${m.name}» не связан ни с одной осью UPLCM-Grid.`,
        entityRef: m.id,
        languageId: m.languageId,
      });
    }
    for (const aid of m.axisIds) {
      if (!validAxisIds.has(aid)) {
        structural.push({
          id: `str-mech-badaxis-${m.id}-${aid}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-MECH-BADAXIS',
          title: `Несуществующая ось ${aid}`,
          description: `Механизм ${m.id} ссылается на неизвестную ось ${aid}.`,
          entityRef: m.id,
          languageId: m.languageId,
        });
      }
    }
    for (const sid of m.linkedSourceIds) {
      if (!validSourceIds.has(sid)) {
        structural.push({
          id: `str-mech-badsrc-${m.id}-${sid}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-MECH-BAD-SRC',
          title: `Битая ссылка на источник ${sid} в механизме ${m.id}`,
          description: `Механизм «${m.name}» ссылается на несуществующий источник ${sid}.`,
          entityRef: m.id,
          languageId: m.languageId,
        });
      }
    }
    for (const cid of m.linkedClaimIds) {
      if (!validClaimIds.has(cid)) {
        structural.push({
          id: `str-mech-badclm-${m.id}-${cid}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-MECH-BAD-CLAIM',
          title: `Битая ссылка на Claim ${cid} в механизме ${m.id}`,
          description: `Механизм «${m.name}» ссылается на несуществующее утверждение ${cid}.`,
          entityRef: m.id,
          languageId: m.languageId,
        });
      }
    }
  }

  for (const c of claims) {
    if (!c.subject.trim() || !c.predicate.trim() || !c.anchorScope.trim()) {
      structural.push({
        id: `str-claim-id-${c.id}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-CLAIM-IDENTITY',
        title: `Неполная идентификация Claim ${c.id}`,
        description: `Утверждение обязано иметь непустые Subject, Predicate и AnchorScope.`,
        entityRef: c.id,
        languageId: c.languageId,
      });
    }
    for (const sid of c.sourceIds) {
      if (!validSourceIds.has(sid)) {
        structural.push({
          id: `str-claim-src-${c.id}-${sid}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-BROKEN-SRC-REF',
          title: `Битая ссылка на источник ${sid}`,
          description: `Claim ${c.id} ссылается на несуществующий источник ${sid}.`,
          entityRef: c.id,
          languageId: c.languageId,
        });
      }
    }
    for (const eid of c.evidenceIds) {
      if (!validEvidenceIds.has(eid)) {
        structural.push({
          id: `str-claim-ev-${c.id}-${eid}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-BROKEN-EV-REF',
          title: `Битая ссылка на Evidence ${eid}`,
          description: `Claim ${c.id} ссылается на несуществующее доказательство ${eid}.`,
          entityRef: c.id,
          languageId: c.languageId,
        });
      }
    }
  }

  // Validate EvidenceRecord referential integrity (respecting languageId filter when known)
  for (const ev of state.evidence) {
    const evLangId = claimLangMap.get(ev.claimId);
    if (languageId && evLangId && evLangId !== languageId) continue;
    if (!validClaimIds.has(ev.claimId)) {
      structural.push({
        id: `str-ev-badclm-${ev.id}-${ev.claimId}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-EV-BAD-CLAIM',
        title: `Битая ссылка на Claim ${ev.claimId} в Evidence ${ev.id}`,
        description: `Свидетельство ${ev.id} привязано к несуществующему утверждению ${ev.claimId}.`,
        entityRef: ev.id,
        languageId: evLangId,
      });
    }
    if (!validSourceIds.has(ev.sourceId)) {
      structural.push({
        id: `str-ev-badsrc-${ev.id}-${ev.sourceId}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-EV-BAD-SRC',
        title: `Битая ссылка на источник ${ev.sourceId} в Evidence ${ev.id}`,
        description: `Свидетельство ${ev.id} ссылается на несуществующий источник ${ev.sourceId}.`,
        entityRef: ev.id,
        languageId: evLangId,
      });
    }
  }

  // Validate DisputeSet claim references (previously silently filtered in Semantic)
  for (const d of disputes) {
    for (const cid of d.claimIds) {
      if (!validClaimIds.has(cid)) {
        structural.push({
          id: `str-dsp-badclm-${d.id}-${cid}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-DISPUTE-BAD-CLAIM',
          title: `Битая ссылка на Claim ${cid} в Dispute Set ${d.id}`,
          description: `Спор «${d.title}» ссылается на несуществующее утверждение ${cid}.`,
          entityRef: d.id,
          languageId: d.languageId,
        });
      }
    }
  }

  // Validate LigNode references according to node type (do not require all 3 refs on every node)
  for (const n of ligNodes) {
    if (n.type === 'AXIS_REF') {
      if (!n.axisId || !validAxisIds.has(n.axisId)) {
        structural.push({
          id: `str-node-axis-${n.id}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-NODE-BAD-AXIS',
          title: `Некорректная ссылка на ось у узла ${n.id}`,
          description: `Узел типа AXIS_REF обязан ссылаться на существующую ось UPLCM-Grid.`,
          entityRef: n.id,
          languageId: n.languageId,
        });
      }
    } else if (n.axisId && !validAxisIds.has(n.axisId)) {
      structural.push({
        id: `str-node-axis-${n.id}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-NODE-BAD-AXIS',
        title: `Несуществующая ось ${n.axisId} у узла ${n.id}`,
        description: `Заданная необязательная ссылка axisId указывает на неизвестную ось.`,
        entityRef: n.id,
        languageId: n.languageId,
      });
    }

    if (n.type === 'MECHANISM_NODE') {
      if (!n.mechanismId || !validMechanismIds.has(n.mechanismId)) {
        structural.push({
          id: `str-node-mech-${n.id}`,
          contour: 'STRUCTURAL',
          severity: 'ERROR',
          code: 'STR-NODE-BAD-MECH',
          title: `Некорректная ссылка на механизм у узла ${n.id}`,
          description: `Узел типа MECHANISM_NODE обязан ссылаться на существующий MechanismRecord.`,
          entityRef: n.id,
          languageId: n.languageId,
        });
      }
    } else if (n.mechanismId && !validMechanismIds.has(n.mechanismId)) {
      structural.push({
        id: `str-node-mech-${n.id}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-NODE-BAD-MECH',
        title: `Несуществующий механизм ${n.mechanismId} у узла ${n.id}`,
        description: `Заданная необязательная ссылка mechanismId указывает на отсутствующий механизм.`,
        entityRef: n.id,
        languageId: n.languageId,
      });
    }

    if (n.claimId && !validClaimIds.has(n.claimId)) {
      structural.push({
        id: `str-node-clm-${n.id}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-NODE-BAD-CLAIM',
        title: `Несуществующий Claim ${n.claimId} у узла ${n.id}`,
        description: `Заданная ссылка claimId указывает на отсутствующее утверждение.`,
        entityRef: n.id,
        languageId: n.languageId,
      });
    }
  }

  for (const e of ligEdges) {
    if (!validNodeIds.has(e.from) || !validNodeIds.has(e.to)) {
      structural.push({
        id: `str-edge-dangling-${e.id}`,
        contour: 'STRUCTURAL',
        severity: 'ERROR',
        code: 'STR-EDGE-DANGLING',
        title: `Висячее ребро LIG ${e.id}`,
        description: `Ребро ${e.from} → ${e.to} ссылается на отсутствующий узел в выбранном контексте.`,
        entityRef: e.id,
        languageId: e.languageId,
      });
    }
  }

  const duplicateKeys = detectDuplicateClaimKeys(claims);
  for (const dup of duplicateKeys) {
    structural.push({
      id: `str-dup-claim-${dup.claimIds.join('-')}`,
      contour: 'STRUCTURAL',
      severity: 'WARNING',
      code: 'STR-DUPLICATE-KEY',
      title: `Дубликат ключа Subject+Predicate+AnchorScope`,
      description: `Утверждения ${dup.claimIds.join(', ')} делят один идентификационный ключ. Рассмотрите объединение в Claim Variant или Dispute Set.`,
      entityRef: dup.claimIds.join(', '),
    });
  }

  // 2. SEMANTIC VALIDATION
  const semantic: ValidationFinding[] = [];

  for (const d of disputes) {
    const validLinked = d.claimIds.filter((cid) => validClaimIds.has(cid));
    if (d.stage !== 'RESOLVED_WITH_PROOF') {
      semantic.push({
        id: `sem-dispute-open-${d.id}`,
        contour: 'SEMANTIC',
        severity: 'OPEN_QUESTION',
        code: 'SEM-DISPUTE-ACTIVE',
        title: `Активный Dispute Set: ${d.title}`,
        description: `Стадия: ${d.stage}. Конфликтующие интерпретации (${validLinked.join(', ')}) не разрешаются автоматически и не равны FALSE.`,
        entityRef: d.id,
        languageId: d.languageId,
      });
    }
    if (d.stage === 'ADR_REFERENCED' && !d.adrRef) {
      semantic.push({
        id: `sem-dispute-adr-${d.id}`,
        contour: 'SEMANTIC',
        severity: 'WARNING',
        code: 'SEM-DISPUTE-NO-ADR',
        title: `Dispute Set на стадии ADR без ссылки`,
        description: `${d.id} требует явной ссылки на ADR и отдельного доказательства разрешения.`,
        entityRef: d.id,
        languageId: d.languageId,
      });
    }
    if (d.stage === 'RESOLVED_WITH_PROOF') {
      const check = canResolveDisputeSet(state, d.id);
      if (!check.allowed) {
        semantic.push({
          id: `sem-dispute-unproven-resolution-${d.id}`,
          contour: 'SEMANTIC',
          severity: 'ERROR',
          code: 'SEM-DISPUTE-RESOLVED-WITHOUT-PROOF',
          title: `Dispute Set закрыт без достаточного доказательства (${d.id})`,
          description: `Нарушение ADR-009 / P1-core: ${check.reasons.join(' ')} Ссылка на ADR не подменяет подтверждённое Evidence.`,
          entityRef: d.id,
          languageId: d.languageId,
        });
      } else {
        semantic.push({
          id: `sem-dispute-unattested-resolution-${d.id}`,
          contour: 'SEMANTIC',
          severity: 'WARNING',
          code: 'SEM-DISPUTE-RESOLUTION-UNATTESTED',
          title: `Основание разрешения спора не формализовано в схеме (${d.id})`,
          description:
            'Все участвующие Claims имеют VERIFIED Evidence (с VERIFIED Source и заполненным scopeCoverage), но это НЕ доказывает, что противоречие между ними действительно разрешено: текущая схема не хранит resolutionKind/resolutionEvidenceIds и не сопоставляет scopeCoverage с Claim.anchorScope.',
          entityRef: d.id,
          languageId: d.languageId,
        });
      }
    }
  }

  const cycles = detectLigCycles(ligNodes, ligEdges);
  for (const cyc of cycles) {
    semantic.push({
      id: `sem-cycle-${cyc.join('-')}`,
      contour: 'SEMANTIC',
      severity: 'WARNING',
      code: 'SEM-LIG-CYCLE',
      title: `Обнаружен цикл в графе LIG`,
      description: `Замкнутая цепочка зависимостей: ${cyc.join(' → ')}. Требуется проверка отсутствия порочного круга.`,
      entityRef: cyc[0],
    });
  }

  const conflicts = findConflictPairs(ligEdges);
  for (const cf of conflicts) {
    semantic.push({
      id: `sem-conflict-${cf.edgeId}`,
      contour: 'SEMANTIC',
      severity: 'WARNING',
      code: 'SEM-LIG-CONFLICT',
      title: `Отношение CONFLICTS_WITH в LIG`,
      description: `Узлы ${cf.from} и ${cf.to} имеют зарегистрированный конфликт. Проверьте их области действия.`,
      entityRef: cf.edgeId,
    });
  }

  // Flag AX-INTEROP as open architectural issue
  const interopAxis = state.axes.find((a) => a.id === 'AX-INTEROP');
  if (interopAxis && interopAxis.status === 'OPEN_ISSUE') {
    semantic.push({
      id: 'sem-interop-open',
      contour: 'SEMANTIC',
      severity: 'OPEN_QUESTION',
      code: 'SEM-AXIS-OPEN',
      title: 'Ось AX-INTEROP сохранена как OPEN_ISSUE',
      description: 'Граница ABI/FFI между платформенным контуром AX-HOST и внешними контрактами пока не утверждена.',
      entityRef: 'AX-INTEROP',
    });
  }

  // 3. EVIDENCE VALIDATION (Strict Round 6.2 Rule 2.1)
  const evidenceFindings: ValidationFinding[] = [];

  for (const c of claims) {
    const hasEvidence = c.evidenceIds.length > 0;
    if (!hasEvidence) {
      if (c.determinacy === 'DETERMINATE') {
        evidenceFindings.push({
          id: `ev-missing-det-${c.id}`,
          contour: 'EVIDENCE',
          severity: 'WARNING',
          code: 'EV-MISSING-FOR-DETERMINATE',
          title: `Недостаточно Evidence для DETERMINATE (${c.id})`,
          description: `Утверждение «${c.subject} / ${c.predicate}» претендует на статус DETERMINATE, но не имеет прикреплённых Evidence.`,
          entityRef: c.id,
          languageId: c.languageId,
        });
      } else if (c.determinacy === 'HYPOTHESIS') {
        evidenceFindings.push({
          id: `ev-info-hyp-${c.id}`,
          contour: 'EVIDENCE',
          severity: 'INFO',
          code: 'EV-HYPOTHESIS-UNSUPPORTED',
          title: `Гипотеза без свидетельств (${c.id}) — не дефект`,
          description: `По правилу PLI 0.6.2 (замечание 2.1), гипотеза может быть корректно оформлена без подтверждающих Evidence.`,
          entityRef: c.id,
          languageId: c.languageId,
          isInformationalOnly: true,
        });
      } else if (c.determinacy === 'UNKNOWN') {
        evidenceFindings.push({
          id: `ev-info-unk-${c.id}`,
          contour: 'EVIDENCE',
          severity: 'INFO',
          code: 'EV-UNKNOWN-ALLOWED',
          title: `Честное незнание UNKNOWN (${c.id}) — не дефект`,
          description: `Незнание не является ошибкой. Отсутствие Evidence для UNKNOWN отражается информационно и не снижает полноту контура.`,
          entityRef: c.id,
          languageId: c.languageId,
          isInformationalOnly: true,
        });
      } else if (c.determinacy === 'INSUFFICIENT_DATA') {
        evidenceFindings.push({
          id: `ev-info-insuff-${c.id}`,
          contour: 'EVIDENCE',
          severity: 'OPEN_QUESTION',
          code: 'EV-INSUFFICIENT-DECLARED',
          title: `Заявлен статус INSUFFICIENT_DATA (${c.id})`,
          description: `Исследователь явно зафиксировал нехватку данных для вывода в области ${c.anchorScope}.`,
          entityRef: c.id,
          languageId: c.languageId,
        });
      }
    }

    if (
      c.contextLevel === 'NORMATIVE' &&
      c.origin === 'RUNTIME_OBSERVATION'
    ) {
      evidenceFindings.push({
        id: `ev-runtime-as-norm-${c.id}`,
        contour: 'EVIDENCE',
        severity: 'ERROR',
        code: 'EV-OBS-PROMOTED-TO-NORM',
        title: `Наблюдение реализации помечено как нормативное (${c.id})`,
        description: `Нарушение ограничения №14: нельзя автоматически превращать наблюдение конкретной реализации в гарантию языка.`,
        entityRef: c.id,
        languageId: c.languageId,
      });
    } else if (
      c.contextLevel === 'NORMATIVE' &&
      c.origin === 'IMPLEMENTATION_DOC'
    ) {
      evidenceFindings.push({
        id: `ev-impldoc-check-scope-${c.id}`,
        contour: 'EVIDENCE',
        severity: 'WARNING',
        code: 'EV-IMPL-DOC-CHECK-SCOPE',
        title: `Проверьте Scope: IMPLEMENTATION_DOC на NORMATIVE (${c.id})`,
        description: `Документация реализации может разъяснять норму языка, но требует явной проверки границ Scope, чтобы не перенести свойство L5 в L1.`,
        entityRef: c.id,
        languageId: c.languageId,
      });
    }

    if (c.dataTag === 'VERIFIED') {
      const check = canVerifyClaim(state, c.id);
      if (!check.allowed) {
        evidenceFindings.push({
          id: `ev-unverified-claim-${c.id}`,
          contour: 'EVIDENCE',
          severity: 'ERROR',
          code: 'EV-UNSUPPORTED-VERIFIED-CLAIM',
          title: `Необоснованный статус VERIFIED у Claim ${c.id}`,
          description: `Нарушение P1-core: ${check.reasons.join(' ')}`,
          entityRef: c.id,
          languageId: c.languageId,
        });
      }
    }
  }

  // P1-core: check language axes for unsupported DETERMINATE and invalid VERIFIED tags
  for (const l of langs) {
    for (const axis of state.axes) {
      const entry = l.axes[axis.id];
      if (!entry) continue;

      if (entry.dataTag === 'VERIFIED') {
        const check = canVerifyAxisEntry(state, l.id, axis.id, entry.state);
        if (!check.allowed) {
          evidenceFindings.push({
            id: `ev-unverified-axis-${l.id}-${axis.id}`,
            contour: 'EVIDENCE',
            severity: 'ERROR',
            code: 'EV-UNSUPPORTED-VERIFIED-AXIS',
            title: `Необоснованный статус VERIFIED у оси ${axis.id} (${l.name})`,
            description: `Нарушение P1-core: ${check.reasons.join(' ')}`,
            entityRef: `${l.id}/${axis.id}`,
            languageId: l.id,
          });
        }
      }

      if (entry.state === 'DETERMINATE') {
        const stats = computeAxisComparisonStats(state, l.id, axis.id);
        const hasClaims = stats.uniqueClaimIds.length > 0;
        const hasEvidence = stats.uniqueEvidenceIds.length > 0;
        if (!hasClaims || !hasEvidence) {
          evidenceFindings.push({
            id: `ev-axis-unsupported-det-${l.id}-${axis.id}`,
            contour: 'EVIDENCE',
            severity: 'WARNING',
            code: 'EV-AXIS-UNSUPPORTED-DETERMINACY',
            title: `Неподтверждённая определённость: ${l.name} / ${axis.id}`,
            description: `Ось отмечена как DETERMINATE, но не имеет ${
              !hasClaims ? 'привязанных одноязыковых Claim' : 'валидных Evidence'
            }. Это создаёт иллюзию полноты профиля.`,
            entityRef: `${l.id}/${axis.id}`,
            languageId: l.id,
          });
        } else {
          const hasVerifiableClaim = stats.uniqueClaimIds.some(
            (cid) => canVerifyClaim(state, cid).allowed
          );
          const hasAnyVerifiedEvRecord = stats.uniqueEvidenceIds.some((eid) =>
            hasVerifiedEvidenceRecordWithScopeCoverage(state, eid)
          );
          if (!hasVerifiableClaim && hasAnyVerifiedEvRecord) {
            evidenceFindings.push({
              id: `ev-axis-claim-blocked-${l.id}-${axis.id}`,
              contour: 'EVIDENCE',
              severity: 'WARNING',
              code: 'EV-AXIS-CLAIM-NOT-VERIFIABLE',
              title: `Ось DETERMINATE не верифицирована: ни один Claim не проходит проверку (${l.name} / ${axis.id})`,
              description:
                'На оси есть Evidence со статусом VERIFIED и заполненным scopeCoverage, но ни одно связанное утверждение не проходит canVerifyClaim() (например, из-за активного Dispute Set, статуса не DETERMINATE или RUNTIME_OBSERVATION на NORMATIVE). Соответствие scopeCoverage значению anchorScope формально не проверяется.',
              entityRef: `${l.id}/${axis.id}`,
              languageId: l.id,
            });
          } else if (!hasVerifiableClaim) {
            evidenceFindings.push({
              id: `ev-axis-demo-only-${l.id}-${axis.id}`,
              contour: 'EVIDENCE',
              severity: 'INFO',
              code: 'EV-AXIS-DEMO-OR-DRAFT-ONLY',
              title: `Ось DETERMINATE опирается только на DEMO/DRAFT (${l.name} / ${axis.id})`,
              description: `Свидетельства привязаны (${stats.uniqueEvidenceIds.length} шт.), но ни одно из них ещё не имеет статуса VERIFIED с подтверждённым источником и заполненным scopeCoverage (соответствие anchorScope формально не проверяется).`,
              entityRef: `${l.id}/${axis.id}`,
              languageId: l.id,
              isInformationalOnly: true,
            });
          }
        }
      }
    }
  }

  // 4. CONFORMANCE VALIDATION (DRIFT is a diagnostic flag, NOT a global LKU status)
  const conformance: ValidationFinding[] = [];

  for (const c of claims) {
    if (c.driftFlag?.hasDrift) {
      conformance.push({
        id: `conf-drift-${c.id}`,
        contour: 'CONFORMANCE',
        severity: 'WARNING',
        code: 'CONF-DRIFT',
        title: `Диагностический DRIFT: спецификация и реализация (${c.id})`,
        description: `Норматив: «${c.driftFlag.normativeStatement}» ≠ Реализация: «${c.driftFlag.implementationStatement}». Флаг DRIFT относится только к данному соответствию, а не ко всему LKU.`,
        entityRef: c.id,
        languageId: c.languageId,
      });
    }
  }

  for (const l of langs) {
    if (l.implementations.length === 0) {
      conformance.push({
        id: `conf-noimpl-${l.id}`,
        contour: 'CONFORMANCE',
        severity: 'INFO',
        code: 'CONF-NO-IMPL-CONTEXT',
        title: `Не указан контекст реализации L5 (${l.name})`,
        description: `Для проверки соответствия спецификации и реализации добавьте хотя бы одну реализацию в слой L5.`,
        entityRef: l.id,
        languageId: l.id,
        isInformationalOnly: true,
      });
    }
  }

  return {
    STRUCTURAL: summarizeContour('STRUCTURAL', 'Структурная проверка', structural),
    SEMANTIC: summarizeContour('SEMANTIC', 'Семантическая проверка', semantic),
    EVIDENCE: summarizeContour('EVIDENCE', 'Проверка доказательств', evidenceFindings),
    CONFORMANCE: summarizeContour('CONFORMANCE', 'Проверка соответствия', conformance),
  };
}

export interface WorkspaceMetrics {
  languagesCount: number;
  axesCount: number;
  activeAxesCount: number;
  openAxesCount: number;
  projectionsCount: number;
  parametersCount: number;
  mechanismsCount: number;
  claimsCount: number;
  determinateClaimsCount: number;
  unknownOrInsuffClaimsCount: number;
  hypothesisClaimsCount: number;
  disputedClaimsCount: number;
  evidenceCount: number;
  sourcesCount: number;
  activeDisputeSetsCount: number;
  openQuestionsCount: number;
  adrsCount: number;
  totalAxisSlots: number;
  filledAxisSlots: number;
  unknownAxisSlots: number;
  demoRecordsCount: number;
}

export function computeWorkspaceMetrics(state: PliWorkspaceState): WorkspaceMetrics {
  let totalAxisSlots = 0;
  let filledAxisSlots = 0;
  let unknownAxisSlots = 0;

  for (const lang of state.languages) {
    for (const axis of state.axes) {
      totalAxisSlots += 1;
      const entry = lang.axes[axis.id];
      if (!entry || entry.state === 'UNKNOWN' || entry.state === 'INSUFFICIENT_DATA') {
        unknownAxisSlots += 1;
      } else {
        filledAxisSlots += 1;
      }
    }
  }

  const demoRecordsCount =
    state.mechanisms.filter((m) => m.dataTag === 'DEMO').length +
    state.claims.filter((c) => c.dataTag === 'DEMO').length +
    state.evidence.filter((e) => e.dataTag === 'DEMO').length +
    state.sources.filter((s) => s.dataTag === 'DEMO').length;

  return {
    languagesCount: state.languages.length,
    axesCount: state.axes.length,
    activeAxesCount: state.axes.filter((a) => a.status === 'ACTIVE').length,
    openAxesCount: state.axes.filter((a) => a.status === 'OPEN_ISSUE').length,
    projectionsCount: state.projections.length,
    parametersCount: state.parameters.length,
    mechanismsCount: state.mechanisms.length,
    claimsCount: state.claims.length,
    determinateClaimsCount: state.claims.filter((c) => c.determinacy === 'DETERMINATE').length,
    unknownOrInsuffClaimsCount: state.claims.filter(
      (c) => c.determinacy === 'UNKNOWN' || c.determinacy === 'INSUFFICIENT_DATA'
    ).length,
    hypothesisClaimsCount: state.claims.filter((c) => c.determinacy === 'HYPOTHESIS').length,
    disputedClaimsCount: state.claims.filter((c) => c.determinacy === 'DISPUTED').length,
    evidenceCount: state.evidence.length,
    sourcesCount: state.sources.length,
    activeDisputeSetsCount: state.disputeSets.filter((d) => d.stage !== 'RESOLVED_WITH_PROOF').length,
    openQuestionsCount: state.openQuestions.filter((q) => q.status === 'OPEN' || q.status === 'IN_REVIEW').length,
    adrsCount: state.adrs.length,
    totalAxisSlots,
    filledAxisSlots,
    unknownAxisSlots,
    demoRecordsCount,
  };
}

export function getLanguageCompleteness(
  language: PliWorkspaceState['languages'][number],
  axes: PliWorkspaceState['axes']
): { filled: number; total: number; unknown: number; ratio: number } {
  const total = axes.length;
  let filled = 0;
  let unknown = 0;
  for (const a of axes) {
    const entry = language.axes[a.id];
    if (!entry || entry.state === 'UNKNOWN' || entry.state === 'INSUFFICIENT_DATA') {
      unknown += 1;
    } else {
      filled += 1;
    }
  }
  return {
    filled,
    total,
    unknown,
    ratio: total > 0 ? Math.round((filled / total) * 100) : 0,
  };
}

export type SourceLayerPrefix =
  | 'CORE'
  | 'STDLIB_SPEC'
  | 'STDLIB_API_DOC'
  | 'RUNTIME'
  | 'UNCLASSIFIED';

export function classifySourceScopePrefix(scopeBoundary: string): SourceLayerPrefix {
  const s = scopeBoundary.trimStart();
  if (s.startsWith('[CORE]')) return 'CORE';
  if (s.startsWith('[STDLIB_SPEC]')) return 'STDLIB_SPEC';
  if (s.startsWith('[STDLIB_API_DOC]')) return 'STDLIB_API_DOC';
  if (s.startsWith('[RUNTIME]')) return 'RUNTIME';
  return 'UNCLASSIFIED';
}

export interface AxisComparisonStats {
  mechanismIds: string[];
  uniqueClaimIds: string[];
  uniqueEvidenceIds: string[];
  uniqueSourceIds: string[];
  sourcesByKind: Partial<Record<SourceRecord['kind'], number>>;
  sourcesByScopeLayer: Partial<Record<SourceLayerPrefix, number>>;
  totalLanguageClaims: number;
  totalLanguageEvidence: number;
}

/**
 * Pure deduplicated aggregation for CompareModule without modifying types.ts:
 * Claims and Evidence are scoped to an axis ONLY via MechanismRecord.axisIds -> linkedClaimIds.
 * Duplicate claimIds/evidenceIds/sourceIds shared across mechanisms on the same axis are counted once.
 * Sources are broken down by kind and temporary scope prefix — count alone never implies normativity.
 */
export function computeAxisComparisonStats(
  state: PliWorkspaceState,
  languageId: string,
  axisId: AxisId
): AxisComparisonStats {
  const axisMechs = state.mechanisms.filter(
    (m) => m.languageId === languageId && m.axisIds.includes(axisId)
  );
  const langClaimIds = new Set(
    state.claims.filter((c) => c.languageId === languageId).map((c) => c.id)
  );
  const sourceMap = new Map(state.sources.map((s) => [s.id, s]));

  const claimIdSet = new Set<string>();
  const sourceIdSet = new Set<string>();
  for (const m of axisMechs) {
    for (const cid of m.linkedClaimIds) {
      if (langClaimIds.has(cid)) claimIdSet.add(cid);
    }
    for (const sid of m.linkedSourceIds) {
      if (sourceMap.has(sid)) sourceIdSet.add(sid);
    }
  }

  const evidenceIdSet = new Set<string>();
  for (const ev of state.evidence) {
    if (claimIdSet.has(ev.claimId)) {
      evidenceIdSet.add(ev.id);
      if (sourceMap.has(ev.sourceId)) sourceIdSet.add(ev.sourceId);
    }
  }

  const sourcesByKind: Partial<Record<SourceRecord['kind'], number>> = {};
  const sourcesByScopeLayer: Partial<Record<SourceLayerPrefix, number>> = {};
  for (const sid of sourceIdSet) {
    const src = sourceMap.get(sid);
    if (!src) continue;
    sourcesByKind[src.kind] = (sourcesByKind[src.kind] ?? 0) + 1;
    const layer = classifySourceScopePrefix(src.scopeBoundary);
    sourcesByScopeLayer[layer] = (sourcesByScopeLayer[layer] ?? 0) + 1;
  }

  const totalLanguageEvidence = state.evidence.filter((ev) =>
    langClaimIds.has(ev.claimId)
  ).length;

  return {
    mechanismIds: axisMechs.map((m) => m.id),
    uniqueClaimIds: Array.from(claimIdSet),
    uniqueEvidenceIds: Array.from(evidenceIdSet),
    uniqueSourceIds: Array.from(sourceIdSet),
    sourcesByKind,
    sourcesByScopeLayer,
    totalLanguageClaims: langClaimIds.size,
    totalLanguageEvidence,
  };
}

export interface GuardResult {
  allowed: boolean;
  reasons: string[];
  /**
   * Honest model-limit caveats when a guard allows an action under the current schema
   * without formally proving stronger properties (e.g., scope alignment or conflict resolution).
   */
  caveats?: string[];
}

/**
 * Checks presence of a VERIFIED Evidence record linked to a VERIFIED Source with
 * non-empty trimmed scopeCoverage.
 * NOTE (P1-core-review-fix): Does NOT formally prove that scopeCoverage matches Claim.anchorScope
 * because the current schema has no structured scope-alignment model (deferred to P1-strict).
 */
function hasVerifiedEvidenceRecordWithScopeCoverage(
  state: PliWorkspaceState,
  evidenceId: string,
  expectedClaimId?: string
): boolean {
  const ev = state.evidence.find((x) => x.id === evidenceId);
  if (!ev) return false;
  if (expectedClaimId && ev.claimId !== expectedClaimId) return false;
  if (ev.dataTag !== 'VERIFIED') return false;
  if (!ev.scopeCoverage.some((s) => s.trim().length > 0)) return false;
  const src = state.sources.find((s) => s.id === ev.sourceId);
  if (!src || src.dataTag !== 'VERIFIED') return false;
  return true;
}

/**
 * P1-core domain guard (fail-closed, no types.ts changes):
 * A Claim may be marked VERIFIED only if it is DETERMINATE, has no active DisputeSet,
 * does not promote RUNTIME_OBSERVATION to NORMATIVE, and links to at least one
 * existing VERIFIED Evidence backed by a VERIFIED Source with non-empty scopeCoverage
 * (presence of scopeCoverage only — formal match with anchorScope is not checked in P1-core).
 */
export function canVerifyClaim(state: PliWorkspaceState, claimId: string): GuardResult {
  const claim = state.claims.find((c) => c.id === claimId);
  if (!claim) {
    return { allowed: false, reasons: [`Утверждение ${claimId} не найдено.`] };
  }
  const reasons: string[] = [];

  if (claim.determinacy !== 'DETERMINATE') {
    reasons.push(`Claim имеет статус ${claim.determinacy}, а не DETERMINATE.`);
  }
  if (claim.contextLevel === 'NORMATIVE' && claim.origin === 'RUNTIME_OBSERVATION') {
    reasons.push('Наблюдение реализации (RUNTIME_OBSERVATION) нельзя верифицировать как NORMATIVE.');
  }
  const activeDispute = state.disputeSets.find(
    (d) =>
      d.stage !== 'RESOLVED_WITH_PROOF' &&
      (d.claimIds.includes(claim.id) || claim.disputeSetId === d.id)
  );
  if (activeDispute) {
    reasons.push(`Claim участвует в незакрытом Dispute Set ${activeDispute.id}.`);
  }

  const usableVerifiedEv = claim.evidenceIds.filter((eid) =>
    hasVerifiedEvidenceRecordWithScopeCoverage(state, eid, claim.id)
  );
  if (claim.evidenceIds.length === 0) {
    reasons.push('К утверждению не прикреплено ни одного Evidence.');
  } else if (usableVerifiedEv.length === 0) {
    reasons.push(
      'Нет ни одного Evidence со статусом VERIFIED, заполненным scopeCoverage и источником VERIFIED (DRAFT/DEMO не допускаются; соответствие scopeCoverage значению anchorScope текущей схемой не проверяется).'
    );
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    ...(reasons.length === 0
      ? {
          caveats: [
            'Проверено наличие непустого scopeCoverage у VERIFIED Evidence; формальное соответствие значению Claim.anchorScope текущей схемой не доказывается.',
          ],
        }
      : {}),
  };
}

/**
 * P1-core domain guard for LanguageProfile axis coordinates:
 * Enforces cross-language isolation (same rule as P0-FIX-001).
 */
export function canVerifyAxisEntry(
  state: PliWorkspaceState,
  languageId: string,
  axisId: AxisId,
  nextState?: DeterminacyState
): GuardResult {
  const lang = state.languages.find((l) => l.id === languageId);
  if (!lang) {
    return { allowed: false, reasons: [`Языковой профиль ${languageId} не найден.`] };
  }
  const entry = lang.axes[axisId];
  if (!entry) {
    return { allowed: false, reasons: [`Ось ${axisId} отсутствует в профиле ${lang.name}.`] };
  }
  const effectiveState = nextState ?? entry.state;
  const reasons: string[] = [];

  if (effectiveState !== 'DETERMINATE') {
    reasons.push(`Ось имеет состояние ${effectiveState}; статус VERIFIED допустим только для DETERMINATE.`);
  }

  const stats = computeAxisComparisonStats(state, languageId, axisId);
  if (stats.uniqueClaimIds.length === 0) {
    reasons.push(`К оси ${axisId} не привязаны одноязыковые утверждения (через механизмы ${lang.name}).`);
  } else {
    const hasVerifiedClaim = stats.uniqueClaimIds.some((cid) => canVerifyClaim(state, cid).allowed);
    if (!hasVerifiedClaim) {
      reasons.push(
        `Ни одно из связанных с осью ${axisId} утверждений ${lang.name} не проходит проверку canVerifyClaim() (требуется DETERMINATE Claim без активного Dispute Set, с VERIFIED Evidence от VERIFIED Source и заполненным scopeCoverage).`
      );
    }
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    ...(reasons.length === 0
      ? {
          caveats: [
            'Проверено наличие заполненного scopeCoverage у VERIFIED Evidence; формальное соответствие Claim.anchorScope текущей схемой не доказывается.',
          ],
        }
      : {}),
  };
}

/**
 * P1-core domain guard for closing a DisputeSet (RESOLVED_WITH_PROOF).
 * Strictly rejects DEMO/DRAFT Evidence and formal ADR links without proof.
 * Never mutates Claim.determinacy or ClaimVariant.determinacy.
 *
 * NOTE (P1-core-review-fix): Passing this guard proves ONLY that every linked Claim has
 * at least one VERIFIED Evidence record with a VERIFIED Source and non-empty scopeCoverage.
 * It does NOT prove that the logical contradiction between conflicting Claims is resolved
 * (fields resolutionKind / resolutionEvidenceIds belong to deferred P1-strict).
 */
export function canResolveDisputeSet(
  state: PliWorkspaceState,
  disputeId: string
): GuardResult {
  const dispute = state.disputeSets.find((d) => d.id === disputeId);
  if (!dispute) {
    return { allowed: false, reasons: [`Dispute Set ${disputeId} не найден.`] };
  }
  const reasons: string[] = [];

  if (dispute.claimIds.length === 0) {
    reasons.push('В Dispute Set не указано ни одного Claim.');
  }

  const validClaims = dispute.claimIds
    .map((cid) => state.claims.find((c) => c.id === cid))
    .filter((c): c is ClaimRecord => Boolean(c));

  if (validClaims.length !== dispute.claimIds.length) {
    reasons.push('В Dispute Set присутствуют битые ссылки на несуществующие Claim.');
  }

  if (dispute.adrRef && !state.adrs.some((a) => a.id === dispute.adrRef)) {
    reasons.push(`Ссылка adrRef (${dispute.adrRef}) указывает на несуществующий ADR.`);
  }

  const unprovenClaimIds: string[] = [];
  for (const claim of validClaims) {
    const hasVerifiedProof = claim.evidenceIds.some((eid) =>
      hasVerifiedEvidenceRecordWithScopeCoverage(state, eid, claim.id)
    );
    if (!hasVerifiedProof) {
      unprovenClaimIds.push(claim.id);
    }
  }
  if (validClaims.length > 0 && unprovenClaimIds.length > 0) {
    reasons.push(
      `У спорящих утверждений (${unprovenClaimIds.join(', ')}) нет Evidence со статусом VERIFIED, заполненным scopeCoverage и источником VERIFIED (DEMO/DRAFT и ссылка на ADR не закрывают спор).`
    );
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    ...(reasons.length === 0
      ? {
          caveats: [
            'Проверено только наличие VERIFIED Evidence (с VERIFIED Source и заполненным scopeCoverage) у каждого Claim спора. Это НЕ подтверждает, что противоречие между утверждениями действительно разрешено (в схеме нет полей resolutionKind / resolutionEvidenceIds).',
            'Наличие заполненного scopeCoverage не доказывает его формальное соответствие значению Claim.anchorScope.',
          ],
        }
      : {}),
  };
}

export interface AxisSupportStatus {
  axisId: AxisId;
  state: DeterminacyState;
  dataTag: PliWorkspaceState['languages'][number]['axes'][AxisId]['dataTag'];
  claimCount: number;
  verifiedClaimCount: number;
  evidenceCount: number;
  verifiedEvidenceCount: number;
  supportLevel:
    | 'VERIFIED'
    | 'CLAIM_NOT_VERIFIABLE'
    | 'DEMO_OR_DRAFT'
    | 'UNSUPPORTED'
    | 'NOT_DETERMINATE';
}

export interface ProfileThreeDimensions {
  totalAxes: number;
  // 1. Determination (L1)
  determinedCount: number;
  hypothesisOrAmbiguousCount: number;
  disputedCount: number;
  unknownOrInsuffCount: number;
  // 2. Coverage (L4 via same-language Mechanisms -> Claims -> Evidence)
  axesWithClaimsCount: number;
  determinateWithClaimsCount: number;
  determinateWithoutClaimsCount: number;
  determinateWithEvidenceCount: number;
  determinateWithoutEvidenceCount: number;
  // 3. Verification (strict: at least one same-language Claim passes canVerifyClaim())
  determinateWithVerifiedEvidenceCount: number;
  verifiedAxesCount: number;
  blockedByClaimDeterminateCount: number;
  demoOrDraftDeterminateCount: number;
  axes: AxisSupportStatus[];
}

/**
 * P1-core-review-fix three-dimension profile integrity breakdown:
 * Separates Determination (L1), Coverage (L4), and Verification.
 * An axis reaches supportLevel = 'VERIFIED' ONLY if at least one linked same-language Claim
 * passes canVerifyClaim() (not merely on presence of a VERIFIED Evidence record).
 */
export function computeProfileThreeDimensions(
  state: PliWorkspaceState,
  languageId: string
): ProfileThreeDimensions {
  const lang = state.languages.find((l) => l.id === languageId);
  const axes: AxisSupportStatus[] = [];

  let determinedCount = 0;
  let hypothesisOrAmbiguousCount = 0;
  let disputedCount = 0;
  let unknownOrInsuffCount = 0;
  let axesWithClaimsCount = 0;
  let determinateWithClaimsCount = 0;
  let determinateWithoutClaimsCount = 0;
  let determinateWithEvidenceCount = 0;
  let determinateWithoutEvidenceCount = 0;
  let determinateWithVerifiedEvidenceCount = 0;
  let verifiedAxesCount = 0;
  let blockedByClaimDeterminateCount = 0;
  let demoOrDraftDeterminateCount = 0;

  if (lang) {
    for (const axis of state.axes) {
      const entry = lang.axes[axis.id];
      const st: DeterminacyState = entry?.state ?? 'UNKNOWN';
      const tag = entry?.dataTag ?? 'DRAFT';
      const stats = computeAxisComparisonStats(state, languageId, axis.id);
      const claimCount = stats.uniqueClaimIds.length;
      const verifiedClaimCount = stats.uniqueClaimIds.filter(
        (cid) => canVerifyClaim(state, cid).allowed
      ).length;
      const evidenceCount = stats.uniqueEvidenceIds.length;
      const verifiedEvidenceCount = stats.uniqueEvidenceIds.filter((eid) =>
        hasVerifiedEvidenceRecordWithScopeCoverage(state, eid)
      ).length;

      if (claimCount > 0) axesWithClaimsCount += 1;
      if (tag === 'VERIFIED') verifiedAxesCount += 1;

      let supportLevel: AxisSupportStatus['supportLevel'] = 'NOT_DETERMINATE';

      if (st === 'DETERMINATE') {
        determinedCount += 1;
        if (claimCount > 0) determinateWithClaimsCount += 1;
        else determinateWithoutClaimsCount += 1;

        if (evidenceCount > 0) determinateWithEvidenceCount += 1;
        else determinateWithoutEvidenceCount += 1;

        if (verifiedClaimCount > 0) {
          determinateWithVerifiedEvidenceCount += 1;
          supportLevel = 'VERIFIED';
        } else if (claimCount > 0 && verifiedEvidenceCount > 0) {
          blockedByClaimDeterminateCount += 1;
          supportLevel = 'CLAIM_NOT_VERIFIABLE';
        } else if (claimCount > 0 && evidenceCount > 0) {
          demoOrDraftDeterminateCount += 1;
          supportLevel = 'DEMO_OR_DRAFT';
        } else {
          supportLevel = 'UNSUPPORTED';
        }
      } else if (st === 'DISPUTED') {
        disputedCount += 1;
      } else if (st === 'HYPOTHESIS' || st === 'AMBIGUOUS') {
        hypothesisOrAmbiguousCount += 1;
      } else {
        unknownOrInsuffCount += 1;
      }

      axes.push({
        axisId: axis.id,
        state: st,
        dataTag: tag,
        claimCount,
        verifiedClaimCount,
        evidenceCount,
        verifiedEvidenceCount,
        supportLevel,
      });
    }
  }

  return {
    totalAxes: state.axes.length,
    determinedCount,
    hypothesisOrAmbiguousCount,
    disputedCount,
    unknownOrInsuffCount,
    axesWithClaimsCount,
    determinateWithClaimsCount,
    determinateWithoutClaimsCount,
    determinateWithEvidenceCount,
    determinateWithoutEvidenceCount,
    determinateWithVerifiedEvidenceCount,
    verifiedAxesCount,
    blockedByClaimDeterminateCount,
    demoOrDraftDeterminateCount,
    axes,
  };
}

export function validateImportBundle(raw: string): {
  ok: boolean;
  error?: string;
  state?: PliWorkspaceState;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<PliWorkspaceState>;
    const requiredArrays: Array<keyof PliWorkspaceState> = [
      'axes',
      'parameters',
      'projections',
      'languages',
      'mechanisms',
      'sources',
      'evidence',
      'claims',
      'disputeSets',
      'ligNodes',
      'ligEdges',
      'adrs',
      'openQuestions',
      'foundationDocs',
      'auditItems',
      'scenarios',
      'epistemicChecks',
    ];
    for (const key of requiredArrays) {
      if (!Array.isArray(parsed[key])) {
        return { ok: false, error: `Отсутствует или некорректный массив "${key}".` };
      }
    }
    if (typeof parsed.foundationVersion !== 'string' || !parsed.foundationVersion.trim()) {
      return { ok: false, error: 'Не указан корректный foundationVersion.' };
    }
    if (typeof parsed.schemaVersion !== 'string' || !parsed.schemaVersion.trim()) {
      return { ok: false, error: 'Не указан корректный schemaVersion.' };
    }
    return { ok: true, state: parsed as PliWorkspaceState };
  } catch (err) {
    return {
      ok: false,
      error: `Ошибка разбора JSON: ${err instanceof Error ? err.message : 'неизвестный синтаксис'}`,
    };
  }
}

export function exportSummaryToYaml(state: PliWorkspaceState): string {
  const lines: string[] = [
    `# PLI Portable Repository Snapshot (preview schema)`,
    `schemaVersion: "${state.schemaVersion}"`,
    `foundationVersion: "${state.foundationVersion}"`,
    `exportedAt: "${new Date().toISOString()}"`,
    `note: "Предварительный формат для концептуальной проверки и синхронизации с GitHub"`,
    ``,
    `uplcm_axes:`,
  ];
  for (const a of state.axes) {
    lines.push(`  - id: ${a.id}`);
    lines.push(`    status: ${a.status}`);
    lines.push(`    title: "${a.titleRu}"`);
  }
  lines.push(``, `uplcm_projections:`);
  for (const p of state.projections) {
    lines.push(`  - id: ${p.id}`);
    lines.push(`    source_axes: [${p.sourceAxes.join(', ')}]`);
  }
  lines.push(``, `languages:`);
  for (const l of state.languages) {
    const comp = getLanguageCompleteness(l, state.axes);
    lines.push(`  - id: ${l.id}`);
    lines.push(`    name: "${l.name}"`);
    lines.push(`    edition: "${l.edition}"`);
    lines.push(`    dataTag: ${l.dataTag}`);
    lines.push(`    axesFilled: "${comp.filled}/${comp.total}"`);
  }
  lines.push(``, `mechanisms_count: ${state.mechanisms.length}`);
  lines.push(`claims_count: ${state.claims.length}`);
  lines.push(`evidence_count: ${state.evidence.length}`);
  lines.push(`dispute_sets_count: ${state.disputeSets.length}`);
  lines.push(`adrs_count: ${state.adrs.length}`);
  return lines.join('\n');
}
