# Функциональные требования к веб-платформе АИС управления музыкальными композициями

## Environment variables (single source of truth)

Use root `.env.example` for Docker Compose and `backend/.env.example` / `frontend/.env.production.example` for service-specific setup.

### Local demo/dev

- For local demo, you can copy `.env.example` to `.env` and run `docker compose up --build`.
- Defaults in examples are intentionally non-secret placeholders for development only.

### Production requirements

**Required in production (must be explicitly set):**

- Database: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`.
- Auth/security: `AUTH_TOKEN_SECRET`, `AUTH_FRONTEND_CALLBACK_URL`, `SECURITY_CORS_ALLOWED_ORIGINS`.
- Storage: `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_BUCKET`.
- OAuth (if social login is enabled): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `VK_CLIENT_ID`, `VK_CLIENT_SECRET`.
- Frontend production build: `VITE_API_URL`, `VITE_USE_LOCAL_DATA=false` (see `frontend/.env.production.example`).

**Optional for local demo (safe defaults/placeholders exist):**

- `SPRING_LIQUIBASE_ENABLED`, `SPRING_JPA_HIBERNATE_DDL_AUTO`, `SPRING_PROFILES_ACTIVE`, `SERVER_PORT`.
- `AUTH_TOKEN_TTL_SECONDS`.
- `FRONTEND_API_URL`, `FRONTEND_USE_LOCAL_DATA`, `BACKEND_UPSTREAM`.

## Frontend env (обязательно)

Для production-сборки фронтенда необходимо явно задать переменные окружения:

- `VITE_API_URL` — базовый URL backend API (например, `https://api.example.com`).
- `VITE_USE_LOCAL_DATA` — переключатель mock-режима (`false` для production).

Mock-ветки в UI и session API активируются только при одновременном выполнении условий:
`VITE_USE_LOCAL_DATA=true` и `import.meta.env.DEV=true`.

Пример production-конфига находится в `frontend/.env.production.example`.

## Запуск через Docker Compose

В корне проекта доступен `docker-compose.yml` с локальным стендом:

- `db` — PostgreSQL с `tmpfs`-хранилищем и healthcheck.
- `kafka` — локальный брокер для уведомлений.
- `minio` — S3-compatible хранилище для загруженных файлов, тоже на `tmpfs`.
- `minio-init` — одноразовый контейнер, создающий bucket перед стартом backend.
- `backend` — Spring Boot сервис (build из `backend/`) с подключением к БД по service-name `db` и storage по service-name `minio`.
- `frontend` — production-сборка Vite-приложения (build из `frontend/`) с публикацией на `http://localhost:5173`.

Данные локального стенда не сохраняются в named volumes: пользовательские аккаунты, треки, покупки и файлы сбрасываются после удаления контейнеров.

### Основные команды

```bash
# Запуск всех сервисов (с пересборкой образов)
docker compose up --build

# Запуск в фоне
docker compose up --build -d

# Остановка сервисов
docker compose down

# Полная очистка локального стенда; для текущего compose обычно достаточно docker compose down,
# но команда безопасна и дополнительно удалит случайно созданные volumes
docker compose down -v
```

> При необходимости переопределите docker-переменные через `.env` рядом с `docker-compose.yml` (см. `.env.example`).

Frontend по умолчанию обращается к backend через `FRONTEND_API_URL=/api`, а nginx внутри контейнера проксирует `/api` на `BACKEND_UPSTREAM=http://backend:8080/`.

Backend внутри контейнера слушает порт `8080`, а на хост проброшен `8081` (маппинг `8081:8080` в `docker-compose.yml`).


### Последовательность готовности сервисов

При `docker compose up --build` запуск и готовность происходят по цепочке:

1. `db`, `kafka` и `minio` стартуют первыми.
2. `minio-init` создаёт bucket для файлов и завершается успешно.
3. `backend` стартует только после `db: healthy`, `kafka: healthy` и успешного `minio-init`, выполняет инициализацию (включая миграции) и должен перейти в `healthy` по `GET http://localhost:8080/actuator/health` внутри контейнера.
4. `frontend` стартует только после `backend: healthy` (`depends_on.condition: service_healthy`).

Таким образом, frontend не поднимается, пока backend не начнёт успешно отвечать на health endpoint.


## Backend compatibility matrix

| Boot version | Java version | Maven wrapper |
| --- | --- | --- |
| Spring Boot 3.3.6 | Java 17 (LTS) | Apache Maven 3.9.12 (`backend/.mvn/wrapper/maven-wrapper.properties`) |

> Backend Docker image is synchronized with this matrix and uses Temurin 17 for both build and runtime (`backend/Dockerfile`).



<details>
<summary><strong>1. Аутентификация и авторизация (Auth)</strong></summary>

- FR-AUTH-02 | Регистрация | OAuth2 | Регистрация/вход через Google и VK (интеграция по возможности). | Приоритет P2
- FR-AUTH-03 | Профиль | Ролевая модель | Пользователь при регистрации получает роль: Producer. Admin и Moderator назначается вручную в БД. | Приоритет P0
- FR-AUTH-04 | Профиль | Редактирование профиля | Изменение аватара (upload crop), отображаемого имени, bio, ссылок на соцсети. | Приоритет P1
- FR-AUTH-05 | Верификация | Верификация продюсера | Админ/Модератор может верифицировать аккаунт продюсера (галочка в профиле). Требует ручной проверки. Отправка файлов/доков | Приоритет P2

</details>

<details>
<summary><strong>2. Управление контентом (Content)</strong></summary>

- FR-CNT-01 | Трек | Загрузка трека | Producer может загрузить аудиофайл (mp3/wav, до 100 МБ) и (опционально) архив (zip по дорожкам, до 100МБ) с обязательными полями: название, жанр, BPM, тональность, цена за лицензии (Basic, Premium, Exclusive), теги. | Приоритет P0
- FR-CNT-02 | Трек | Черновики | Сохранение трека как черновика (isPublished=false) с возможностью публикации позже. | Приоритет P1
- FR-CNT-03 | Трек | Скрытие/архивация | Producer может скрыть трек. Если у трека есть покупатели, он отображается только им. Иначе - только архивация (скрытие из каталога). | Приоритет P1
- FR-CNT-04 | Модерация сделок. Обработка жалоб/поддержка (особенно zip) | Приоритет P2

</details>

<details>
<summary><strong>3. Каталог и поиск (Catalog)</strong></summary>а

- FR-CAT-01 | Просмотр каталога | Базовый список | Пагинированный список треков с сортировкой: новинки, популярные (по лайкам/покупкам), цена, период, теги. | Приоритет P0
- FR-CAT-02 | Поиск | Поиск по названию трека. | Приоритет P0
- FR-CAT-03 | Фильтры | Расширенные фильтры | Фильтрация по: жанру, BPM (range), тональности, цене (range), дате загрузки, имени продюсера. | Приоритет P0
- FR-CAT-04 | Рекомендации | Блок "Похожие треки" | На основе жанра, BPM, тегов, продюссера. | Приоритет P2

</details>

<details>
<summary><strong>4. Лицензирование (Licensing)</strong></summary>

- FR-LIC-01 | Типы лицензий | Шаблоны лицензий (Basic, Premium, Exclusive) с описанием прав использования | Приоритет P0
- FR-LIC-02 | Лицензирование | Генерация лицензии | При покупке автоматически генерируется лицензия с подставленными данными (имя покупателя, дата, трек, тип лицензии). | Приоритет P1
- FR-LIC-03 | Лицензирование | Генерация PDF-лицензии | Генерируется документа, подтверждающего права на использование. | Приоритет P2

</details>

<details>
<summary><strong>5. Покупки и транзакции (Payment)</strong></summary>

- FR-PAY-01 | Токены | Внутренняя валюта | Пользователи могут пополнять баланс токенов через эмуляцию платёжного шлюза (для диплома). Admin может начислить токены любому пользователю. | Приоритет P0
- FR-PAY-02 | Корзина | Управление корзиной | Добавление/удаление треков с выбором типа лицензии. Корзина сохраняется между сессиями. | Приоритет P0
- FR-PAY-03 | Покупка | Оформление заказа | Пользователь подтверждает покупку, списываются токены, создаётся запись Sale, генерируется лицензия, при покупке Exclusive-лицензии автоматическая архивация композиции. | Приоритет P0
- FR-PAY-04 | История транзакций | Просмотр операций | В личном кабинете: история пополнений, покупок, выплат (для продюсера), аналитика. | Приоритет P1

</details>

<details>
<summary><strong>6. Выплаты (Payouts)</strong></summary>

- FR-PAYOUT-01 | Баланс продюсера | Расчёт баланса | Баланс = сумма продаж \* (1 - комиссия платформы). Комиссия по умолчанию 15%. | Приоритет P0
- FR-PAYOUT-02 | Выплата | Запрос выплаты | Producer может запросить выплату на карту (эмуляция). Минимальная сумма для выплаты — 1000 токенов. | Приоритет P1

</details>

<details>
<summary><strong>7. Социальные функции (Social)</strong></summary>

- FR-SOC-01 | Лайки и избранное | Взаимодействие с треком | Аутентифицированный пользователь может лайкнуть трек, добавить в избранное. | Приоритет P0
- FR-SOC-02 | Комментарии | Комментирование трека | Добавление комментария к треку. Producer может отвечать. | Приоритет P1
- FR-SOC-03 | Подписки | Подписка на продюсера | Пользователь может подписаться на продюсера. В ленте показываются новые треки от подписок. | Приоритет P1
- FR-SOC-04 | Личные сообщения | Чат между пользователями | WebSocket-based чат. Возможность отправить сообщение любому пользователю (но можно отключить в настройках). | Приоритет P2

</details>

<details>
<summary><strong>8. Уведомления (Notifications)</strong></summary>

- FR-NOT-01 | Email-уведомления | Триггеры отправки | Отправка на email при: регистрации, покупке (покупателю и продюсеру), новом комментарии, запросе выплаты. | Приоритет P1
- FR-NOT-02 | In-app уведомления | Веб-сокеты | Real-time уведомления в интерфейсе о новых событиях (сохранение в БД). | Приоритет P3

</details>

<details>
<summary><strong>9. Модерация (Moderation)</strong></summary>

- FR-MOD-01 | Автомодерация загрузок | Проверка файлов | Проверка формата (mp3, wav, zip), размера (<100 МБ). | Приоритет P0
- FR-MOD-02 | Жалобы | Система репортов | Пользователь может пожаловаться на трек, профиль или сделку. Уведомление админу/модераторам. Тикеты | Приоритет P1
- FR-MOD-03 | Админка | Управление контентом | Админ может скрыть/удалить трек, заблокировать пользователя, видеть историю действий. | Приоритет P0

</details>

<details>
<summary><strong>10. Аналитика (Analytics) Р2</strong></summary>

- FR-ANL-01 | Дашборд продюсера | Основные метрики | Графики: доход по дням/месяцам, топ треков по продажам, география покупателей (если есть данные), просмотры/лайки. | Приоритет P2
- FR-ANL-02 | Экспорт отчётов | Кнопка "Экспорт" в дашборде продюсера для выгрузки данных о продажах за период. | Приоритет P2
- FR-ANL-03 | Админ-аналитика | Общая статистика | Количество пользователей, транзакций, комиссия платформы, нагрузка. | Приоритет P2

</details>

<details>
<summary><strong>11. Системные требования (Non-functional)</strong></summary>

- FR-NFR-01 | Производительность | Время ответа API | 95% запросов должны обрабатываться < 1000 мс. | Приоритет P0
- FR-NFR-02 | Безопасность | Защита данных | Хэширование паролей (bcrypt), валидация входных данных, CORS. | Приоритет P0

</details>

<details>
<summary><strong>12. Аудиоплеер (Audio Player)</strong></summary>

- FR-PLR-01 | Воспроизведение | Базовый плеер | Возможность проигрывания трека непосредственно в интерфейсе каталога, ленты и страницы трека. | Приоритет P0
- FR-PLR-02 | Управление | Элементы управления | Плеер предоставляет кнопки Play/Pause, перемотку по прогресс-бару, регулировку громкости, отображение текущего и общего времени превью. | Приоритет P0
- FR-PLR-03 | Интеграция | Мини-плеер | Закреплённый в нижней части интерфейса мини-плеер, который позволяет продолжать прослушивание превью при переходе между страницами. Отображает название текущего трека и автора. | Приоритет P1
- FR-PLR-04 | Очередь | Плейлист/очередь | Система формирует очередь прослушивания на основе текущего контекста (например, треки на странице поиска или в ленте). Возможность переключаться между треками в очереди (Next/Previous). | Приоритет P1
- FR-PLR-05 | Управление | Горячие клавиши | Поддержка базовых горячих клавиш в рамках веб-интерфейса: Пробел для Play/Pause, клавиши со стрелками для регулировки громкости и перемотки. | Приоритет P2

</details>

## Backend architecture governance

- Target architecture document: `docs/backend-architecture-target.md`
- Legacy migration map and endpoint migration plan: `docs/legacy-migration-map.md`
- PR checklist with architecture gates: `.github/pull_request_template.md`
