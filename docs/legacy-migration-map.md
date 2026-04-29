# Legacy deprecation + migration map

## Deprecated пакеты

Следующие пакеты объявлены legacy и не используются для нового кода:

- `org.diplom.backend.controller`
- `org.diplom.backend.service`
- `org.diplom.backend.repository`
- `org.diplom.backend.vo`

## Endpoint migration map

| Legacy endpoint | Legacy class | Target module / endpoint | Статус миграции |
| --- | --- | --- | --- |
| `POST /users` | `controller.UserController` | `auth` + профиль пользователя (новый endpoint в `auth/controller`) | planned |
| `GET /users/{id}` | `controller.UserController` | профиль пользователя (feature `users` / `auth`) | planned |
| `GET /users` | `controller.UserController` | админский users feature | planned |
| `PUT /users` | `controller.UserController` | профиль пользователя (feature `users`) | planned |
| `DELETE /users/{id}` | `controller.UserController` | админский users feature | planned |
| `POST /roles` | `controller.RoleController` | role-management feature (admin) | planned |
| `GET /roles/{id}` | `controller.RoleController` | role-management feature (admin) | planned |
| `GET /roles` | `controller.RoleController` | role-management feature (admin) | planned |
| `PUT /roles` | `controller.RoleController` | role-management feature (admin) | planned |
| `DELETE /roles/{id}` | `controller.RoleController` | role-management feature (admin) | planned |
| `POST /genres` | `controller.GenreController` | catalog/genres feature | planned |
| `GET /genres/{id}` | `controller.GenreController` | catalog/genres feature | planned |
| `GET /genres` | `controller.GenreController` | catalog/genres feature | planned |
| `PUT /genres` | `controller.GenreController` | catalog/genres feature | planned |
| `DELETE /genres/{id}` | `controller.GenreController` | catalog/genres feature | planned |

## Дубли и консолидация endpoint-ов

- Legacy endpoint-ы из `controller.*` работают вне `/api/*` namespace, тогда как новые модули стандартизированы в `/api/<feature>`.
- До удаления legacy-контроллеров необходимо:
  1. Поднять feature-аналог с `/api/*` URL.
  2. Перевести клиентов (frontend/integrations) на новый маршрут.
  3. Добавить deprecation-warning в release notes.
  4. Удалить legacy endpoint и связанный legacy service/repository/vo код.
