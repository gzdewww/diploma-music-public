## Summary

- [ ] Кратко описана цель изменений.
- [ ] Добавлены/обновлены тесты (или указана причина отсутствия).

## Architecture checklist (mandatory)

- [ ] Изменения соответствуют target architecture: feature-modules (`controller/service/repository/dto/entity` в рамках одного доменного пакета).
- [ ] Новый код **не добавлялся** в legacy-пакеты `controller`, `service`, `repository`, `vo`.
- [ ] Для затронутых endpoint-ов нет дублей (один URL -> один обработчик / source of truth).
- [ ] Если трогался legacy endpoint, в PR есть migration note и ссылка на `docs/legacy-migration-map.md`.
- [ ] При миграции endpoint-а сначала добавлен feature-аналог, затем обновлены потребители, и только после этого удалён legacy-код.
- [ ] Проверено соответствие ADR `docs/backend-api-conventions-adr.md` (endpoint naming, DTO naming, error contract, security annotations).
- [ ] Для alias/deprecated endpoint-ов добавлена migration note с планом удаления.
- [ ] Прогнан automated conventions lint (`mvn -f backend/pom.xml test --tests ApiConventionsTest`).

## Migration / rollout

- [ ] Описан план rollout/rollback.
- [ ] Обновлена документация (если применимо).
