import { useEffect, useState } from 'react';
import {
  evaluateAllOf,
  evaluateAnyOfDetailed,
  runL6Validation,
} from '../../core/engine';
import type {
  DeterminacyState,
  L6Contour,
  PliWorkspaceState,
} from '../../core/types';
import {
  AuditVerdictLabel,
  ContourStatusLabel,
  PageHeader,
} from '../shared/StateLabels';

interface ValidationModuleProps {
  state: PliWorkspaceState;
  initialLanguageId?: string;
}

export function ValidationModule({ state, initialLanguageId }: ValidationModuleProps) {
  const [tab, setTab] = useState<'contours' | 'scenarios' | 'audit' | 'combinators'>('contours');
  const [langScope, setLangScope] = useState(initialLanguageId || 'ALL');

  useEffect(() => {
    setLangScope(initialLanguageId || 'ALL');
  }, [initialLanguageId]);

  // Interactive ANY_OF tester (Round 6.2 remark 2.4 + 7 audit criteria)
  const [targetRegions, setTargetRegions] = useState('normal-exit, exception-unwind, signal-abort');
  const [branchA, setBranchA] = useState('normal-exit');
  const [branchADet, setBranchADet] = useState<DeterminacyState>('DETERMINATE');
  const [branchAProven, setBranchAProven] = useState(true);
  const [branchB, setBranchB] = useState('exception-unwind');
  const [branchBDet, setBranchBDet] = useState<DeterminacyState>('DETERMINATE');
  const [branchBProven, setBranchBProven] = useState(true);
  const [branchesConflict, setBranchesConflict] = useState(false);

  // Interactive ALL_OF tester
  const [op1, setOp1] = useState<DeterminacyState>('DETERMINATE');
  const [op2, setOp2] = useState<DeterminacyState>('HYPOTHESIS');

  const l6 = runL6Validation(state, langScope === 'ALL' ? undefined : langScope);
  const contours: L6Contour[] = ['STRUCTURAL', 'SEMANTIC', 'EVIDENCE', 'CONFORMANCE'];

  const anyOfResult = evaluateAnyOfDetailed(targetRegions.split(','), [
    {
      id: 'A',
      scopeRegions: branchA.split(','),
      determinacy: branchADet,
      hasProvenTransition: branchAProven,
      contradictsWith: branchesConflict ? ['B'] : [],
    },
    {
      id: 'B',
      scopeRegions: branchB.split(','),
      determinacy: branchBDet,
      hasProvenTransition: branchBProven,
      contradictsWith: branchesConflict ? ['A'] : [],
    },
  ]);
  const allOfResult = evaluateAllOf([op1, op2]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль G · Слой L6 · Четыре независимых контура"
        title="Центр валидации и аудит"
        description="Отчёты Structural, Semantic, Evidence и Conformance вычисляются раздельно. UNKNOWN и корректно оформленная HYPOTHESIS не являются ошибками; DRIFT является диагностическим признаком соответствия."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1" role="tablist">
          {[
            { id: 'contours', label: 'Четыре контура L6' },
            { id: 'scenarios', label: `Сценарии (${state.scenarios.length})` },
            { id: 'combinators', label: 'ANY_OF / ALL_OF' },
            { id: 'audit', label: `Аудит 0.6.2 (${state.auditItems.length})` },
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

        {tab === 'contours' && (
          <select
            aria-label="Область валидации по языку"
            value={langScope}
            onChange={(e) => setLangScope(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Все языки</option>
            {state.languages.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        )}
      </div>

      {tab === 'contours' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {contours.map((cid) => {
            const c = l6[cid];
            return (
              <section key={cid} className="flex flex-col border border-slate-200 bg-white">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
                  <div>
                    <p className="font-mono text-[11px] text-slate-500">{c.contour}</p>
                    <h2 className="text-sm font-semibold text-slate-900">{c.titleRu}</h2>
                  </div>
                  <ContourStatusLabel status={c.status} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-slate-100 px-5 py-2 font-mono text-[11px] tabular-nums text-slate-600">
                  <span>ошибки: {c.errors}</span>
                  <span>предупреждения: {c.warnings}</span>
                  <span>инфо: {c.infoCount}</span>
                  <span>откр. вопросы: {c.openQuestions}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {c.findings.length === 0 ? (
                    <p className="px-5 py-5 text-xs text-slate-500">Замечаний в данном контуре нет.</p>
                  ) : (
                    c.findings.map((f) => (
                      <div key={f.id} className="space-y-1 px-5 py-3.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                          <span
                            className={
                              f.severity === 'ERROR'
                                ? 'font-semibold text-rose-800'
                                : f.severity === 'WARNING'
                                  ? 'font-semibold text-amber-800'
                                  : f.severity === 'OPEN_QUESTION'
                                    ? 'font-semibold text-sky-800'
                                    : 'text-slate-500'
                            }
                          >
                            {f.severity} · {f.code}
                          </span>
                          {f.entityRef && <span className="text-slate-400">{f.entityRef}</span>}
                        </div>
                        <p className="font-medium text-slate-900">{f.title}</p>
                        <p className="leading-relaxed text-slate-600">{f.description}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {tab === 'scenarios' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Проверочные сценарии этапа «Верификация сценариев» для концептуального тестирования архитектуры до заморозки JSON Schema / YAML-контрактов.
          </p>
          <div className="space-y-4">
            {state.scenarios.map((sc) => (
              <article key={sc.id} className="space-y-3 border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-xs text-slate-500">Сценарий {sc.number} · {sc.id}</span>
                    <h3 className="text-base font-semibold text-slate-900">{sc.title}</h3>
                  </div>
                  <span
                    className={`font-mono text-xs font-medium ${
                      sc.status === 'VERIFIED_CONCEPTUAL' ? 'text-teal-800' : 'text-amber-800'
                    }`}
                  >
                    {sc.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
                  <div className="space-y-2">
                    <div>
                      <span className="font-semibold text-slate-800">Исходные условия: </span>
                      <span className="text-slate-600">{sc.initialConditions}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Сущности: </span>
                      <span className="font-mono text-[11px] text-slate-700">{sc.entities.join(', ')}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Область (Scope): </span>
                      <span className="font-mono text-[11px] text-slate-700">{sc.scope}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Evidence: </span>
                      <span className="text-slate-600">{sc.evidenceSummary}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="font-semibold text-slate-800">Ход логических выводов:</p>
                    <ol className="space-y-1 text-slate-700">
                      {sc.logicalFlow.map((step, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-slate-400 tabular-nums">{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs md:grid-cols-3">
                  <div>
                    <span className="font-semibold text-slate-800">Результат: </span>
                    <span className="text-slate-700">{sc.result}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Диагностические флаги: </span>
                    <span className="font-mono text-[11px] text-slate-700">{sc.diagnosticFlags.join(' · ')}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Противоречия: </span>
                    <span className="text-slate-700">{sc.contradictions}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'combinators' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* ANY_OF Tester */}
          <section className="space-y-4 border border-slate-200 bg-white p-5">
            <div className="border-b border-slate-100 pb-3">
              <p className="font-mono text-xs text-slate-500">Замечание 2.4 · Проверка краевых случаев</p>
              <h2 className="text-base font-semibold text-slate-900">
                Покрытие ANY_OF: Scope(A) ∪ Scope(B) ⊇ Scope(C)
              </h2>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="any-target" className="block font-medium text-slate-700">Целевая область Scope(C) (через запятую)</label>
                <input id="any-target" type="text" value={targetRegions} onChange={(e) => setTargetRegions(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs" />
              </div>
              <div className="space-y-2 border border-slate-200 bg-slate-50 p-3">
                <label htmlFor="any-a" className="block font-medium text-slate-700">Ветвь A (Scope)</label>
                <input id="any-a" type="text" value={branchA} onChange={(e) => setBranchA(e.target.value)} className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <select aria-label="Статус ветви A" value={branchADet} onChange={(e) => setBranchADet(e.target.value as DeterminacyState)} className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-[11px]">
                    <option value="DETERMINATE">DETERMINATE</option>
                    <option value="DISPUTED">DISPUTED</option>
                    <option value="UNKNOWN">UNKNOWN</option>
                    <option value="AMBIGUOUS">AMBIGUOUS</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700">
                    <input type="checkbox" checked={branchAProven} onChange={(e) => setBranchAProven(e.target.checked)} />
                    Переход доказан
                  </label>
                </div>
              </div>
              <div className="space-y-2 border border-slate-200 bg-slate-50 p-3">
                <label htmlFor="any-b" className="block font-medium text-slate-700">Ветвь B (Scope)</label>
                <input id="any-b" type="text" value={branchB} onChange={(e) => setBranchB(e.target.value)} className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <select aria-label="Статус ветви B" value={branchBDet} onChange={(e) => setBranchBDet(e.target.value as DeterminacyState)} className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-[11px]">
                    <option value="DETERMINATE">DETERMINATE</option>
                    <option value="DISPUTED">DISPUTED</option>
                    <option value="UNKNOWN">UNKNOWN</option>
                    <option value="AMBIGUOUS">AMBIGUOUS</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700">
                    <input type="checkbox" checked={branchBProven} onChange={(e) => setBranchBProven(e.target.checked)} />
                    Переход доказан
                  </label>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={branchesConflict} onChange={(e) => setBranchesConflict(e.target.checked)} />
                Ветви A и B несовместимы при пересечении областей
              </label>
            </div>
            <div className="space-y-2 border-t border-slate-200 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-700">Итоговый вердикт (7 правил):</span>
                <span className={`font-mono font-semibold ${anyOfResult.verdict.startsWith('VALID') ? 'text-teal-800' : 'text-amber-800'}`}>
                  {anyOfResult.verdict}
                </span>
              </div>
              <p className="text-slate-600">
                Покрыто: <span className="font-mono text-slate-900">{anyOfResult.coveredRegions.join(', ') || 'нет'}</span>
              </p>
              <p className="text-slate-600">
                Пробелы: <span className="font-mono text-amber-900">{anyOfResult.uncoveredRegions.join(', ') || 'нет'}</span>
              </p>
              <p className="text-slate-600">
                Перекрытие: <span className="font-mono text-slate-800">{anyOfResult.overlappingRegions.join(', ') || 'нет'}</span>
              </p>
              {anyOfResult.issues.length > 0 && (
                <ul className="space-y-1 pt-1 text-[11px] text-rose-800">
                  {anyOfResult.issues.map((iss, i) => (
                    <li key={i}>• {iss}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* ALL_OF Tester */}
          <section className="space-y-4 border border-slate-200 bg-white p-5">
            <div className="border-b border-slate-100 pb-3">
              <p className="font-mono text-xs text-slate-500">Сценарий 4 · Эпистемическая композиция</p>
              <h2 className="text-base font-semibold text-slate-900">
                Распространение состояний в ALL_OF
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <label htmlFor="all-op1" className="block font-medium text-slate-700">Операнд A</label>
                <select id="all-op1" value={op1} onChange={(e) => setOp1(e.target.value as DeterminacyState)} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs">
                  <option value="DETERMINATE">DETERMINATE</option>
                  <option value="HYPOTHESIS">HYPOTHESIS</option>
                  <option value="UNKNOWN">UNKNOWN</option>
                  <option value="DISPUTED">DISPUTED</option>
                  <option value="INSUFFICIENT_DATA">INSUFFICIENT_DATA</option>
                  <option value="AMBIGUOUS">AMBIGUOUS</option>
                </select>
              </div>
              <div>
                <label htmlFor="all-op2" className="block font-medium text-slate-700">Операнд B</label>
                <select id="all-op2" value={op2} onChange={(e) => setOp2(e.target.value as DeterminacyState)} className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs">
                  <option value="DETERMINATE">DETERMINATE</option>
                  <option value="HYPOTHESIS">HYPOTHESIS</option>
                  <option value="UNKNOWN">UNKNOWN</option>
                  <option value="DISPUTED">DISPUTED</option>
                  <option value="INSUFFICIENT_DATA">INSUFFICIENT_DATA</option>
                  <option value="AMBIGUOUS">AMBIGUOUS</option>
                </select>
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-200 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700">Результат комбинатора:</span>
                <span className="font-mono font-semibold text-[#0f4c81]">{allOfResult.outcome}</span>
              </div>
              <p className="leading-relaxed text-slate-600">{allOfResult.explanation}</p>
            </div>
          </section>
        </div>
      )}

      {tab === 'audit' && (
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3">Раздел</th>
                <th className="px-4 py-3">Вердикт</th>
                <th className="px-4 py-3">Анализ</th>
                <th className="px-4 py-3">Предлагаемое действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.auditItems.map((a) => (
                <tr key={a.id} className="align-top hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono text-[11px] text-slate-500">{a.id}</div>
                    <div className="font-medium text-slate-900">{a.section}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <AuditVerdictLabel verdict={a.verdict} />
                  </td>
                  <td className="px-4 py-3 max-w-md">
                    <div className="font-semibold text-slate-900">{a.title}</div>
                    <p className="mt-1 leading-relaxed text-slate-600">{a.analysis}</p>
                  </td>
                  <td className="px-4 py-3 max-w-sm text-slate-700">
                    {a.proposedAction}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
