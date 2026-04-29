# API conventions deviations audit

Дата аудита: 2026-04-29.

## Глобально по `*Controller` и `*Module`

- `org.diplom.backend.controller.{UserController,RoleController,GenreController}` используют legacy routes без `/api`.
- В `LikesModule` и `FavoritesModule` мутация через `GET /toggle` (должен быть `POST`/`DELETE`).
- Есть mix naming для DTO: `*Dto`, `*Request`, `*Response` в разных модулях.
- Есть endpoint-ы без явной method-level security, но под class-level `@AllowedRoles` (допустимо по ADR при документировании).

## Приоритетные домены (исправлено в этом PR)

### auth
- Было: `POST /api/auth/local-login`.
- Стало: добавлен канонический `POST /api/auth/login/local`, старый оставлен как deprecated alias.

### orders
- Существенных отклонений по endpoint naming/security не обнаружено.

### cart
- Существенных отклонений по endpoint naming/security не обнаружено.

### subscriptions
- Было: `record SubscriptionDto` использовался и для create request, и для response.
- Стало: разделено на `SubscriptionCreateRequest` и `SubscriptionResponse`.

### licenses
- Было: `LicenseDto`, `LicenseAccessDto`.
- Стало: `LicenseResponse`, `LicenseAccessResponse`.
- Было: `POST /api/licenses/access-link`.
- Стало: добавлен канонический `POST /api/licenses/access-links`, старый оставлен как deprecated alias.
