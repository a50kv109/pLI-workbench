# Валидация и тестирование (`VALIDATION_AND_TESTING.md`)

---

## 1. Четыре независимых контура L6 (`runL6Validation`)

Результаты каждого контура возвращаются раздельно и никогда не схлопываются в единый статус `LKU`.

| Контур | Ключевые проверки в `src/core/engine.ts` |
|---|---|
| `STRUCTURAL` | Дубликаты ключей `Claim`, висячие `languageId` у механизмов и утверждений (`STR-ORPHAN-LANG-REF`), циклы в `LIG` (`detectLigCycles`), структурная связность ссылок. |
| `SEMANTIC` | Открытая граница `AX-INTEROP`, нарушение границ слоёв, закрытие `DisputeSet` в `RESOLVED_WITH_PROOF` без единого `Evidence` (`SEM-DISPUTE-RESOLVED-WITHOUT-PROOF`, `ERROR`), открытые вопросы. |
| `EVIDENCE` | Правило 2.1 (`UNKNOWN`/`HYPOTHESIS` без `Evidence` → `INFO`; `DETERMINATE` без `Evidence` → `WARNING` / `INCOMPLETE`), правило 14 (`RUNTIME_OBSERVATION` + `NORMATIVE` → `ERROR`). |
| `CONFORMANCE` | Локальный диагностический флаг `DRIFT` (`CONF-DRIFT`) при расхождении нормативной формулировки и поведения реализации `L5`. |

---

## 2. Модульные тесты (`src/core/engine.test.ts`)

Команда запуска:
```bash
npm test
# эквивалентно: tsx --test src/core/engine.test.ts
```

Фактический результат прогона от `2026-12-30` (после исправлений аудита): **13 / 13 pass, 0 fail** (`~662 ms`).

Перечень проверяемых сценариев:
1. `Claim identity key normalizes Subject + Predicate + AnchorScope` — нормализация регистра и пробелов ключа.
2. `detectDuplicateClaimKeys flags duplicate identity keys` — поиск дубликатов `Claim`.
3. `Rule 2.1: UNKNOWN and HYPOTHESIS without Evidence do NOT cause Evidence defect warnings` — защита принципа «незнание не ошибка».
4. `Rule 2.1: DETERMINATE claim without Evidence DOES mark Evidence contour INCOMPLETE` — обнаружение неполноты доказательства для `DETERMINATE`.
5. `Rule 14: RUNTIME_OBSERVATION marked as NORMATIVE triggers Evidence ERROR` — запрет подмены нормативного утверждения наблюдением.
6. `ADR-009: DisputeSet marked RESOLVED_WITH_PROOF without Evidence triggers ERROR` — запрет закрытия спора без `Evidence`.
7. `Structural validation detects orphan languageId references` — обнаружение висячих ссылок на несуществующий язык.
8. `ANY_OF coverage checks FULL, PARTIAL, EMPTY, and overlap regions` — базовая проверка покрытия `Scope`.
9. `ANY_OF detailed evaluator covers all 7 audit conditions` — проверка `VALID_SINGLE_BRANCH`, `VALID_UNION`, `PARTIAL_COVERAGE`, `BLOCKED_DISPUTED_BRANCH`, `EMPTY_ALTERNATIVES`, `BLOCKED_UNPROVEN_TRANSITION`, `BLOCKED_INCOMPATIBLE_OVERLAP`.
10. `ALL_OF preserves UNKNOWN, DISPUTED, and HYPOTHESIS semantics` — распространение эпистемических состояний в `ALL_OF`.
11. `detectLigCycles finds directed cycle accurately` — обнаружение направленных циклов в `LIG`.
12. `validateImportBundle enforces all 17 required arrays and preserves round-trip` — отбраковка неполного JSON и сохранность полного цикла `Export → Import`.
13. `getNextAdrId avoids collisions regardless of array length or gaps` — защита нумерации `ADR` при пропусках истории.

---

## 3. Статическая проверка и сборка

Фактические результаты от `2026-12-30`:
- `npm run lint` (`tsc --noEmit`) — успешно, 0 ошибок.
- `npm run build` (`vite build`) — успешно.

---

## 4. Проверка в браузере (Playwright / headless Chromium)

Проверены в живом интерфейсе на `http://localhost:3000` (`1440×900`, `0 Errors, 0 Warnings` в консоли):
- Создание нового `Claim Variant` в `Claim & Evidence` и появление новой версии `v2` в истории пересмотров.
- Создание `Dispute Set` для `CLM-JAVA-01` (без `Evidence`) и перевод в `RESOLVED_WITH_PROOF` → появление ошибки `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` в `Центре валидации`.
- Интерактивный проверяльщик `ANY_OF / ALL_OF`: переключение статусов ветвей, доказанности перехода и несовместимого перекрытия (`PARTIAL_COVERAGE`, `BLOCKED_DISPUTED_BRANCH`, `BLOCKED_UNPROVEN_TRANSITION`, `BLOCKED_INCOMPATIBLE_OVERLAP`).
- Раздел `Архитектура и ADR` → вкладка `JSON / YAML экспорт`: отображение метки `YAML (только сводка)` и отбраковка частичного JSON (`{"axes":[],"languages":[]}`) с сообщением `Отсутствует или некорректный массив "parameters".`.

*(Ранее в Turn 1 также проверялись мобильная вёрстка `390×844` и отображение 8 узлов Rust в графе `LIG`.)*

---

## 5. Известные пробелы тестирования

- Нет глубокой проверки типов вложенных полей элементов внутри массивов при импорте JSON (проверяется только наличие 17 массивов и строковых версий).
- Нет автоматизированного E2E-набора в репозитории (браузерная проверка проводилась точечно через `playwright-cli`).
- Нет формальных тестов для предикатов `GUARDED_BY_HOST` (грамматика не зафиксирована, `AUD-16`).
- Не тестируется полная YAML-сериализация/десериализация (отсутствует в прототипе).
