# PLI Engineering Checkpoint Freeze — `PLI Foundation 0.6.2 + P0 + P1-core`

## A. Checkpoint Identity

- **Название контрольной точки:** `PLI Foundation 0.6.2 + P0 + P0-FIX-001 + P1-core + P1-core-review-fix`
- **Идентификатор (`checkpoint_id`):** `pli-checkpoint-0.6.2-p0-p1-core-freeze`
- **Версия Foundation:** `PLI Foundation 0.6.2` (`schemaVersion: "0.6.2-draft"`, `package.json`: `pli-workbench@0.6.2`)
- **Дата фиксации:** `2026-12-31`
- **Git commit hash / tag:** `UNKNOWN` (в рабочем каталоге отсутствует `.git`; фиктивный commit hash или tag не создавался)
- **Ключ локального хранилища:** `pli_foundation_0_6_2_workspace_v1`
- **Статус:** **`FROZEN_WITH_KNOWN_LIMITATIONS`**
  - *Обоснование статуса:* все 12 обязательных архитектурных инвариантов подтверждены по исходному коду, актуальные тесты (`27/27`), typecheck (`tsc --noEmit`) и сборка (`vite build`) прошли успешно без ошибок в текущей среде. При этом модель данных осознанно не включает возможности `P1-strict` (см. разделы E и F), поэтому статус `FROZEN_WITH_KNOWN_LIMITATIONS` точнее отражает фактическое состояние, чем безусловный `FROZEN`.

---

## B. Included Work

В состав данной контрольной точки входят следующие принятые слои и пакеты:

1. **PLI Foundation 0.6.2 (базовая основа):**
   - `UPLCM-Grid`: 10 фундаментальных осей (`AX-EXEC`, `AX-TYPE`, `AX-MEM`, `AX-RES`, `AX-CTRL`, `AX-CONC`, `AX-MOD`, `AX-META`, `AX-INTEROP` [`OPEN_ISSUE`], `AX-HOST`) и 5 производных проекций (`PRJ-SAFETY`, `PRJ-PERF`, `PRJ-PREDICTABILITY`, `PRJ-PORTABILITY`, `PRJ-RELIABILITY`).
   - `LKU L0–L6`: 7 изолированных слоёв знаний о языке и 4 стартовых профиля (`Python`, `C++`, `Java`, `Rust`) с явными `DEMO`-записями и честными статусами `UNKNOWN` / `INSUFFICIENT_DATA`.
   - `LIG` (Language Interaction Graph): 8 типов узлов, 6 базовых типов рёбер, комбинаторы (`ALL_OF`, `ANY_OF`, `GUARDED_BY_HOST`), поиск циклов (`detectLigCycles`), трассировка `DERIVES_TO`, подсветка `CONFLICTS_WITH`, детальный проверяльщик `ANY_OF` (`evaluateAnyOfDetailed`).
   - Четыре независимых контура `L6`: `STRUCTURAL`, `SEMANTIC`, `EVIDENCE`, `CONFORMANCE`.
   - Переносимый экспорт/валидируемый импорт снимков JSON (17 обязательных массивов) и сводный экспорт YAML.

2. **P0 Implementation (укрепление рабочих цепочек и целостности ссылок):**
   - Операции работы с источниками, связями механизмов и реестром `Evidence` в существующей схеме данных (`types.ts` и `seed.ts` не расширялись).
   - Усиленные структурные и доказательные проверки `L6` (битые ссылки на `Mechanism`, `Evidence`, `DisputeSet` и типизированные `LigNode`; предупреждение `EV-IMPL-DOC-CHECK-SCOPE` для `IMPLEMENTATION_DOC` на `NORMATIVE`; базовый нулевой уровень ошибок `INITIAL_SEED_STATE`).
   - Агрегация и дедупликация данных по осям в `computeAxisComparisonStats()` с классификацией префиксов слоя источника (`classifySourceScopePrefix`).

3. **P0-FIX-001 (межъязыковая изоляция `Claims` в сравнении языков):**
   - В `computeAxisComparisonStats()` (`src/core/engine.ts`) формируется множество `langClaimIds` строго для выбранного `languageId`.
   - Утверждения чужого языка, их `Evidence` и производные от них `Source` исключены из статистики оси другого языка (используется в `src/components/modules/CompareModule.tsx`, а также в `canVerifyAxisEntry()` и `computeProfileThreeDimensions()`).
   - Зафиксировано регрессионным тестом `P0-6 regression: computeAxisComparisonStats excludes cross-language claims, evidence, and evidence-derived sources`.

4. **P1-core (доменные проверки без изменения `types.ts` и `seed.ts`):**
   - Добавлены чистые доменные проверки:
     - `canVerifyClaim(state, claimId)`
     - `canVerifyAxisEntry(state, languageId, axisId, nextState?)`
     - `canResolveDisputeSet(state, disputeId)`
   - Расширена проверка `L6`:
     - `EVIDENCE`: `EV-UNSUPPORTED-VERIFIED-CLAIM` (`ERROR`), `EV-UNSUPPORTED-VERIFIED-AXIS` (`ERROR`), `EV-AXIS-UNSUPPORTED-DETERMINACY` (`WARNING`, переводит контур в `INCOMPLETE`), `EV-AXIS-DEMO-OR-DRAFT-ONLY` (`INFO`).
     - `SEMANTIC`: `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` (`ERROR`) блокирует закрытие споров (включая стартовый `DSP-PY-01` с `DEMO` `EV-PY-01`) без пригодного `VERIFIED` Evidence.
   - `App.tsx` подключает доменные проверки в `handleUpdateAxisEntry` и `handleUpdateDisputeStage`; при отказе мутация состояния не выполняется, ошибки выводятся в форме.
   - Профиль языка и обзор разделяют три измерения (`computeProfileThreeDimensions()`): **Определённость (`Determination`, L1)**, **Покрытие (`Coverage`, L4)** и **Верификация (`Verification`)**.

5. **P1-core-review-fix (согласование метрик и честная диагностика ограничений):**
   - `computeProfileThreeDimensions()` и `L6 EVIDENCE` теперь требуют `canVerifyClaim(state, cid).allowed` для уровня `VERIFIED` (недостаточно одного лишь факта наличия записи `VERIFIED Evidence`).
   - Введена явная диагностика `CLAIM_NOT_VERIFIABLE` (в `ProfilesModule.tsx`) и предупреждение `L6`: `EV-AXIS-CLAIM-NOT-VERIFIABLE` (`WARNING`).
   - `hasVerifiedEvidenceRecordWithScopeCoverage()` проверяет непустой `scopeCoverage` после `trim()` (строки из одних пробелов отклоняются).
   - В `GuardResult` добавлено опциональное поле `caveats?: string[]`; при `RESOLVED_WITH_PROOF` при наличии `VERIFIED` Evidence контур `L6 SEMANTIC` выдаёт честное предупреждение `SEM-DISPUTE-RESOLUTION-UNATTESTED` (`WARNING`), явно разделяя «у всех Claims есть `VERIFIED` Evidence» и «противоречие действительно разрешено».
   - В `ProfilesModule.tsx`, `OverviewModule.tsx` и `ClaimsModule.tsx` явно указано, что формальное совпадение `scopeCoverage` с `Claim.anchorScope` текущей схемой не проверяется.

---

## C. Verified Invariants

Контрольный аудит исходного кода (`src/`) подтвердил сохранение всех 12 обязательных инвариантов:

| № | Инвариант | Подтверждение в текущем состоянии |
|---|---|---|
| 1 | `Claim = Subject + Predicate + AnchorScope` | `getClaimIdentityKey()`, `detectDuplicateClaimKeys()`, проверка `STR-CLAIM-IDENTITY` (`src/core/engine.ts`) |
| 2 | Разделение `Source`, `Evidence`, `Claim`, `Mechanism` и `DisputeSet` | 5 независимых массивов в `PliWorkspaceState` (`src/core/types.ts`) |
| 3 | Разделение `DEMO`, `DRAFT` и `VERIFIED` | `DataOriginTag = 'VERIFIED' \| 'DEMO' \| 'DRAFT'` (`src/core/types.ts`), без объединения с полями `P1-strict` |
| 4 | Четыре независимых контура `L6` (`STRUCTURAL`, `SEMANTIC`, `EVIDENCE`, `CONFORMANCE`) | `runL6Validation()` формирует 4 отдельных `ContourSummary` (`src/core/engine.ts`) |
| 5 | Разделение `AX-MEM` / `AX-RES`, `AX-EXEC` / `AX-CTRL`, `AX-TYPE` / `AX-MEM`, `AX-MOD` / `AX-META` | Зафиксировано в `strictSeparationNote` всех соответствующих осей (`src/core/seed.ts`) |
| 6 | `AX-INTEROP` остаётся `OPEN_ISSUE` | `status: 'OPEN_ISSUE'` (`src/core/seed.ts:162`) |
| 7 | `P0-FIX-001`: межъязыковая изоляция `Claims` в сравнении языков | Фильтрация через `langClaimIds` в `computeAxisComparisonStats()` (`src/core/engine.ts:1191-1200, 1226`), использование в `CompareModule.tsx:97`, регрессионный тест №18 |
| 8 | `VERIFIED` не присваивается без доменных проверок | `canVerifyClaim()`, `canVerifyAxisEntry()`, перехват в `App.tsx:228`, ошибки `EV-UNSUPPORTED-VERIFIED-CLAIM` и `EV-UNSUPPORTED-VERIFIED-AXIS` |
| 9 | Наличие `VERIFIED Evidence` само по себе не верифицирует `Claim` или ось | `computeProfileThreeDimensions()` требует `canVerifyClaim().allowed`, статус `CLAIM_NOT_VERIFIABLE` и `EV-AXIS-CLAIM-NOT-VERIFIABLE`, тест №25 |
| 10 | Наличие `VERIFIED Evidence` у спорящих `Claims` не доказывает разрешение спора | `caveats` в `canResolveDisputeSet()`, предупреждение `SEM-DISPUTE-RESOLUTION-UNATTESTED`, пояснения в `ClaimsModule.tsx:687-694`, тест №26 |
| 11 | Заполненный `scopeCoverage` не означает доказанного совпадения с `Claim.anchorScope` | `hasVerifiedEvidenceRecordWithScopeCoverage()` проверяет только непустой `trim()` массив; оговорки в `caveats`, `L6`, UI и тесте №27 |
| 12 | Определённость, покрытие и верификация — три самостоятельных измерения | `computeProfileThreeDimensions()` (`src/core/engine.ts`), отображение в `ProfilesModule.tsx` и `OverviewModule.tsx` |

Дополнительно подтверждено отсутствие незаявленных полей `P1-strict` (`lifecycleStatus`, `scopeAlignment`, `resolutionKind`, `resolutionEvidenceIds`, `supersededById`) в `src/core/types.ts` и `src/core/seed.ts`.

### Контрольные SHA-256 ключевых файлов на момент фиксации

| Файл | SHA-256 |
|---|---|
| `src/core/types.ts` | `a523a4c47a3c42c943a93ae5aed76fb9372b51397efd9809292944f4327df85d` |
| `src/core/seed.ts` | `a212028574108a2d562352f3eefbc6b863546e4c5379756589ebb00a78b1ca7f` |
| `src/core/engine.ts` | `3afdad94b4b84eaf24bf4ebc97c30fbd20c722ac46a5fa315caa8477147b58ac` |
| `src/core/engine.test.ts` | `fdefc4b5ccadba2c01e16ff563692e6d5f0259db4de97edfa36d29eaf523a456` |
| `src/App.tsx` | `f8f0d699ed31825568959b941d1be0928f44cedaf30bdfe5ccadfc108199c9ba` |
| `src/components/modules/CompareModule.tsx` | `2b4e485c5c7c7db7d3a49d88557c75728405e1a341935811d3f9c57e1613f129` |
| `src/components/modules/ProfilesModule.tsx` | `e822715a8dbc73ca4bd1dba0b93cbad04bb013ee19bd3c2da33a3dbd97e88c28` |
| `src/components/modules/OverviewModule.tsx` | `b21bcde760bc584583943c6947ab9e2c09e58f9dd3e9cff709627a20aa636f7f` |
| `src/components/modules/ClaimsModule.tsx` | `c4419dc8346670de635321fa4e4f37d0790535ba483ffc78b6eecc4db15a0939` |

---

## D. Validation Evidence

### 1. Проверки, реально выполненные в текущей среде (`2026-12-31`, Freeze Audit)

| Проверка | Точная команда | Происхождение | Фактический результат |
|---|---|---|---|
| Модульные тесты | `npm test` (`tsx --test src/core/engine.test.ts`) | Выполнено в текущем запуске | **PASS — `27/27`, `fail: 0`, `skipped: 0`, `689.56 ms`** |
| Проверка типов / lint | `npm run lint` (`tsc --noEmit`) | Выполнено в текущем запуске | **PASS — exit code `0`, ошибок типов нет** |
| Production-сборка | `npm run build` (`vite build`) | Выполнено в текущем запуске | **PASS — exit code `0`, `dist/` собран за `513 ms` (`1673` модулей)** |
| Аудит инвариантов и отсутствия полей `P1-strict` | `grep` + `sha256sum` по `src/` | Выполнено в текущем запуске | **PASS — блокирующих противоречий не найдено** |

Неблокирующие предупреждения сборки (зафиксированы без исправления в рамках Freeze):
- `vite.config.ts:22:40` — предупреждение Vite о `__dirname` при будущем переходе на `configLoader: 'native'`.
- `dist/assets/index-BPJTE1QQ.js` (`763.28 kB`) — предупреждение о размере бандла `> 500 kB`.

### 2. Проверки из предыдущих запусков (НЕ воспроизводились в ходе Freeze)

| Проверка | Происхождение | Статус |
|---|---|---|
| Browser verification (`playwright-cli`, headless Chromium, `1440×900`: `OverviewModule`, `ProfilesModule`, `ClaimsModule / Dispute Sets`, `ValidationModule`) | Выполнено в предыдущих запусках Gemini (до Freeze; код с тех пор не менялся) | `PRIOR_RUN_PASS` (в текущем Freeze-запуске не перепроверялось; `0` console errors/warnings по данным предыдущего запуска) |
| Независимый внешний прогон тестов | Внешний аудит ZIP | `NOT_REPRODUCED` (в приложенном ZIP отсутствует `node_modules`, а установка зависимостей во внешней среде завершилась по тайм-ауту; код и тесты проверены там статически) |

### 3. Примечание о согласованности документации

Более ранние обзорные документы (`README.md` выше раздела `Current Engineering Baseline`, `VALIDATION_AND_TESTING.md`, `ROADMAP.md`, `CHANGELOG.md`) отражают снимок до пакетов `P0` и `P1-core` (в частности, упоминание `13` модульных тестов вместо фактических `27`). В рамках данного Freeze они **намеренно не переписывались**, чтобы сохранить историю; актуальным источником правды по текущей контрольной точке является настоящий документ и `docs/PLI_CHECKPOINT_MANIFEST.json`.

---

## E. Known Limitations

1. **Нет формального Scope Alignment** между `Evidence.scopeCoverage` (массив строк) и `Claim.anchorScope` (строка): проверяется только непустое заполнение после `trim()`.
2. **Нет полной модели Dispute Resolution Attestation:** в `DisputeSetRecord` отсутствуют `resolutionKind`, `resolutionEvidenceIds`, `resolutionNote`.
3. **Нет полноценного Evidence Lifecycle:** отсутствуют статусы жизненного цикла (`ACTIVE` / `SUPERSEDED` / `WITHDRAWN`), ссылка `supersededById` и причина отзыва/замещения.
4. **Наличие `VERIFIED` Evidence у участников спора не доказывает устранение противоречия:** `RESOLVED_WITH_PROOF` при текущих полях схемы всегда сопровождается предупреждением `SEM-DISPUTE-RESOLUTION-UNATTESTED`.
5. **Заполненность ссылок или полей не является доказательством истинности утверждения:** доменные проверки фиксируют только структурную и базовую эпистемическую допустимость, доступную в рамках текущей схемы `0.6.2-draft`.

---

## F. Deferred Work (`P1-strict`)

Пакет **`P1-strict`** **НЕ входит** в данную контрольную точку и вынесен в отдельный будущий этап (требует отдельного согласования расширения схемы `types.ts` и правил миграции `seed.ts`):

- **Evidence lifecycle** (`lifecycleStatus`, `supersededById`, `lifecycleNote`, запрет циклов и использования отозванных/замещённых записей).
- **Scope alignment** (явная оценка соответствия `Evidence` и `Claim.anchorScope`, без эвристического «угадывания»).
- **Dispute resolution metadata** (`resolutionKind`, `resolutionEvidenceIds`, `resolutionNote`, разграничение `SCOPE_SPLIT` и прочих оснований).
- **ClaimVariant scope** (`ClaimVariant.anchorScope` для разведения нормативного уровня языка и поведения реализаций `L5`).
- **Дополнительные проверки Evidence applicability** и связанные коды диагностики `L6`.

Также вне рамок данной контрольной точки остаются наполнение реальных верифицированных профилей Python/Java, синхронизация с GitHub, полная YAML-сериализация и редактирование графа `LIG`.

---

## G. Freeze Rules

После фиксации контрольной точки действуют следующие правила:

1. Не изменять `Foundation 0.6.2` внутри данного checkpoint.
2. Не менять `src/core/types.ts` и `src/core/seed.ts` без отдельного обоснования и согласования схемы.
3. Не выполнять незапрошенный рефакторинг или косметические правки кода.
4. Все новые возможности оформлять отдельными пакетами (`P1-strict` и далее) с собственными регрессионными тестами.
5. Любые найденные дефекты оформлять как отдельные corrective changes (по аналогии с `P0-FIX-001` и `P1-core-review-fix`).
6. Не переписывать историю уже принятых решений (`ADR-008`–`ADR-010`, отчёт аудита `Foundation 0.6.2`).
