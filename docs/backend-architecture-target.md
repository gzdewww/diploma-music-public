# Backend target architecture (feature-modules)

## Целевой стиль

Бэкенд развивается в **feature-modules** стиле: каждый бизнес-домен хранит свой API-слой и внутреннюю реализацию в одном модуле.

Базовая структура модуля:

- `controller` — входные HTTP endpoint-ы (REST).
- `service` — бизнес-правила и orchestration.
- `repository` — доступ к данным.
- `dto` — API/внутримодульные transport-модели.
- `entity` — persistence-модели.

Рекомендуемый пакетный шаблон:

```text
org.diplom.backend.<feature>/
  controller/
  service/
  repository/
  dto/
  entity/
```

## Архитектурные правила

1. Новый функционал добавляется только в feature-модули, без возврата в legacy-пакеты `controller/service/repository/vo`.
2. Один endpoint должен иметь единственный источник истины (без дублирования URL и обработчиков).
3. DTO и entity не шарятся между несвязанными доменами напрямую; междоменное взаимодействие — через сервисный API.
4. Миграция ведётся поэтапно: сначала endpoint + service, затем repository/модели, затем удаление legacy-обвязки.

## Текущее направление модулей

Уже оформленные в feature-стиле зоны: `auth`, `cart`, `comments`, `favorites`, `moderation`, `orders`, `payouts`, `reports`, `storage`.
