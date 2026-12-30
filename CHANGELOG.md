# Журнал изменений (`CHANGELOG.md`)

Формат основан на принципах [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/). Проект находится на стадии архитектурного прототипа (`Foundation 0.6.2`, `schemaVersion: 0.6.2-draft`).

---

## [Foundation 0.6.2 — Audit & Docs Prep] — 2026-12-30

### Исправлено (по итогам независимого аудита)
- **`AUD-05` (ADR-009):** добавлена проверка `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` (`ERROR`) в контуре `SEMANTIC`, блокирующая закрытие `DisputeSet` в `RESOLVED_WITH_PROOF` без подтверждающего `Evidence`.
- **`AUD-05` (UI):** добавлены интерактивные формы создания `Claim Variant` (с записью в `revisions[]`) и нового `Dispute Set` в `ClaimsModule.tsx`.
- **`AUD-06`:** усилена функция `validateImportBundle()` — проверяются все 17 обязательных массивов и непустые строковые `foundationVersion` / `schemaVersion`. `loadInitialState()` в `src/App.tsx` переведён на `validateImportBundle()`.
- **`AUD-07`:** экспорт YAML явно промаркирован как `YAML (только сводка)` в `ArchitectureModule.tsx` с пояснением, что импорт YAML не реализован.
- **`AUD-09`:** в `STRUCTURAL` добавлена проверка висячих ссылок `languageId` (`STR-ORPHAN-LANG-REF`); генератор ID `ADR` заменён на безопасный `getNextAdrId(state.adrs)` (`max + 1`).
- **`AUD-10`:** переход из `LKU (L2)` в `Реестр механизмов` теперь передаёт фильтр выбранного языка (`mechanismsLangFilter`).

### Добавлено
- `evaluateAnyOfDetailed()` в `src/core/engine.ts` и обновлённый интерактивный проверяльщик в `ValidationModule.tsx`, покрывающий все 7 условий `ANY_OF` (`AUD-08`).
- Скрипт `"test": "tsx --test src/core/engine.test.ts"` в `package.json`.
- 4 новых модульных теста в `src/core/engine.test.ts` (итого 13 тестов, все `pass`).
- Отчёт независимого аудита: `docs/audit/PLI_INDEPENDENT_AUDIT_FOUNDATION_0.6.2.md`.
- Комплект GitHub-документации (`README.md`, `PLI_PROJECT_OVERVIEW.md`, `ARCHITECTURE.md`, `PLI_FOUNDATION_MODEL.md`, `DATA_MODEL.md`, `VALIDATION_AND_TESTING.md`, `ROADMAP.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, черновик `LICENSE`, `docs/adr/*`).

---

## [Foundation 0.6.2 — Initial Prototype] — 2026-12-30

### Добавлено
- Клиентский прототип `PLI Workbench` на React 19 + TypeScript + Vite 8 + Tailwind CSS v4.
- 10 модулей интерфейса (`Overview`, `UPLCM Explorer`, `Profiles`, `LKU`, `Mechanisms`, `LIG`, `Claims & Evidence`, `Validation Center`, `Compare`, `Architecture & ADR`).
- Доменная модель (`src/core/types.ts`), стартовый набор с маркировкой `DEMO` (`src/core/seed.ts`), чистое ядро (`src/core/engine.ts`), базовый набор из 9 модульных тестов.
- Полноширинный SVG-холст графа `LIG` для отображения 8 узлов Rust без обрезки.
- Локальное хранение в `localStorage` (`pli_foundation_0_6_2_workspace_v1`), экспорт/импорт JSON и сводный экспорт YAML.
