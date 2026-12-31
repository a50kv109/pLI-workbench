import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  computeProfileThreeDimensions,
  getLanguageCompleteness,
} from '../../core/engine';
import type { GuardResult } from '../../core/engine';
import type {
  AxisCoordinateEntry,
  AxisId,
  DataOriginTag,
  DeterminacyState,
  ImplementationContext,
  LanguageProfile,
  PliWorkspaceState,
} from '../../core/types';
import { DataTagLabel, DeterminacyLabel, PageHeader } from '../shared/StateLabels';

interface ProfilesModuleProps {
  state: PliWorkspaceState;
  selectedLanguageId: string;
  onSelectLanguage: (id: string) => void;
  onCreateLanguage: (profile: { name: string; edition: string; dialect: string; paradigmSummary: string; l0ScopeNote: string }) => void;
  onUpdateAxisEntry: (languageId: string, axisId: AxisId, entry: AxisCoordinateEntry) => GuardResult;
  onAddImplementation: (languageId: string, impl: ImplementationContext) => void;
  onOpenLku: (languageId: string) => void;
}

export function ProfilesModule({
  state,
  selectedLanguageId,
  onSelectLanguage,
  onCreateLanguage,
  onUpdateAxisEntry,
  onAddImplementation,
  onOpenLku,
}: ProfilesModuleProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [edition, setEdition] = useState('');
  const [dialect, setDialect] = useState('');
  const [paradigm, setParadigm] = useState('');
  const [scopeNote, setScopeNote] = useState('');
  const [formError, setFormError] = useState('');

  // Inline axis edit
  const [editingAxisId, setEditingAxisId] = useState<AxisId | null>(null);
  const [editState, setEditState] = useState<DeterminacyState>('UNKNOWN');
  const [editSummary, setEditSummary] = useState('');
  const [editNorm, setEditNorm] = useState('');
  const [editImpl, setEditImpl] = useState('');
  const [editTag, setEditTag] = useState<DataOriginTag>('DRAFT');
  const [axisGuardError, setAxisGuardError] = useState<string[]>([]);

  // Add L5 implementation
  const [showAddImpl, setShowAddImpl] = useState(false);
  const [implName, setImplName] = useState('');
  const [implKind, setImplKind] = useState<ImplementationContext['kind']>('COMPILER');
  const [implVersion, setImplVersion] = useState('');
  const [implHost, setImplHost] = useState('');

  const activeLang: LanguageProfile | undefined =
    state.languages.find((l) => l.id === selectedLanguageId) ?? state.languages[0];

  function handleCreateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Укажите название языка программирования.');
      return;
    }
    onCreateLanguage({
      name: name.trim(),
      edition: edition.trim() || 'Редакция не зафиксирована',
      dialect: dialect.trim() || 'Стандартный профиль',
      paradigmSummary: paradigm.trim() || 'Не классифицирован',
      l0ScopeNote:
        scopeNote.trim() ||
        'Профиль создан по универсальной схеме PLI. Все оси честно инициализированы статусом UNKNOWN.',
    });
    setName('');
    setEdition('');
    setDialect('');
    setParadigm('');
    setScopeNote('');
    setFormError('');
    setShowCreate(false);
  }

  function startEditAxis(entry: AxisCoordinateEntry) {
    setEditingAxisId(entry.axisId);
    setEditState(entry.state);
    setEditSummary(entry.summary);
    setEditNorm(entry.normativeNote);
    setEditImpl(entry.implementationNote);
    setEditTag(entry.dataTag);
    setAxisGuardError([]);
  }

  function saveEditAxis(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLang || !editingAxisId) return;
    const result = onUpdateAxisEntry(activeLang.id, editingAxisId, {
      axisId: editingAxisId,
      state: editState,
      summary: editSummary.trim() || 'Без описания.',
      normativeNote: editNorm.trim(),
      implementationNote: editImpl.trim(),
      dataTag: editTag,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    if (!result.allowed) {
      setAxisGuardError(result.reasons);
      return;
    }
    setAxisGuardError([]);
    setEditingAxisId(null);
  }

  function handleAddImplSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLang || !implName.trim()) return;
    onAddImplementation(activeLang.id, {
      id: `impl-${Date.now()}`,
      name: implName.trim(),
      kind: implKind,
      version: implVersion.trim() || 'не указана',
      targetHost: implHost.trim() || 'не указан',
      notes: 'Запись слоя L5 (отделена от нормативной модели языка L1).',
      dataTag: 'DRAFT',
    });
    setImplName('');
    setImplVersion('');
    setImplHost('');
    setShowAddImpl(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль C · Универсальная структура паспорта языка"
        title="Языковые профили"
        description="Любой язык описывается в единых координатах UPLCM-Grid без изменения ядра PLI. Добавление нового языка создаёт чистый профиль со статусом UNKNOWN для всех осей."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0c3d69] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Создать профиль
          </button>
        }
      />

      {showCreate && (
        <form onSubmit={handleCreateProfile} className="space-y-4 border border-slate-300 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Новый языковой профиль (универсальная схема)</h2>
            <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-slate-500 hover:text-slate-900">
              Отмена
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="lang-name" className="block text-xs font-medium text-slate-700">Название языка *</label>
              <input
                id="lang-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Go, Haskell, Zig"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="lang-edition" className="block text-xs font-medium text-slate-700">Редакция / версия</label>
              <input
                id="lang-edition"
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="Например: Go 1.24 Spec"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="lang-dialect" className="block text-xs font-medium text-slate-700">Диалект / профиль</label>
              <input
                id="lang-dialect"
                type="text"
                value={dialect}
                onChange={(e) => setDialect(e.target.value)}
                placeholder="Standard"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="lang-paradigm" className="block text-xs font-medium text-slate-700">Краткая характеристика</label>
              <input
                id="lang-paradigm"
                type="text"
                value={paradigm}
                onChange={(e) => setParadigm(e.target.value)}
                placeholder="Системный, статически типизированный..."
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="lang-scope" className="block text-xs font-medium text-slate-700">Примечание области видимости (L0)</label>
              <input
                id="lang-scope"
                type="text"
                value={scopeNote}
                onChange={(e) => setScopeNote(e.target.value)}
                placeholder="Границы применимости паспорта"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>
          {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}
          <div className="flex justify-end">
            <button type="submit" className="rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]">
              Добавить профиль в PLI
            </button>
          </div>
        </form>
      )}

      {/* Horizontal language selector */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3" role="tablist" aria-label="Выбор языка">
        {state.languages.map((lang) => {
          const active = activeLang?.id === lang.id;
          const comp = getLanguageCompleteness(lang, state.axes);
          return (
            <button
              key={lang.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                onSelectLanguage(lang.id);
                setEditingAxisId(null);
              }}
              className={`rounded-md border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lang.name}
              <span className={`ml-2 font-mono text-[11px] tabular-nums ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                {comp.filled}/{comp.total}
              </span>
            </button>
          );
        })}
      </div>

      {activeLang && (() => {
        const dims = computeProfileThreeDimensions(state, activeLang.id);
        return (
        <div className="space-y-6">
          {/* Passport summary */}
          <div className="grid grid-cols-1 gap-6 border border-slate-200 bg-white p-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono">{activeLang.id}</span>
                <span aria-hidden="true">·</span>
                <span>{activeLang.dialect}</span>
                <span aria-hidden="true">·</span>
                <DataTagLabel tag={activeLang.dataTag} />
              </div>
              <h2 className="text-xl font-semibold text-slate-900">{activeLang.name}</h2>
              <p className="text-xs text-slate-600">Редакция: {activeLang.edition}</p>
              <p className="text-sm text-slate-700">{activeLang.l0ScopeNote}</p>
            </div>
            <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-medium text-slate-500">Determination</p>
                  <p className="font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {dims.determinedCount}/{dims.totalAxes}
                  </p>
                  <p className="text-[11px] leading-snug text-slate-500 tabular-nums">
                    опр. осей (гип./спорн.: {dims.hypothesisOrAmbiguousCount + dims.disputedCount})
                  </p>
                </div>
                <div className="space-y-1 border-l border-slate-200 pl-3">
                  <p className="font-medium text-slate-500">Coverage</p>
                  <p className="font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {dims.axesWithClaimsCount}/{dims.totalAxes}
                  </p>
                  <p className={`text-[11px] leading-snug tabular-nums ${dims.determinateWithoutEvidenceCount > 0 ? 'font-medium text-amber-800' : 'text-slate-500'}`}>
                    {dims.determinateWithoutEvidenceCount > 0
                      ? `${dims.determinateWithoutEvidenceCount} DET без Evidence`
                      : `с Claim (${dims.determinateWithEvidenceCount}/${dims.determinedCount} DET)`}
                  </p>
                </div>
                <div className="space-y-1 border-l border-slate-200 pl-3">
                  <p className="font-medium text-slate-500">Verification</p>
                  <p className="font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {dims.determinateWithVerifiedEvidenceCount}/{dims.totalAxes}
                  </p>
                  <p className={`text-[11px] leading-snug tabular-nums ${dims.blockedByClaimDeterminateCount > 0 ? 'font-medium text-amber-800' : 'text-slate-500'}`}>
                    {dims.blockedByClaimDeterminateCount > 0
                      ? `canVerifyClaim · ${dims.blockedByClaimDeterminateCount} блок. · ${dims.demoOrDraftDeterminateCount} DEMO/DRAFT`
                      : `canVerifyClaim · ${dims.demoOrDraftDeterminateCount} DEMO/DRAFT`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-[11px] text-slate-500">
                  Определённость, покрытие и верификация учитываются раздельно. Проверяется наличие scopeCoverage (не совпадение anchorScope).
                </p>
                <button
                  type="button"
                  onClick={() => onOpenLku(activeLang.id)}
                  className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Просмотреть LKU L0–L6
                </button>
              </div>
            </div>
          </div>

          {/* Axis matrix */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Координаты по осям UPLCM-Grid (слой L1)</h3>
            <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
              {state.axes.map((axis) => {
                const entry = activeLang.axes[axis.id];
                const isEditing = editingAxisId === axis.id;
                const support = dims.axes.find((a) => a.axisId === axis.id);
                return (
                  <div key={axis.id} className="p-4">
                    {!isEditing ? (
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-1.5 md:max-w-3xl">
                          <div className="flex flex-wrap items-center gap-2.5 text-xs">
                            <span className="font-mono font-semibold text-slate-900">{axis.id}</span>
                            <span className="text-slate-500">{axis.titleRu}</span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <DeterminacyLabel state={entry.state} />
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <DataTagLabel tag={entry.dataTag} />
                            {support && support.supportLevel === 'UNSUPPORTED' && (
                              <span className="font-mono text-[11px] font-medium text-amber-800">
                                · Нет Claim/Evidence
                              </span>
                            )}
                            {support && support.supportLevel === 'CLAIM_NOT_VERIFIABLE' && (
                              <span className="font-mono text-[11px] font-medium text-amber-800">
                                · Claim не проходит canVerifyClaim ({support.verifiedEvidenceCount} VERIFIED E)
                              </span>
                            )}
                            {support && support.supportLevel === 'DEMO_OR_DRAFT' && (
                              <span className="font-mono text-[11px] text-slate-500">
                                · Опора: DEMO/DRAFT ({support.evidenceCount}E)
                              </span>
                            )}
                            {support && support.supportLevel === 'VERIFIED' && (
                              <span className="font-mono text-[11px] font-medium text-teal-800">
                                · Подтв. ({support.verifiedClaimCount}C · {support.verifiedEvidenceCount}E, scopeCoverage заполнен)
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-800">{entry.summary}</p>
                          {(entry.normativeNote || entry.implementationNote) && (
                            <div className="grid grid-cols-1 gap-2 pt-1 text-xs md:grid-cols-2">
                              {entry.normativeNote && (
                                <p className="text-slate-600">
                                  <span className="font-medium text-slate-800">Норматив: </span>
                                  {entry.normativeNote}
                                </p>
                              )}
                              {entry.implementationNote && (
                                <p className="text-slate-600">
                                  <span className="font-medium text-slate-800">Реализация (L5): </span>
                                  {entry.implementationNote}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditAxis(entry)}
                          className="self-start text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap shrink-0"
                        >
                          Редактировать
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={saveEditAxis} className="space-y-3 bg-slate-50 p-4 border border-slate-200">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            Редактирование {axis.id} ({activeLang.name})
                          </span>
                          <button type="button" onClick={() => setEditingAxisId(null)} className="text-xs text-slate-500 hover:text-slate-900">
                            Отмена
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <label htmlFor={`st-${axis.id}`} className="block text-xs font-medium text-slate-700">Состояние определённости</label>
                            <select
                              id={`st-${axis.id}`}
                              value={editState}
                              onChange={(e) => setEditState(e.target.value as DeterminacyState)}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                            >
                              <option value="UNKNOWN">UNKNOWN</option>
                              <option value="INSUFFICIENT_DATA">INSUFFICIENT_DATA</option>
                              <option value="HYPOTHESIS">HYPOTHESIS</option>
                              <option value="AMBIGUOUS">AMBIGUOUS</option>
                              <option value="DISPUTED">DISPUTED</option>
                              <option value="DETERMINATE">DETERMINATE</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor={`tag-${axis.id}`} className="block text-xs font-medium text-slate-700">Метка достоверности данных</label>
                            <select
                              id={`tag-${axis.id}`}
                              value={editTag}
                              onChange={(e) => setEditTag(e.target.value as DataOriginTag)}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                            >
                              <option value="DRAFT">DRAFT</option>
                              <option value="DEMO">DEMO</option>
                              <option value="VERIFIED">VERIFIED</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label htmlFor={`sum-${axis.id}`} className="block text-xs font-medium text-slate-700">Краткая формулировка</label>
                          <textarea
                            id={`sum-${axis.id}`}
                            rows={2}
                            value={editSummary}
                            onChange={(e) => setEditSummary(e.target.value)}
                            className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <label htmlFor={`norm-${axis.id}`} className="block text-xs font-medium text-slate-700">Нормативное свойство (спецификация языка)</label>
                            <input
                              id={`norm-${axis.id}`}
                              type="text"
                              value={editNorm}
                              onChange={(e) => setEditNorm(e.target.value)}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                          <div>
                            <label htmlFor={`impl-${axis.id}`} className="block text-xs font-medium text-slate-700">Поведение реализации (слой L5)</label>
                            <input
                              id={`impl-${axis.id}`}
                              type="text"
                              value={editImpl}
                              onChange={(e) => setEditImpl(e.target.value)}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                        </div>
                        {axisGuardError.length > 0 && (
                          <div role="alert" className="space-y-1 border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                            <p className="font-semibold">Невозможно сохранить статус VERIFIED:</p>
                            {axisGuardError.map((msg, i) => (
                              <p key={i}>• {msg}</p>
                            ))}
                          </div>
                        )}
                        <div className="flex justify-end">
                          <button type="submit" className="rounded-md bg-[#0f4c81] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0c3d69]">
                            Сохранить координату
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* L5 Implementations */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Контекст реализации и среды (L5 — отдельно от AX-HOST)</h3>
              <button
                type="button"
                onClick={() => setShowAddImpl((v) => !v)}
                className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap shrink-0"
              >
                + Добавить реализацию L5
              </button>
            </div>
            {showAddImpl && (
              <form onSubmit={handleAddImplSubmit} className="grid grid-cols-1 gap-3 border border-slate-300 bg-white p-4 md:grid-cols-4">
                <input
                  type="text"
                  value={implName}
                  onChange={(e) => setImplName(e.target.value)}
                  placeholder="Название (напр. GCC, PyPy)"
                  className="rounded border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={implKind}
                  onChange={(e) => setImplKind(e.target.value as ImplementationContext['kind'])}
                  className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="COMPILER">COMPILER</option>
                  <option value="VM_RUNTIME">VM_RUNTIME</option>
                  <option value="INTERPRETER">INTERPRETER</option>
                  <option value="TOOLCHAIN">TOOLCHAIN</option>
                </select>
                <input
                  type="text"
                  value={implVersion}
                  onChange={(e) => setImplVersion(e.target.value)}
                  placeholder="Версия"
                  className="rounded border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={implHost}
                    onChange={(e) => setImplHost(e.target.value)}
                    placeholder="Платформа / ABI"
                    className="w-full rounded border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded bg-[#0f4c81] px-3 py-2 text-xs font-medium text-white shrink-0">
                    OK
                  </button>
                </div>
              </form>
            )}
            <div className="overflow-x-auto border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Реализация</th>
                    <th className="px-4 py-2.5">Тип</th>
                    <th className="px-4 py-2.5">Версия</th>
                    <th className="px-4 py-2.5">Целевая среда</th>
                    <th className="px-4 py-2.5">Метка</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {activeLang.implementations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-4 text-slate-500">
                        Конкретные реализации L5 ещё не зарегистрированы.
                      </td>
                    </tr>
                  ) : (
                    activeLang.implementations.map((impl) => (
                      <tr key={impl.id}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{impl.name}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">{impl.kind}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">{impl.version}</td>
                        <td className="px-4 py-2.5 text-slate-600">{impl.targetHost}</td>
                        <td className="px-4 py-2.5"><DataTagLabel tag={impl.dataTag} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}
