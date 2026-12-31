# PLI Workbench — Foundation 0.6.2

**PLI (Programming Language Intelligence)** — универсальная исследовательская и инженерная среда для формализации, сопоставления и доказательного анализа языков программирования.

Данный репозиторий содержит рабочий клиентский прототип **PLI Workbench**, построенный на архитектурной основе **PLI Foundation 0.6.2**, а также результаты независимого аудита и комплект проектной документации.

> **Статус готовности:** `READY WITH KNOWN LIMITATIONS` (см. [отчёт независимого аудита](./docs/audit/PLI_INDEPENDENT_AUDIT_FOUNDATION_0.6.2.md)). Иллюстративные записи по языкам явно помечены как `DEMO`.

---

## Current Engineering Baseline

- **Контрольная точка:** `PLI Foundation 0.6.2 + P0 + P0-FIX-001 + P1-core + P1-core-review-fix` (`pli-checkpoint-0.6.2-p0-p1-core-freeze`, зафиксирована `2026-12-31`).
- **Статус:** `FROZEN_WITH_KNOWN_LIMITATIONS` (commit hash: `UNKNOWN` — репозиторий без `.git`).
- **Что входит:** основа `PLI Foundation 0.6.2` (`UPLCM-Grid`, `LKU L0–L6`, `LIG`, 4 независимых контура `L6`), пакет `P0`, исправление межъязыковой изоляции `P0-FIX-001`, пакет `P1-core` (доменные проверки `VERIFIED` и `RESOLVED_WITH_PROOF`, разделённые измерения профиля) и корректировка `P1-core-review-fix` (`canVerifyClaim()`-согласованная верификация, `CLAIM_NOT_VERIFIABLE`, честные оговорки по `DisputeSet` и `scopeCoverage`). Актуальный набор проверок содержит **27 модульных тестов** (подробности и хеши — в документе фиксации и manifest).
- **Что заморожено:** `src/core/types.ts`, `src/core/seed.ts` (`schemaVersion: "0.6.2-draft"`), `src/core/engine.ts`, `src/core/engine.test.ts`, `src/App.tsx`, UI-модули, `UPLCM`/`LKU`/`LIG`/`L6` и `ADR-008`–`ADR-010`.
- **Следующий отдельный этап:** `P1-strict` (не начат): жизненный цикл `Evidence`, формальный `Scope Alignment`, метаданные разрешения споров, `ClaimVariant.anchorScope` и дополнительные проверки применимости `Evidence`.
- **Документы фиксации:** [PLI_CHECKPOINT_P1_CORE_FREEZE.md](./docs/PLI_CHECKPOINT_P1_CORE_FREEZE.md) · [PLI_CHECKPOINT_MANIFEST.json](./docs/PLI_CHECKPOINT_MANIFEST.json).

---

## Зачем нужен PLI

- Отделить **фундаментальные свойства языков** (координаты `UPLCM-Grid`) от синтаксиса и особенностей конкретных реализаций (`L5`).
- Хранить знания о языках в **универсальной структуре** (`Language Profile`, `LKU L0–L6`), не привязанной к конкретному языку.
- Фиксировать **неполноту и споры честно**: незнание (`UNKNOWN`) и гипотеза (`HYPOTHESIS`) без доказательств не считаются ошибкой, а спор (`DISPUTED`) не приравнивается к ложности (`FALSE`).
- Разделять **четыре независимых контура проверки `L6`** (`STRUCTURAL`, `SEMANTIC`, `EVIDENCE`, `CONFORMANCE`), чтобы локальный `DRIFT` не скрывал состояние всего профиля.
- Сохранять **происхождение знаний** через связку `Claim` → `Claim Variant` → `Source` → `Evidence` → `Dispute Set` и журнал архитектурных решений (`ADR`).

---

## Стартовые языки

В прототип включены 4 стартовых исследовательских профиля на единой схеме `LanguageProfile`:

- **Python** (`lang-python`) — включает `DEMO`-пример расхождения нормативного уровня языка и реализации CPython (`DSP-PY-01`).
- **C++** (`lang-cpp`) — включает `DEMO`-пример RAII и ветвления `ANY_OF` в графе `LIG`.
- **Java** (`lang-java`) — включает `DEMO`-пример честного `UNKNOWN` без `Evidence` (`CLM-JAVA-01`, проверка правила 2.1).
- **Rust** (`lang-rust`) — включает `DEMO`-пример подграфа `ALL_OF` в `LIG` (`Safe Rust Ownership`).

Неизученные координаты всех четырёх профилей честно находятся в статусах `UNKNOWN` или `INSUFFICIENT_DATA`. Новые языки добавляются через интерфейс без изменения архитектуры.

---

## Ключевые архитектурные концепции

- **`UPLCM-Grid`** — 10 фундаментальных осей (`AX-EXEC`, `AX-TYPE`, `AX-MEM`, `AX-RES`, `AX-CTRL`, `AX-CONC`, `AX-MOD`, `AX-META`, `AX-INTEROP` [`OPEN_ISSUE`], `AX-HOST`) и 5 производных проекций (`PRJ-SAFETY`, `PRJ-PERF`, `PRJ-PREDICTABILITY`, `PRJ-PORTABILITY`, `PRJ-RELIABILITY`).
- **`LKU` (L0–L6)** — 7 изолированных слоёв знаний о языке.
- **`LIG` (Language Interaction Graph)** — 8 типов узлов, 6 базовых типов рёбер и 3 комбинатора (`ALL_OF`, `ANY_OF`, `GUARDED_BY_HOST`).
- **`Claim` / `Evidence` / `Dispute Set`** — идентификация по тройке `Subject + Predicate + AnchorScope`, 7 стадий разрешения спора, разделение `origin`, `justification` и `determinacy`.
- **Четыре независимых контура `L6`** — `STRUCTURAL`, `SEMANTIC`, `EVIDENCE`, `CONFORMANCE`.

Подробнее: [PLI_FOUNDATION_MODEL.md](./PLI_FOUNDATION_MODEL.md) и [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Текущие возможности и ограничения

### Реализовано и проверено
- Все 10 навигационных модулей интерфейса (`Overview`, `UPLCM Explorer`, `Языковые профили`, `Структура LKU`, `Реестр механизмов`, `Граф LIG`, `Claim & Evidence`, `Центр валидации`, `Сопоставление`, `Архитектура и ADR`).
- Создание новых языков (со всеми осями в `UNKNOWN`), параметров `UPLCM`, механизмов, `Claim`, `Claim Variant`, `Source`, `Evidence`, `Dispute Set`, записей `ADR` (защищённая генерация ID `getNextAdrId`).
- Реактивные проверки четырёх контуров `L6`, включая:
  - правило 2.1 (`UNKNOWN`/`HYPOTHESIS` без `Evidence` → `INFO`, не дефект);
  - правило 14 (`RUNTIME_OBSERVATION` с `NORMATIVE` → `ERROR`);
  - `ADR-009` (`RESOLVED_WITH_PROOF` без `Evidence` → `ERROR`);
  - проверка висячих ссылок `languageId` в `STRUCTURAL`.
- Детальный проверяльщик комбинатора `ANY_OF` по 7 условиям (`evaluateAnyOfDetailed`) и композиция `ALL_OF`.
- Сохранение в `localStorage`, полный экспорт и валидируемый импорт снимка **JSON** (проверка 17 обязательных массивов и версий схемы).
- 13 модульных тестов (`src/core/engine.test.ts`), прошедших проверку (`13/13 pass`).

### Известные ограничения (не блокирующие)
- **YAML:** реализован **только сводный экспорт** (`YAML (только сводка)`). Импорт YAML и полная YAML-сериализация всего состояния пока отсутствуют — для переносимого восстановления используйте JSON.
- **Граф LIG:** интерактивен для просмотра, фильтрации, поиска циклов, трассировки `DERIVES_TO` и подсветки `CONFLICTS_WITH`, но не содержит UI для создания/удаления узлов и рёбер. `GUARDED_BY_HOST` отображается визуально без вычисления формальных предикатов.
- **Редактирование записей:** нет UI-форм для редактирования/удаления существующих механизмов и редактирования существующих `Claim` (поддерживается добавление новых `Claim Variant` и `Evidence`).
- **История ADR:** в исходном пакете присутствуют `ADR-008`, `ADR-009` и предлагаемый `ADR-010`. Записи `ADR-001..ADR-007` отсутствуют и не восстанавливались вымышленно (см. [docs/adr/README.md](./docs/adr/README.md)).
- **Зависимости шаблона:** в `package.json` имя и версия приведены к `pli-workbench@0.6.2`, а `esbuild` согласован с `vite@^8.3.0` и `tsx@^4.21.0` (`^0.28.0`). Неиспользуемые клиентским кодом шаблонные пакеты (`@google/genai`, `express`, `dotenv`, `@types/express`, `autoprefixer`) пока сохранены для совместимости со средой.
- **Синхронизация с GitHub и ИИ-функции:** не реализованы на данном этапе (сознательное ограничение Foundation 0.6.2).

---

## Быстрый старт

Рекомендуемый менеджер пакетов для воспроизводимой установки из GitHub — **npm** (`Node.js >= 22`, зафиксирован `package-lock.json` v3). В контейнерной среде разработки также поддерживается `bun.lock` (`Bun 1.4.5`).

Фактические скрипты из `package.json`:

```bash
npm ci           # воспроизводимая чистая установка по package-lock.json
# либо: npm install
npm run dev      # запуск dev-сервера (Vite, порт 3000)
npm run test     # запуск модульных тестов (tsx --test src/core/engine.test.ts)
npm run lint     # проверка типов TypeScript (tsc --noEmit)
npm run build    # production-сборка (vite build)
npm run preview  # предпросмотр собранного dist/
```

Переменные окружения из `.env.example` (`GEMINI_API_KEY`, `APP_URL`) унаследованы от шаблона среды и **не используются** клиентским приложением PLI Workbench.

---

## Структура репозитория

```text
.
├── docs/
│   ├── adr/
│   │   ├── README.md
│   │   ├── ADR-008-four-l6-contours.md
│   │   ├── ADR-009-claim-identity-and-dispute-lifecycle.md
│   │   └── ADR-010-unknown-hypothesis-evidence.md
│   ├── apsm/
│   │   ├── README.md
│   │   ├── PACKAGE_00_MASTER_CONTEXT.md
│   │   ├── PACKAGE_01_ARCHITECTURE.md
│   │   └── PACKAGE_02_DATA_MODEL.md
│   └── audit/
│       └── PLI_INDEPENDENT_AUDIT_FOUNDATION_0.6.2.md
├── src/
│   ├── components/
│   │   ├── modules/           # 10 функциональных модулей интерфейса
│   │   └── shared/            # StateLabels.tsx
│   ├── core/
│   │   ├── engine.ts          # Чистая логика L6, LIG, ANY_OF/ALL_OF, JSON/YAML
│   │   ├── engine.test.ts     # 13 модульных тестов (node:test + tsx)
│   │   ├── seed.ts            # Исходный набор Foundation 0.6.2 (DEMO-примеры)
│   │   └── types.ts           # Типы доменной модели PLI
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── metadata.json
├── package.json
├── package-lock.json
├── POST_GITHUB_PACKAGING_AUDIT.md
├── tsconfig.json
└── vite.config.ts
```

---

## Карта документации

| Документ | Назначение |
|---|---|
| [PLI_PROJECT_OVERVIEW.md](./PLI_PROJECT_OVERVIEW.md) | Миссия, границы проекта, ключевые принципы и текущий этап |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Фактическая архитектура клиентского приложения и потоки данных |
| [PLI_FOUNDATION_MODEL.md](./PLI_FOUNDATION_MODEL.md) | Формальная концептуальная модель Foundation 0.6.2 |
| [DATA_MODEL.md](./DATA_MODEL.md) | Схема сущностей, 17 массивов снимка, `localStorage`, JSON/YAML |
| [VALIDATION_AND_TESTING.md](./VALIDATION_AND_TESTING.md) | Четыре контура `L6`, 13 модульных тестов и результаты проверок |
| [ROADMAP.md](./ROADMAP.md) | Выполненные, текущие, ближайшие и долгосрочные этапы |
| [CHANGELOG.md](./CHANGELOG.md) | История изменений прототипа Foundation 0.6.2 |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Правила внесения изменений, работа с ADR и инвариантами |
| [LICENSE](./LICENSE) | Черновик выбора лицензии (требуется решение владельца) |
| [docs/adr/README.md](./docs/adr/README.md) | Реестр архитектурных решений (`ADR-008`–`ADR-010`) |
| [docs/audit/PLI_INDEPENDENT_AUDIT_FOUNDATION_0.6.2.md](./docs/audit/PLI_INDEPENDENT_AUDIT_FOUNDATION_0.6.2.md) | Независимый аудит, список дефектов и вердикт готовности |
| [POST_GITHUB_PACKAGING_AUDIT.md](./POST_GITHUB_PACKAGING_AUDIT.md) | Проверка упаковки после экспорта в GitHub (lock-файлы, зависимости, чистый `npm ci`) |
| [docs/apsm/README.md](./docs/apsm/README.md) | Спецификации надстройки `APSM–Q4–PLI` (`PACKAGE 00–02`; **не реализованы в `src/`**) |
