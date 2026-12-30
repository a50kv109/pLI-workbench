import { useState } from 'react';
import { getLanguageCompleteness, runL6Validation } from '../../core/engine';
import type { NavModuleId, PliWorkspaceState } from '../../core/types';
import {
  ContourStatusLabel,
  DataTagLabel,
  DeterminacyLabel,
  PageHeader,
} from '../shared/StateLabels';

interface LkuModuleProps {
  state: PliWorkspaceState;
  selectedLanguageId: string;
  onSelectLanguage: (id: string) => void;
  onNavigate: (module: NavModuleId, languageId?: string) => void;
}

type LayerId = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';

const LAYERS: Array<{ id: LayerId; title: string; responsibility: string }> = [
  { id: 'L0', title: 'Identity & Scope', responsibility: 'Идентичность языка, редакция, диалект и границы применимости снимка.' },
  { id: 'L1', title: 'Fundamental Characterization', responsibility: 'Координаты в универсальной системе UPLCM-Grid (включая AX-HOST как координату, но не среду).' },
  { id: 'L2', title: 'Mechanism Registry', responsibility: 'Конкретные механизмы и конструкции языка со связями на UPLCM.' },
  { id: 'L3', title: 'Interaction Model (LIG)', responsibility: 'Узлы, типизированные отношения и логические комбинаторы ALL_OF / ANY_OF / GUARDED_BY_HOST.' },
  { id: 'L4', title: 'Evidence & Provenance', responsibility: 'Claim, Claim Variant, Source, Evidence, Interpretation и Dispute Set.' },
  { id: 'L5', title: 'Implementation & Environment', responsibility: 'Конкретные компиляторы, интерпретаторы, VM, версии и целевые платформы.' },
  { id: 'L6', title: 'Validation & Integrity', responsibility: 'Четыре независимых контура проверки без объединения в общий статус.' },
];

export function LkuModule({
  state,
  selectedLanguageId,
  onSelectLanguage,
  onNavigate,
}: LkuModuleProps) {
  const [activeLayer, setActiveLayer] = useState<LayerId>('L0');
  const lang = state.languages.find((l) => l.id === selectedLanguageId) ?? state.languages[0];

  const langMechs = state.mechanisms.filter((m) => m.languageId === lang.id);
  const langNodes = state.ligNodes.filter((n) => n.languageId === lang.id);
  const langEdges = state.ligEdges.filter((e) => e.languageId === lang.id);
  const langClaims = state.claims.filter((c) => c.languageId === lang.id);
  const langEvidence = state.evidence.filter((ev) =>
    langClaims.some((c) => c.id === ev.claimId)
  );
  const l6 = runL6Validation(state, lang.id);
  const comp = getLanguageCompleteness(lang, state.axes);

  const countForLayer = (id: LayerId): string => {
    switch (id) {
      case 'L0': return lang.edition.split(' ')[0];
      case 'L1': return `${comp.filled}/${comp.total}`;
      case 'L2': return String(langMechs.length);
      case 'L3': return `${langNodes.length}N/${langEdges.length}E`;
      case 'L4': return `${langClaims.length}C/${langEvidence.length}E`;
      case 'L5': return String(lang.implementations.length);
      case 'L6': return '4 контура';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Language Knowledge Unit · Изоляция слоёв L0–L6"
        title="Структура LKU"
        description="Единый структурированный снимок знаний о языке. Каждый слой сохраняет самостоятельную границу ответственности и не смешивает нормативные гарантии со свойствами среды реализации."
      />

      {/* Language selector */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3" role="tablist" aria-label="Выбор языка для LKU">
        {state.languages.map((l) => (
          <button
            key={l.id}
            type="button"
            role="tab"
            aria-selected={l.id === lang.id}
            onClick={() => onSelectLanguage(l.id)}
            className={`rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              l.id === lang.id
                ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {l.name}
          </button>
        ))}
      </div>

      {/* Layer stack + Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="divide-y divide-slate-200 border border-slate-200 bg-white lg:col-span-4">
          {LAYERS.map((layer) => {
            const active = activeLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveLayer(layer.id)}
                className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                  active ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="space-y-0.5">
                  <div className={`text-xs font-semibold ${active ? 'text-[#0f4c81]' : 'text-slate-900'}`}>
                    <span className="mr-2 font-mono">{layer.id}</span>
                    {layer.title}
                  </div>
                  <p className="text-[11px] leading-snug text-slate-500">{layer.responsibility}</p>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                  {countForLayer(layer.id)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-5 border border-slate-200 bg-white p-6 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-slate-500">
                {lang.name} · {activeLayer}
              </p>
              <h2 className="text-lg font-semibold text-slate-900">
                {LAYERS.find((x) => x.id === activeLayer)?.title}
              </h2>
              <p className="text-xs text-slate-600">
                {LAYERS.find((x) => x.id === activeLayer)?.responsibility}
              </p>
            </div>
            {activeLayer === 'L2' && (
              <button type="button" onClick={() => onNavigate('mechanisms', lang.id)} className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap">
                Открыть в реестре →
              </button>
            )}
            {activeLayer === 'L3' && (
              <button type="button" onClick={() => onNavigate('lig', lang.id)} className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap">
                Открыть граф LIG →
              </button>
            )}
            {activeLayer === 'L4' && (
              <button type="button" onClick={() => onNavigate('claims', lang.id)} className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap">
                Открыть Claim & Evidence →
              </button>
            )}
            {activeLayer === 'L6' && (
              <button type="button" onClick={() => onNavigate('validation', lang.id)} className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap">
                Открыть центр валидации →
              </button>
            )}
          </div>

          {activeLayer === 'L0' && (
            <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div className="border border-slate-200 p-3.5">
                <dt className="text-slate-500">Идентификатор</dt>
                <dd className="mt-1 font-mono font-medium text-slate-900">{lang.id}</dd>
              </div>
              <div className="border border-slate-200 p-3.5">
                <dt className="text-slate-500">Редакция / версия</dt>
                <dd className="mt-1 font-medium text-slate-900">{lang.edition}</dd>
              </div>
              <div className="border border-slate-200 p-3.5">
                <dt className="text-slate-500">Диалект / профиль</dt>
                <dd className="mt-1 font-medium text-slate-900">{lang.dialect}</dd>
              </div>
              <div className="border border-slate-200 p-3.5">
                <dt className="text-slate-500">Метка достоверности</dt>
                <dd className="mt-1"><DataTagLabel tag={lang.dataTag} /></dd>
              </div>
              <div className="border border-slate-200 p-3.5 sm:col-span-2">
                <dt className="text-slate-500">Область применимости (Scope L0)</dt>
                <dd className="mt-1 leading-relaxed text-slate-800">{lang.l0ScopeNote}</dd>
              </div>
            </dl>
          )}

          {activeLayer === 'L1' && (
            <div className="divide-y divide-slate-200 border border-slate-200">
              {state.axes.map((ax) => {
                const entry = lang.axes[ax.id];
                return (
                  <div key={ax.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="font-mono text-xs font-semibold text-slate-900">{ax.id}</span>
                      <span className="ml-2 text-xs text-slate-500">{ax.titleRu}</span>
                      <p className="mt-0.5 text-xs text-slate-700">{entry.summary}</p>
                    </div>
                    <div className="shrink-0">
                      <DeterminacyLabel state={entry.state} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeLayer === 'L2' && (
            langMechs.length === 0 ? (
              <p className="text-xs text-slate-500">Механизмы для {lang.name} пока не зарегистрированы.</p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200">
                {langMechs.map((m) => (
                  <div key={m.id} className="space-y-1 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{m.name}</span>
                      <span className="font-mono text-slate-500">{m.contextKind} · <DataTagLabel tag={m.dataTag} /></span>
                    </div>
                    <p className="text-slate-600">{m.description}</p>
                    <p className="font-mono text-[11px] text-[#0f4c81]">{m.axisIds.join(' · ')}</p>
                  </div>
                ))}
              </div>
            )
          )}

          {activeLayer === 'L3' && (
            <div className="space-y-4 text-xs">
              <p className="text-slate-600">
                В подграфе {lang.name} зарегистрировано <strong className="font-mono tabular-nums">{langNodes.length}</strong> узлов и <strong className="font-mono tabular-nums">{langEdges.length}</strong> связей.
              </p>
              {langEdges.length === 0 ? (
                <p className="text-slate-500">Взаимодействия LIG для данного языка ещё не добавлены.</p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200">
                  {langEdges.map((e) => (
                    <div key={e.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 font-mono">
                      <span className="text-slate-800">{e.from}</span>
                      <span className="text-[#0f4c81] font-semibold">—[{e.type}]→</span>
                      <span className="text-slate-800">{e.to}</span>
                      {e.condition && <span className="font-sans text-slate-500">({e.condition})</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeLayer === 'L4' && (
            langClaims.length === 0 ? (
              <p className="text-xs text-slate-500">Утверждения Claim для {lang.name} ещё не созданы.</p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200">
                {langClaims.map((c) => (
                  <div key={c.id} className="space-y-1 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-900">{c.id} · {c.subject} / {c.predicate}</span>
                      <DeterminacyLabel state={c.determinacy} />
                    </div>
                    <p className="text-slate-700">{c.statement}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      Scope: {c.anchorScope} · Sources: {c.sourceIds.length} · Evidence: {c.evidenceIds.length}
                    </p>
                  </div>
                ))}
              </div>
            )
          )}

          {activeLayer === 'L5' && (
            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Слой L5 фиксирует конкретные реализации и платформы. Его нельзя смешивать с координатой <span className="font-mono font-medium">AX-HOST</span> в слое L1.
              </p>
              {lang.implementations.length === 0 ? (
                <p className="text-slate-500">Конкретные реализации не добавлены.</p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200">
                  {lang.implementations.map((impl) => (
                    <div key={impl.id} className="space-y-1 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{impl.name} ({impl.version})</span>
                        <span className="font-mono text-slate-500">{impl.kind} · <DataTagLabel tag={impl.dataTag} /></span>
                      </div>
                      <p className="text-slate-600">Платформа: {impl.targetHost}</p>
                      <p className="text-slate-500">{impl.notes}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeLayer === 'L6' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([l6.STRUCTURAL, l6.SEMANTIC, l6.EVIDENCE, l6.CONFORMANCE]).map((c) => (
                <div key={c.contour} className="space-y-1.5 border border-slate-200 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-slate-500">{c.contour}</span>
                    <ContourStatusLabel status={c.status} />
                  </div>
                  <p className="font-semibold text-slate-900">{c.titleRu}</p>
                  <p className="font-mono tabular-nums text-slate-600">
                    ош.: {c.errors} · пред.: {c.warnings} · инфо: {c.infoCount} · вопр.: {c.openQuestions}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
