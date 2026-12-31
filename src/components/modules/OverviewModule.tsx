import { ArrowRight } from 'lucide-react';
import {
  computeProfileThreeDimensions,
  computeWorkspaceMetrics,
  runL6Validation,
} from '../../core/engine';
import type { NavModuleId, PliWorkspaceState } from '../../core/types';
import {
  AuditVerdictLabel,
  ContourStatusLabel,
  DataTagLabel,
  PageHeader,
} from '../shared/StateLabels';

interface OverviewModuleProps {
  state: PliWorkspaceState;
  onNavigate: (module: NavModuleId, languageId?: string) => void;
}

export function OverviewModule({ state, onNavigate }: OverviewModuleProps) {
  const metrics = computeWorkspaceMetrics(state);
  const contours = runL6Validation(state);
  const contourList = [
    contours.STRUCTURAL,
    contours.SEMANTIC,
    contours.EVIDENCE,
    contours.CONFORMANCE,
  ];

  const fourRemarks = state.auditItems.filter((a) => a.roundNoteRef);

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="PLI Foundation 0.6.2 · Исследовательский пакет · Этап проверки сценариев"
        title="Обзор архитектуры Programming Language Intelligence"
        description="Среда отображает фактическое состояние универсальной модели, языковых профилей, доказательной базы и четырёх независимых контуров L6. Иллюстративные записи явно помечены как DEMO."
        actions={
          <button
            type="button"
            onClick={() => onNavigate('validation')}
            className="inline-flex items-center gap-2 rounded-md bg-[#0f4c81] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0c3d69] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81]"
          >
            Открыть центр валидации
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        }
      />

      {/* Primary real metrics grid - flat hairline layout, zero nested cards */}
      <section aria-label="Фактические показатели модели" className="grid grid-cols-2 border border-slate-200 bg-white lg:grid-cols-4">
        <div className="border-b border-r border-slate-200 p-5 lg:border-b-0">
          <p className="text-xs font-medium text-slate-500">Языковые профили</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900">
            {metrics.languagesCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {metrics.filledAxisSlots} заполнено · {metrics.unknownAxisSlots} UNKNOWN / INSUFF
          </p>
        </div>

        <div className="border-b border-slate-200 p-5 lg:border-b-0 lg:border-r">
          <p className="text-xs font-medium text-slate-500">Координаты UPLCM-Grid</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900">
            {metrics.axesCount}
            <span className="ml-2 font-sans text-xs font-normal text-slate-500">
              осей
            </span>
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {metrics.projectionsCount} проекций · {metrics.openAxesCount} OPEN_ISSUE
          </p>
        </div>

        <div className="border-r border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Механизмы и утверждения</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900">
            {metrics.mechanismsCount}
            <span className="mx-1.5 font-sans text-lg font-normal text-slate-300">/</span>
            {metrics.claimsCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {metrics.evidenceCount} Evidence · {metrics.demoRecordsCount} DEMO-записей
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Открытые вопросы и ADR</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900">
            {metrics.openQuestionsCount}
            <span className="mx-1.5 font-sans text-lg font-normal text-slate-300">/</span>
            {metrics.adrsCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {metrics.activeDisputeSetsCount} {metrics.activeDisputeSetsCount === 1 ? 'активный Dispute Set' : 'активных Dispute Set'}
          </p>
        </div>
      </section>

      {/* Four independent L6 validation contours */}
      <section aria-labelledby="l6-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="l6-heading" className="text-base font-semibold text-slate-900">
            Четыре независимых контура проверки L6
          </h2>
          <p className="text-xs text-slate-500">
            Не объединяются в общий статус LKU · DRIFT является диагностическим флагом
          </p>
        </div>
        <div className="grid grid-cols-1 border border-slate-200 bg-white sm:grid-cols-2 xl:grid-cols-4">
          {contourList.map((c, idx) => (
            <button
              key={c.contour}
              type="button"
              onClick={() => onNavigate('validation')}
              className={`group flex flex-col items-start gap-2 p-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0f4c81] ${
                idx < 3 ? 'border-b border-slate-200 xl:border-b-0 xl:border-r' : ''
              } ${idx === 1 ? 'sm:border-r-0 xl:border-r' : ''} ${
                idx === 0 || idx === 2 ? 'sm:border-r' : ''
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-500">{c.contour}</span>
                <ContourStatusLabel status={c.status} />
              </div>
              <p className="text-sm font-medium text-slate-900 group-hover:text-[#0f4c81]">
                {c.titleRu}
              </p>
              <p className="font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap">
                {c.errors} ош. · {c.warnings} пред. · {c.infoCount} инфо · {c.openQuestions} вопр.
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Main split: Languages & Round 6.2 key audit remarks */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <section aria-labelledby="langs-heading" className="space-y-3 xl:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="langs-heading" className="text-base font-semibold text-slate-900">
              Исследовательские профили языков
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('profiles')}
              className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap shrink-0"
            >
              Все профили →
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Язык</th>
                  <th className="px-4 py-3 whitespace-nowrap">Редакция / Scope</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Опр. / Покр. / Вериф.</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Мех.</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">LKU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {state.languages.map((lang) => {
                  const dims = computeProfileThreeDimensions(state, lang.id);
                  const mechCount = state.mechanisms.filter((m) => m.languageId === lang.id).length;
                  return (
                    <tr key={lang.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{lang.name}</div>
                        <div className="text-xs text-slate-500">
                          {lang.implementations.length} L5 · <DataTagLabel tag={lang.dataTag} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {lang.edition}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        <div>
                          {dims.determinedCount} / {dims.axesWithClaimsCount} / {dims.determinateWithVerifiedEvidenceCount}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          из {dims.totalAxes} · {dims.unknownOrInsuffCount} UNK
                          {dims.determinateWithoutEvidenceCount > 0 && (
                            <span className="ml-1 text-amber-800">
                              · {dims.determinateWithoutEvidenceCount} без Ev
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {mechCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate('lku', lang.id)}
                          className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap shrink-0"
                        >
                          LKU →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Профили разделяют три независимых измерения: Опр. (DETERMINATE, L1) / Покр. (оси с Claim, L4) / Вериф. (Claim проходит canVerifyClaim(), наличие scopeCoverage без формальной проверки anchorScope). Неизученные координаты имеют статус UNKNOWN или INSUFFICIENT_DATA.
          </p>
        </section>

        <section aria-labelledby="remarks-heading" className="space-y-3 xl:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="remarks-heading" className="text-base font-semibold text-slate-900">
              Четыре замечания Раунда 6.2
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('architecture')}
              className="text-xs font-medium text-[#0f4c81] hover:underline whitespace-nowrap shrink-0"
            >
              ADR и вопросы →
            </button>
          </div>
          <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
            {fourRemarks.map((item) => (
              <div key={item.id} className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">
                    Замечание {item.roundNoteRef}
                  </span>
                  <AuditVerdictLabel verdict={item.verdict} />
                </div>
                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                <p className="text-xs leading-relaxed text-slate-600">{item.proposedAction}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Nine Foundation 0.6.2 documents status */}
      <section aria-labelledby="docs-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="docs-heading" className="text-base font-semibold text-slate-900">
            Комплект PLI Foundation 0.6.2 (9 документов)
          </h2>
          <p className="text-xs text-slate-500">
            Стартовая архитектурная основа · изменения фиксируются через ADR
          </p>
        </div>
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Документ</th>
                <th className="px-4 py-2.5">Назначение</th>
                <th className="px-4 py-2.5">Статус</th>
                <th className="px-4 py-2.5">Примечание</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.foundationDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5">
                    <div className="font-mono font-medium text-slate-900">{doc.filename}</div>
                    <div className="text-slate-500">{doc.titleRu}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{doc.role}</td>
                  <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                    <span
                      className={
                        doc.status === 'RESTORED'
                          ? 'text-teal-800'
                          : doc.status === 'NEEDS_REVIEW'
                            ? 'text-amber-800'
                            : 'text-slate-600'
                      }
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{doc.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
