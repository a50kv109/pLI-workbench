import { useState } from 'react';
import type { AxisId, PliWorkspaceState } from '../../core/types';
import { DataTagLabel, DeterminacyLabel, PageHeader } from '../shared/StateLabels';

interface CompareModuleProps {
  state: PliWorkspaceState;
}

const COMPARE_AXES: AxisId[] = ['AX-RES', 'AX-MEM', 'AX-TYPE', 'AX-CTRL', 'AX-CONC', 'AX-MOD'];

export function CompareModule({ state }: CompareModuleProps) {
  const [axisId, setAxisId] = useState<AxisId>('AX-RES');
  const axis = state.axes.find((a) => a.id === axisId) ?? state.axes[0];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Этап 5 (предварительный обзор) · Сопоставление через общую систему координат"
        title="Межъязыковое сопоставление"
        description="Сравнение языков выполняется по осям UPLCM, механизмам, гарантиям, ограничениям и доказательствам — а не по внешнему сходству синтаксиса. Пустые ячейки честно отображаются как UNKNOWN."
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3" role="tablist" aria-label="Выбор оси для сравнения">
        {COMPARE_AXES.map((aid) => {
          const axObj = state.axes.find((x) => x.id === aid);
          const active = aid === axisId;
          return (
            <button
              key={aid}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setAxisId(aid)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="font-mono">{aid}</span>
              {axObj && <span className="ml-1.5 hidden sm:inline">· {axObj.titleRu.split(',')[0]}</span>}
            </button>
          );
        })}
      </div>

      <div className="border border-slate-200 bg-white p-5">
        <p className="font-mono text-xs text-slate-500">{axis.id}</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-900">{axis.titleRu}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{axis.scopeBoundary}</p>
      </div>

      <div className="overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
            <tr>
              <th className="px-4 py-3">Язык</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3">Координата / Сопоставимые механизмы</th>
              <th className="px-4 py-3">Норматив vs Реализация (L5)</th>
              <th className="px-4 py-3 text-right">Claim / Evidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {state.languages.map((lang) => {
              const entry = lang.axes[axisId];
              const mechs = state.mechanisms.filter(
                (m) => m.languageId === lang.id && m.axisIds.includes(axisId)
              );
              const langClaims = state.claims.filter((c) => c.languageId === lang.id);
              const evCount = state.evidence.filter((ev) =>
                langClaims.some((c) => c.id === ev.claimId)
              ).length;
              return (
                <tr key={lang.id} className="align-top hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{lang.name}</div>
                    <div className="text-[11px] text-slate-500">{lang.edition}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <DeterminacyLabel state={entry.state} />
                    <div className="mt-1"><DataTagLabel tag={entry.dataTag} /></div>
                  </td>
                  <td className="px-4 py-3 max-w-sm">
                    <p className="text-slate-800">{entry.summary}</p>
                    {mechs.length > 0 && (
                      <p className="mt-1.5 font-mono text-[11px] text-[#0f4c81]">
                        Механизмы: {mechs.map((m) => m.name).join(' · ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 max-w-sm text-slate-600">
                    {entry.normativeNote && <p><strong className="text-slate-800">Норм.:</strong> {entry.normativeNote}</p>}
                    {entry.implementationNote && <p className="mt-1"><strong className="text-slate-800">L5:</strong> {entry.implementationNote}</p>}
                    {!entry.normativeNote && !entry.implementationNote && (
                      <span className="text-slate-400">Область сравнения пока недостаточно обоснована.</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {langClaims.length}C / {evCount}E
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
