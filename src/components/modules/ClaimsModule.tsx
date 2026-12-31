import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getClaimIdentityKey } from '../../core/engine';
import type { GuardResult } from '../../core/engine';
import type {
  ClaimOrigin,
  ClaimRecord,
  ClaimVariant,
  DeterminacyState,
  DisputeSetRecord,
  DisputeStage,
  EvidenceRecord,
  JustificationMethod,
  PliWorkspaceState,
  SourceRecord,
} from '../../core/types';
import { DataTagLabel, DeterminacyLabel, PageHeader } from '../shared/StateLabels';

interface ClaimsModuleProps {
  state: PliWorkspaceState;
  initialClaimId?: string;
  initialLanguageId?: string;
  onAddClaim: (claim: ClaimRecord) => void;
  onAddVariant: (claimId: string, variant: ClaimVariant) => void;
  onCreateDisputeSet: (dispute: DisputeSetRecord) => void;
  onAddSource: (src: SourceRecord) => void;
  onAddEvidence: (ev: EvidenceRecord) => void;
  onUpdateDisputeStage: (disputeId: string, stage: DisputeStage) => GuardResult;
}

const DISPUTE_STAGES: DisputeStage[] = [
  'OPENED',
  'EVIDENCE_COLLECTING',
  'SCOPE_ANALYSIS',
  'INTERPRETATION_REVIEW',
  'PROOF_PENDING',
  'ADR_REFERENCED',
  'RESOLVED_WITH_PROOF',
];

export function ClaimsModule({
  state,
  initialClaimId,
  initialLanguageId,
  onAddClaim,
  onAddVariant,
  onCreateDisputeSet,
  onAddSource,
  onAddEvidence,
  onUpdateDisputeStage,
}: ClaimsModuleProps) {
  const [tab, setTab] = useState<'claims' | 'disputes' | 'sources'>('claims');
  const [langFilter, setLangFilter] = useState(initialLanguageId || 'ALL');
  const [selectedClaimId, setSelectedClaimId] = useState(
    initialClaimId || state.claims[0]?.id || ''
  );
  const [evTagFilter, setEvTagFilter] = useState<'ALL' | EvidenceRecord['dataTag']>('ALL');

  useEffect(() => {
    setLangFilter(initialLanguageId || 'ALL');
  }, [initialLanguageId]);

  useEffect(() => {
    if (initialClaimId) {
      setTab('claims');
      setSelectedClaimId(initialClaimId);
    }
  }, [initialClaimId]);

  // Add Claim form
  const [showAddClaim, setShowAddClaim] = useState(false);
  const [cLang, setCLang] = useState(state.languages[0]?.id ?? 'lang-rust');
  const [cSubject, setCSubject] = useState('');
  const [cPredicate, setCPredicate] = useState('');
  const [cScope, setCScope] = useState('');
  const [cStatement, setCStatement] = useState('');
  const [cOrigin, setCOrigin] = useState<ClaimOrigin>('SPECIFICATION_STATEMENT');
  const [cJust, setCJust] = useState<JustificationMethod>('NORMATIVE_CITATION');
  const [cDet, setCDet] = useState<DeterminacyState>('UNKNOWN');
  const [cContext, setCContext] = useState<'NORMATIVE' | 'IMPLEMENTATION'>('NORMATIVE');
  const [cError, setCError] = useState('');

  // Add Claim Variant form
  const [showAddVar, setShowAddVar] = useState(false);
  const [varLabel, setVarLabel] = useState('');
  const [varStatement, setVarStatement] = useState('');
  const [varDet, setVarDet] = useState<DeterminacyState>('HYPOTHESIS');

  // Add Dispute Set form
  const [showAddDispute, setShowAddDispute] = useState(false);
  const [dTitle, setDTitle] = useState('');
  const [dClaimId, setDClaimId] = useState(state.claims[0]?.id ?? '');
  const [dSummary, setDSummary] = useState('');
  const [dBlocking, setDBlocking] = useState('');
  const [disputeGuardErrors, setDisputeGuardErrors] = useState<Record<string, string[]>>({});

  // Add Evidence form
  const [showAddEv, setShowAddEv] = useState(false);
  const [evSourceId, setEvSourceId] = useState(state.sources[0]?.id ?? '');
  const [evKind, setEvKind] = useState<EvidenceRecord['kind']>('NORMATIVE_CLAUSE');
  const [evSummary, setEvSummary] = useState('');
  const [evScopes, setEvScopes] = useState('');

  // Add Source form
  const [sTitle, setSTitle] = useState('');
  const [sRef, setSRef] = useState('');
  const [sEdition, setSEdition] = useState('');
  const [sLayerPrefix, setSLayerPrefix] = useState<'' | '[CORE]' | '[STDLIB_SPEC]' | '[STDLIB_API_DOC]' | '[RUNTIME]'>('');
  const [sScope, setSScope] = useState('');
  const [sKind, setSKind] = useState<SourceRecord['kind']>('LANGUAGE_SPEC');
  const [sError, setSError] = useState('');

  function handleAddVariantSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClaim || !varLabel.trim() || !varStatement.trim()) return;
    onAddVariant(selectedClaim.id, {
      id: `VAR-${selectedClaim.id}-${selectedClaim.variants.length + 1}`,
      label: varLabel.trim(),
      statement: varStatement.trim(),
      origin: 'ANALYTICAL_DERIVATION',
      justification: 'STRUCTURAL_MAPPING',
      determinacy: varDet,
      interpretationNote: 'Зарегистрировано как альтернативный вариант в рамках Claim.',
      sourceIds: [],
    });
    setVarLabel('');
    setVarStatement('');
    setShowAddVar(false);
  }

  function handleCreateDisputeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dTitle.trim() || !dClaimId || !dSummary.trim()) return;
    const claim = state.claims.find((c) => c.id === dClaimId);
    onCreateDisputeSet({
      id: `DSP-${String(state.disputeSets.length + 1).padStart(2, '0')}`,
      title: dTitle.trim(),
      languageId: claim?.languageId ?? state.languages[0]?.id ?? 'lang-python',
      claimIds: [dClaimId],
      stage: 'OPENED',
      summary: dSummary.trim(),
      blockingReason: dBlocking.trim() || 'Требуется сбор Evidence и анализ Scope.',
      dataTag: 'DRAFT',
    });
    setDTitle('');
    setDSummary('');
    setDBlocking('');
    setShowAddDispute(false);
  }

  const filteredClaims = state.claims.filter(
    (c) => langFilter === 'ALL' || c.languageId === langFilter
  );
  const selectedClaim =
    filteredClaims.find((c) => c.id === selectedClaimId) ?? filteredClaims[0] ?? null;

  function handleAddClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!cSubject.trim() || !cPredicate.trim() || !cScope.trim() || !cStatement.trim()) {
      setCError('Обязательны Subject, Predicate, AnchorScope и формулировка утверждения.');
      return;
    }
    const langName = state.languages.find((l) => l.id === cLang)?.name ?? 'LNG';
    const shortLang = langName.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'LNG';
    const newId = `CLM-${shortLang}-${String(state.claims.length + 1).padStart(2, '0')}`;
    onAddClaim({
      id: newId,
      languageId: cLang,
      subject: cSubject.trim(),
      predicate: cPredicate.trim(),
      anchorScope: cScope.trim(),
      statement: cStatement.trim(),
      origin: cOrigin,
      justification: cJust,
      determinacy: cDet,
      contextLevel: cContext,
      sourceIds: [],
      evidenceIds: [],
      variants: [],
      revisions: [
        {
          version: 1,
          timestamp: new Date().toISOString().slice(0, 10),
          author: 'Researcher',
          note: 'Первичная регистрация Claim.',
        },
      ],
      dataTag: 'DRAFT',
    });
    setSelectedClaimId(newId);
    setCSubject('');
    setCPredicate('');
    setCScope('');
    setCStatement('');
    setCError('');
    setShowAddClaim(false);
  }

  function handleAddEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClaim || !evSourceId || !evSummary.trim()) return;
    onAddEvidence({
      id: `EV-${String(state.evidence.length + 1).padStart(2, '0')}`,
      claimId: selectedClaim.id,
      sourceId: evSourceId,
      kind: evKind,
      summary: evSummary.trim(),
      scopeCoverage: evScopes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      observedAt: new Date().toISOString().slice(0, 10),
      dataTag: 'DRAFT',
    });
    setEvSummary('');
    setEvScopes('');
    setShowAddEv(false);
  }

  function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!sTitle.trim() || !sRef.trim() || !sEdition.trim()) {
      setSError('Обязательны название источника, ссылка/раздел и точная редакция (edition).');
      return;
    }
    const rawScope = sScope.trim() || 'Границы применимости к уточнению';
    const scopeBoundary = sLayerPrefix && !rawScope.startsWith('[')
      ? `${sLayerPrefix} ${rawScope}`
      : rawScope;
    onAddSource({
      id: `SRC-${String(state.sources.length + 1).padStart(2, '0')}`,
      title: sTitle.trim(),
      kind: sKind,
      reference: sRef.trim(),
      scopeBoundary,
      edition: sEdition.trim(),
      dataTag: 'DRAFT',
    });
    setSTitle('');
    setSRef('');
    setSEdition('');
    setSLayerPrefix('');
    setSScope('');
    setSError('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль F · Слой L4 · Идентификация Subject + Predicate + AnchorScope"
        title="Claim & Evidence Workspace"
        description="Разделение утверждения (Claim), альтернативных вариантов (Variant), источников (Source), свидетельств (Evidence), интерпретации и споров (Dispute Set, 7 стадий). Отсутствие Evidence у UNKNOWN и HYPOTHESIS не является ошибкой."
        actions={
          <button
            type="button"
            onClick={() => {
              setTab('claims');
              setShowAddClaim((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Зарегистрировать Claim
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1" role="tablist">
          {[
            { id: 'claims', label: `Claims (${state.claims.length})` },
            { id: 'disputes', label: `Dispute Sets (${state.disputeSets.length})` },
            { id: 'sources', label: `Источники и Evidence (${state.sources.length}/${state.evidence.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'claims' && (
          <select
            aria-label="Фильтр Claim по языку"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Все языки</option>
            {state.languages.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        )}
      </div>

      {showAddClaim && (
        <form onSubmit={handleAddClaim} className="space-y-4 border border-slate-300 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Новое утверждение (Claim)</h2>
            <button type="button" onClick={() => setShowAddClaim(false)} className="text-xs text-slate-500 hover:text-slate-900">Отмена</button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div>
              <label htmlFor="c-lang" className="block text-xs font-medium text-slate-700">Язык</label>
              <select id="c-lang" value={cLang} onChange={(e) => setCLang(e.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 text-xs">
                {state.languages.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="c-subj" className="block text-xs font-medium text-slate-700">Subject *</label>
              <input id="c-subj" type="text" value={cSubject} onChange={(e) => setCSubject(e.target.value)} placeholder="Напр. Safe Rust Slice" className="mt-1 w-full rounded border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="c-pred" className="block text-xs font-medium text-slate-700">Predicate *</label>
              <input id="c-pred" type="text" value={cPredicate} onChange={(e) => setCPredicate(e.target.value)} placeholder="bounds_checked_index" className="mt-1 w-full rounded border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="c-scope" className="block text-xs font-medium text-slate-700">AnchorScope *</label>
              <input id="c-scope" type="text" value={cScope} onChange={(e) => setCScope(e.target.value)} placeholder="safe-rust::2021" className="mt-1 w-full rounded border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div>
              <label htmlFor="c-det" className="block text-xs font-medium text-slate-700">Determinacy State</label>
              <select id="c-det" value={cDet} onChange={(e) => setCDet(e.target.value as DeterminacyState)} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 text-xs">
                <option value="UNKNOWN">UNKNOWN (без штрафа)</option>
                <option value="HYPOTHESIS">HYPOTHESIS (без штрафа)</option>
                <option value="INSUFFICIENT_DATA">INSUFFICIENT_DATA</option>
                <option value="AMBIGUOUS">AMBIGUOUS</option>
                <option value="DISPUTED">DISPUTED</option>
                <option value="DETERMINATE">DETERMINATE (требует Evidence)</option>
              </select>
            </div>
            <div>
              <label htmlFor="c-orig" className="block text-xs font-medium text-slate-700">Происхождение (Origin)</label>
              <select id="c-orig" value={cOrigin} onChange={(e) => setCOrigin(e.target.value as ClaimOrigin)} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 text-xs">
                <option value="SPECIFICATION_STATEMENT">SPECIFICATION_STATEMENT</option>
                <option value="IMPLEMENTATION_DOC">IMPLEMENTATION_DOC</option>
                <option value="RUNTIME_OBSERVATION">RUNTIME_OBSERVATION</option>
                <option value="ANALYTICAL_DERIVATION">ANALYTICAL_DERIVATION</option>
                <option value="HYPOTHESIS_PROPOSAL">HYPOTHESIS_PROPOSAL</option>
              </select>
            </div>
            <div>
              <label htmlFor="c-just" className="block text-xs font-medium text-slate-700">Метод обоснования</label>
              <select id="c-just" value={cJust} onChange={(e) => setCJust(e.target.value as JustificationMethod)} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 text-xs">
                <option value="NORMATIVE_CITATION">NORMATIVE_CITATION</option>
                <option value="FORMAL_DEDUCTION">FORMAL_DEDUCTION</option>
                <option value="EMPIRICAL_REPORT">EMPIRICAL_REPORT</option>
                <option value="STRUCTURAL_MAPPING">STRUCTURAL_MAPPING</option>
                <option value="UNVERIFIED_HEURISTIC">UNVERIFIED_HEURISTIC</option>
              </select>
            </div>
            <div>
              <label htmlFor="c-ctx" className="block text-xs font-medium text-slate-700">Уровень утверждения</label>
              <select id="c-ctx" value={cContext} onChange={(e) => setCContext(e.target.value as 'NORMATIVE' | 'IMPLEMENTATION')} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 text-xs">
                <option value="NORMATIVE">NORMATIVE (язык)</option>
                <option value="IMPLEMENTATION">IMPLEMENTATION (L5)</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="c-stmt" className="block text-xs font-medium text-slate-700">Формулировка утверждения *</label>
            <textarea id="c-stmt" rows={2} value={cStatement} onChange={(e) => setCStatement(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-2 text-xs" />
          </div>
          {cError && <p className="text-xs font-medium text-rose-700">{cError}</p>}
          <div className="flex justify-end">
            <button type="submit" className="rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]">
              Сохранить Claim
            </button>
          </div>
        </form>
      )}

      {tab === 'claims' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="divide-y divide-slate-200 border border-slate-200 bg-white lg:col-span-5">
            {filteredClaims.map((c) => {
              const active = selectedClaim?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedClaimId(c.id)}
                  className={`flex w-full flex-col items-start gap-1.5 px-4 py-3.5 text-left transition-colors ${
                    active ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">{c.id}</span>
                    <DeterminacyLabel state={c.determinacy} />
                  </div>
                  <div className="text-xs font-medium text-slate-800">{c.subject} / {c.predicate}</div>
                  <div className="font-mono text-[11px] text-slate-500">
                    Scope: {c.anchorScope} · Ev: {c.evidenceIds.length} · <DataTagLabel tag={c.dataTag} />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-5 border border-slate-200 bg-white p-6 lg:col-span-7">
            {!selectedClaim ? (
              <p className="text-xs text-slate-500">Выберите Claim для просмотра деталей.</p>
            ) : (
              <>
                <div className="space-y-2 border-b border-slate-200 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0f4c81]">{selectedClaim.id}</span>
                    <div className="flex items-center gap-3">
                      <DeterminacyLabel state={selectedClaim.determinacy} />
                      <DataTagLabel tag={selectedClaim.dataTag} />
                    </div>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedClaim.subject} <span className="font-normal text-slate-400">/</span> {selectedClaim.predicate}
                  </h2>
                  <p className="font-mono text-[11px] text-slate-500 break-all">
                    Ключ: {getClaimIdentityKey(selectedClaim)}
                  </p>
                  <p className="pt-1 text-sm leading-relaxed text-slate-800">{selectedClaim.statement}</p>
                </div>

                <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="border border-slate-200 p-3">
                    <dt className="text-slate-500">AnchorScope</dt>
                    <dd className="mt-1 font-mono text-slate-900">{selectedClaim.anchorScope}</dd>
                  </div>
                  <div className="border border-slate-200 p-3">
                    <dt className="text-slate-500">Уровень утверждения</dt>
                    <dd className="mt-1 font-mono text-slate-900">{selectedClaim.contextLevel}</dd>
                  </div>
                  <div className="border border-slate-200 p-3">
                    <dt className="text-slate-500">Происхождение (Origin)</dt>
                    <dd className="mt-1 font-mono text-slate-900">{selectedClaim.origin}</dd>
                  </div>
                  <div className="border border-slate-200 p-3">
                    <dt className="text-slate-500">Метод обоснования</dt>
                    <dd className="mt-1 font-mono text-slate-900">{selectedClaim.justification}</dd>
                  </div>
                </dl>

                {selectedClaim.driftFlag?.hasDrift && (
                  <div className="space-y-1 border border-amber-300 bg-amber-50/70 p-4 text-xs">
                    <p className="font-mono font-semibold text-amber-900">Диагностический флаг DRIFT</p>
                    <p className="text-amber-950"><strong>Норматив:</strong> {selectedClaim.driftFlag.normativeStatement}</p>
                    <p className="text-amber-950"><strong>Реализация:</strong> {selectedClaim.driftFlag.implementationStatement}</p>
                  </div>
                )}

                {/* Evidence */}
                <div className="space-y-2 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Прикреплённые Evidence ({selectedClaim.evidenceIds.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddEv((v) => !v)}
                      className="text-xs font-medium text-[#0f4c81] hover:underline"
                    >
                      + Прикрепить Evidence
                    </button>
                  </div>

                  {showAddEv && (
                    <form onSubmit={handleAddEvidence} className="space-y-3 border border-slate-300 bg-slate-50 p-3 text-xs">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select value={evSourceId} onChange={(e) => setEvSourceId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                          {state.sources.map((s) => (
                            <option key={s.id} value={s.id}>{s.id} — {s.title}</option>
                          ))}
                        </select>
                        <select value={evKind} onChange={(e) => setEvKind(e.target.value as EvidenceRecord['kind'])} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                          <option value="NORMATIVE_CLAUSE">NORMATIVE_CLAUSE</option>
                          <option value="FORMAL_PROOF">FORMAL_PROOF</option>
                          <option value="EMPIRICAL_TEST">EMPIRICAL_TEST</option>
                          <option value="DOC_EXCERPT">DOC_EXCERPT</option>
                        </select>
                      </div>
                      <input type="text" value={evScopes} onChange={(e) => setEvScopes(e.target.value)} placeholder="Покрытие областей через запятую (напр. safe-rust, single-thread)" className="w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
                      <textarea rows={2} value={evSummary} onChange={(e) => setEvSummary(e.target.value)} placeholder="Конкретное содержание свидетельства..." className="w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowAddEv(false)} className="text-slate-600">Отмена</button>
                        <button type="submit" className="rounded bg-[#0f4c81] px-3 py-1.5 font-medium text-white">Сохранить</button>
                      </div>
                    </form>
                  )}

                  {selectedClaim.evidenceIds.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {selectedClaim.determinacy === 'DETERMINATE'
                        ? 'Внимание: для DETERMINATE отсутствие Evidence фиксируется как неполнота в контуре L6 Evidence.'
                        : 'Свидетельств пока нет. Для UNKNOWN / HYPOTHESIS это корректное состояние, а не дефект.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200">
                      {selectedClaim.evidenceIds.map((eid) => {
                        const ev = state.evidence.find((x) => x.id === eid);
                        if (!ev) return null;
                        return (
                          <div key={ev.id} className="space-y-1 p-3 text-xs">
                            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                              <span className="font-semibold text-slate-900">{ev.id} · {ev.kind}</span>
                              <span className="text-slate-500">{ev.sourceId} · <DataTagLabel tag={ev.dataTag} /></span>
                            </div>
                            <p className="text-slate-700">{ev.summary}</p>
                            {ev.scopeCoverage.length > 0 && (
                              <p className="font-mono text-[11px] text-slate-500">Покрытие: {ev.scopeCoverage.join(', ')}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Variants */}
                <div className="space-y-2 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Варианты / альтернативные интерпретации ({selectedClaim.variants.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddVar((v) => !v)}
                      className="text-xs font-medium text-[#0f4c81] hover:underline"
                    >
                      + Добавить вариант
                    </button>
                  </div>

                  {showAddVar && (
                    <form onSubmit={handleAddVariantSubmit} className="space-y-2.5 border border-slate-300 bg-slate-50 p-3 text-xs">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={varLabel}
                          onChange={(e) => setVarLabel(e.target.value)}
                          placeholder="Краткое название варианта *"
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5"
                        />
                        <select
                          value={varDet}
                          onChange={(e) => setVarDet(e.target.value as DeterminacyState)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5"
                        >
                          <option value="HYPOTHESIS">HYPOTHESIS</option>
                          <option value="UNKNOWN">UNKNOWN</option>
                          <option value="DISPUTED">DISPUTED</option>
                          <option value="AMBIGUOUS">AMBIGUOUS</option>
                          <option value="DETERMINATE">DETERMINATE</option>
                        </select>
                      </div>
                      <textarea
                        rows={2}
                        value={varStatement}
                        onChange={(e) => setVarStatement(e.target.value)}
                        placeholder="Формулировка альтернативной трактовки *"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowAddVar(false)} className="text-slate-600">Отмена</button>
                        <button type="submit" className="rounded bg-[#0f4c81] px-3 py-1.5 font-medium text-white">Сохранить вариант</button>
                      </div>
                    </form>
                  )}

                  {selectedClaim.variants.length === 0 ? (
                    <p className="text-xs text-slate-500">Альтернативные варианты не зарегистрированы.</p>
                  ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200">
                      {selectedClaim.variants.map((v) => (
                        <div key={v.id} className="space-y-1 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">{v.label}</span>
                            <DeterminacyLabel state={v.determinacy} />
                          </div>
                          <p className="text-slate-700">{v.statement}</p>
                          <p className="font-mono text-[11px] text-slate-500">{v.origin} · {v.justification}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Revision history */}
                <div className="space-y-1.5 border-t border-slate-200 pt-4 text-xs">
                  <h3 className="font-semibold text-slate-900">История пересмотров</h3>
                  {selectedClaim.revisions.map((r) => (
                    <p key={r.version} className="text-slate-600">
                      <span className="font-mono text-slate-500">v{r.version} · {r.timestamp}</span> — {r.note}
                    </p>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'disputes' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 border border-slate-200 bg-white p-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Жизненный цикл Dispute Set состоит из 7 стадий. Ссылка на ADR (<span className="font-mono">ADR_REFERENCED</span>) и записи <span className="font-mono">DEMO/DRAFT</span> НЕ подменяют доказательство разрешения (<span className="font-mono">RESOLVED_WITH_PROOF</span>). Даже при наличии <span className="font-mono">VERIFIED</span> Evidence у всех Claims текущая схема не доказывает, что противоречие между ними действительно разрешено (и что <span className="font-mono">scopeCoverage</span> соответствует <span className="font-mono">anchorScope</span>). Смена стадии группы не изменяет автоматически статус отдельных Claim и ClaimVariant.
            </p>
            <button
              type="button"
              onClick={() => setShowAddDispute((v) => !v)}
              className="shrink-0 rounded-md bg-[#0f4c81] px-3 py-1.5 font-medium text-white hover:bg-[#0c3d69] whitespace-nowrap"
            >
              + Создать Dispute Set
            </button>
          </div>

          {showAddDispute && (
            <form onSubmit={handleCreateDisputeSubmit} className="space-y-3 border border-slate-300 bg-white p-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input type="text" value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="Заголовок спора *" className="rounded border border-slate-300 px-3 py-2" />
                <select value={dClaimId} onChange={(e) => setDClaimId(e.target.value)} className="rounded border border-slate-300 bg-white px-3 py-2">
                  {state.claims.map((c) => (
                    <option key={c.id} value={c.id}>{c.id} — {c.subject}</option>
                  ))}
                </select>
              </div>
              <textarea rows={2} value={dSummary} onChange={(e) => setDSummary(e.target.value)} placeholder="Суть противоречия / конкурирующих интерпретаций *" className="w-full rounded border border-slate-300 px-3 py-2" />
              <input type="text" value={dBlocking} onChange={(e) => setDBlocking(e.target.value)} placeholder="Блокирующее условие для разрешения" className="w-full rounded border border-slate-300 px-3 py-2" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddDispute(false)} className="text-slate-600">Отмена</button>
                <button type="submit" className="rounded bg-[#0f4c81] px-3 py-1.5 font-medium text-white">Зарегистрировать Dispute Set</button>
              </div>
            </form>
          )}
          {state.disputeSets.map((d) => {
            const stageIdx = DISPUTE_STAGES.indexOf(d.stage);
            return (
              <div key={d.id} className="space-y-4 border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {d.id} · Claims: {d.claimIds.join(', ')} {d.adrRef ? `· ${d.adrRef}` : ''} · <DataTagLabel tag={d.dataTag} />
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{d.title}</h3>
                  </div>
                  <select
                    aria-label={`Стадия Dispute Set ${d.id}`}
                    value={d.stage}
                    onChange={(e) => {
                      const nextStage = e.target.value as DisputeStage;
                      const res = onUpdateDisputeStage(d.id, nextStage);
                      setDisputeGuardErrors((prev) => {
                        const copy = { ...prev };
                        if (!res.allowed) copy[d.id] = res.reasons;
                        else delete copy[d.id];
                        return copy;
                      });
                    }}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                  >
                    {DISPUTE_STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs leading-relaxed text-slate-700">{d.summary}</p>
                <p className="text-xs text-amber-900"><strong>Блокирующее условие:</strong> {d.blockingReason}</p>
                {disputeGuardErrors[d.id] && disputeGuardErrors[d.id].length > 0 && (
                  <div role="alert" className="space-y-1 border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                    <p className="font-semibold">Переход в RESOLVED_WITH_PROOF заблокирован (P1-core):</p>
                    {disputeGuardErrors[d.id].map((reason, idx) => (
                      <p key={idx}>• {reason}</p>
                    ))}
                  </div>
                )}
                {d.stage === 'RESOLVED_WITH_PROOF' && (
                  <div className="space-y-1 border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                    <p className="font-semibold">Ограничение текущей схемы (P1-core-review-fix):</p>
                    <p>
                      Проверка подтверждает только наличие VERIFIED Evidence (с VERIFIED Source и заполненным <span className="font-mono">scopeCoverage</span>) у каждого Claim, но НЕ доказывает, что противоречие между утверждениями разрешено, и НЕ сопоставляет <span className="font-mono">scopeCoverage</span> с <span className="font-mono">anchorScope</span>.
                    </p>
                  </div>
                )}
                {/* 7-stage progress line */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 sm:grid-cols-4 lg:grid-cols-7">
                  {DISPUTE_STAGES.map((st, i) => (
                    <div
                      key={st}
                      className={`border px-2 py-1.5 font-mono text-[10px] leading-tight ${
                        i < stageIdx
                          ? 'border-teal-300 bg-teal-50 text-teal-900'
                          : i === stageIdx
                            ? 'border-[#0f4c81] bg-sky-50 font-semibold text-[#0f4c81]'
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <span className="tabular-nums">{i + 1}. </span>{st}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'sources' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Источники ({state.sources.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Ссылка сама по себе не является доказательством конкретного утверждения.
                </p>
              </div>
              <div className="overflow-x-auto border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">ID / Тип</th>
                      <th className="px-4 py-2.5">Источник, редакция и Scope</th>
                      <th className="px-4 py-2.5">Метка</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {state.sources.map((s) => (
                      <tr key={s.id} className="align-top">
                        <td className="px-4 py-3 font-mono whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{s.id}</div>
                          <div className="text-[11px] text-slate-500">{s.kind}</div>
                        </td>
                        <td className="px-4 py-3 space-y-0.5">
                          <div className="font-medium text-slate-900">{s.title}</div>
                          <div className="text-[11px] text-slate-700">
                            <span className="font-medium">Редакция:</span>{' '}
                            <span className="font-mono">{s.edition}</span>
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 break-all">{s.reference}</div>
                          <div className="text-slate-600">Scope: {s.scopeBoundary}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap"><DataTagLabel tag={s.dataTag} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form onSubmit={handleAddSource} className="space-y-3 border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="text-sm font-semibold text-slate-900">Добавить источник</h2>
              <div>
                <label htmlFor="s-title" className="block text-xs font-medium text-slate-700">Название источника *</label>
                <input id="s-title" type="text" value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder="Напр. Java Language Specification SE 21" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="s-kind" className="block text-xs font-medium text-slate-700">Тип записи</label>
                  <select id="s-kind" value={sKind} onChange={(e) => setSKind(e.target.value as SourceRecord['kind'])} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs">
                    <option value="LANGUAGE_SPEC">LANGUAGE_SPEC</option>
                    <option value="RFC_PROPOSAL">RFC_PROPOSAL</option>
                    <option value="COMPILER_DOCS">COMPILER_DOCS</option>
                    <option value="PAPER">PAPER</option>
                    <option value="BENCHMARK_LOG">BENCHMARK_LOG</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="s-edition" className="block text-xs font-medium text-slate-700">Редакция / версия *</label>
                  <input id="s-edition" type="text" value={sEdition} onChange={(e) => setSEdition(e.target.value)} placeholder="Напр. Python 3.11 / Java SE 21" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
                </div>
              </div>
              <div>
                <label htmlFor="s-ref" className="block text-xs font-medium text-slate-700">Версионная ссылка / раздел *</label>
                <input id="s-ref" type="text" value={sRef} onChange={(e) => setSRef(e.target.value)} placeholder="docs.python.org/3.11/... (без utm_*)" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div>
                <label htmlFor="s-layer" className="block text-xs font-medium text-slate-700">Временный префикс слоя (конвенция до ADR)</label>
                <select id="s-layer" value={sLayerPrefix} onChange={(e) => setSLayerPrefix(e.target.value as typeof sLayerPrefix)} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs">
                  <option value="">Без префикса</option>
                  <option value="[CORE]">[CORE] — нормативная спецификация ядра</option>
                  <option value="[STDLIB_SPEC]">[STDLIB_SPEC] — нормативная спецификация API</option>
                  <option value="[STDLIB_API_DOC]">[STDLIB_API_DOC] — официальная документация API (не авто-норма)</option>
                  <option value="[RUNTIME]">[RUNTIME] — реализация L5 / runtime</option>
                </select>
              </div>
              <div>
                <label htmlFor="s-scope" className="block text-xs font-medium text-slate-700">Границы применимости</label>
                <input id="s-scope" type="text" value={sScope} onChange={(e) => setSScope(e.target.value)} placeholder="Что покрывает и что не покрывает источник" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
              </div>
              {sError && <p className="text-xs font-medium text-rose-700">{sError}</p>}
              <button type="submit" className="w-full rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]">
                Зарегистрировать источник
              </button>
            </form>
          </div>

          {/* Full Evidence Registry table */}
          <div className="space-y-3 border-t border-slate-200 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Реестр доказательств (Evidence, {state.evidence.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Отображает, какие именно утверждения подтверждены конкретными источниками и охватом Scope.
                </p>
              </div>
              <select
                aria-label="Фильтр Evidence по метке"
                value={evTagFilter}
                onChange={(e) => setEvTagFilter(e.target.value as typeof evTagFilter)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="ALL">Все метки</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="DEMO">DEMO</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>

            <div className="overflow-x-auto border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Evidence / Тип</th>
                    <th className="px-4 py-2.5">Claim</th>
                    <th className="px-4 py-2.5">Источник / Редакция</th>
                    <th className="px-4 py-2.5">Содержание и покрытие</th>
                    <th className="px-4 py-2.5">Дата / Метка</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.evidence
                    .filter((ev) => evTagFilter === 'ALL' || ev.dataTag === evTagFilter)
                    .map((ev) => {
                      const claim = state.claims.find((c) => c.id === ev.claimId);
                      const src = state.sources.find((s) => s.id === ev.sourceId);
                      return (
                        <tr key={ev.id} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{ev.id}</div>
                            <div className="text-[11px] text-slate-500">{ev.kind}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {claim ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setLangFilter('ALL');
                                  setSelectedClaimId(claim.id);
                                  setTab('claims');
                                }}
                                className="text-left font-mono text-[#0f4c81] hover:underline"
                              >
                                {claim.id}
                              </button>
                            ) : (
                              <span className="font-mono text-rose-700">{ev.claimId} (не найден)</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {src ? (
                              <div>
                                <div className="font-mono text-[11px] font-medium text-slate-900">{src.id}</div>
                                <div className="text-[11px] text-slate-600">{src.edition}</div>
                              </div>
                            ) : (
                              <span className="font-mono text-rose-700">{ev.sourceId} (не найден)</span>
                            )}
                          </td>
                          <td className="px-4 py-3 max-w-md space-y-1">
                            <p className="text-slate-800">{ev.summary}</p>
                            {ev.scopeCoverage.length > 0 && (
                              <p className="font-mono text-[11px] text-slate-500">
                                Покрытие: {ev.scopeCoverage.join(', ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono whitespace-nowrap">
                            <div className="text-[11px] text-slate-500">{ev.observedAt}</div>
                            <DataTagLabel tag={ev.dataTag} />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
