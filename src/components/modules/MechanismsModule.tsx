import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type { AxisId, MechanismRecord, PliWorkspaceState } from '../../core/types';
import { DataTagLabel, PageHeader } from '../shared/StateLabels';

interface MechanismsModuleProps {
  state: PliWorkspaceState;
  initialLanguageFilter?: string;
  onAddMechanism: (mech: MechanismRecord) => void;
  onUpdateMechanismLinks: (
    mechanismId: string,
    linkedSourceIds: string[],
    linkedClaimIds: string[]
  ) => void;
  onJumpToClaims: (languageId: string) => void;
}

export function MechanismsModule({
  state,
  initialLanguageFilter,
  onAddMechanism,
  onUpdateMechanismLinks,
  onJumpToClaims,
}: MechanismsModuleProps) {
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState(initialLanguageFilter || 'ALL');
  const [axisFilter, setAxisFilter] = useState('ALL');
  const [contextFilter, setContextFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);

  // Add form state
  const [name, setName] = useState('');
  const [langId, setLangId] = useState(state.languages[0]?.id ?? 'lang-python');
  const [version, setVersion] = useState('');
  const [category, setCategory] = useState('Управление памятью');
  const [contextKind, setContextKind] = useState<MechanismRecord['contextKind']>('NORMATIVE');
  const [selectedAxes, setSelectedAxes] = useState<AxisId[]>(['AX-MEM']);
  const [newLinkedSources, setNewLinkedSources] = useState<string[]>([]);
  const [newLinkedClaims, setNewLinkedClaims] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  // Inline link editor for existing mechanism
  const [editingMechId, setEditingMechId] = useState<string | null>(null);
  const [editSources, setEditSources] = useState<string[]>([]);
  const [editClaims, setEditClaims] = useState<string[]>([]);
  const [showAllLangClaims, setShowAllLangClaims] = useState(false);

  const filtered = state.mechanisms.filter((m) => {
    if (langFilter !== 'ALL' && m.languageId !== langFilter) return false;
    if (axisFilter !== 'ALL' && !m.axisIds.includes(axisFilter as AxisId)) return false;
    if (contextFilter !== 'ALL' && m.contextKind !== contextFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function toggleAxis(aid: AxisId) {
    setSelectedAxes((prev) =>
      prev.includes(aid) ? prev.filter((x) => x !== aid) : [...prev, aid]
    );
  }

  function toggleId(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function startEditLinks(m: MechanismRecord) {
    if (editingMechId === m.id) {
      setEditingMechId(null);
      return;
    }
    setEditingMechId(m.id);
    setEditSources(m.linkedSourceIds);
    setEditClaims(m.linkedClaimIds);
    setShowAllLangClaims(false);
  }

  function saveEditLinks(mechanismId: string) {
    onUpdateMechanismLinks(mechanismId, editSources, editClaims);
    setEditingMechId(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setFormError('Заполните название и описание механизма.');
      return;
    }
    if (selectedAxes.length === 0) {
      setFormError('Выберите хотя бы одну ось UPLCM-Grid.');
      return;
    }
    const langObj = state.languages.find((l) => l.id === langId);
    const shortLang = (langObj?.name ?? 'LNG').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'LNG';
    onAddMechanism({
      id: `MECH-${shortLang}-${String(state.mechanisms.length + 1).padStart(2, '0')}`,
      languageId: langId,
      languageVersion: version.trim() || langObj?.edition || 'к уточнению',
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      axisIds: selectedAxes,
      contextKind,
      linkedClaimIds: newLinkedClaims,
      linkedSourceIds: newLinkedSources,
      dataTag: 'DRAFT',
    });
    setName('');
    setVersion('');
    setDescription('');
    setNewLinkedSources([]);
    setNewLinkedClaims([]);
    setFormError('');
    setShowAdd(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль D · Слой L2"
        title="Реестр механизмов"
        description="Структурированное описание конструкций языков со строгим разделением нормативного и реализационного контекста, связями с UPLCM-Grid, Claim и источниками."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Добавить механизм
          </button>
        }
      />

      {showAdd && (
        <form onSubmit={handleSubmit} className="space-y-4 border border-slate-300 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Регистрация нового механизма</h2>
            <button type="button" onClick={() => setShowAdd(false)} className="text-xs text-slate-500 hover:text-slate-900">Отмена</button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <label htmlFor="m-name" className="block text-xs font-medium text-slate-700">Название механизма *</label>
              <input id="m-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Например: Дженерики (Generics)" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="m-lang" className="block text-xs font-medium text-slate-700">Язык</label>
              <select id="m-lang" value={langId} onChange={(e) => setLangId(e.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs">
                {state.languages.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-ctx" className="block text-xs font-medium text-slate-700">Контекст</label>
              <select id="m-ctx" value={contextKind} onChange={(e) => setContextKind(e.target.value as MechanismRecord['contextKind'])} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs">
                <option value="NORMATIVE">NORMATIVE</option>
                <option value="IMPLEMENTATION">IMPLEMENTATION</option>
                <option value="MIXED">MIXED</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="m-cat" className="block text-xs font-medium text-slate-700">Категория</label>
              <input id="m-cat" type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="m-ver" className="block text-xs font-medium text-slate-700">Версия / редакция языка</label>
              <input id="m-ver" type="text" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="К уточнению" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-700">Связанные оси UPLCM-Grid *</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {state.axes.map((ax) => {
                const selected = selectedAxes.includes(ax.id);
                return (
                  <button
                    key={ax.id}
                    type="button"
                    onClick={() => toggleAxis(ax.id)}
                    className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      selected
                        ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {ax.id}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="m-desc" className="block text-xs font-medium text-slate-700">Описание *</label>
            <textarea id="m-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-3 md:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-700">Источники (linkedSourceIds)</p>
              <div className="mt-1.5 max-h-28 space-y-1 overflow-y-auto rounded border border-slate-200 p-2 text-[11px]">
                {state.sources.length === 0 ? (
                  <p className="text-slate-400">Источников пока нет.</p>
                ) : (
                  state.sources.map((s) => (
                    <label key={s.id} className="flex items-start gap-2 text-slate-700">
                      <input
                        type="checkbox"
                        checked={newLinkedSources.includes(s.id)}
                        onChange={() => setNewLinkedSources((prev) => toggleId(prev, s.id))}
                        className="mt-0.5"
                      />
                      <span>
                        <span className="font-mono font-medium">{s.id}</span> · {s.edition}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-700">Утверждения языка (linkedClaimIds)</p>
              <div className="mt-1.5 max-h-28 space-y-1 overflow-y-auto rounded border border-slate-200 p-2 text-[11px]">
                {state.claims.filter((c) => c.languageId === langId).length === 0 ? (
                  <p className="text-slate-400">Для выбранного языка пока нет Claim.</p>
                ) : (
                  state.claims
                    .filter((c) => c.languageId === langId)
                    .map((c) => (
                      <label key={c.id} className="flex items-start gap-2 text-slate-700">
                        <input
                          type="checkbox"
                          checked={newLinkedClaims.includes(c.id)}
                          onChange={() => setNewLinkedClaims((prev) => toggleId(prev, c.id))}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="font-mono font-medium">{c.id}</span> · {c.subject} / {c.predicate}
                        </span>
                      </label>
                    ))
                )}
              </div>
            </div>
          </div>
          {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}
          <div className="flex justify-end">
            <button type="submit" className="rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]">
              Зарегистрировать механизм
            </button>
          </div>
        </form>
      )}

      {/* Filters bar */}
      <div className="flex flex-col gap-3 border border-slate-200 bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Поиск механизмов"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию, ID или описанию..."
            className="w-full rounded border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Фильтр по языку" value={langFilter} onChange={(e) => setLangFilter(e.target.value)} className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800">
            <option value="ALL">Все языки</option>
            {state.languages.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
          <select aria-label="Фильтр по оси UPLCM" value={axisFilter} onChange={(e) => setAxisFilter(e.target.value)} className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800">
            <option value="ALL">Все оси</option>
            {state.axes.map((a) => (
              <option key={a.id} value={a.id}>{a.id}</option>
            ))}
          </select>
          <select aria-label="Фильтр по контексту" value={contextFilter} onChange={(e) => setContextFilter(e.target.value)} className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800">
            <option value="ALL">Любой контекст</option>
            <option value="NORMATIVE">NORMATIVE</option>
            <option value="IMPLEMENTATION">IMPLEMENTATION</option>
            <option value="MIXED">MIXED</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
            <tr>
              <th className="px-4 py-3">Механизм</th>
              <th className="px-4 py-3">Язык / Версия</th>
              <th className="px-4 py-3">Оси UPLCM</th>
              <th className="px-4 py-3">Контекст</th>
              <th className="px-4 py-3 text-right">Claim / Источн.</th>
              <th className="px-4 py-3">Метка</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  Механизмы по выбранным фильтрам не найдены.
                </td>
              </tr>
            ) : (
              filtered.map((m) => {
                const langName = state.languages.find((l) => l.id === m.languageId)?.name ?? m.languageId;
                const isEditingLinks = editingMechId === m.id;
                const candidateClaims = showAllLangClaims
                  ? state.claims
                  : state.claims.filter((c) => c.languageId === m.languageId);
                return (
                  <tr key={m.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-4 py-3 max-w-sm">
                      <div className="font-mono text-[11px] text-slate-500">{m.id} · {m.category}</div>
                      <div className="mt-0.5 font-semibold text-slate-900">{m.name}</div>
                      <p className="mt-1 leading-relaxed text-slate-600">{m.description}</p>
                      {isEditingLinks && (
                        <div className="mt-3 space-y-2.5 border border-slate-300 bg-slate-50 p-3 text-[11px]">
                          <p className="font-semibold text-slate-800">Привязка источников и Claim ({m.id})</p>
                          <div>
                            <p className="font-medium text-slate-700">Источники</p>
                            <div className="mt-1 max-h-28 space-y-1 overflow-y-auto rounded border border-slate-200 bg-white p-2">
                              {state.sources.map((s) => (
                                <label key={s.id} className="flex items-start gap-2 text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={editSources.includes(s.id)}
                                    onChange={() => setEditSources((prev) => toggleId(prev, s.id))}
                                    className="mt-0.5"
                                  />
                                  <span>
                                    <span className="font-mono font-medium">{s.id}</span> · {s.edition} ({s.kind})
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between">
                              <p className="font-medium text-slate-700">Claim</p>
                              <label className="inline-flex items-center gap-1 text-slate-500">
                                <input
                                  type="checkbox"
                                  checked={showAllLangClaims}
                                  onChange={(e) => setShowAllLangClaims(e.target.checked)}
                                />
                                Все языки
                              </label>
                            </div>
                            <div className="mt-1 max-h-28 space-y-1 overflow-y-auto rounded border border-slate-200 bg-white p-2">
                              {candidateClaims.length === 0 ? (
                                <p className="text-slate-400">Для данного языка Claim ещё нет.</p>
                              ) : (
                                candidateClaims.map((c) => (
                                  <label key={c.id} className="flex items-start gap-2 text-slate-700">
                                    <input
                                      type="checkbox"
                                      checked={editClaims.includes(c.id)}
                                      onChange={() => setEditClaims((prev) => toggleId(prev, c.id))}
                                      className="mt-0.5"
                                    />
                                    <span>
                                      <span className="font-mono font-medium">{c.id}</span> · {c.subject} / {c.predicate}
                                    </span>
                                  </label>
                                ))
                              )}
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMechId(null)}
                              className="px-2 py-1 text-slate-600 hover:text-slate-900"
                            >
                              Отмена
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEditLinks(m.id)}
                              className="rounded bg-[#0f4c81] px-3 py-1 font-medium text-white hover:bg-[#0c3d69]"
                            >
                              Сохранить связи
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{langName}</div>
                      <div className="text-slate-500">{m.languageVersion}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#0f4c81]">
                      {m.axisIds.join(' · ')}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap text-slate-700">
                      {m.contextKind}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div className="flex flex-col items-end gap-1">
                        <button
                          type="button"
                          onClick={() => onJumpToClaims(m.languageId)}
                          className="text-[#0f4c81] hover:underline whitespace-nowrap"
                        >
                          {m.linkedClaimIds.length}C / {m.linkedSourceIds.length}S
                        </button>
                        {(m.linkedClaimIds.length > 0 || m.linkedSourceIds.length > 0) && (
                          <span className="max-w-[180px] text-right text-[10px] leading-snug text-slate-500 break-words">
                            {[...m.linkedClaimIds, ...m.linkedSourceIds].join(', ')}
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={`Связать источники и утверждения для ${m.id}`}
                          onClick={() => startEditLinks(m)}
                          className="font-sans text-[11px] font-medium text-slate-600 hover:text-[#0f4c81] hover:underline whitespace-nowrap"
                        >
                          {isEditingLinks ? 'Скрыть панель' : 'Связать'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <DataTagLabel tag={m.dataTag} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
