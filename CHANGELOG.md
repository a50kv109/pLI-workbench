# Журнал изменений (`CHANGELOG.md`)

Формат основан на принципах [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/). Проект находится на стадии архитектурного прототипа (`Foundation 0.6.2`, `schemaVersion: 0.6.2-draft`).

---

## [Foundation 0.6.2 — APSM–Q4–PLI Docs Sync (`PACKAGE 00–02`)] — 2026-12-30

### Добавлено (документация, без изменений в `src/`)
- Создан каталог `docs/apsm/` с синхронизированной документацией надстройки `APSM–Q4–PLI`:
  - `docs/apsm/README.md` — реестр пакетов, легенда статусов и постоянный цикл управления архитектурой.
  - `docs/apsm/PACKAGE_00_MASTER_CONTEXT.md` (`0.1.0-draft`, с редакционной сверкой порядка `Human Input → OIR → AAM → SIR`).
  - `docs/apsm/PACKAGE_01_ARCHITECTURE.md` (`0.1.2-draft`, `ACCEPTED WORKING BASELINE`).
  - `docs/apsm/PACKAGE_02_DATA_MODEL.md` (`0.1.1-draft`, `REVISED DRAFT — FOR RE-AUDIT`: добавлены `PIIR.intent_items` с техническими характеристиками проекта, разграничение `SIR.semantic_statements` vs `PIIR.intent_items`, 3 состояния `Scope`, раздельные атрибуты `Evidence`, разведение `PIIR` / `PLI Analysis Output` / `Implementation Instructions`).
- Обновлены `README.md`, `ROADMAP.md` и `CONTRIBUTING.md` (закреплён постоянный цикл управления архитектурой).

---

## [Foundation 0.6.2 — Post-GitHub Packaging Fix] — 2026-12-30

### Исправлено
- В `package.json` установлены `"name": "pli-workbench"`, `"version": "0.6.2"`, `"esbuild": "^0.28.0"` (устранён конфликт с `vite@8.4.6` и `tsx@4.23.18`).
- Создан `package-lock.json` (`lockfileVersion: 3`, 0 уязвимостей) и синхронизирован `bun.lock`.
- Добавлен отчёт `POST_GITHUB_PACKAGING_AUDIT.md` с результатами изолированного `npm ci` (`13/13` тестов, `tsc --noEmit`, `vite build`).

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
