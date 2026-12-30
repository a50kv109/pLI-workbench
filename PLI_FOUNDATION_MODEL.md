# Концептуальная модель PLI Foundation 0.6.2

Документ фиксирует фактическую реализацию концептуальной модели `PLI Foundation 0.6.2` в коде (`src/core/types.ts`, `src/core/engine.ts`, `src/core/seed.ts`), явно отмечая открытые вопросы и предложения.

---

## 1. UPLCM-Grid (10 фундаментальных осей и 5 проекций)

### 1.1. Оси (`AxisId`)

| ID | Название | Статус | Ключевая граница |
|---|---|---|---|
| `AX-EXEC` | Модель исполнения и вычислений | `ACTIVE` | `AX-EXEC ≠ AX-CTRL` |
| `AX-TYPE` | Система типов и статических инвариантов | `ACTIVE` | `AX-TYPE ≠ AX-MEM` |
| `AX-MEM` | Модель памяти и представления данных | `ACTIVE` | `AX-MEM ≠ AX-RES`, `AX-TYPE ≠ AX-MEM` |
| `AX-RES` | Управление ресурсами и временем жизни | `ACTIVE` | `AX-MEM ≠ AX-RES` |
| `AX-CTRL` | Управление потоком и эффектами | `ACTIVE` | `AX-EXEC ≠ AX-CTRL` |
| `AX-CONC` | Конкурентность и параллелизм | `ACTIVE` | Не сводится к реализации планировщика `L5` |
| `AX-MOD` | Модульность и границы композиции | `ACTIVE` | `AX-MOD ≠ AX-META` |
| `AX-META` | Метапрограммирование и рефлексия | `ACTIVE` | `AX-MOD ≠ AX-META` |
| `AX-INTEROP` | Взаимодействие с внешними границами (ABI/FFI) | `OPEN_ISSUE` | `OQ-001`: ось UPLCM или производный контракт `AX-MEM`/`L5` |
| `AX-HOST` | Контракт целевой среды и хоста | `ACTIVE` | `AX-HOST ≠ L5` (абстрактный контракт ≠ конкретная VM/компилятор) |

### 1.2. Производные проекции (`ProjectionId`)

Проекции не являются самостоятельными осями и вычисляются поверх сочетания осей (`Замечание 2.2`, `OQ-004`):
1. `PRJ-SAFETY` — безопасность памяти, типов и ресурсов.
2. `PRJ-PERF` — предсказуемые характеристики производительности и накладных расходов.
3. `PRJ-PREDICTABILITY` — детерминизм исполнения, времени жизни и эффектов.
4. `PRJ-PORTABILITY` — переносимость между средами и реализациями.
5. `PRJ-RELIABILITY` — устойчивость к сбоям и контролируемость поведения.

---

## 2. Language Profile и LKU (L0–L6)

Каждый язык (`LanguageProfile`) описывается универсально с разделением:
- редакции стандарта (`edition`) и диалекта (`dialect`);
- нормативной заметки (`normativeNote`) и заметки о реализации (`implementationNote`);
- реестра конкретных сред исполнения `L5` (`implementations: ImplementationContext[]`);
- словаря координат по всем 10 осям `axes: Record<AxisId, AxisCoordinateEntry>` (по умолчанию `UNKNOWN`).

Семь изолированных слоёв **LKU**:
- **L0** — Область исследования и границы (`l0ScopeNote`, `edition`, `dialect`).
- **L1** — Профиль по осям `UPLCM-Grid` (`axes`).
- **L2** — Реестр механизмов языка (`mechanisms`).
- **L3** — Граф взаимодействия `LIG` (`ligNodes`, `ligEdges`).
- **L4** — Утверждения, источники, доказательства и споры (`claims`, `sources`, `evidence`, `disputeSets`).
- **L5** — Конкретные реализации, компиляторы, VM и среды (`implementations`).
- **L6** — Четыре независимых контура проверки и диагностики (`runL6Validation`).

---

## 3. Граф взаимодействия LIG

### 3.1. Типы узлов (8)
`AXIS_REF`, `PARAM_NODE`, `MECHANISM_NODE`, `RULE_NODE`, `GUARANTEE_NODE`, `CONSTRAINT_NODE`, `CONSEQUENCE_NODE`, `COMBINATOR_NODE`.

### 3.2. Базовые типы рёбер (6)
`REQUIRES`, `ENABLES`, `CONSTRAINS`, `CONFLICTS_WITH`, `DERIVES_TO`, `OVERRIDDEN_BY`.

> В ядро намеренно не включены нечёткие связи `REINFORCES` и `FEEDBACK_TO`.

### 3.3. Комбинаторы (3)
- `ALL_OF` — конъюнктивная композиция гарантий/условий с сохранением эпистемических статусов (`UNKNOWN`, `HYPOTHESIS`, `DISPUTED`).
- `ANY_OF` — дизъюнктивное покрытие целевой области `Scope(C)`. В `evaluateAnyOfDetailed()` реализованы 7 исходов:
  - `VALID_SINGLE_BRANCH`
  - `VALID_UNION`
  - `PARTIAL_COVERAGE`
  - `BLOCKED_DISPUTED_BRANCH`
  - `BLOCKED_UNPROVEN_TRANSITION`
  - `BLOCKED_INCOMPATIBLE_OVERLAP`
  - `EMPTY_ALTERNATIVES`
- `GUARDED_BY_HOST` — условие, зависящее от контракта целевой среды. **Ограничение:** формальная грамматика предикатов пока открыта (`AUD-16`), в UI отображается визуально.

---

## 4. Claim, Claim Variant, Source, Evidence и Dispute Set

### 4.1. Идентичность утверждения (`ADR-009`)
Нормализованный ключ: `lowercase(trim(Subject)) + "::" + lowercase(trim(Predicate)) + "::" + lowercase(trim(AnchorScope))`.

### 4.2. Разведение эпистемических осей
- `origin: ClaimOrigin` — откуда взято утверждение (`SPECIFICATION_STATEMENT`, `IMPLEMENTATION_DOC`, `RUNTIME_OBSERVATION`, `ANALYTICAL_DERIVATION`, `HYPOTHESIS_PROPOSAL`).
- `justification: JustificationMethod` — чем обосновано (`NORMATIVE_CITATION`, `FORMAL_DEDUCTION`, `EMPIRICAL_REPORT`, `STRUCTURAL_MAPPING`, `UNVERIFIED_HEURISTIC`).
- `determinacy: DeterminacyState` — степень определённости (`DETERMINATE`, `HYPOTHESIS`, `UNKNOWN`, `AMBIGUOUS`, `DISPUTED`, `INSUFFICIENT_DATA`).
- `dataTag: DataOriginTag` — маркировка происхождения записи (`VERIFIED`, `DEMO`, `DRAFT`).

> Открытый вопрос `OQ-003` (Замечание 2.3): требуется уточнить границу пар `ANALYTICAL_DERIVATION` vs `FORMAL_DEDUCTION` и `RUNTIME_OBSERVATION` vs `EMPIRICAL_REPORT`.

### 4.3. Правило отсутствия Evidence (Замечание 2.1 / предлагаемый `ADR-010`)
- `DETERMINATE` без `Evidence` → `WARNING` (`EV-MISSING-FOR-DETERMINATE`), контур `EVIDENCE` помечается `INCOMPLETE`.
- `HYPOTHESIS` без `Evidence` → `INFO` (`EV-HYPOTHESIS-UNSUPPORTED`), **не** дефект.
- `UNKNOWN` без `Evidence` → `INFO` (`EV-UNKNOWN-ALLOWED`), **не** дефект.

### 4.4. Правило уровня контекста (Ограничение №14)
- `RUNTIME_OBSERVATION` с `contextLevel: 'NORMATIVE'` → `ERROR` (`EV-OBS-PROMOTED-TO-NORM`).

### 4.5. Жизненный цикл Dispute Set (7 стадий, `ADR-009`)
1. `OPENED`
2. `EVIDENCE_COLLECTING`
3. `SCOPE_ANALYSIS`
4. `INTERPRETATION_REVIEW`
5. `PROOF_PENDING`
6. `ADR_REFERENCED`
7. `RESOLVED_WITH_PROOF`

Перевод `DisputeSet` в `RESOLVED_WITH_PROOF` без единого прикреплённого `Evidence` на связанных `Claim` вызывает ошибку `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` в контуре `SEMANTIC`.

---

## 5. Четыре независимых контура L6 (`ADR-008`)

1. **`STRUCTURAL`** — целостность ссылок, дубликаты ключей `Claim`, висячие `languageId` у механизмов/утверждений (`STR-ORPHAN-LANG-REF`), циклы в `LIG`.
2. **`SEMANTIC`** — статус `AX-INTEROP`, нарушения границ слоёв, закрытие `Dispute Set` без доказательств (`SEM-DISPUTE-RESOLVED-WITHOUT-PROOF`), открытые вопросы.
3. **`EVIDENCE`** — правило 2.1 для `DETERMINATE`/`HYPOTHESIS`/`UNKNOWN`, правило 14 (`RUNTIME_OBSERVATION` ≠ `NORMATIVE`).
4. **`CONFORMANCE`** — диагностический флаг `DRIFT` (`CONF-DRIFT`) между нормативным утверждением и поведением реализации `L5`.

Статус одного контура не перезаписывает остальные три и не формирует агрегированный статус всего `LKU`.
