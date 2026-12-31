# PACKAGE 01 — Architecture and Component Interaction Specification

- **Package-ID:** `APSM-Q4-PLI-PKG-01`
- **Version:** `0.1.2-draft` (принята как рабочая архитектурная основа с сохранением списка `OPEN`)
- **Status:** `ACCEPTED WORKING BASELINE`
- **Architectural Baseline:** [PACKAGE 00](./PACKAGE_00_MASTER_CONTEXT.md) (`0.1.0-draft`)
- **Restrictions:** описывает **только архитектуру взаимодействия** (код `APSM–Q4–PLI` в `src/` отсутствует).

---

## 1. История изменений версии

- **`0.1.0-draft` → `0.1.1-draft`:**
  - порядок исправлен на `Human Input → OIR → AAM Language Kernels → SIR`;
  - разведены языковой перевод, семантическая альтернатива и независимая трактовка другого агента;
  - снят запрет на передачу в `PLI` элементов без определённого `AnchorScope` (`UNKNOWN`, `AMBIGUOUS`, `INSUFFICIENT_DATA` сохраняются);
  - закреплён `append-only` режим `Semantic Transformation Trace`;
  - разведены подтверждение смысла человеком и техническое доказательство поведения;
  - заявления о `pli-workbench` переведены в `REPORTED_BY_CURRENT_SESSION (NOT INDEPENDENTLY VERIFIED)`.
- **`0.1.1-draft` → `0.1.2-draft`:**
  - **`PLI` зафиксирован строго как аналитическая система** (выделен `Separate Implementation Actor`);
  - **4 типа происхождения `Trace` (кат. A)** отделены от **3 видов/результатов проверок (кат. B)**;
  - **явно разведены `APSM`-native статусы, `PLI`-native статусы (`OPEN`), предлагаемый маппинг (`OPEN`) и данные, сохраняемые в `PIIR` без маппинга.**

---

## 2. Архитектурная диаграмма

```text
Human Input (RU / EN / ZH / др.)
  │  (первичная фиксация ДО обработки)
  ▼
OIR — Original Intent Record  [IMMUTABLE]                           [CONFIRMED]
  │  (read-only; внешние языковые метаданные — sidecar [OPEN])
  ▼
AAM Language Kernels (AXIS-10)                                      [OPEN API]
  │  (анализ языка/прагматики; SOL/ESC/CEV опционально; не переписывает OIR)
  ▼
SIR — Semantic Interpretation Record(s)                             [PROPOSED схемы/режимы]
  │  (перевод ≠ альтернатива ≠ другой агент; Controlled / Exploratory [PROPOSED])
  ▼
APSM (рабочая подсистема; НЕ AXIS-11)
  ├── Q4 Diagnostic Layer (WHAT/WHO/WHY/HOW; 3 слоя; НЕ LIG)        [CONFIRMED]
  └── Semantic Transformation Trace (append-only; 4 типа кат. A)    [CONFIRMED принцип]
  ▼
PIIR — Programming Intent IR (включая UNKNOWN / AMBIGUOUS /         [CONFIRMED роль]
  │    INSUFFICIENT_DATA + ссылки OIR/SIR/Trace/Q4)                  [PROPOSED схема]
  ├───────────────────────────────┐
  │ (аналитический вход;          │ (передача задания и ограничений;
  │  адаптер API: OPEN)           │  НЕ превращает PIIR в ТЗ кода)
  ▼                               │
PLI Foundation 0.6.2              │
  [АНАЛИТИЧЕСКАЯ РОЛЬ]            │
  свойства, механизмы,            │
  ограничения, гарантии,          │
  пригодность языков              │
  │ аналитические результаты PLI  │
  ▼                               ▼
Separate Implementation Actor (разработчик / агент / система сборки)
  │  (НЕ меняет OIR/PIIR; НЕ повышает L5 → L0)
  ▼
Observed Result (тег источника, вкл. SELF_REPORT — НЕ Evidence!)
  ▼
Reverse Verification  [КАТЕГОРИЯ B: ПРОВЕРКИ / РЕЗУЛЬТАТЫ]
  ├── B.1 Transformation Fidelity (OIR → SIR → PIIR)
  ├── B.2 Observed Technical Behaviour (по независимым Evidence)
  └── B.3 Correspondence Verification (поведение ↔ подтверждённое намерение)
```

---

## 3. Ключевые архитектурные границы

1. **`PLI` ≠ исполнитель (`CONFIRMED`).** `PLI` не является генератором кода, компилятором, агентом-исполнителем или менеджером реализации. Реализацию выполняет `Separate Implementation Actor`, используя `PIIR` и аналитические результаты `PLI`.
2. **`Q4` ≠ `LIG` (`CONFIRMED`).** `Q4` анализирует структуру намерения; `LIG` описывает взаимодействия механизмов языка. Автоматический перенос рёбер запрещён.
3. **`APSM` ≠ `PLI` (`CONFIRMED`).** `AXIS-11` не вводится; существующие компоненты `PLI Foundation 0.6.2` не переопределяются.
4. **Передача `PIIR → PLI` (4 раздельных шага):** (1) передача информации (вкл. `UNKNOWN`, `AMBIGUOUS`, `INSUFFICIENT_DATA`), (2) создание `Claim` (только при соблюдении семантики `PLI`), (3) эпистемический статус `Claim`, (4) требования валидации и `Evidence`.
5. **`Trace Provenance` (кат. A — 4 типа) vs `Verification` (кат. B — 3 проверки):**
   - **Категория A (`CONFIRMED`):** `automatic detection`, `LLM hypothesis`, `human confirmation`, `independent evidence`.
   - **Категория B (`CONFIRMED`, не 5-й тип происхождения):** проверка `Transformation Fidelity`, проверка наблюдаемого технического поведения, `Correspondence Verification`.
6. **Эпистемический маппинг (`APSM` ↔ `PLI`):**
   - `APSM`-native статусы (`PROPOSED`);
   - `PLI`-native статусы (**`OPEN`** — не выдумываются до инспекции контрактов);
   - предлагаемый маппинг (**`OPEN`**);
   - информация без прямого эквивалента сохраняется в `PIIR` **без переименования** (`CONFIRMED`).

---

## 4. Основные открытые вопросы (`OPEN`)

1. Реальные интерфейсы `AAM-Language-Kernels` (`AXIS-10`, `SOL`/`ESC`/`CEV`).
2. Хранение `AAM`-sidecar метаданных рядом с иммутабельным `OIR`.
3. Интерфейс аналитического входа `PIIR → PLI` и хранение элементов без `AnchorScope`.
4. Таблица парных связей `Q4 Relational Integrity` по типам задач (`PACKAGE 03`).
5. Маппинг эпистемических статусов `APSM ↔ PLI` и судьба `PROPOSED`-классификаторов `SIR`.
6. Утверждение режимов `Controlled Mode` / `Exploratory Mode` (`PROPOSED`) и места сборки MVP.
7. Пороги достаточности `Evidence` и `AX-INTEROP` (`OPEN_ISSUE`).
8. Независимое воспроизведение тестов `pli-workbench` внешним аудитором (`ADR-001`–`ADR-007` отсутствуют).
