import { useEffect, useMemo, useState } from 'react';
import {
  detectLigCycles,
  findConflictPairs,
  traceDerivesToChains,
} from '../../core/engine';
import type {
  LigEdgeType,
  LigNode,
  LigNodeType,
  PliWorkspaceState,
} from '../../core/types';
import { DataTagLabel, DeterminacyLabel, PageHeader } from '../shared/StateLabels';

interface LigModuleProps {
  state: PliWorkspaceState;
  initialLanguageId?: string;
  onJumpToClaim: (claimId: string) => void;
}

const NODE_STYLE: Record<LigNodeType, { stroke: string; fill: string; short: string }> = {
  AXIS_REF: { stroke: '#334155', fill: '#f1f5f9', short: 'AXIS' },
  PARAM_NODE: { stroke: '#475569', fill: '#f8fafc', short: 'PARAM' },
  MECHANISM_NODE: { stroke: '#0f4c81', fill: '#eff6ff', short: 'MECH' },
  RULE_NODE: { stroke: '#0369a1', fill: '#f0f9ff', short: 'RULE' },
  GUARANTEE_NODE: { stroke: '#0f766e', fill: '#f0fdfa', short: 'GUAR' },
  CONSTRAINT_NODE: { stroke: '#b45309', fill: '#fffbeb', short: 'CONST' },
  CONSEQUENCE_NODE: { stroke: '#1e293b', fill: '#f8fafc', short: 'CONSEQ' },
  COMBINATOR_NODE: { stroke: '#0f4c81', fill: '#e0f2fe', short: 'COMB' },
};

const EDGE_COLOR: Record<LigEdgeType, string> = {
  REQUIRES: '#475569',
  ENABLES: '#0f766e',
  CONSTRAINS: '#b45309',
  CONFLICTS_WITH: '#b91c1c',
  DERIVES_TO: '#0f4c81',
  OVERRIDDEN_BY: '#7c2d12',
};

const NODE_W = 166;
const NODE_H = 58;

export function LigModule({
  state,
  initialLanguageId,
  onJumpToClaim,
}: LigModuleProps) {
  const hasInitialLang = Boolean(
    initialLanguageId && state.languages.some((l) => l.id === initialLanguageId)
  );
  const defaultLang = hasInitialLang
    ? (initialLanguageId as string)
    : 'lang-rust';
  const [langId, setLangId] = useState(defaultLang);
  const [edgeFilter, setEdgeFilter] = useState<LigEdgeType | 'ALL'>('ALL');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (initialLanguageId && state.languages.some((l) => l.id === initialLanguageId)) {
      setLangId(initialLanguageId);
      setSelectedNodeId(null);
    }
  }, [initialLanguageId, state.languages]);

  const nodes = useMemo(
    () => state.ligNodes.filter((n) => n.languageId === langId),
    [state.ligNodes, langId]
  );
  const allLangEdges = useMemo(
    () => state.ligEdges.filter((e) => e.languageId === langId),
    [state.ligEdges, langId]
  );
  const visibleEdges = useMemo(
    () =>
      edgeFilter === 'ALL'
        ? allLangEdges
        : allLangEdges.filter((e) => e.type === edgeFilter),
    [allLangEdges, edgeFilter]
  );

  const nodeMap = useMemo(() => {
    const m = new Map<string, LigNode>();
    for (const n of nodes) m.set(n.id, n);
    return m;
  }, [nodes]);

  const cycles = useMemo(() => detectLigCycles(nodes, allLangEdges), [nodes, allLangEdges]);
  const conflicts = useMemo(() => findConflictPairs(allLangEdges), [allLangEdges]);

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : nodes[0] ?? null;
  const derivesChains = useMemo(
    () => (selectedNode ? traceDerivesToChains(selectedNode.id, allLangEdges) : []),
    [selectedNode, allLangEdges]
  );

  const linkedClaim = selectedNode?.claimId
    ? state.claims.find((c) => c.id === selectedNode.claimId)
    : undefined;

  const connectedEdges = selectedNode
    ? allLangEdges.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id)
    : [];

  const availableLangs = state.languages;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Модуль E · Слой L3 · Ядро: 8 типов узлов, 6 связей, 3 комбинатора"
        title="LIG — Граф взаимодействия механизмов"
        description="Интерактивный анализ зависимостей, логических комбинаторов (ALL_OF, ANY_OF, GUARDED_BY_HOST), циклов, цепочек DERIVES_TO и конфликтов CONFLICTS_WITH. REINFORCES и FEEDBACK_TO пока не включены в обязательное ядро."
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Подграф по языку">
          {availableLangs.map((l) => {
            const count = state.ligNodes.filter((n) => n.languageId === l.id).length;
            const active = l.id === langId;
            return (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setLangId(l.id);
                  setSelectedNodeId(null);
                }}
                className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#0f4c81] bg-[#0f4c81] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {l.name}
                <span className={`ml-1.5 font-mono text-[11px] tabular-nums ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label htmlFor="edge-filter" className="text-slate-600">Тип связи:</label>
          <select
            id="edge-filter"
            value={edgeFilter}
            onChange={(e) => setEdgeFilter(e.target.value as LigEdgeType | 'ALL')}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="ALL">Все связи ({allLangEdges.length})</option>
            <option value="REQUIRES">REQUIRES</option>
            <option value="ENABLES">ENABLES</option>
            <option value="CONSTRAINS">CONSTRAINS</option>
            <option value="CONFLICTS_WITH">CONFLICTS_WITH</option>
            <option value="DERIVES_TO">DERIVES_TO</option>
            <option value="OVERRIDDEN_BY">OVERRIDDEN_BY</option>
          </select>
        </div>
      </div>

      {/* Diagnostic bar */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <span>
          Узлов: <strong className="font-mono tabular-nums text-slate-900">{nodes.length}</strong>
        </span>
        <span>
          Связей: <strong className="font-mono tabular-nums text-slate-900">{allLangEdges.length}</strong>
        </span>
        <span>
          Циклов:{' '}
          <strong className={`font-mono tabular-nums ${cycles.length > 0 ? 'text-amber-800' : 'text-teal-800'}`}>
            {cycles.length}
          </strong>
        </span>
        <span>
          Конфликтов CONFLICTS_WITH:{' '}
          <strong className={`font-mono tabular-nums ${conflicts.length > 0 ? 'text-rose-800' : 'text-teal-800'}`}>
            {conflicts.length}
          </strong>
        </span>
      </div>

      <div className="space-y-4">
        {/* Full-width Interactive SVG Graph Canvas */}
        <div className="overflow-x-auto border border-slate-200 lig-canvas-grid">
          {nodes.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Подграф LIG для выбранного языка пока пуст
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Для этого языка узлы и связи взаимодействия механизмов (слой L3) ещё не добавлены. Выберите другой язык выше или импортируйте снимок JSON с заполненным графом.
              </p>
            </div>
          ) : (
            <svg
              viewBox="0 0 1125 320"
              className="h-auto w-full min-w-[780px]"
              role="img"
              aria-label="Граф взаимодействия механизмов языка"
            >
              <defs>
                {(Object.keys(EDGE_COLOR) as LigEdgeType[]).map((et) => (
                  <marker
                    key={et}
                    id={`arrow-${et}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={EDGE_COLOR[et]} />
                  </marker>
                ))}
              </defs>

              {/* Edges */}
              {visibleEdges.map((edge) => {
                const a = nodeMap.get(edge.from);
                const b = nodeMap.get(edge.to);
                if (!a || !b) return null;
                const x1 = a.x + NODE_W;
                const y1 = a.y + NODE_H / 2;
                const x2 = b.x;
                const y2 = b.y + NODE_H / 2;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;

                // Vertical connection check
                const isSameCol = Math.abs(a.x - b.x) < 40;
                const sx1 = isSameCol ? a.x + NODE_W / 2 : x1;
                const sy1 = isSameCol ? (a.y < b.y ? a.y + NODE_H : a.y) : y1;
                const sx2 = isSameCol ? b.x + NODE_W / 2 : x2;
                const sy2 = isSameCol ? (a.y < b.y ? b.y : b.y + NODE_H) : y2;

                const d = isSameCol
                  ? `M ${sx1} ${sy1} L ${sx2} ${sy2}`
                  : `M ${sx1} ${sy1} C ${midX} ${sy1}, ${midX} ${sy2}, ${sx2} ${sy2}`;

                const color = EDGE_COLOR[edge.type];
                const isConflict = edge.type === 'CONFLICTS_WITH';
                const labelText = edge.type === 'CONFLICTS_WITH' ? 'CONFLICTS' : edge.type;
                const labelX = isSameCol ? sx1 : midX;
                const labelY = isSameCol ? (sy1 + sy2) / 2 : midY;

                return (
                  <g key={edge.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={color}
                      strokeWidth={isConflict ? 2 : 1.5}
                      strokeDasharray={isConflict ? '5 4' : undefined}
                      markerEnd={`url(#arrow-${edge.type})`}
                    />
                    <rect
                      x={labelX - 34}
                      y={labelY - 8}
                      width={68}
                      height={15}
                      rx={2}
                      fill="#ffffff"
                      stroke="#e2e8f0"
                      strokeWidth={0.75}
                    />
                    <text
                      x={labelX}
                      y={labelY + 2.5}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill={color}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const st = NODE_STYLE[node.type];
                const isSelected = selectedNode?.id === node.id;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedNodeId(node.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.type}: ${node.label}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNodeId(node.id);
                      }
                    }}
                  >
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx={4}
                      fill={st.fill}
                      stroke={isSelected ? '#0f4c81' : st.stroke}
                      strokeWidth={isSelected ? 2.5 : 1.25}
                    />
                    <text
                      x={10}
                      y={16}
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      fill={st.stroke}
                      fontWeight="600"
                    >
                      {st.short}
                    </text>
                    <text
                      x={10}
                      y={33}
                      fontSize="11"
                      fontFamily="IBM Plex Sans, sans-serif"
                      fontWeight="600"
                      fill="#0f172a"
                    >
                      {node.label.length > 21 ? `${node.label.slice(0, 20)}…` : node.label}
                    </text>
                    <text
                      x={10}
                      y={48}
                      fontSize="9.5"
                      fontFamily="IBM Plex Sans, sans-serif"
                      fill="#475569"
                    >
                      {node.sublabel ?? node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Selected Node Inspector (docked horizontally below canvas) */}
        <aside className="border border-slate-200 bg-white p-5">
          {!selectedNode ? (
            <p className="text-xs text-slate-500">Выберите узел на графе для просмотра связей и доказательств.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                  <span>{selectedNode.type}</span>
                  <span aria-hidden="true">·</span>
                  <DataTagLabel tag={selectedNode.dataTag} />
                </div>
                <h2 className="text-base font-semibold text-slate-900">{selectedNode.label}</h2>
                <p className="font-mono text-xs text-slate-500">{selectedNode.id}</p>
                {selectedNode.determinacy && (
                  <div className="pt-1">
                    <DeterminacyLabel state={selectedNode.determinacy} />
                  </div>
                )}
                {selectedNode.scopeRegions && (
                  <div className="space-y-1 pt-1 text-xs">
                    <p className="font-medium text-slate-700">Области покрытия ANY_OF</p>
                    <p className="font-mono text-[11px] text-slate-600">{selectedNode.scopeRegions.join(' ∪ ')}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <h3 className="text-xs font-semibold text-slate-900">Связи узла ({connectedEdges.length})</h3>
                <ul className="space-y-1.5 font-mono text-[11px]">
                  {connectedEdges.map((e) => (
                    <li key={e.id} className="text-slate-700">
                      <span className="text-slate-500">{e.from}</span>{' '}
                      <span style={{ color: EDGE_COLOR[e.type] }} className="font-semibold">
                        [{e.type}]
                      </span>{' '}
                      <span className="text-slate-500">{e.to}</span>
                      {e.condition && (
                        <div className="font-sans text-[11px] text-slate-500">условие: {e.condition}</div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                {derivesChains.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-slate-900">Цепочки DERIVES_TO</h3>
                    {derivesChains.map((ch, idx) => (
                      <p key={idx} className="font-mono text-[11px] text-[#0f4c81]">
                        {ch.join(' → ')}
                      </p>
                    ))}
                  </div>
                )}

                {linkedClaim ? (
                  <div className="space-y-1.5 text-xs">
                    <h3 className="font-semibold text-slate-900">Связанный Claim</h3>
                    <p className="font-mono text-[11px] text-slate-500">{linkedClaim.id} · {linkedClaim.anchorScope}</p>
                    <p className="text-slate-700">{linkedClaim.statement}</p>
                    <button
                      type="button"
                      onClick={() => onJumpToClaim(linkedClaim.id)}
                      className="font-medium text-[#0f4c81] hover:underline"
                    >
                      Перейти к Claim и Evidence →
                    </button>
                  </div>
                ) : (
                  derivesChains.length === 0 && (
                    <p className="text-xs text-slate-500">Нет напрямую прикреплённого Claim к выбранному узлу.</p>
                  )
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
