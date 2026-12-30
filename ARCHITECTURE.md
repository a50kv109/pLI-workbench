# Архитектура приложения PLI Workbench

- **Тип приложения:** клиентское SPA (Single-Page Application), без серверного API и без внешних сетевых зависимостей во время работы (за исключением подключения шрифтов Google Fonts в `index.html`).
- **Стек:** React 19, TypeScript (проверка `tsc --noEmit`), Vite 8, Tailwind CSS v4, `lucide-react`.
- **Тестирование:** встроенный раннер `node:test` через `tsx --test src/core/engine.test.ts`.
- **Персистентность:** браузерный `localStorage` под ключом `pli_foundation_0_6_2_workspace_v1` + ручной переносимый экспорт/импорт.

---

## 1. Разделение слоёв кода

```text
index.html
  └── src/main.tsx
        └── src/App.tsx                 (управление состоянием, навигация, localStorage)
              ├── src/core/types.ts     (чистые контракты и перечисления Foundation 0.6.2)
              ├── src/core/seed.ts      (исходный снимок Foundation 0.6.2 с метками DEMO)
              ├── src/core/engine.ts    (чистые функции валидации, графа, метрик и JSON/YAML)
              ├── src/components/shared/StateLabels.tsx
              └── src/components/modules/
                    ├── OverviewModule.tsx      (Модуль A: обзор, метрики, 4 контура, 9 документов)
                    ├── UplcmModule.tsx         (Модуль B: 10 осей, 5 проекций, параметры)
                    ├── ProfilesModule.tsx      (Модуль C: языковые профили, L5-реализации)
                    ├── LkuModule.tsx           (Изолированные слои L0–L6)
                    ├── MechanismsModule.tsx    (Модуль D: реестр механизмов с фильтрами)
                    ├── LigModule.tsx           (Модуль E: SVG-граф LIG и статический анализ)
                    ├── ClaimsModule.tsx        (Модуль F: Claim, Variant, Source, Evidence, Dispute Set)
                    ├── ValidationModule.tsx    (Модуль G: L6, сценарии, ANY_OF/ALL_OF, аудит)
                    ├── CompareModule.tsx       (Межъязыковое сопоставление по осям/гарантиям)
                    └── ArchitectureModule.tsx  (Модуль H: ADR, вопросы, глоссарий, JSON/YAML)
```

---

## 2. Поток данных и состояние

1. **Инициализация (`loadInitialState` в `src/App.tsx`):**
   - Читает строку из `localStorage.getItem('pli_foundation_0_6_2_workspace_v1')`.
   - Пропускает её через строгий валидатор `validateImportBundle(raw)` (проверяются все 17 обязательных массивов и строковые версии схемы).
   - Если данных нет или снимок повреждён — безопасно откатывается к `createSeedState()` из `src/core/seed.ts`.
2. **Автосохранение:** при каждом изменении `state` вызывается `localStorage.setItem(STORAGE_KEY, JSON.stringify(state))` внутри `try/catch` (защита от квоты/приватного режима).
3. **Реактивное вычисление `L6`:** отчёт по четырём контурам (`runL6Validation(state)`) и сводные метрики (`computeWorkspaceMetrics(state)`) вычисляются через `useMemo` на каждом изменении состояния — без отдельной ручной кнопки «пересчитать» и без устаревшего кэша.
4. **Кросс-модульные переходы:**
   - `LKU (L2)` → `Реестр механизмов`: передаётся `mechanismsLangFilter` (выбранный язык).
   - `Граф LIG` → `Claim & Evidence`: переход по связанному `claimId`.
   - `Обзор PLI` → `Центр валидации`: переход к конкретному выбранному контуру `L6`.
   - Верхняя панель `Экспорт JSON / YAML` → открывает вкладку `export` модуля `ArchitectureModule`.

---

## 3. Архитектура чистого ядра (`src/core/engine.ts`)

Все ключевые инварианты изолированы от React и покрыты тестами в `src/core/engine.test.ts`:

- `getClaimIdentityKey(subject, predicate, anchorScope)` — нормализованный ключ уникальности утверждения.
- `detectDuplicateClaimKeys(claims)` — обнаружение дублирующихся идентификаторов `Claim`.
- `evaluateAnyOfCoverage(...)` — базовое объединение областей покрытия и пересечений.
- `evaluateAnyOfDetailed(...)` — расширенная проверка 7 условий `ANY_OF` (единственная ветка, объединение, частичное покрытие, спорная/неизвестная ветка, пустой набор альтернатив, недоказанный переход, несовместимое перекрытие).
- `evaluateAllOf(states)` — композиция эпистемических состояний для `ALL_OF`.
- `detectLigCycles(nodes, edges)` — поиск ориентированных циклов в `LIG`.
- `traceDerivesToChains(nodes, edges)` — трассировка цепочек `DERIVES_TO`.
- `findConflictPairs(edges)` — выделение связей `CONFLICTS_WITH`.
- `runL6Validation(state)` — независимое вычисление отчётов `STRUCTURAL`, `SEMANTIC`, `EVIDENCE`, `CONFORMANCE`.
- `getNextAdrId(adrs)` — вычисление следующего номера `ADR-NNN` как `max(existing) + 1`.
- `validateImportBundle(raw)` — строгая проверка JSON-снимка (17 обязательных массивов + версии схемы).
- `exportSummaryToYaml(state)` — генерация **сводного** YAML для чтения человеком (без обратной загрузки).

---

## 4. Границы хранения и переносимости

| Операция | Формат | Полнота |
|---|---|---|
| Автосохранение в браузере | `localStorage` (JSON) | Полный снимок `PliWorkspaceState` |
| Экспорт из UI | `.json` | Полный снимок `PliWorkspaceState` |
| Импорт в UI | JSON-текст | Полная замена после валидации 17 массивов и версий |
| Экспорт YAML | `.yaml` | **Только сводка** (метаданные, 10 осей, сводка языков, счётчики) |
| Импорт YAML | — | **Не реализован** |

---

## 5. Унаследованные элементы шаблона

Репозиторий развёрнут из стандартного шаблона Vite/React full-stack среды:
- В `package.json` присутствуют неиспользуемые клиентским кодом зависимости: `@google/genai`, `express`, `dotenv`, `@types/express`.
- Файл `.env.example` содержит заглушки `GEMINI_API_KEY` и `APP_URL`, которые приложением PLI Workbench не читаются.
- Приложение полностью работает офлайн в браузере после загрузки бандла (не считая необязательных веб-шрифтов).
