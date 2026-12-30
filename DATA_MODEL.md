# Модель данных (`DATA_MODEL.md`)

Фактический источник схемы: `src/core/types.ts` и `src/core/engine.ts`.

---

## 1. Корневой снимок состояния (`PliWorkspaceState`)

Версии текущего прототипа:
- `schemaVersion`: `"0.6.2-draft"`
- `foundationVersion`: `"PLI Foundation 0.6.2"`
- `lastUpdated`: строка даты (`YYYY-MM-DD`)

Функция `validateImportBundle(raw)` в `src/core/engine.ts` обязательно проверяет наличие непустых строковых полей `foundationVersion`, `schemaVersion` и всех **17 массивов**:

| № | Ключ массива | Тип записи | Назначение |
|---|---|---|---|
| 1 | `axes` | `UplcmAxis[]` | 10 фундаментальных осей `UPLCM-Grid` |
| 2 | `parameters` | `UplcmParameter[]` | Реестр качественных/булевых/множественных параметров осей |
| 3 | `projections` | `UplcmProjection[]` | 5 производных проекций `PRJ-*` |
| 4 | `languages` | `LanguageProfile[]` | Универсальные профили языков и реестр `L5`-реализаций |
| 5 | `mechanisms` | `MechanismRecord[]` | Механизмы языков с привязкой к осям `UPLCM` |
| 6 | `sources` | `SourceRecord[]` | Первоисточники (спецификации, доки реализаций и др.) |
| 7 | `evidence` | `EvidenceRecord[]` | Свидетельства, ссылающиеся на `Source` и области покрытия |
| 8 | `claims` | `ClaimRecord[]` | Утверждения с ключом `Subject + Predicate + AnchorScope` |
| 9 | `disputeSets` | `DisputeSetRecord[]` | Наборы споров (7 стадий) |
| 10 | `ligNodes` | `LigNode[]` | Узлы графа `LIG` (8 типов) |
| 11 | `ligEdges` | `LigEdge[]` | Направленные связи `LIG` (6 типов) |
| 12 | `adrs` | `AdrRecord[]` | Архитектурные решения (`ADR-008`, `ADR-009`, `ADR-010`) |
| 13 | `openQuestions` | `OpenQuestionRecord[]` | Реестр открытых вопросов (`OQ-*`) |
| 14 | `foundationDocs` | `FoundationDocRecord[]` | Реестр 9 исходных документов Foundation 0.6.2 |
| 15 | `auditItems` | `AuditItem[]` | Внутренний чеклист замечаний Раунда 6.2 |
| 16 | `scenarios` | `ScenarioVerificationRecord[]` | 6 концептуальных проверочных сценариев |
| 17 | `epistemicChecks` | `EpistemicOverlapCase[]` | Примеры для проверки пересечений глоссария (Замечание 2.3) |

---

## 2. Идентификаторы и связи

- `AxisId`: `'AX-EXEC' | 'AX-TYPE' | 'AX-MEM' | 'AX-RES' | 'AX-CTRL' | 'AX-CONC' | 'AX-MOD' | 'AX-META' | 'AX-INTEROP' | 'AX-HOST'`.
- `ProjectionId`: `'PRJ-SAFETY' | 'PRJ-PERF' | 'PRJ-PREDICTABILITY' | 'PRJ-PORTABILITY' | 'PRJ-RELIABILITY'`.
- `Claim` → ключ идентификации вычисляется динамически функцией `getClaimIdentityKey(subject, predicate, anchorScope)`.
- `Claim.variants`: массив `ClaimVariant[]` (альтернативные трактовки). При добавлении варианта через UI в `Claim.revisions[]` дописывается новая запись истории (`vN`).
- `Claim.evidenceIds` → ссылки на `EvidenceRecord.id`; `EvidenceRecord.sourceId` → ссылка на `SourceRecord.id`.
- `Claim.disputeSetId` / `DisputeSet.claimIds` → двусторонняя связь споров и утверждений.
- `Claim.driftFlag` → `{ hasDrift: boolean; normativeStatement: string; implementationStatement: string }`.
- `ADR.id` → генерируется через `getNextAdrId(state.adrs)` по правилу `max(числовых суффиксов) + 1`, чтобы исключить коллизии при пропусках нумерации (например, при отсутствии `ADR-001..007`).

---

## 3. Хранение и сериализация

### 3.1. `localStorage`
- **Ключ:** `pli_foundation_0_6_2_workspace_v1`
- При загрузке выполняется `validateImportBundle(raw)`. Невалидные или устаревшие снимки отклоняются с откатом к `createSeedState()`.

### 3.2. JSON (полный переносимый снимок)
- Экспортирует объект `PliWorkspaceState` целиком с форматированием `JSON.stringify(state, null, 2)`.
- Импорт в `ArchitectureModule` выполняет строгую проверку всех 17 массивов и версий схемы. При ошибке состояние не перезаписывается.
- Ограничение текущей валидации: проверяется верхний уровень (типы массивов и версий), но **не** выполняется глубокая JSON Schema-валидация каждого вложенного поля каждой записи.

### 3.3. YAML (только сводный экспорт)
- `exportSummaryToYaml(state)` формирует текстовую сводку (`schemaVersion`, `foundationVersion`, список осей, перечень языков, счётчики сущностей).
- Не включает полные массивы механизмов, `Claim`, `Evidence`, `LIG`, `ADR` и **не поддерживает импорт**.

---

## 4. Маркировка данных (`DataOriginTag`)

Каждая содержательная запись помечается тегом:
- `DEMO` — иллюстративный пример для проверки механик PLI (не является финально верифицированным стандартом языка);
- `DRAFT` — рабочий черновик;
- `VERIFIED` — проверенная запись (в стартовом `seed.ts` иллюстративные языковые примеры честно помечены как `DEMO`).
