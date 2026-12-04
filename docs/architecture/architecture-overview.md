# TraceMind Architecture Overview

## Scope

TraceMind is a modular monolith for analyzing authorized event logs. It consists of a multi-page frontend (`/` serving the landing and consolidated `#/docs` site in `index.html`, and `/app` serving the React 19 / Vite TypeScript workbench in `app.html`), one FastAPI process, and a SQLite (WAL) database accessed through SQLAlchemy with Alembic migrations. Authentication (Argon2 + JWT + rotating HttpOnly refresh cookies), per-user data isolation, and SlowAPI rate limiting are enforced on API routes. TraceMind is strictly read-only and advisory: it does not run network scans, external commands, or automated remediation changes.

## Runtime topology

```text
Browser
  ├─ / & /#/docs (index.html — Overview landing + consolidated reference)
  └─ /app        (app.html   — React 19 + TypeScript + Tailwind CSS v4 Workbench)
       │ /api (Vite development proxy -> 127.0.0.1:8000)
       ▼
FastAPI /api router (Auth + Rate Limiting + Request Context)
  ├─ /auth/* (Argon2, JWT access tokens, rotating refresh token families)
  ├─ /analyze (run_in_threadpool -> AnalysisOrchestrator)
  │   ├─ 1. ingestion & validation (CSV/JSON/JSONL/LOG/TXT; telemetry & generic_log)
  │   ├─ 2. Isolation Forest anomaly detection + z-score feature attribution
  │   ├─ 3. Random Forest SeverityClassifier (critical / medium / normal)
  │   ├─ 4. read-only action catalog + Binary PSO optimization
  │   ├─ 5. deterministic BDI-inspired agent (evidence → beliefs → goals → plans → trace)
  │   └─ 6. AnalysisRepository ── SQLAlchemy ── SQLite (WAL) + Alembic migrations
  └─ /history/* (cached summary projection, full run retrieval, events, single/bulk delete)
```

## Component boundaries

| Layer | Implemented responsibility | Primary code |
|---|---|---|
| React UI | Plain-English workflows across 4 destinations with progressive `<details>` disclosures for technical evidence | `src/components`, `src/App.tsx` |
| Client API layer | Unified `traceMindApi` facade for auth, health, analysis, projected history, lazy run hydration, and deletion | `src/services/api`, `src/config/api.ts` |
| FastAPI routes | Parses HTTP formats, enforces 25 MB limits, rate limits, auth dependencies, and Pydantic schemas | `backend/app/api/routes.py` |
| Orchestrator | Executes the 6-stage pipeline and persists completed runs atomically | `backend/app/services/analysis_orchestrator.py` |
| Domain & ML services | Shared log signal regexes (`log_signals.py`), ingestion, Isolation Forest, SeverityClassifier, action catalog, Binary PSO, deterministic BDI agent | `backend/app/services` |
| Repository | Persists and queries user-owned runs (with lightweight summary projection for list views) and event records | `backend/app/db/repository.py` |
| Database & Migrations | SQLite (`PRAGMA foreign_keys=ON`, `journal_mode=WAL`) managed via SQLAlchemy ORM and Alembic (`0000`–`0002`) | `backend/app/db/models.py`, `backend/migrations` |

Routes stay thin: algorithm and persistence logic never live in FastAPI handlers. `AnalysisOrchestrator` stays framework-light, receiving only a SQLAlchemy session.

## Frontend information architecture

The UI exposes four task-oriented destinations behind `AuthGate`:

- **Overview**: Beginner-friendly onboarding card when empty (with optional expandable interactive technical guide), or a plain-English health summary answering problem status, priority counts, affected areas, recommended first check, and top issues, plus expandable run/model metadata.
- **Analyze**: Multi-format file upload/paste (up to 25 MB), one-click sample dataset, plain-English validation/error feedback, sensitivity presets, and nested advanced Isolation Forest / PSO parameters.
- **Investigate**: Two focused sub-tabs — **Flagged Events** (searchable/sortable table + single-message event inspector + expandable z-score/isolation depth) and **Recommendation** (plain-English next step, interactive verification checklist, and expandable PSO ranking matrix, BDI decision trace, and visual model evidence charts).
- **History**: Searchable, format-filterable run archive with on-demand full run hydration, RFC-4180 CSV & JSON exports, and accessible in-UI delete confirmation.

## Operational decisions

- **Persistence**: SQLite (`WAL`) with Alembic migrations (`0000_initial`, `0001_users_and_legacy_ownership`, `0002_refresh_token_families`) and a `Base.metadata.create_all()` startup safety net for fresh local setups.
- **Security**: Argon2 password hashing (`pwdlib`), HS256 JWT access tokens, rotating `HttpOnly` `SameSite=Strict` refresh cookies with family reuse revocation, SlowAPI rate limits (`AUTH_RATE_LIMIT`, `REFRESH_RATE_LIMIT`, `ANALYZE_RATE_LIMIT`), and production secret validation.
- **CORS & Headers**: Credentialed CORS for configured `CORS_ORIGINS` (`GET`, `POST`, `DELETE`), `GZipMiddleware`, `X-Request-ID`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`.
- **Advisory Boundary**: TraceMind never executes live remediation actions; no `/api/actions/simulate` endpoint is exposed.
