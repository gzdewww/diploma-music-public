# Migration notes: legacy Date -> OffsetDateTime

## Scope
This migration standardizes legacy entities and DTOs to `OffsetDateTime` in backend domain/legacy model flow.

## DB compatibility
- Existing PostgreSQL columns in legacy entities already use `timestamp(6) without time zone` and remain unchanged.
- JPA/Hibernate maps `OffsetDateTime` to `timestamp without time zone` for PostgreSQL with current dialect.
- Liquibase schema files do not require DDL changes for this migration.

## Serialization compatibility
- Jackson config now explicitly registers `JavaTimeModule` and disables timestamp serialization.
- API now emits ISO-8601 string dates for migrated fields (instead of Java `Date`-style mappings).

## Rollout notes
1. Rebuild backend and regenerate MapStruct classes.
2. Verify endpoints returning `UserVo` and `TrackVo` date fields.
3. If consumers relied on epoch/timestamp format, adapt them to ISO-8601 text values.
