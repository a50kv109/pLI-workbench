import { useState } from 'react';
import { computeAxisComparisonStats, type SourceLayerPrefix } from '../../core/engine';
import type { AxisId, PliWorkspaceState, SourceRecord } from '../../core/types';
import { DataTagLabel, DeterminacyLabel, PageHeader } from '../shared/StateLabels';

interface CompareModuleProps {
  state: PliWorkspaceState;
}

const SOURCE_LAYER_LABEL: Record<SourceLayerPrefix, string> = {
  CORE: '[CORE]',
  STDLIB_SPEC: '[STDLIB_SPEC]',
  STDLIB_API_DOC: '[STDLIB_API_DOC]',
  RUNTIME: '[RUNTIME]',
  UNCLASSIFIED: 'без префикса',
};

function formatCountsMap<K extends string>(counts: Partial<Record<K, number>>, labelFn?: (k: K) => string): string {
  const entries = (Object.entries(counts) as Array<[K, number]>).filter(([, v]) => v > 0);
  if (entries.length === 0) return 'нет';
  return entries.map(([k, v]) => `${labelFn ? labelFn(k) : k}: ${v}`).join(' · ');
}

export function CompareModule({ state }: CompareModuleProps) {
  const [axisId, setAxisId] = useState<AxisId>(state.axes[0]?.id ?? 'AX-TYPE');
  const axis = state.axes.find((a) => a.id === axisId) ?? state.axes[0];
  const isOpenAxis = axis.status === 'OPEN_ISSUE';

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Этап 5 (предварительный обзор) · Все 10 координат UPLCM-Grid"
        title="Межъязыковое сопоставление"
        description="Сравнение языков выполняется по всем осям UPLCM, механизмам, гарантиям, ограничениям и доказательствам. Счётчики Claim и Evidence дедуплицируются по уникальным ID и считаются только через механизмы выбранной оси."
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3" role="tablist" aria-label="Выбор оси для сравнения">
        {state.axes.map((axObj) => {
          const active = axObj.id === axis.id;
          const open = axObj.status === 'OPEN_ISSUE';
          return (
            <button
              key={axObj.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setAxisId(axObj.id)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                  : open
                    ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100/70'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="font-mono">{axObj.id}</span>
              {open && (
                <span className={`ml-1.5 font-mono text-[10px] ${active ? 'text-amber-200' : 'text-amber-800'}`}>
                  OPEN
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className={`border p-5 ${isOpenAxis ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-white'}`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="font-mono text-xs text-slate-500">{axis.id}</p>
          <span className={`font-mono text-[11px] font-semibold ${isOpenAxis ? 'text-amber-900' : 'text-teal-800'}`}>
            {axis.status}
          </span>
        </div>
        <h2 className="mt-1 text-lg font-semibold text-slate-900">{axis.titleRu}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{axis.scopeBoundary}</p>
        {isOpenAxis && (
          <p className="mt-2 text-xs font-medium text-amber-900">
            Граница оси пока не утверждена (OPEN_ISSUE). Пустые или частичные значения не должны трактоваться как завершённое сравнение.
          </p>
        )}
      </div>

      <div className="overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
            <tr>
              <th className="px-4 py-3">Язык</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3">Координата / Сопоставимые механизмы</th>
              <th className="px-4 py-3">Норматив vs Реализация (L5) и типы источников</th>
              <th className="px-4 py-3 text-right">Уникальные Claim / Evidence (ось)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {state.languages.map((lang) => {
              const entry = lang.axes[axis.id];
              const stats = computeAxisComparisonStats(state, lang.id, axis.id);
              const mechs = state.mechanisms.filter((m) => stats.mechanismIds.includes(m.id));
              const kindSummary = formatCountsMap<SourceRecord['kind']>(stats.sourcesByKind);
              const layerSummary = formatCountsMap<SourceLayerPrefix>(
                stats.sourcesByScopeLayer,
                (k) => SOURCE_LAYER_LABEL[k]
              );
              const differsFromLangTotal =
                stats.uniqueClaimIds.length !== stats.totalLanguageClaims ||
                stats.uniqueEvidenceIds.length !== stats.totalLanguageEvidence;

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
                        Механизмы ({mechs.length}): {mechs.map((m) => m.name).join(' · ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 max-w-sm space-y-1.5 text-slate-600">
                    {entry.normativeNote && (
                      <p><strong className="text-slate-800">Норм.:</strong> {entry.normativeNote}</p>
                    )}
                    {entry.implementationNote && (
                      <p><strong className="text-slate-800">L5:</strong> {entry.implementationNote}</p>
                    )}
                    {!entry.normativeNote && !entry.implementationNote && (
                      <span className="text-slate-400">Область сравнения пока недостаточно обоснована.</span>
                    )}
                    <div className="border-t border-slate-100 pt-1.5 text-[11px] text-slate-600">
                      <div>
                        <span className="font-medium text-slate-700">Источники оси ({stats.uniqueSourceIds.length}):</span>{' '}
                        <span className="font-mono">{kindSummary}</span>
                      </div>
                      {stats.uniqueSourceIds.length > 0 && (
                        <div>
                          <span className="font-medium text-slate-700">Слои (префиксы):</span>{' '}
                          <span className="font-mono">{layerSummary}</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">
                      {stats.uniqueClaimIds.length}C / {stats.uniqueEvidenceIds.length}E
                    </div>
                    {differsFromLangTotal && (
                      <div className="mt-0.5 font-sans text-[10px] text-slate-500">
                        всего по языку: {stats.totalLanguageClaims}C / {stats.totalLanguageEvidence}E
                      </div>
                    )}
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
