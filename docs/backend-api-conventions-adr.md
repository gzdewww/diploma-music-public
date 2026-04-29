# ADR: Backend API conventions

- **Date:** 2026-04-29
- **Status:** accepted
- **Context:** в кодовой базе есть смешение legacy и feature-модулей, а также разные стили endpoint naming, DTO naming и security.

## Decision

### 1) Endpoint naming
- Все REST endpoint-ы в feature-коде должны начинаться с `/api`.
- Для коллекции используется множественное число: `/api/orders`, `/api/licenses`.
- Действия оформляются как под-ресурсы в `kebab-case`: `/checkout`, `/access-links`.
- Legacy endpoint-ы вне `/api` допускаются только в пакете `org.diplom.backend.controller` до миграции.

### 2) DTO naming
- Request DTO: суффикс `Request`.
- Response DTO: суффикс `Response`.
- Transport-only структуры не используют общий суффикс `Dto`.
- Внутри модульных файлов (`*Module`) эти же правила обязательны для `record`.

### 3) Error contract
- Все ошибки API возвращаются как `ApiResponse<String>` (или совместимый envelope) через global exception handler.
- Текст ошибки должен быть клиентски-читабельным и стабильным по формату.
- Не выбрасывать "сырые" `IllegalArgumentException` из controller без маппинга.

### 4) Security annotations
- Каждый HTTP handler должен иметь явную security-аннотацию:
  - либо `@AllowedRoles(...)` на методе,
  - либо `@AllowedRoles(...)` на классе с документированным исключением для public endpoint-ов.
- Public endpoint-ы (например login/register) документируются в controller JavaDoc и в migration notes.

## Consequences
- Новые endpoint-ы быстрее ревьюить и проще документировать.
- Становится возможной автоматическая проверка архитектурных правил в unit/architecture тестах.
