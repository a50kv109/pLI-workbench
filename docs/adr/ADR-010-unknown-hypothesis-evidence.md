# ADR-010: Предлагаемый пересмотр правила отсутствия Evidence для UNKNOWN и HYPOTHESIS

- **Статус:** `PROPOSED` (применено в прототипе для проверки сценариев, ожидает финального утверждения владельцем спецификации)
- **Дата:** `2026-12-30`
- **Источник переноса:** `src/core/seed.ts` (`ADR-010`)
- **Связанные документы исходного пакета:** `EVIDENCE_PROVENANCE.md`, `VALIDATION_MODEL.md` (в текущем репозитории отражено в [PLI_FOUNDATION_MODEL.md](../../PLI_FOUNDATION_MODEL.md) и [VALIDATION_AND_TESTING.md](../../VALIDATION_AND_TESTING.md))

## Контекст

Замечание 2.1 (Раунд 6.2): отсутствие `Evidence` в `UNKNOWN` / `HYPOTHESIS` ошибочно помечало контур `Evidence` как `INCOMPLETE`.

## Решение

Разделить отсутствие `Evidence` на 3 случая:
- `DETERMINATE` без `Evidence` — влияет на полноту (`WARNING`, `EV-MISSING-FOR-DETERMINATE`, статус `EVIDENCE` = `INCOMPLETE`);
- `HYPOTHESIS` без `Evidence` — информационное уведомление (`INFO`, `EV-HYPOTHESIS-UNSUPPORTED`);
- `UNKNOWN` без `Evidence` — не дефект (`INFO`, `EV-UNKNOWN-ALLOWED`).

## Обоснование

Соответствует принятому принципу «незнание не является ошибкой».

## Фактическая реализация в коде

Логика реализована в `runL6Validation()` (`src/core/engine.ts`) и подтверждена двумя модульными тестами в `src/core/engine.test.ts` (тесты №3 и №4) и `DEMO`-примером `CLM-JAVA-01` (`UNKNOWN` без `Evidence`).
