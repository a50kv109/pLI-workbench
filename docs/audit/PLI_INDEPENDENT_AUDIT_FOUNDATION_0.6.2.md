# Независимый технический и архитектурный аудит PLI Workbench (Foundation 0.6.2)

- **Версия отчёта:** `1.0 (pre-fix baseline + post-fix verification)`
- **Дата проверки:** `2026-12-30`
- **Объект аудита:** локальный прототип `PLI Workbench` (`src/`, `index.html`, `metadata.json`, `package.json`, `tsconfig.json`, `vite.config.ts`)
- **Эталон сравнения:** концептуальная спецификация `PLI Foundation 0.6.2` и замечания Раунда 6.2 (2.1–2.4)

> Примечание: в рамках данного аудита фиксируются **фактические** находки по исходному коду и результатам запуска тестов, включая блокирующие дефекты, отсутствующие функции и открытые вопросы.

---

## 1. Объект и границы аудита

Проверены все фактические файлы проекта:
- Движок и модель данных: `src/core/types.ts`, `src/core/engine.ts`, `src/core/seed.ts`, `src/core/engine.test.ts`.
- Оболочка и навигация: `src/App.tsx`, `src/main.tsx`, `src/index.css`.
- 10 функциональных модулей: `OverviewModule`, `UplcmModule`, `ProfilesModule`, `LkuModule`, `MechanismsModule`, `LigModule`, `ClaimsModule`, `ValidationModule`, `CompareModule`, `ArchitectureModule`, `StateLabels`.
- Конфигурация и безопасность: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `.env.example`, `metadata.json`, `index.html`.

Не входило в границы аудита:
- внешняя GitHub-синхронизация (ещё не реализована);
- ИИ-функции (сознательно отключены на первом этапе, `majorCapabilities: []`);
- научная верификация содержания самих языков программирования (исходные примеры помечены как `DEMO`).

---

## 2. Методология проверки

1. Статический анализ типов (`npm run lint` → `tsc --noEmit`).
2. Инспекция структуры файлов и поиск секретов/API-ключей/персональных данных (`grep`).
3. Построчная проверка инвариантов `PLI Foundation 0.6.2` в `src/core/types.ts`, `src/core/engine.ts`, `src/core/seed.ts`.
4. Проверка реальных обработчиков UI (отделение работающей логики от отсутствующих форм или визуальных заглушек).
5. Запуск модульных тестов (`npx --yes tsx --test src/core/engine.test.ts`).
6. Проверка сборки (`npm run build` / `compile_applet`) и живого приложения в headless Chromium (`playwright-cli`).

---

## 3. Результаты по каждому компоненту

### 3.1. UPLCM-Grid
- Присутствуют все **10 фундаментальных осей**: `AX-EXEC`, `AX-TYPE`, `AX-MEM`, `AX-RES`, `AX-CTRL`, `AX-CONC`, `AX-MOD`, `AX-META`, `AX-INTEROP` (`status: 'OPEN_ISSUE'`), `AX-HOST`.
- Разграничения соблюдены и явно зафиксированы в `strictSeparationNote`: `AX-MEM ≠ AX-RES`, `AX-EXEC ≠ AX-CTRL`, `AX-TYPE ≠ AX-MEM`, `AX-MOD ≠ AX-META`, `AX-HOST ≠ L5`.
- Восстановлены все **5 производных проекций**: `PRJ-SAFETY`, `PRJ-PERF`, `PRJ-PREDICTABILITY`, `PRJ-PORTABILITY`, `PRJ-RELIABILITY`.
- UPLCM независим от четырёх стартовых языков; можно добавлять параметры без привязки к языку.

### 3.2. Language Profiles и LKU L0–L6
- Python, C++, Java и Rust используют **единый интерфейс** `LanguageProfile`.
- Добавление 5-го языка (`createLanguage`) создаёт чистый профиль с 10 осями в статусе `UNKNOWN`, не меняя архитектуру.
- Разведены редакция (`edition`), диалект (`dialect`), нормативная заметка (`normativeNote`), заметка о реализации (`implementationNote`), и контекст среды `L5` (`implementations[]`).
- Все 7 слоёв `LKU` (`L0`–`L6`) отображаются раздельно.
- **Выявлено:** при переходе из `LKU` (`L2`) в `Реестр механизмов` (`App.tsx`) не пробрасывался фильтр выбранного языка (`initialLanguageFilter={undefined}`).

### 3.3. Mechanism Registry
- Работают поиск, фильтры (язык, ось UPLCM, контекст), добавление нового механизма с валидацией обязательных полей и привязкой осей.
- **Выявлено:** нет редактирования/удаления существующей записи механизма и нет формы привязки существующего Claim к механизму (ограничение, не блокирующее базовую фиксацию).

### 3.4. Claim, Claim Variant, Source, Evidence и Dispute Set
- Ключ идентификации `Subject + Predicate + AnchorScope` нормализуется функцией `getClaimIdentityKey()`; дубликаты ловятся в `detectDuplicateClaimKeys()`.
- Разделены `origin` (`ClaimOrigin`) и `justification` (`JustificationMethod`), а также `determinacy` (`DETERMINATE`, `HYPOTHESIS`, `UNKNOWN`, `AMBIGUOUS`, `DISPUTED`, `INSUFFICIENT_DATA`).
- Замечание 2.1 соблюдено: `UNKNOWN` и `HYPOTHESIS` без `Evidence` дают `INFO` (не дефект!), тогда как `DETERMINATE` без `Evidence` даёт `WARNING` (`EV-MISSING-FOR-DETERMINATE`) и статус контура `INCOMPLETE`.
- Нарушение ограничения №14 (`RUNTIME_OBSERVATION` с `contextLevel: 'NORMATIVE'`) даёт `ERROR` (`EV-OBS-PROMOTED-TO-NORM`).
- **BLOCKING ISSUE (исходный прогон):**
  1. `runL6Validation()` не проверял, есть ли доказательства при переводе `DisputeSet` в стадию `RESOLVED_WITH_PROOF` — исследователь мог закрыть спор без единого `Evidence`, нарушив ADR-009.
  2. В `ClaimsModule.tsx` не было UI-форм для добавления нового `Claim Variant` и создания нового `Dispute Set`.
- **NON-BLOCKING ISSUE:** нет редактирования формулировки/статуса существующего Claim с автоматическим добавлением новой записи в `revisions[]`.

### 3.5. LIG (Language Interaction Graph)
- Поддерживаются все 8 типов узлов и 6 базовых типов рёбер (`REINFORCES` и `FEEDBACK_TO` исключены из ядра, как требуется).
- Реализованы фильтрация по языку и типу ребра, детектор циклов (`detectLigCycles`), трассировка цепочек `DERIVES_TO` (`traceDerivesToChains`), поиск пар `CONFLICTS_WITH` и переход к связанному `Claim`.
- **BLOCKING/HIGH для формальной семантики ANY_OF (изначально NON-BLOCKING для прототипа):** функция `evaluateAnyOfCoverage()` проверяла только объединение строк `Scope(A) ∪ Scope(B) ⊇ Scope(C)` и перекрытия. Она **не проверяла** все 7 условий из раздела 7 ТЗ:
  1. единственная ветка с полным покрытием;
  2. совместное покрытие несколькими ветками;
  3. частичное покрытие;
  4. спорная (`DISPUTED`) или неизвестная (`UNKNOWN`) ветка;
  5. неполный набор альтернатив;
  6. недоказанный переход ветви к результату;
  7. несовместимые утверждения в пересекающихся областях.
- **NON-BLOCKING ISSUE:** граф интерактивен для выбора/фильтрации/анализа, но пока не имеет UI для создания/удаления узлов и рёбер; `GUARDED_BY_HOST` отображается визуально, но не вычисляет формальные предикаты хоста автоматически.

### 3.6. Validation Center (L6)
- Четыре контура вычисляются раздельно: `STRUCTURAL`, `SEMANTIC`, `EVIDENCE`, `CONFORMANCE`.
- `DRIFT` оформлен как локальный диагностический флаг соответствия (`CONF-DRIFT`), а не глобальный статус LKU.
- **Выявлено (усиление структурной проверки):** `runL6Validation()` не проверял висячие ссылки `Claim.languageId` и `Mechanism.languageId` на несуществующий язык, а также `DisputeSet.stage === 'RESOLVED_WITH_PROOF'` без доказательства.

### 3.7. Хранение, импорт и экспорт
- Локальное сохранение в `localStorage` (`pli_foundation_0_6_2_workspace_v1`) работает после перезагрузки.
- **BLOCKING ISSUE (исходный прогон):**
  1. `validateImportBundle()` проверял только 9 массивов из 17 обязательных и не проверял `adrs`, `disputeSets`, `openQuestions`, `foundationDocs`, `auditItems`, `scenarios`, `epistemicChecks`, `parameters` — импорт неполного JSON вызывал бы падение интерфейса (`TypeError`).
  2. `loadInitialState()` в `App.tsx` проверял только `axes` и `languages`, не используя строгий валидатор.
  3. **YAML:** экспорт (`exportSummaryToYaml`) выводит только сокращённую сводку (без механизмов, утверждений, доказательств, графа LIG и ADR), а **импорт YAML отсутствует**. Это необходимо явно отражать в UI и документации.

### 3.8. Конфигурация, секреты и готовность к GitHub
- Секретов, API-ключей и персональных данных в `src/`, `index.html`, `metadata.json`, `package.json`, `vite.config.ts` **не обнаружено** (`NO_SECRETS_FOUND`).
- `.gitignore` корректно исключает `.env*` (кроме `.env.example`), `node_modules/`, `dist/`.
- **NON-BLOCKING ISSUE:**
  - в `package.json` остались стартовое имя `react-example`, версия `0.0.0`, отсутствует скрипт `"test"`, присутствуют неиспользуемые шаблонным прототипом зависимости (`@google/genai`, `express`, `dotenv`, `@types/express`);
  - в `seed.ts` история ADR начинается с `ADR-008` (ранние `ADR-001..007` не переданы в исходном пакете и не должны додумываться).
  - в `ArchitectureModule.tsx` генератор ID ADR использовал `state.adrs.length + 8` вместо `max(existing ADR num) + 1`, что при импорте ранних ADR дало бы коллизию ID.

---

## 4. Сводная таблица аудита (базовый срез до исправлений)

| ID | Компонент | Вердикт | Суть | Статус после исправлений |
|---|---|---|---|---|
| AUD-01 | UPLCM-Grid (10 осей, 5 проекций, `AX-INTEROP`) | PASS | Все оси, границы, `AX-HOST ≠ L5` и 5 проекций присутствуют | PASS |
| AUD-02 | Language Profiles & LKU L0–L6 | PASS | Единая модель, добавление 5-го языка, честные `UNKNOWN` | PASS |
| AUD-03 | Claim Identity & Rule 2.1 | PASS | `Subject+Predicate+AnchorScope`, `UNKNOWN`/`HYPOTHESIS` не дефекты | PASS |
| AUD-04 | Rule 14 (`RUNTIME_OBSERVATION` ≠ `NORMATIVE`) | PASS | Ошибка `EV-OBS-PROMOTED-TO-NORM` вычисляется в `EVIDENCE` | PASS |
| AUD-05 | **Dispute Set proof guard & UI Variants/Disputes** | **BLOCKING ISSUE** | Нет запрета `RESOLVED_WITH_PROOF` без доказательств; нет UI создания Variant/Dispute | **ИСПРАВЛЕНО** |
| AUD-06 | **JSON Import & `localStorage` validation** | **BLOCKING ISSUE** | Неполная проверка схемы при импорте/загрузке могла привести к падению UI | **ИСПРАВЛЕНО** |
| AUD-07 | **YAML Import/Export naming honesty** | **BLOCKING ISSUE** | YAML работает только как сводный экспорт без импорта, а в UI не было оговорки | **ИСПРАВЛЕНО (явная маркировка)** |
| AUD-08 | `ANY_OF` formal 7-case evaluation | NON-BLOCKING ISSUE | Проверялось только объединение строк Scope без статуса ветвей/переходов/конфликтов | **РАСШИРЕНО (`evaluateAnyOfDetailed`)** |
| AUD-09 | `L6` orphan language refs & `ADR` ID collision | NON-BLOCKING ISSUE | Не проверялись висячие `languageId` и генерация ADR ID могла дать коллизию | **ИСПРАВЛЕНО** |
| AUD-10 | `LKU → Mechanisms` filter pass-through | NON-BLOCKING ISSUE | Пробрасывался `undefined` вместо выбранного языка | **ИСПРАВЛЕНО** |
| AUD-11 | LIG node/edge authoring UI | NON-BLOCKING ISSUE | Нет формы добавления/удаления узлов и рёбер LIG в браузере | Оставлено как ограничение |
| AUD-12 | Claim/Mechanism editing & history append | NON-BLOCKING ISSUE | Нет формы редактирования существующего Claim/Mechanism | Оставлено как ограничение |
| AUD-13 | `package.json` metadata & unused template deps | NON-BLOCKING ISSUE | Шаблонные `react-example`, `@google/genai`, `express`, `dotenv` не используются | Добавлен скрипт `"test"`, описано в README |
| AUD-14 | `AX-INTEROP` boundary (ABI/FFI vs L5) | OPEN QUESTION | Не определено: ось UPLCM или контракт на границе `AX-MEM` / `L5` | OPEN QUESTION |
| AUD-15 | Epistemic Glossary pairs (Замечание 2.3) | OPEN QUESTION | Требуется проверка `ANALYTICAL_DERIVATION`/`FORMAL_DEDUCTION` и `RUNTIME_OBSERVATION`/`EMPIRICAL_REPORT` | OPEN QUESTION |
| AUD-16 | `GUARDED_BY_HOST` formal predicates | OPEN QUESTION | Не задана формальная грамматика предикатов целевой среды | OPEN QUESTION |

---

## 5. Недостающие тесты (до исправлений)

До исправлений были покрыты 9 unit-тестов (`src/core/engine.test.ts`), но отсутствовали:
1. Проверка всех 7 краевых сценариев `ANY_OF` (ветка `DISPUTED`, недоказанный переход, несовместимое перекрытие).
2. Проверка `DisputeSet` в стадии `RESOLVED_WITH_PROOF` без подтверждающего `Evidence`.
3. Проверка висячих ссылок `Claim.languageId` и `Mechanism.languageId`.
4. Проверка `validateImportBundle()` на частичном JSON (отсутствие `adrs`, `disputeSets`, и др.) и цикл `Export → Import`.
5. Проверка генератора `getNextAdrId()` при наличии пропусков в нумерации ADR.

Все 5 групп тестов добавлены в рамках исправлений данной сессии (итого **13 / 13 pass, 0 fail** в `src/core/engine.test.ts`, см. `../../VALIDATION_AND_TESTING.md`).

---

## 6. Ограничения проверки

- В контейнере отсутствуют внешние интеграции GitHub — проверка реальной синхронизации с репозиторием не выполнялась.
- `ADR-001..ADR-007` отсутствуют в исходном пакете и не восстанавливались вымышленным текстом.
- Полный YAML-парсер/сериализатор всего состояния (вместо сводки) сознательно не добавлялся до стабилизации финальной схемы данных.

---

## 7. Результаты повторной проверки после исправлений (`2026-12-30`)

- **`npm test`** (`tsx --test src/core/engine.test.ts`): **13 / 13 pass, 0 fail** (`661.7 ms`).
- **`npm run lint`** (`tsc --noEmit`): **0 ошибок**.
- **`npm run build`** (`compile_applet` / `vite build`): **успешно**.
- **Проверка в headless Chromium (`playwright-cli`, `1440×900`, консоль: `0 Errors, 0 Warnings`):**
  - создание `Claim Variant` («Audit Test Variant») в `Claim & Evidence` и появление записи `v2` в истории пересмотров — **PASS**;
  - создание `Dispute Set` для `CLM-JAVA-01` (0 `Evidence`) и перевод в `RESOLVED_WITH_PROOF` → ошибка `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` в `Центре валидации` — **PASS**;
  - интерактивный проверяльщик `ANY_OF`: подтверждены переходы `PARTIAL_COVERAGE`, `BLOCKED_DISPUTED_BRANCH`, `BLOCKED_UNPROVEN_TRANSITION`, `BLOCKED_INCOMPATIBLE_OVERLAP` — **PASS**;
  - вкладка `JSON / YAML экспорт`: отображается метка `YAML (только сводка)`, частичный JSON `{"axes":[],"languages":[]}` отклонён с сообщением `Отсутствует или некорректный массив "parameters".` — **PASS**.
- **Примечание (косметическое, non-blocking):** в тёмном окне предпросмотра JSON длинные строки переносятся/прокручиваются горизонтально; нижняя подпись сайдбара кратко упоминает `Переносимый JSON / YAML` (уточнено в самой вкладке экспорта и документации).

---

## 8. Итоговая оценка готовности

- **До исправлений:** `NOT READY — BLOCKING ISSUES REMAIN` (AUD-05, AUD-06, AUD-07).
- **После внесения минимальных исправлений, прогона 13/13 тестов, сборки, проверки типов и живой проверки в браузере:** `READY WITH KNOWN LIMITATIONS` (актуальные ограничения перечислены в AUD-11, AUD-12, AUD-13 и открытых вопросах AUD-14–AUD-16).
