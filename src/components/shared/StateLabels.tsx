import type {
  AuditVerdict,
  ContourSummary,
  DataOriginTag,
  DeterminacyState,
} from '../../core/types';

export function DeterminacyLabel({ state }: { state: DeterminacyState }) {
  const styles: Record<DeterminacyState, { cls: string; glyph: string; label: string }> = {
    DETERMINATE: { cls: 'text-teal-800', glyph: '●', label: 'DETERMINATE' },
    HYPOTHESIS: { cls: 'text-sky-800', glyph: '◇', label: 'HYPOTHESIS' },
    UNKNOWN: { cls: 'text-slate-600', glyph: '○', label: 'UNKNOWN' },
    AMBIGUOUS: { cls: 'text-amber-800', glyph: '◐', label: 'AMBIGUOUS' },
    DISPUTED: { cls: 'text-amber-900', glyph: '△', label: 'DISPUTED' },
    INSUFFICIENT_DATA: { cls: 'text-slate-600', glyph: '◌', label: 'INSUFFICIENT_DATA' },
  };
  const s = styles[state];
  return (
    <span className={`font-mono text-xs font-medium tracking-tight whitespace-nowrap ${s.cls}`}>
      <span aria-hidden="true" className="mr-1">{s.glyph}</span>
      {s.label}
    </span>
  );
}

export function DataTagLabel({ tag }: { tag: DataOriginTag }) {
  const cls =
    tag === 'DEMO'
      ? 'text-amber-800'
      : tag === 'VERIFIED'
        ? 'text-teal-800'
        : 'text-slate-500';
  return (
    <span className={`font-mono text-[11px] font-medium whitespace-nowrap ${cls}`}>
      {tag}
    </span>
  );
}

export function ContourStatusLabel({ status }: { status: ContourSummary['status'] }) {
  const map: Record<ContourSummary['status'], { cls: string; glyph: string; label: string }> = {
    CLEAN: { cls: 'text-teal-800', glyph: '✓', label: 'Без дефектов' },
    WARNING: { cls: 'text-amber-800', glyph: '▲', label: 'Предупреждения' },
    INCOMPLETE: { cls: 'text-amber-800', glyph: '◐', label: 'Неполнота' },
    DRIFT: { cls: 'text-amber-900', glyph: '⇄', label: 'Локальный DRIFT' },
    ERROR: { cls: 'text-rose-800', glyph: '✕', label: 'Ошибка' },
  };
  const item = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${item.cls}`}>
      <span aria-hidden="true">{item.glyph}</span>
      {item.label}
    </span>
  );
}

export function AuditVerdictLabel({ verdict }: { verdict: AuditVerdict }) {
  const map: Record<AuditVerdict, { cls: string; label: string }> = {
    PASS: { cls: 'text-teal-800', label: 'PASS' },
    'NON-BLOCKING ISSUE': { cls: 'text-amber-800', label: 'NON-BLOCKING ISSUE' },
    'BLOCKING ISSUE': { cls: 'text-rose-800', label: 'BLOCKING ISSUE' },
    OPEN_QUESTION: { cls: 'text-sky-800', label: 'OPEN_QUESTION' },
  };
  const m = map[verdict];
  return (
    <span className={`font-mono text-xs font-semibold whitespace-nowrap ${m.cls}`}>
      {m.label}
    </span>
  );
}

export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl space-y-1.5">
        {kicker && (
          <p className="text-xs font-medium text-slate-500">{kicker}</p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 [text-wrap:balance] sm:text-3xl">
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          {description}
        </p>
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
