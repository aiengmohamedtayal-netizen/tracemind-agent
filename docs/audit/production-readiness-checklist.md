# Production Readiness Checklist

Status legend: Done locally, Partial, Not done, Blocked on external/user input.

| Area | Status | Evidence / next step |
|---|---|---|
| Core analysis API and UI | Done locally | Full backend pytest suite, Ruff, TypeScript/ESLint (0 warnings), frontend unit tests, production build, and Playwright E2E specs. |
| Isolation Forest / SeverityClassifier / PSO / Agent | Done locally (scientific calibration partial) | Deterministic algorithms, 22,500-row synthetic Random Forest bundle, BDI DecisionTrace, and validation scripts exist; real labeled production logs remain an external prerequisite for calibrated thresholds. |
| Input validation | Done locally | 25 MB limits, strict numeric/integer schema validation, partial-telemetry CSV detection, malformed `Content-Length` handling, and client/server validation alignment. |
| Authentication / authorization / tenant isolation | Done locally | Argon2 hashing, HS256 JWT access tokens, rotating HttpOnly refresh cookies with token-family reuse revocation, production secret checks, and per-user `owner_id` query filtering. |
| Rate limits / concurrency / timeouts | Done locally | SlowAPI rate limits (`AUTH_RATE_LIMIT`, `REFRESH_RATE_LIMIT`, `ANALYZE_RATE_LIMIT`), threadpool offloading for CPU-heavy analysis, and 180s client analysis timeout. |
| History pagination / summary projection | Done locally | Offset pagination (`?limit=&offset=`, max 100) and default summary projection (`include_events=false`) with lazy full-run hydration via `GET /api/history/{run_id}`. |
| Database migrations | Done locally | Alembic baseline and user/refresh-token migrations (`0000`–`0002`) applied cleanly to SQLite (WAL). |
| PostgreSQL | Not done | SQLite (`WAL`) is the active local store; unused `psycopg[binary]` removed until a Postgres deployment target is provisioned. |
| Audit/security logging | Partial | `X-Request-ID`, security headers (`nosniff`, `no-referrer`), and sanitized 500 responses exist; structured JSON audit shipping remains optional. |
| Frontend tests and E2E | Done locally | Node/TSX unit tests (`src/utils/analysisEngine.test.ts`) plus 3 Playwright E2E specs (`auth-flow`, `generic-logs`, `large-log-upload`). |
| Dependency/security scanning | Not done | Add automated `npm audit` and `pip-audit` checks in CI. |
| Docker/CI/CD | Not done | Add reproducible container images and CI workflows when deployment infrastructure is designated. |
| Backup/recovery/rollback | Not done | Rehearse SQLite/Postgres backup and restore procedures before public hosting. |
| Documentation alignment | Done locally | `README.md`, architecture docs, API reference, data flow, and severity classifier docs synced with current implementation. |

## Release gate

Before public multi-tenant production exposure, add automated CI dependency scanning, containerization, and rehearsed backup/restore procedures on top of the locally verified auth, isolation, migration, rate-limit, and E2E controls.
