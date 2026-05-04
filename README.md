# Diploma Music

Production-ready marketplace for music tracks, licensing, profiles, reports, messaging, notifications, and ledger operations.

## Environment

Use root `.env.example` for Docker Compose and service-specific examples in `backend/.env.example` and `frontend/.env.production.example`.

Required values for production:

- Database: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`.
- Auth/security: `AUTH_TOKEN_SECRET`, `AUTH_FRONTEND_CALLBACK_URL`, `SECURITY_CORS_ALLOWED_ORIGINS`.
- Storage: `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_BUCKET`.
- OAuth providers, if enabled: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `VK_CLIENT_ID`, `VK_CLIENT_SECRET`.
- Frontend: `VITE_API_URL` at build time and `FRONTEND_API_URL` at runtime.

Bootstrap accounts are created by the backend on startup when `BOOTSTRAP_USERS_ENABLED=true`:

- `admin@admin.com`: `ADMIN`
- `moder@moder.com`: `MODERATOR`
- `gzdeww@yandex.ru`: `PRODUCER`

Default password is `BOOTSTRAP_USERS_DEFAULT_PASSWORD` (`ChangeMe123!` unless overridden). Use `BOOTSTRAP_ADMIN_PASSWORD`, `BOOTSTRAP_MODERATOR_PASSWORD`, and `BOOTSTRAP_PRODUCER_PASSWORD` for separate passwords. Existing passwords are not overwritten unless `BOOTSTRAP_USERS_RESET_PASSWORDS=true`.

## Docker Compose

```bash
docker compose up --build
docker compose up --build -d
docker compose down
```

Services:

- `db`: PostgreSQL.
- `kafka`: notification event broker.
- `minio`: S3-compatible file storage.
- `backend`: Spring Boot API.
- `frontend`: Vite production build served by nginx.

The frontend calls the backend through `FRONTEND_API_URL=/api`; nginx proxies `/api` to `BACKEND_UPSTREAM=http://backend:8080/`.

## Backend Matrix

| Boot version | Java version | Maven wrapper |
| --- | --- | --- |
| Spring Boot 3.3.6 | Java 17 LTS | Apache Maven 3.9.12 |

## Governance

- Target architecture document: `docs/backend-architecture-target.md`
- Legacy migration map and endpoint migration plan: `docs/legacy-migration-map.md`
- PR checklist with architecture gates: `.github/pull_request_template.md`
