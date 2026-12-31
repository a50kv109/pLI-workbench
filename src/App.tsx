/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  BookOpen,
  Boxes,
  Compass,
  FileCheck2,
  FileText,
  GitBranch,
  Layers,
  LayoutDashboard,
  Menu,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { INITIAL_SEED_STATE } from './core/seed';
import {
  canResolveDisputeSet,
  canVerifyAxisEntry,
  validateImportBundle,
} from './core/engine';
import type { GuardResult } from './core/engine';
import type {
  AdrRecord,
  AxisCoordinateEntry,
  AxisId,
  ClaimRecord,
  ClaimVariant,
  DisputeSetRecord,
  DisputeStage,
  EvidenceRecord,
  ImplementationContext,
  MechanismRecord,
  NavModuleId,
  OpenQuestionRecord,
  PliWorkspaceState,
  SourceRecord,
  UplcmParameter,
} from './core/types';
import { OverviewModule } from './components/modules/OverviewModule';
import { UplcmModule } from './components/modules/UplcmModule';
import { ProfilesModule } from './components/modules/ProfilesModule';
import { LkuModule } from './components/modules/LkuModule';
import { MechanismsModule } from './components/modules/MechanismsModule';
import { LigModule } from './components/modules/LigModule';
import { ClaimsModule } from './components/modules/ClaimsModule';
import { ValidationModule } from './components/modules/ValidationModule';
import { CompareModule } from './components/modules/CompareModule';
import { ArchitectureModule } from './components/modules/ArchitectureModule';

const STORAGE_KEY = 'pli_foundation_0_6_2_workspace_v1';

interface NavGroup {
  label: string;
  items: Array<{ id: NavModuleId; title: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Универсальная модель',
    items: [
      { id: 'overview', title: 'Обзор PLI', icon: LayoutDashboard },
      { id: 'uplcm', title: 'UPLCM Explorer', icon: Compass },
    ],
  },
  {
    label: 'Знания о языках',
    items: [
      { id: 'profiles', title: 'Языковые профили', icon: BookOpen },
      { id: 'lku', title: 'Структура LKU', icon: Layers },
      { id: 'mechanisms', title: 'Реестр механизмов', icon: Boxes },
    ],
  },
  {
    label: 'Анализ и доказательства',
    items: [
      { id: 'lig', title: 'Граф LIG', icon: GitBranch },
      { id: 'claims', title: 'Claim & Evidence', icon: FileCheck2 },
      { id: 'validation', title: 'Центр валидации', icon: ShieldCheck },
    ],
  },
  {
    label: 'Исследование и архитектура',
    items: [
      { id: 'compare', title: 'Сопоставление', icon: Scale },
      { id: 'architecture', title: 'Архитектура и ADR', icon: FileText },
    ],
  },
];

const MODULE_LABELS: Record<NavModuleId, string> = {
  overview: 'Обзор PLI',
  uplcm: 'UPLCM Explorer',
  profiles: 'Языковые профили',
  lku: 'Структура LKU',
  mechanisms: 'Реестр механизмов',
  lig: 'Граф LIG',
  claims: 'Claim & Evidence',
  validation: 'Центр валидации',
  compare: 'Межъязыковое сопоставление',
  architecture: 'Архитектура и ADR',
};

function loadInitialState(): PliWorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const checked = validateImportBundle(raw);
      if (checked.ok && checked.state) {
        return checked.state;
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is corrupted
  }
  return INITIAL_SEED_STATE;
}

export default function App() {
  const [state, setState] = useState<PliWorkspaceState>(loadInitialState);
  const [activeModule, setActiveModule] = useState<NavModuleId>('overview');
  const [selectedLanguageId, setSelectedLanguageId] = useState<string>('lang-rust');
  const [mechanismsLangFilter, setMechanismsLangFilter] = useState<string | undefined>(undefined);
  const [claimsLangFilter, setClaimsLangFilter] = useState<string | undefined>(undefined);
  const [validationLangFilter, setValidationLangFilter] = useState<string | undefined>(undefined);
  const [focusedClaimId, setFocusedClaimId] = useState<string | undefined>(undefined);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  function handleNavigate(module: NavModuleId, languageId?: string) {
    setActiveModule(module);
    if (languageId) {
      setSelectedLanguageId(languageId);
      setMechanismsLangFilter(module === 'mechanisms' ? languageId : undefined);
      setClaimsLangFilter(module === 'claims' ? languageId : undefined);
      setValidationLangFilter(module === 'validation' ? languageId : undefined);
    } else {
      if (module === 'mechanisms') setMechanismsLangFilter(undefined);
      if (module === 'claims') setClaimsLangFilter(undefined);
      if (module === 'validation') setValidationLangFilter(undefined);
    }
    setFocusedClaimId(undefined);
    setDrawerOpen(false);
  }

  function handleJumpToClaim(claimId: string) {
    const claim = state.claims.find((c) => c.id === claimId);
    if (claim) {
      setSelectedLanguageId(claim.languageId);
      setClaimsLangFilter(claim.languageId);
    } else {
      setClaimsLangFilter(undefined);
    }
    setFocusedClaimId(claimId);
    setActiveModule('claims');
  }

  function handleAddParameter(param: UplcmParameter) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      parameters: [...prev.parameters, param],
    }));
  }

  function handleCreateLanguage(payload: {
    name: string;
    edition: string;
    dialect: string;
    paradigmSummary: string;
    l0ScopeNote: string;
  }) {
    const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
    const id = `lang-${slug}-${state.languages.length + 1}`;
    const emptyAxes = {} as Record<AxisId, AxisCoordinateEntry>;
    for (const ax of state.axes) {
      emptyAxes[ax.id] = {
        axisId: ax.id,
        state: 'UNKNOWN',
        summary: 'Не исследовано (UNKNOWN). Профиль создан по универсальной схеме PLI.',
        normativeNote: '',
        implementationNote: '',
        dataTag: 'DRAFT',
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    }
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      languages: [
        ...prev.languages,
        {
          id,
          name: payload.name,
          edition: payload.edition,
          dialect: payload.dialect,
          paradigmSummary: payload.paradigmSummary,
          normativeSourcesCount: 0,
          l0ScopeNote: payload.l0ScopeNote,
          axes: emptyAxes,
          implementations: [],
          dataTag: 'DRAFT',
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      ],
    }));
    setSelectedLanguageId(id);
  }

  function handleUpdateAxisEntry(
    languageId: string,
    axisId: AxisId,
    entry: AxisCoordinateEntry
  ): GuardResult {
    if (entry.dataTag === 'VERIFIED') {
      const check = canVerifyAxisEntry(state, languageId, axisId, entry.state);
      if (!check.allowed) {
        return check;
      }
    }
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      languages: prev.languages.map((l) =>
        l.id === languageId
          ? {
              ...l,
              updatedAt: new Date().toISOString().slice(0, 10),
              axes: { ...l.axes, [axisId]: entry },
            }
          : l
      ),
    }));
    return { allowed: true, reasons: [] };
  }

  function handleAddImplementation(languageId: string, impl: ImplementationContext) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      languages: prev.languages.map((l) =>
        l.id === languageId
          ? { ...l, implementations: [...l.implementations, impl] }
          : l
      ),
    }));
  }

  function handleAddMechanism(mech: MechanismRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      mechanisms: [...prev.mechanisms, mech],
    }));
  }

  function handleUpdateMechanismLinks(
    mechanismId: string,
    linkedSourceIds: string[],
    linkedClaimIds: string[]
  ) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      mechanisms: prev.mechanisms.map((m) =>
        m.id === mechanismId
          ? {
              ...m,
              linkedSourceIds: Array.from(new Set(linkedSourceIds)),
              linkedClaimIds: Array.from(new Set(linkedClaimIds)),
            }
          : m
      ),
    }));
  }

  function handleAddClaim(claim: ClaimRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      claims: [...prev.claims, claim],
    }));
  }

  function handleAddSource(src: SourceRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      sources: [...prev.sources, src],
    }));
  }

  function handleAddEvidence(ev: EvidenceRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      evidence: [...prev.evidence, ev],
      claims: prev.claims.map((c) =>
        c.id === ev.claimId
          ? {
              ...c,
              evidenceIds: [...c.evidenceIds, ev.id],
              sourceIds: c.sourceIds.includes(ev.sourceId)
                ? c.sourceIds
                : [...c.sourceIds, ev.sourceId],
            }
          : c
      ),
    }));
  }

  function handleAddClaimVariant(claimId: string, variant: ClaimVariant) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      claims: prev.claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              variants: [...c.variants, variant],
              revisions: [
                ...c.revisions,
                {
                  version: c.revisions.length + 1,
                  timestamp: new Date().toISOString().slice(0, 10),
                  author: 'Researcher',
                  note: `Добавлен альтернативный вариант ${variant.id}: «${variant.label}».`,
                },
              ],
            }
          : c
      ),
    }));
  }

  function handleCreateDisputeSet(dispute: DisputeSetRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      disputeSets: [...prev.disputeSets, dispute],
      claims: prev.claims.map((c) =>
        dispute.claimIds.includes(c.id) ? { ...c, disputeSetId: dispute.id } : c
      ),
    }));
  }

  function handleUpdateDisputeStage(disputeId: string, stage: DisputeStage): GuardResult {
    if (stage === 'RESOLVED_WITH_PROOF') {
      const check = canResolveDisputeSet(state, disputeId);
      if (!check.allowed) {
        return check;
      }
    }
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      disputeSets: prev.disputeSets.map((d) =>
        d.id === disputeId ? { ...d, stage } : d
      ),
    }));
    return { allowed: true, reasons: [] };
  }

  function handleAddAdr(adr: AdrRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      adrs: [...prev.adrs, adr],
    }));
  }

  function handleAddOpenQuestion(oq: OpenQuestionRecord) {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString().slice(0, 10),
      openQuestions: [...prev.openQuestions, oq],
    }));
  }

  function handleResetState() {
    setState(INITIAL_SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PLI Workbench
          </button>
          <button
            type="button"
            aria-label="Закрыть меню навигации"
            onClick={() => setDrawerOpen(false)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Основные модули PLI" className="space-y-5 px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-2.5 text-[11px] font-medium text-slate-400">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sky-50 text-[#0f4c81]'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.title}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 px-5 py-4 text-[11px] text-slate-500">
        <p className="font-medium text-slate-700">PLI Foundation 0.6.2</p>
        <p className="mt-0.5 leading-snug">
          Локальное хранилище · Переносимый JSON / YAML
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Закрыть оверлей"
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[85vw] border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        {/* Single-row slim top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Открыть меню навигации"
              onClick={() => setDrawerOpen(true)}
              className="rounded border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500">
              <span className="hidden sm:inline whitespace-nowrap shrink-0">PLI Foundation 0.6.2</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
              <span className="truncate font-medium text-slate-900">
                {MODULE_LABELS[activeModule]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('architecture')}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Экспорт JSON / YAML
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {activeModule === 'overview' && (
            <OverviewModule state={state} onNavigate={handleNavigate} />
          )}
          {activeModule === 'uplcm' && (
            <UplcmModule state={state} onAddParameter={handleAddParameter} />
          )}
          {activeModule === 'profiles' && (
            <ProfilesModule
              state={state}
              selectedLanguageId={selectedLanguageId}
              onSelectLanguage={setSelectedLanguageId}
              onCreateLanguage={handleCreateLanguage}
              onUpdateAxisEntry={handleUpdateAxisEntry}
              onAddImplementation={handleAddImplementation}
              onOpenLku={(id) => handleNavigate('lku', id)}
            />
          )}
          {activeModule === 'lku' && (
            <LkuModule
              state={state}
              selectedLanguageId={selectedLanguageId}
              onSelectLanguage={setSelectedLanguageId}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'mechanisms' && (
            <MechanismsModule
              state={state}
              initialLanguageFilter={mechanismsLangFilter}
              onAddMechanism={handleAddMechanism}
              onUpdateMechanismLinks={handleUpdateMechanismLinks}
              onJumpToClaims={(id) => handleNavigate('claims', id)}
            />
          )}
          {activeModule === 'lig' && (
            <LigModule
              state={state}
              initialLanguageId={selectedLanguageId}
              onJumpToClaim={handleJumpToClaim}
            />
          )}
          {activeModule === 'claims' && (
            <ClaimsModule
              state={state}
              initialClaimId={focusedClaimId}
              initialLanguageId={claimsLangFilter}
              onAddClaim={handleAddClaim}
              onAddVariant={handleAddClaimVariant}
              onCreateDisputeSet={handleCreateDisputeSet}
              onAddSource={handleAddSource}
              onAddEvidence={handleAddEvidence}
              onUpdateDisputeStage={handleUpdateDisputeStage}
            />
          )}
          {activeModule === 'validation' && (
            <ValidationModule
              state={state}
              initialLanguageId={validationLangFilter}
            />
          )}
          {activeModule === 'compare' && (
            <CompareModule state={state} />
          )}
          {activeModule === 'architecture' && (
            <ArchitectureModule
              state={state}
              onAddAdr={handleAddAdr}
              onAddOpenQuestion={handleAddOpenQuestion}
              onImportState={(next) => setState(next)}
              onResetState={handleResetState}
            />
          )}
        </main>
      </div>
    </div>
  );
}
