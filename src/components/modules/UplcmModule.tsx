import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { AxisId, PliWorkspaceState, UplcmParameter } from '../../core/types';
import { DataTagLabel, PageHeader } from '../shared/StateLabels';

interface UplcmModuleProps {
  state: PliWorkspaceState;
  onAddParameter: (param: UplcmParameter) => void;
}

export function UplcmModule({ state, onAddParameter }: UplcmModuleProps) {
  const [tab, setTab] = useState<'axes' | 'projections' | 'params'>('axes');
  const [selectedAxisId, setSelectedAxisId] = useState<AxisId>(state.axes[0].id);

  // Add parameter state
  const [showAddParam, setShowAddParam] = useState(false);
  const [pAxis, setPAxis] = useState<AxisId>('AX-EXEC');
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pKind, setPKind] = useState<UplcmParameter['valueKind']>('ENUM');
  const [pError, setPError] = useState('');

  const selectedAxis = state.axes.find((a) => a.id === selectedAxisId) ?? state.axes[0];
  const axisParams = state.parameters.filter((p) => p.axisId === selectedAxis.id);
  const relatedProjections = state.projections.filter((pr) =>
    pr.sourceAxes.includes(selectedAxis.id)
  );

  function handleAddParamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pName.trim() || !pDesc.trim()) {
      setPError('Заполните название и описание параметра.');
      return;
    }
    const nextNum = String(state.parameters.length + 1).padStart(2, '0');
    const shortAxis = pAxis.replace('AX-', '');
    onAddParameter({
      id: `PRM-${shortAxis}-${nextNum}`,
      axisId: pAxis,
      name: pName.trim(),
      description: pDesc.trim(),
      valueKind: pKind,
      originTag: 'DRAFT',
    });
    setPName('');
    setPDesc('');
    setPError('');
    setShowAddParam(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль B · Универсальная система координат (не зависит от конкретных языков)"
        title="UPLCM-Grid Explorer"
        description="Исследование 10 фундаментальных осей, их строгих границ разделения и 5 производных проекций. Координата AX-HOST отделена от конкретного окружения реализации L5."
        actions={
          <button
            type="button"
            onClick={() => {
              setPAxis(selectedAxisId);
              setShowAddParam((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0c3d69] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Добавить параметр
          </button>
        }
      />

      {/* Segmented control tabs */}
      <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1" role="tablist" aria-label="Разделы UPLCM">
        {[
          { id: 'axes', label: `Фундаментальные оси (${state.axes.length})` },
          { id: 'projections', label: `Производные проекции (${state.projections.length})` },
          { id: 'params', label: `Реестр параметров (${state.parameters.length})` },
        ].map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Add parameter inline drawer */}
      {showAddParam && (
        <form onSubmit={handleAddParamSubmit} className="space-y-4 border border-slate-300 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Новый параметр UPLCM (без привязки к языку)</h2>
            <button
              type="button"
              onClick={() => setShowAddParam(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Отмена
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="param-axis" className="block text-xs font-medium text-slate-700">Ось UPLCM</label>
              <select
                id="param-axis"
                value={pAxis}
                onChange={(e) => setPAxis(e.target.value as AxisId)}
                className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {state.axes.map((a) => (
                  <option key={a.id} value={a.id}>{a.id} — {a.titleRu}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="param-name" className="block text-xs font-medium text-slate-700">Название параметра</label>
              <input
                id="param-name"
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Например: Стратегия мономорфизации"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="param-kind" className="block text-xs font-medium text-slate-700">Тип значения</label>
              <select
                id="param-kind"
                value={pKind}
                onChange={(e) => setPKind(e.target.value as UplcmParameter['valueKind'])}
                className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="ENUM">ENUM</option>
                <option value="BOOLEAN">BOOLEAN</option>
                <option value="QUALITATIVE">QUALITATIVE</option>
                <option value="SET">SET</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="param-desc" className="block text-xs font-medium text-slate-700">Описание и границы</label>
            <textarea
              id="param-desc"
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Что измеряет или классифицирует данный параметр независимо от синтаксиса языка..."
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>
          {pError && <p className="text-xs font-medium text-rose-700">{pError}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]"
            >
              Сохранить параметр
            </button>
          </div>
        </form>
      )}

      {tab === 'axes' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Axis selector column */}
          <div className="divide-y divide-slate-200 border border-slate-200 bg-white lg:col-span-4">
            {state.axes.map((axis) => {
              const active = axis.id === selectedAxis.id;
              return (
                <button
                  key={axis.id}
                  type="button"
                  onClick={() => setSelectedAxisId(axis.id)}
                  className={`flex w-full flex-col items-start gap-1 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0f4c81] ${
                    active ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className={`font-mono text-xs font-semibold ${active ? 'text-[#0f4c81]' : 'text-slate-900'}`}>
                      {axis.id}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        axis.status === 'OPEN_ISSUE' ? 'text-amber-800' : 'text-teal-800'
                      }`}
                    >
                      {axis.status}
                    </span>
                  </div>
                  <span className="text-xs text-slate-600">{axis.titleRu}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Axis Detail */}
          <div className="space-y-6 border border-slate-200 bg-white p-6 lg:col-span-8">
            <div className="space-y-2 border-b border-slate-200 pb-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-900">{selectedAxis.id}</span>
                <span aria-hidden="true">·</span>
                <span className={selectedAxis.status === 'OPEN_ISSUE' ? 'font-mono font-medium text-amber-800' : 'font-mono text-teal-800'}>
                  {selectedAxis.status}
                </span>
                <span aria-hidden="true">·</span>
                <span>{axisParams.length} параметров</span>
              </div>
              <h2 className="text-xl font-semibold text-slate-900">{selectedAxis.titleRu}</h2>
              <p className="text-sm leading-relaxed text-slate-700">{selectedAxis.shortDesc}</p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-900">Границы области применения</h3>
                <p className="text-xs leading-relaxed text-slate-600">{selectedAxis.scopeBoundary}</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-900">Правило разделения</h3>
                <p className="text-xs leading-relaxed text-amber-900">{selectedAxis.strictSeparationNote}</p>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold text-slate-900">Ключевые исследовательские вопросы</h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {selectedAxis.coreQuestions.map((q, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-slate-400 tabular-nums">{i + 1}.</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-4 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Пересечения с другими осями</h3>
                <p className="mt-2 font-mono text-xs text-slate-700">
                  {selectedAxis.intersections.join(' · ')}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Входит в производные проекции</h3>
                <p className="mt-2 font-mono text-xs text-slate-700">
                  {relatedProjections.length > 0
                    ? relatedProjections.map((p) => p.id).join(' · ')
                    : 'Не привязана к проекциям'}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold text-slate-900">Зарегистрированные параметры оси</h3>
              {axisParams.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Параметры для {selectedAxis.id} пока не добавлены. Используйте кнопку «Добавить параметр» выше.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200">
                  {axisParams.map((p) => (
                    <div key={p.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="text-xs font-medium text-slate-900">
                          <span className="mr-2 font-mono text-slate-500">{p.id}</span>
                          {p.name}
                        </div>
                        <p className="text-xs text-slate-600">{p.description}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-slate-500">
                        <span>{p.valueKind}</span>
                        <span aria-hidden="true">·</span>
                        <DataTagLabel tag={p.originTag} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'projections' && (
        <div className="space-y-4">
          <div className="border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
            Проекции не являются самостоятельными фундаментальными осями (восстановлены согласно замечанию 2.2 Раунда 6.2). Они агрегируют свойства из нескольких координат UPLCM для инженерного анализа.
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.projections.map((prj) => (
              <div key={prj.id} className="space-y-3 border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#0f4c81]">{prj.id}</span>
                  <span className="font-mono text-[11px] text-slate-500">{prj.status}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{prj.titleRu}</h3>
                <p className="text-xs leading-relaxed text-slate-600">{prj.description}</p>
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-medium text-slate-500">Исходные оси</p>
                  <p className="mt-1 font-mono text-xs text-slate-800">{prj.sourceAxes.join(' · ')}</p>
                </div>
                <p className="text-xs text-slate-500">{prj.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'params' && (
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Ось</th>
                <th className="px-4 py-3">Параметр</th>
                <th className="px-4 py-3">Описание</th>
                <th className="px-4 py-3">Тип</th>
                <th className="px-4 py-3">Метка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.parameters.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">{p.id}</td>
                  <td className="px-4 py-3 font-mono text-[#0f4c81] whitespace-nowrap">{p.axisId}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 text-slate-600">{p.description}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{p.valueKind}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><DataTagLabel tag={p.originTag} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
