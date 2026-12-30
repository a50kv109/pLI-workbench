import { useState } from 'react';
import { Copy, Download, Plus, RotateCcw } from 'lucide-react';
import { exportSummaryToYaml, getNextAdrId, validateImportBundle } from '../../core/engine';
import type {
  AdrRecord,
  OpenQuestionRecord,
  PliWorkspaceState,
} from '../../core/types';
import { PageHeader } from '../shared/StateLabels';

interface ArchitectureModuleProps {
  state: PliWorkspaceState;
  onAddAdr: (adr: AdrRecord) => void;
  onAddOpenQuestion: (oq: OpenQuestionRecord) => void;
  onImportState: (next: PliWorkspaceState) => void;
  onResetState: () => void;
}

export function ArchitectureModule({
  state,
  onAddAdr,
  onAddOpenQuestion,
  onImportState,
  onResetState,
}: ArchitectureModuleProps) {
  const [tab, setTab] = useState<'adrs' | 'questions' | 'epistemic' | 'export'>('adrs');

  // ADR form
  const [adrTitle, setAdrTitle] = useState('');
  const [adrContext, setAdrContext] = useState('');
  const [adrDecision, setAdrDecision] = useState('');
  const [adrRationale, setAdrRationale] = useState('');

  // Open Question form
  const [oqTitle, setOqTitle] = useState('');
  const [oqComp, setOqComp] = useState('UPLCM-Grid');
  const [oqDesc, setOqDesc] = useState('');

  // Export/Import
  const [exportFormat, setExportFormat] = useState<'json' | 'yaml'>('json');
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const exportPayload =
    exportFormat === 'json'
      ? JSON.stringify(state, null, 2)
      : exportSummaryToYaml(state);

  function handleAddAdr(e: React.FormEvent) {
    e.preventDefault();
    if (!adrTitle.trim() || !adrDecision.trim() || !adrRationale.trim()) return;
    const id = getNextAdrId(state.adrs);
    onAddAdr({
      id,
      title: adrTitle.trim(),
      status: 'PROPOSED',
      date: new Date().toISOString().slice(0, 10),
      context: adrContext.trim() || 'Зафиксировано в рабочей среде PLI.',
      decision: adrDecision.trim(),
      rationale: adrRationale.trim(),
      linkedDocs: ['ADR_LOG.md'],
    });
    setAdrTitle('');
    setAdrContext('');
    setAdrDecision('');
    setAdrRationale('');
  }

  function handleAddOq(e: React.FormEvent) {
    e.preventDefault();
    if (!oqTitle.trim() || !oqDesc.trim()) return;
    onAddOpenQuestion({
      id: `OQ-${String(state.openQuestions.length + 1).padStart(3, '0')}`,
      title: oqTitle.trim(),
      component: oqComp,
      severity: 'RESEARCH',
      status: 'OPEN',
      description: oqDesc.trim(),
    });
    setOqTitle('');
    setOqDesc('');
  }

  function handleCopy() {
    navigator.clipboard?.writeText(exportPayload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function handleDownload() {
    const blob = new Blob([exportPayload], {
      type: exportFormat === 'json' ? 'application/json' : 'text/yaml',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pli-foundation-0-6-2.${exportFormat}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport() {
    const res = validateImportBundle(importText);
    if (!res.ok || !res.state) {
      setImportFeedback({ ok: false, msg: res.error || 'Некорректный снимок.' });
      return;
    }
    onImportState(res.state);
    setImportFeedback({ ok: true, msg: 'Снимок данных проверен и загружен в рабочую среду.' });
    setImportText('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль H · История решений, открытые вопросы и переносимый репозиторий"
        title="Исследование архитектуры и ADR"
        description="Все фундаментальные изменения PLI должны иметь обоснование, трассируемость к документам и новую запись ADR. Поддерживается полный экспорт/импорт JSON и сводный экспорт YAML (без импорта YAML на данном этапе)."
      />

      <div className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1" role="tablist">
        {[
          { id: 'adrs', label: `Журнал ADR (${state.adrs.length})` },
          { id: 'questions', label: `Открытые вопросы (${state.openQuestions.length})` },
          { id: 'epistemic', label: `Словарь (замечание 2.3)` },
          { id: 'export', label: 'JSON / YAML экспорт' },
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

      {tab === 'adrs' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-7">
            {state.adrs.map((adr) => (
              <article key={adr.id} className="space-y-2.5 border border-slate-200 bg-white p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#0f4c81]">{adr.id} · {adr.date}</span>
                  <span className={`font-mono font-medium ${adr.status === 'ACCEPTED' ? 'text-teal-800' : 'text-amber-800'}`}>
                    {adr.status}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{adr.title}</h3>
                <p className="text-slate-600"><strong className="text-slate-800">Контекст:</strong> {adr.context}</p>
                <p className="text-slate-800"><strong>Решение:</strong> {adr.decision}</p>
                <p className="text-slate-600"><strong className="text-slate-800">Обоснование:</strong> {adr.rationale}</p>
                <p className="font-mono text-[11px] text-slate-500">Документы: {adr.linkedDocs.join(', ')}</p>
              </article>
            ))}
          </div>

          <form onSubmit={handleAddAdr} className="space-y-3 border border-slate-200 bg-white p-5 xl:col-span-5">
            <h2 className="text-sm font-semibold text-slate-900">Предложить новую запись ADR</h2>
            <p className="text-xs text-slate-500">Предыдущая история решений сохраняется неизменной.</p>
            <div>
              <label htmlFor="adr-title" className="block text-xs font-medium text-slate-700">Заголовок *</label>
              <input id="adr-title" type="text" value={adrTitle} onChange={(e) => setAdrTitle(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="adr-ctx" className="block text-xs font-medium text-slate-700">Контекст</label>
              <textarea id="adr-ctx" rows={2} value={adrContext} onChange={(e) => setAdrContext(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="adr-dec" className="block text-xs font-medium text-slate-700">Предлагаемое решение *</label>
              <textarea id="adr-dec" rows={2} value={adrDecision} onChange={(e) => setAdrDecision(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="adr-rat" className="block text-xs font-medium text-slate-700">Обоснование *</label>
              <textarea id="adr-rat" rows={2} value={adrRationale} onChange={(e) => setAdrRationale(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Зарегистрировать ADR (PROPOSED)
            </button>
          </form>
        </div>
      )}

      {tab === 'questions' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="divide-y divide-slate-200 border border-slate-200 bg-white xl:col-span-7">
            {state.openQuestions.map((oq) => (
              <div key={oq.id} className="space-y-1.5 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                  <span className="font-semibold text-slate-900">{oq.id} · {oq.component}</span>
                  <span className="text-amber-800">{oq.severity} · {oq.status}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{oq.title}</h3>
                <p className="leading-relaxed text-slate-600">{oq.description}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddOq} className="space-y-3 border border-slate-200 bg-white p-5 xl:col-span-5">
            <h2 className="text-sm font-semibold text-slate-900">Добавить открытый вопрос</h2>
            <div>
              <label htmlFor="oq-title" className="block text-xs font-medium text-slate-700">Вопрос *</label>
              <input id="oq-title" type="text" value={oqTitle} onChange={(e) => setOqTitle(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="oq-comp" className="block text-xs font-medium text-slate-700">Компонент</label>
              <input id="oq-comp" type="text" value={oqComp} onChange={(e) => setOqComp(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="oq-desc" className="block text-xs font-medium text-slate-700">Описание *</label>
              <textarea id="oq-desc" rows={3} value={oqDesc} onChange={(e) => setOqDesc(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="w-full rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]">
              Зафиксировать вопрос
            </button>
          </form>
        </div>
      )}

      {tab === 'epistemic' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Проверка пересечений эпистемических словарей (Замечание 2.3 Раунда 6.2). Первое понятие относится к происхождению утверждения (<span className="font-mono">Origin</span>), второе — к способу обоснования (<span className="font-mono">JustificationMethod</span>).
          </p>
          {state.epistemicChecks.map((ep) => (
            <div key={ep.id} className="space-y-3 border border-slate-200 bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <h3 className="font-mono text-sm font-semibold text-slate-900">
                  {ep.pair[0]} <span className="font-sans font-normal text-slate-400">vs</span> {ep.pair[1]}
                </h3>
                <span className="font-mono text-[11px] text-slate-500">{ep.layer}</span>
              </div>
              <p className="leading-relaxed text-slate-700"><strong>Граница:</strong> {ep.boundaryRule}</p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="border border-slate-200 bg-slate-50 p-3 text-slate-700">{ep.exampleA}</div>
                <div className="border border-slate-200 bg-slate-50 p-3 text-slate-700">{ep.exampleB}</div>
              </div>
              <p className="text-amber-900"><strong>Риск смешения:</strong> {ep.riskIfMerged}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'export' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex gap-1 rounded border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setExportFormat('json')}
                  className={`rounded px-3 py-1 font-mono text-xs ${exportFormat === 'json' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                >
                  JSON (полный снимок)
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat('yaml')}
                  className={`rounded px-3 py-1 font-mono text-xs ${exportFormat === 'yaml' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                >
                  YAML (только сводка)
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copied ? 'Скопировано' : 'Копировать'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded bg-[#0f4c81] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0c3d69]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Скачать .{exportFormat}
                </button>
              </div>
            </div>
            <pre className="max-h-[420px] overflow-auto border border-slate-200 bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-100">
              {exportPayload}
            </pre>
          </div>

          <div className="space-y-4 xl:col-span-5">
            <div className="space-y-3 border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Импорт снимка JSON</h2>
              <p className="text-xs text-slate-600">
                Перед заменой состояния проверяются все обязательные разделы снимка (17 массивов и версии схемы). Импорт YAML пока не реализован — для полного восстановления используйте JSON.
              </p>
              <textarea
                rows={8}
                aria-label="JSON для импорта"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{"schemaVersion": "0.6.2-draft", ...}'
                className="w-full rounded border border-slate-300 p-3 font-mono text-[11px]"
              />
              {importFeedback && (
                <p className={`text-xs font-medium ${importFeedback.ok ? 'text-teal-800' : 'text-rose-700'}`}>
                  {importFeedback.msg}
                </p>
              )}
              <button
                type="button"
                onClick={handleImport}
                className="w-full rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c3d69]"
              >
                Проверить и импортировать
              </button>
            </div>

            <div className="flex items-center justify-between border border-slate-200 bg-white p-4 text-xs">
              <span className="text-slate-600">Сбросить локальные изменения к исходному PLI 0.6.2</span>
              <button
                type="button"
                onClick={onResetState}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Сброс
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
