# ADR-009: Идентификация Claim через Subject + Predicate + AnchorScope и 7 стадий Dispute Set

- **Статус:** `ACCEPTED`
- **Дата:** `2026-12-28`
- **Источник переноса:** `src/core/seed.ts` (`ADR-009`)
- **Связанные документы исходного пакета:** `EVIDENCE_PROVENANCE.md`, `DISPUTE_LIFECYCLE.md` (в текущем репозитории отражено в [PLI_FOUNDATION_MODEL.md](../../PLI_FOUNDATION_MODEL.md) и [DATA_MODEL.md](../../DATA_MODEL.md))

## Контекст

Необходимо исключить автоматическое разрешение споров через `ADR` без доказательного основания.

## Решение

Идентифицировать `Claim` по тройке `Subject + Predicate + AnchorScope`; закрепить 7 стадий жизненного цикла `Dispute Set`, где `ADR` не подменяет доказательство разрешения:
1. `OPENED`
2. `EVIDENCE_COLLECTING`
3. `SCOPE_ANALYSIS`
4. `INTERPRETATION_REVIEW`
5. `PROOF_PENDING`
6. `ADR_REFERENCED`
7. `RESOLVED_WITH_PROOF`

## Обоснование

Повышает прослеживаемость противоречий и защищает границу `DISPUTED ≠ FALSE`.

## Фактическая реализация в коде

- Нормализация ключа: `getClaimIdentityKey()` и проверка дубликатов `detectDuplicateClaimKeys()` в `src/core/engine.ts`.
- Защита закрытия спора: проверка `SEM-DISPUTE-RESOLVED-WITHOUT-PROOF` (`ERROR`) в контуре `SEMANTIC` (добавлена при исправлении дефекта `AUD-05`).
- Создание `Claim Variant` и `Dispute Set` реализовано в `src/components/modules/ClaimsModule.tsx`.
