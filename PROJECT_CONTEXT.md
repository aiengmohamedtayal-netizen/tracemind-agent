# TraceMind — Project Context & Technical Architecture Report

> **Document Scope:** Static and runtime analysis of the current repository state, verified directly against source files, configuration manifests, database migrations, and executed read-only checks. No production application files were modified during this analysis.

---

## 1. Project Overview

### Project Name & Purpose
**TraceMind** is a full-stack incident triage and event-log anomaly analysis platform. It ingests authorized system or application event logs (structured telemetry or generic plain-text/structured logs), identifies statistically unusual rows using unsupervised **Isolation Forest**, classifies event severity using a supervised **Random Forest** (`SeverityClassifier`), ranks five read-only investigation actions using a demonstrative **Binary Particle Swarm Optimization (PSO)** solver, constructs a deterministic, evidence-bound **Intelligent Agent** explanation and decision trace, and persists completed runs atomically to **SQLite** via SQLAlchemy.

### Main Problem It Solves
Operators and incident responders often sift through large volumes of mixed telemetry or raw text logs under time pressure. Static alert thresholds miss multi-feature anomalies, while ad-hoc remediation scripts risk mutating production systems. TraceMind narrows noisy logs down to anomalous rows, scores feature deviations (`z-score` heuristics), and pairs them with a bounded, strictly read-only investigation recommendation and checklist.

### Target Users
- Site Reliability Engineers (SREs), incident responders, and backend/platform engineers inspecting authorized log exports.
- Evaluators or researchers demonstrating explainable anomaly detection + heuristic swarm action selection + deterministic BDI-style agent tracing.

### Core Features & Functionalities
1. **Account Authentication & Resource Isolation**: Email/password registration and login (`Argon2` via `pwdlib`), short-lived Bearer JWT access tokens kept only in frontend memory, and `HttpOnly`, `SameSite=Strict` rotating refresh token cookies with token-family reuse revocation (`backend/app/api/routes.py`, `backend/app/services/auth.py`).
2. **Multi-Format Log Ingestion**: Supports UTF-8 `CSV`, `JSON` (array, `{"events": [...]}`, or single object), `JSONL`/`NDJSON`, and plain-text `.log`/`.txt`/`.out`/`.syslog`/`.trace` logs up to `25 MB`, supporting both a strict 9-column **structured telemetry profile** and a **generic log profile** with extracted text/frequency features (`backend/app/services/ingestion.py`).
3. **Isolation Forest Anomaly Detection**: Standardizes features with `StandardScaler`, handles constant-feature edge cases cleanly, computes batch tree isolation depths, normalizes `-decision_function` per run to `[0..1]`, and derives z-score feature contributions (`backend/app/services/anomaly_detection.py`).
4. **Random Forest Severity Classification (Additive)**: Predicts `critical` / `medium` / `normal` with probability confidence and a one-line template explanation from 15 extracted features using a pre-trained `joblib` bundle or an on-demand fallback trained from bundled synthetic data (`backend/app/services/severity_classifier.py`).
5. **Read-Only Action Catalog & Binary PSO**: Dynamically computes heuristic benefit scores (`mitigation_efficacy_pct`) for 5 telemetry or 5 generic-log read-only actions and runs Binary PSO under a two-action, `$50` notional budget constraint (`backend/app/services/action_catalog.py`, `backend/app/services/pso_optimizer.py`).
6. **Deterministic Investigation Agent**: Pure-function BDI-inspired state machine (`evidence → beliefs → goals → candidate plans → PSO-aligned intention → explanation`) producing a serialized `decision_trace`, safety guardrails, and advisory checklist (`backend/app/services/agent/*`).
7. **Interactive Web Dashboard**: Four state-driven tabs (`Overview`, `Analyze`, `Investigate` with `Events` / `Recommendation` / `Model evidence`, and `History`) plus global run selector, backend health probe, API Contract modal, and JSON/CSV export (`src/App.tsx`, `src/components/*`).

### Current Development Stage
**Functional local single-node application / pre-production prototype.** Core analysis, persistence, authentication, Alembic migrations, and E2E specs are implemented, while production operationalization (PostgreSQL verification, multi-worker rate-limit backing store, server-side event pagination, action simulation backend, and CI/CD packaging) remains incomplete.

### Implemented vs. Incomplete

| Capability | Status | Evidence in Code |
|---|---|---|
| Log ingestion (`CSV`, `JSON`, `JSONL`, `LOG`, `TEXT`) | Implemented | `backend/app/services/ingestion.py` |
| Isolation Forest + feature deviation breakdown | Implemented | `backend/app/services/anomaly_detection.py` |
| Random Forest `SeverityClassifier` (rule-heuristic labels) | Implemented | `backend/app/services/severity_classifier.py`, `severity_labeling.py` |
| Binary PSO + 5-action telemetry & generic-log catalogs | Implemented | `backend/app/services/pso_optimizer.py`, `action_catalog.py` |
| Deterministic BDI-inspired Intelligent Agent + `DecisionTrace` | Implemented | `backend/app/services/intelligent_agent.py`, `backend/app/services/agent/` |
| Argon2 + JWT + rotating refresh token family auth & isolation | Implemented | `backend/app/api/routes.py`, `backend/app/services/auth.py` |
| SQLite + SQLAlchemy persistence + Alembic migrations (`0000`–`0002`) | Implemented | `backend/app/db/`, `backend/migrations/` |
| React 19 UI + Anthropic palette + local Roboto/Merriweather fonts | Implemented | `src/App.tsx`, `src/index.css`, `src/components/`, `src/assets/fonts/` |
| Server-side action simulation (`POST /api/actions/simulate`) | Not implemented (disabled in UI) | `src/components/PsoAgentView.tsx#L155-L167`, `src/config/api.ts#L74-L83` |
| Password reset, email verification, admin/role routes | Not implemented | `backend/app/api/routes.py`, `backend/app/db/models.py` (`role` unused beyond `"user"`) |
| Server-side event filtering/search/pagination | Not implemented | `backend/app/api/routes.py#L203-L208` |
| Legacy ownerless run migration/claim mechanism | Not implemented | `backend/app/db/repository.py#L45` (filters strictly `owner_id == owner_id`) |
| Containerization / CI/CD workflows / PostgreSQL runtime verification | Not implemented | No `Dockerfile`, `.github/workflows`, or PostgreSQL CI checks present |

---

## 2. Technology Stack

*(Versions verified from `package.json`, `npm list --depth=0`, `backend/requirements.txt`, and `pip list`.)*

### Frontend
- **Framework**: React `19.3.1` (`react`, `react-dom`; declared `^19.0.1` in `package.json`)
- **Language**: TypeScript `6.0.3` (`tsconfig.json` targets `ES2022`, `jsx: react-jsx`, `noEmit: true`)
- **Styling**: Tailwind CSS `4.3.5` via `@tailwindcss/vite` (`4.3.5`) + custom CSS tokens and `@font-face` in `src/index.css`
- **Icons & Animation**: `lucide-react` `0.546.0`, `motion` `12.43.0` (`motion/react`)
- **Fonts**: Local variable `.ttf` fonts (`Roboto` for headings/UI, `Merriweather` for body prose) in `src/assets/fonts/`, plus Google Fonts CDN (`JetBrains Mono`) in `index.html`

### Backend & Runtime
- **Runtime**: Python `3.13.2` locally (target `py311` in `pyproject.toml`, `README.md` specifies `3.11+`)
- **Web Framework**: FastAPI `0.141.1` on Starlette `1.6.0`, served by Uvicorn `0.41.0` (`uvicorn[standard]`)
- **Validation & Settings**: Pydantic `2.13.4`, `pydantic-settings` `2.13.1`, `email-validator` `2.2.0`
- **Multipart Parsing**: `python-multipart` `0.0.22`
- **Rate Limiting**: `slowapi` `0.1.9` (in-memory storage)

### Database & ORM
- **Database**: SQLite (local WAL mode via `PRAGMA journal_mode=WAL` and `PRAGMA foreign_keys=ON` in `backend/app/db/database.py`); `psycopg[binary]` `3.2.6` is installed for PostgreSQL DSN compatibility, though unverified in tests
- **ORM & Migrations**: SQLAlchemy `2.0.52`, Alembic `1.15.2`

### Authentication & Authorization
- **Password Hashing**: `pwdlib` `0.2.1` with `argon2-cffi` `23.1.0` (`PasswordHash.recommended()`)
- **Tokens**: `PyJWT` `2.10.1` (`HS256` signed access JWTs) + `secrets.token_urlsafe(48)` refresh tokens stored as SHA-256 hashes in `refresh_tokens`
- **Cookie Security**: `HttpOnly`, `SameSite=Strict`, `path="/api/auth"`, `Secure` enabled only when `APP_ENV=production`

### AI / ML / Algorithmic Components
*(No LLM, GenAI API, or external AI service is used anywhere in the project.)*
- **Unsupervised Anomaly Detection**: `scikit-learn` `1.9.0` (`sklearn.ensemble.IsolationForest`, `sklearn.preprocessing.StandardScaler`) + `numpy` `2.4.2`
- **Supervised Severity Classifier**: `scikit-learn` `1.9.0` (`RandomForestClassifier`, `train_test_split`, metrics) + `joblib` `1.5.3`
- **Action Optimization**: Custom NumPy Binary PSO (`backend/app/services/pso_optimizer.py`)
- **Agent Reasoning**: Custom deterministic BDI-inspired state machine (`backend/app/services/agent/`)

### Build, Lint, Testing & Tooling
- **Build & Package Managers**: `npm` `11.17.0`, Vite `8.3.6` (`@vitejs/plugin-react` `6.2.1`), `esbuild` `0.28.2`, `pip` / `py` launcher
- **Frontend Linting & Unit Tests**: `tsc --noEmit`, ESLint `10.15.0` (`typescript-eslint` `8.73.0`, `eslint-plugin-react-hooks` `7.1.1`), `tsx` `4.23.15` (`node:test`)
- **Backend Linting & Unit/Integration Tests**: `ruff` `0.17.5`, `pytest` `9.0.2`, `httpx` `0.28.1`
- **Browser E2E Testing**: Playwright `@playwright/test` `1.65.1` (Chromium)
- **Deployment / Startup Scripts**: PowerShell (`scripts/start-tracemind.ps1`, wrapped by `Start-TraceMind.bat`) and Bash (`scripts/start-tracemind.sh`); no Docker, Terraform, or CI YAML exists.

---

## 3. Project Architecture

### Overall Architecture & Design Patterns
TraceMind is a **layered modular monolith**:
1. **Single-Page React Client (`src/`)**: Pure state-driven navigation across four primary tabs (`overview`, `analyze`, `investigate`, `history`) gated behind `AuthGate`. Contains zero mock analysis fallbacks when the backend is unavailable (only an interactive pre-analysis simulator on `LandingPageSection` when `runs.length === 0`).
2. **Thin HTTP Boundary (`backend/app/api/routes.py`)**: Handles multipart/JSON parsing, upload size checks (`25 MB`), rate limiting, and domain error translation (`DomainError` → `422`, `NotFoundError` → `404`), delegating compute to a Starlette worker thread (`run_in_threadpool`) with its own SQLAlchemy session so CPU-bound ML work does not block the ASGI event loop for auth/health probes.
3. **Orchestrator Pattern (`backend/app/services/analysis_orchestrator.py`)**: `AnalysisOrchestrator` coordinates pure/stateless service stages sequentially and commits the completed run and all evaluated event rows inside a single atomic `with session.begin():` database transaction.
4. **Repository Boundary (`backend/app/db/repository.py`)**: `AnalysisRepository` isolates all SQLAlchemy persistence queries and enforces `owner_id` filtering on every read/delete operation.
5. **Deterministic State-Machine Agent (`backend/app/services/agent/`)**: Pure function pipeline with immutable frozen Pydantic v2 contracts (`ConfigDict(extra="forbid", frozen=True)`).

### Frontend/Backend Communication
- During local Vite development (`vite.config.ts`), requests to `/api/*` are proxied transparently (`changeOrigin: true`, no path rewrite) to `VITE_BACKEND_PROXY_TARGET` (default `http://127.0.0.1:8000`).
- Alternatively, `VITE_API_BASE_URL` overrides `/api` (e.g., for cross-origin deployments; `backend/app/main.py` configures `CORSMiddleware` with `allow_credentials=True`, `allow_methods=["GET", "POST", "DELETE"]`, `allow_headers=["Accept", "Content-Type", "Authorization", "X-Request-ID"]`).
- `src/services/api/client.ts` attaches `credentials: 'include'` (for the `tracemind_refresh` cookie), injects `Authorization: Bearer <accessToken>` from module memory, enforces request timeouts (`10s` default, `3.5s` health, `20s` auth, `180s` analyze), and performs **single-flight transparent access-token refresh** on HTTP `401` (using a shared `refreshInFlight` promise). If refresh fails, it clears `accessToken` and dispatches `tracemind:session-expired`.

### Data & ML Processing Pipeline
```text
Client (CSV / JSON / JSONL / LOG / TXT, <= 25 MB)
  │  Preflight preview (src/utils/analysisEngine.ts)
  ▼  POST /api/analyze (multipart/form-data OR application/json)
FastAPI Route (routes.py)
  │  Size check -> Config validation -> run_in_threadpool(_analyze_and_persist)
  ▼
AnalysisOrchestrator.analyze()
  ├─ 1. parse_event_content()          ──► Structured telemetry (9 required cols) OR generic_log (13+ text/freq features)
  ├─ 2. detect_anomalies()             ──► StandardScaler -> IsolationForest -> min-max score [0..1], depths, z-score drivers
  ├─ 3. classify_severity()            ──► RandomForestClassifier (15 features) -> ml_severity, confidence, explanation
  ├─ 4. build_candidate_actions()      ──► 5 telemetry OR 5 generic_log read-only actions with heuristic efficacy
  ├─ 5. optimize_actions()             ──► Binary PSO (2-action/$50 budget cap, max-action fitness) -> selected action & curve
  ├─ 6. build_recommendation()         ──► Evidence -> Beliefs -> Goals -> Plans -> Intention -> DecisionTrace + guardrails
  └─ 7. _json_safe() + session.begin() ──► Atomic insert into analysis_runs + bulk insert into event_records
```

### Authentication Flow
1. **Boot (`App.tsx`)**: Calls `restoreSession()` → `POST /api/auth/refresh` (with `HttpOnly` cookie) → sets in-memory `accessToken` → `GET /api/auth/me`. Missing/revoked cookie returns `401` and renders `AuthGate` without error banner.
2. **Register / Login**: `POST /api/auth/register` or `/login` validates `EmailStr` and password (`12..128` chars), verifies/hashes with Argon2, creates a `RefreshTokenModel` row (storing `SHA-256` hash + UUID `family_id`), sets `tracemind_refresh` cookie via `request_context` middleware (`main.py#L62-L64`), and returns `{ user, access_token, token_type, expires_in }`.
3. **Rotation & Reuse Detection (`routes.py#L63-L108`)**: Uses an atomic conditional SQL `UPDATE` (`WHERE id = :id AND revoked_at IS NULL AND expires_at > :now`) to prevent concurrent double-rotation races. If a previously revoked refresh token is replayed, **all active tokens sharing that `family_id` are immediately revoked** and `401` is returned.
4. **Logout**: `POST /api/auth/logout` (requires valid Bearer access token) revokes the matching refresh token row in DB and deletes the `tracemind_refresh` cookie in middleware (`main.py#L65-L66`).

### Database Architecture & Relationships
Four ORM tables in `backend/app/db/models.py` (managed by Alembic migrations `0000_initial`, `0001_auth_ownership`, `0002_refresh_families`):
- `users` (`id` PK, `email` unique indexed, `password_hash`, `role`, `is_active`, `created_at`)
  - 1-to-many → `refresh_tokens` (`user_id` FK `ON DELETE CASCADE`, `token_hash` unique, `family_id` indexed, `expires_at`, `revoked_at`, self-FK `replaced_by_id`)
  - 1-to-many → `analysis_runs` (`owner_id` nullable FK `ON DELETE CASCADE`)
- `analysis_runs` (`run_id` PK `String(64)`, `dataset_name`, `file_format`, `status` indexed, `created_at` indexed, `total_events`, `anomaly_count`, `result_json` `JSON`, `owner_id` nullable FK indexed)
  - 1-to-many → `event_records` (`id` autoincrement PK, `run_id` FK `ON DELETE CASCADE`, `event_id`, `is_anomaly`, `anomaly_score`, `event_json` `JSON`; `UniqueConstraint("run_id", "event_id")`, composite index `ix_event_records_run_anomaly`)

---

## 4. Project Structure

*(Excluding `node_modules`, `.git`, `dist`, `__pycache__`, `.venv`, `data`, `logs`, `test-results`, `playwright-report`, `.pytest_cache`.)*

```text
.
├── AGENTS.md                         # Repository conventions & AI commit attribution instructions
├── README.md                         # Setup, architecture summary, API notes, demo credentials
├── Start-TraceMind.bat               # Windows launcher delegating to scripts/start-tracemind.ps1
├── .env.example                      # Frontend Vite env template (VITE_API_BASE_URL, VITE_BACKEND_PROXY_TARGET)
├── index.html                        # HTML entry shell, JetBrains Mono CDN link, root div
├── metadata.json                     # App metadata (name, description, empty capabilities)
├── package.json                      # Frontend npm scripts & React/Vite/Tailwind/Playwright dependencies
├── package-lock.json                 # Locked npm dependency tree
├── pyproject.toml                    # Ruff linter config (py311, line-length 120, E/F/W/I)
├── tsconfig.json                     # TypeScript compiler options (ES2022, strict unused locals/params)
├── eslint.config.js                  # ESLint flat config for src/**/*.{ts,tsx}
├── vite.config.ts                    # Vite dev server proxy (/api -> 127.0.0.1:8000) & React/Tailwind plugins
├── playwright.config.ts              # Playwright Chromium E2E harness (spawns backend :8010 & Vite :3010)
├── TraceMind_Bilingual_Project_Report.md / .docx  # Bilingual project documentation deliverables
├── scripts/
│   ├── start-tracemind.ps1           # Windows automated startup (deps, Alembic, uvicorn, Vite, health checks)
│   └── start-tracemind.sh            # Linux/macOS equivalent startup script
├── backend/
│   ├── .env.example                  # Backend env template (APP_ENV, DATABASE_URL, JWT_SECRET, etc.)
│   ├── alembic.ini                   # Alembic config (script_location = backend/migrations)
│   ├── requirements.txt              # Pinned Python dependencies
│   ├── app/
│   │   ├── main.py                   # FastAPI app, lifespan, CORS, GZip, SlowAPI, request/cookie middleware
│   │   ├── api/routes.py             # /api/auth/*, /api/health, /api/analyze, /api/history* endpoints
│   │   ├── core/
│   │   │   ├── config.py             # Pydantic BaseSettings & production security validators
│   │   │   └── exceptions.py         # DomainError, ValidationError, NotFoundError
│   │   ├── db/
│   │   │   ├── database.py           # SQLAlchemy engine, SQLite WAL/FK PRAGMAs, SessionLocal, get_session
│   │   │   ├── models.py             # UserModel, RefreshTokenModel, AnalysisRunModel, EventRecordModel
│   │   │   └── repository.py         # AnalysisRepository (CRUD scoped by owner_id)
│   │   ├── models/
│   │   │   ├── severity_classifier.joblib    # Pre-trained RandomForest bundle (2.78 MB)
│   │   │   ├── severity_classifier.meta.json # Training metrics & rule metadata (22,500 synthetic rows)
│   │   │   └── severity_training_data.csv    # Bundled fallback synthetic training CSV (3.55 MB)
│   │   ├── schemas/
│   │   │   ├── analysis.py           # AnalysisConfig & JsonAnalysisRequest Pydantic models
│   │   │   └── auth.py               # Credentials Pydantic model (EmailStr + 12..128 char password)
│   │   └── services/
│   │       ├── ingestion.py          # Multi-format parser (CSV/JSON/JSONL/LOG/TEXT) & feature extraction
│   │       ├── anomaly_detection.py  # StandardScaler + IsolationForest + score normalization + z-scores
│   │       ├── severity_labeling.py  # Heuristic labeling rules R1–R8 (v1)
│   │       ├── severity_classifier.py# RandomForest loader/trainer, 15-feature extractor, explanation
│   │       ├── action_catalog.py     # 5 telemetry & 5 generic-log read-only actions + benefit heuristics
│   │       ├── pso_optimizer.py      # Binary PSO solver + exhaustive_best_action test baseline
│   │       ├── intelligent_agent.py  # Public facade build_recommendation()
│   │       ├── analysis_orchestrator.py # End-to-end pipeline coordinator + atomic persistence
│   │       ├── auth.py               # Argon2 hashing, SHA-256 refresh hashing, JWT encode/decode
│   │       └── agent/
│   │           ├── models.py         # Frozen Pydantic BDI contracts (Evidence, Belief, Goal, Plan, Trace)
│   │           ├── evidence.py       # Upstream validation & contradiction detection
│   │           ├── beliefs.py        # Supported / uncertain / contradicted belief generation
│   │           ├── planning.py       # Goal derivation, candidate plans, PSO-aligned intention selection
│   │           └── explanation.py    # Legacy-compatible recommendation payload, guardrails, coverage
│   ├── migrations/
│   │   ├── env.py                    # Alembic migration runner reading Settings.database_url
│   │   └── versions/                 # 0000_initial, 0001_users_and_legacy_ownership, 0002_refresh_token_families
│   ├── scripts/
│   │   ├── run_algorithm_validation.py # Reproducible validation report generator
│   │   └── train_severity_classifier.py# Synthetic/labelled RandomForest training CLI
│   ├── validation/fixtures.py        # Deterministic outlier, constant, minimal, and PSO test fixtures
│   └── tests/                        # 9 pytest modules (conftest + 8 test files)
├── src/
│   ├── main.tsx                      # React 19 createRoot mount
│   ├── App.tsx                       # Root session bootstrap, tab state, run state, layout shell
│   ├── index.css                     # Tailwind v4 import, @font-face rules, Anthropic design tokens
│   ├── assets/fonts/                 # Local Roboto & Merriweather variable .ttf fonts + OFL licenses
│   ├── config/api.ts                 # API_CONFIG base URL/timeouts & DOCUMENTED_BACKEND_ENDPOINTS metadata
│   ├── types/tracemind.ts            # TypeScript contracts matching AnalysisRun & DecisionTrace
│   ├── utils/
│   │   ├── analysisEngine.ts         # Client-side validation/preview, filter/sort, CSV export
│   │   └── analysisEngine.test.ts    # 6 Node test-runner unit tests
│   ├── services/api/
│   │   ├── client.ts                 # Fetch wrapper, in-memory Bearer token, single-flight refresh, error parsing
│   │   ├── index.ts                  # auth helpers, checkBackendHealth, traceMindApi facade
│   │   ├── analysis.ts               # submitEventLogAnalysis (FormData or JSON)
│   │   └── history.ts                # fetchAnalysisHistory, deleteAnalysisRunById
│   └── components/                   # 12 UI components (AuthGate, Header, DataSourceBanner, views, modal)
├── e2e/                              # Playwright E2E specs (auth-flow, generic-logs, large-log-upload) & setup
└── docs/                             # Architecture ADRs, API reference, audits, validation reports, demo CSV
```

---

## 5. Core Implementation Details

### Main Application Entry Points
- **Backend (`backend/app/main.py`)**: Instantiates `FastAPI(title="TraceMind API", version="1.0.0", lifespan=lifespan)`. On startup (`lifespan`), calls `Base.metadata.create_all(bind=engine)` as a safety net and verifies DB connectivity (`SELECT 1`). Registers `GZipMiddleware(minimum_size=1024)`, SlowAPI rate-limit handler, `CORSMiddleware`, `request_context` HTTP middleware (sets `X-Request-ID`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and manages `tracemind_refresh` cookies), `DomainError`/`RequestValidationError` handlers, `/api` router, and hidden root `/health` route.
- **Frontend (`src/main.tsx` → `src/App.tsx`)**: Mounts `<App />` into `#root`. `App.tsx` checks session via `restoreSession()`, gates unauthenticated users behind `<AuthGate />`, loads health + history on user login, and switches between `<OverviewView />`, `<UploadAnalyzeView />`, `<InvestigateView />`, and `<HistoryReportsView />`.

### API Routes & Endpoints (`backend/app/api/routes.py` & `main.py`)

| Method & Path | Auth | Rate Limit | Request / Params | Response / Notes |
|---|---|---|---|---|
| `GET /health` & `GET /api/health` | Public | None | None | `200`: `{status:"ok", database:"sqlite_connected", models:["IsolationForest","PSO","IntelligentAgent","SeverityClassifier"]}`; `503` on DB failure |
| `POST /api/auth/register` | Public | `AUTH_RATE_LIMIT` (`5/minute` default) | `{email, password (12..128)}` | `201`: `{user, access_token, token_type, expires_in}` + sets `tracemind_refresh` cookie; `409` duplicate |
| `POST /api/auth/login` | Public | `AUTH_RATE_LIMIT` | `{email, password}` | `200`: same payload + cookie; `401` invalid/inactive |
| `POST /api/auth/refresh` | Cookie | `10/minute` | `tracemind_refresh` cookie | `200`: rotated cookie + new access token; `401` missing/expired/reused (revokes entire `family_id`) |
| `POST /api/auth/logout` | Bearer | None | `tracemind_refresh` cookie | `204`: revokes refresh token in DB and clears cookie |
| `GET /api/auth/me` | Bearer | None | None | `200`: `{id, email, role}` |
| `POST /api/analyze` | Bearer | None | `application/json` (`JsonAnalysisRequest`) OR `multipart/form-data` (`file`, `dataset_name`, `format`, config fields) | `200`: complete `AnalysisRun` persisted atomically; `413` (> `25 MB`); `422` validation error |
| `GET /api/history` | Bearer | None | `?limit=20 (1..100)&offset=0 (>=0)` | `200`: `{runs: AnalysisRun[], limit, offset}` ordered by `created_at DESC`, scoped to `owner_id` |
| `GET /api/history/{run_id}` | Bearer | None | Path `run_id` | `200`: full `AnalysisRun`; `404` if missing or owned by another user |
| `GET /api/history/{run_id}/events` | Bearer | None | Path `run_id` | `200`: `{events: EvaluatedEventRecord[]}` ordered by `EventRecordModel.id`; `404` if unowned/missing |
| `DELETE /api/history/{run_id}` | Bearer | None | Path `run_id` | `204`: deletes run + cascade deletes `event_records`; `404` if unowned/missing |

### Important Frontend Components & State Management
- **State Architecture**: No Redux/Zustand store is used.
  - **Session/Auth State**: `accessToken` and `refreshInFlight` live in module-scoped variables in `src/services/api/client.ts` (zero `localStorage` usage). `user`, `sessionReady`, and `sessionError` live in `App.tsx`.
  - **Workspace State (`App.tsx`)**: `activeTab`, `runs`, `activeRunId`, `selectedEvent`, `isLoadingRuns`, `loadError`, `healthStatus`, `isCheckingHealth`, `isApiModalOpen`, plus `AbortController` ref to cancel overlapping workspace fetches.
- **Lazy-Loaded Views**: `LandingPageSection` (inside `OverviewView`) and `DashboardView` (inside `InvestigateView` `Model evidence` tab) are dynamically imported via `React.lazy` + `Suspense`.
- **Table Pagination**: `AnomaliesTableView.tsx` slices filtered/sorted records client-side at `EVENT_PAGE_SIZE = 100`.

### Configuration & Environment Variables (Names Only)

**Backend (`backend/app/core/config.py`, `Settings`, reads `backend/.env` and `.env`):**
- `APP_ENV` (defaults to development mode)
- `APP_HOST`
- `APP_PORT`
- `DATABASE_URL`
- `CORS_ORIGINS` (comma-separated string or JSON list)
- `MAX_UPLOAD_SIZE_MB` (range `1..100`)
- `RANDOM_SEED`
- `JWT_SECRET` (validated in production against `local-` prefix, `< 32` chars, and `< 16` unique chars)
- `ACCESS_TOKEN_MINUTES` (range `1..60`)
- `refresh_token_days` / `REFRESH_TOKEN_DAYS` (range `1..90`)
- `AUTH_ENABLED`
- `AUTH_RATE_LIMIT`

**Frontend (`.env.example`, `vite.config.ts`, `src/config/api.ts`, `playwright.config.ts`):**
- `VITE_API_BASE_URL`
- `VITE_BACKEND_PROXY_TARGET`
- `DISABLE_HMR`
- `PYTHON_CMD` (Playwright helper `e2e/python-cmd.ts`)

---

## 6. Dependencies & Integrations

### Backend Key Dependencies (`backend/requirements.txt`)
- `fastapi`, `uvicorn[standard]`, `python-multipart`, `pydantic-settings`: ASGI web server, request validation, settings.
- `sqlalchemy`, `alembic`, `psycopg[binary]`: ORM, schema migrations, optional PostgreSQL driver.
- `numpy`, `scikit-learn` (plus transitive `joblib`, `scipy`): Isolation Forest, StandardScaler, Random Forest, Binary PSO.
- `pwdlib[argon2]`, `PyJWT`, `email-validator`, `slowapi`: Password hashing, JWT tokens, email validation, rate limiting.
- `pytest`, `httpx`, `ruff`: Testing and linting.

### Frontend Key Dependencies (`package.json`)
- `react`, `react-dom`, `lucide-react`, `motion`: UI rendering, icons, animations.
- `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `tailwindcss`: Build pipeline and styling.
- `typescript`, `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `tsx`, `@playwright/test`: Type checking, linting, unit & browser testing.

### External Integrations
- **None at runtime for data/AI**: No LLM APIs, cloud auth providers, or third-party telemetry collectors.
- **Google Fonts CDN (`index.html`)**: Loads `JetBrains Mono` CSS/woff2; `Roboto` and `Merriweather` are bundled locally in `src/assets/fonts/`.

### Potentially Problematic / Unused / Outdated Items
1. `psycopg[binary]` is declared in `backend/requirements.txt`, yet `routes.py` hardcodes SQLite wording (`"database": "sqlite_connected"`, `"SQLite database is unavailable."`) and `docs/audit/authentication-e2e-report.md` notes PostgreSQL behavior has not been exercised.
2. `autoprefixer` (`^10.4.21` in `package.json`, `10.6.2` installed) is listed in `devDependencies` alongside `@tailwindcss/vite` v4 (Tailwind v4 handles CSS prefixing natively via Lightning CSS / `@tailwindcss/vite`, and there is no `postcss.config.*`).
3. Deprecated FastAPI/Starlette symbols emit warnings in tests: `status.HTTP_422_UNPROCESSABLE_ENTITY` (`routes.py#L159,L161`, deprecated in favor of `HTTP_422_UNPROCESSABLE_CONTENT`), and `cookies=` per-request usage in `backend/tests/test_auth_isolation.py` (`DeprecationWarning` in Starlette `TestClient`).

---

## 7. Current Project Status

### Fully Implemented
- End-to-end authenticated analysis pipeline (`register` / `login` / `refresh` / `logout` / `me` → `analyze` → `history` / `events` / `delete`).
- Structured telemetry & generic log parsing, Isolation Forest scoring, Random Forest `SeverityClassifier`, 5-action telemetry & generic-log catalogs, Binary PSO solver, and deterministic BDI-style `DecisionTrace`.
- Full React 19 UI with Anthropic palette, local `Roboto` + `Merriweather` fonts, interactive `Overview`, `Analyze`, `Investigate`, and `History` views, and JSON/CSV export.
- Reproducible algorithm validation script (`backend/scripts/run_algorithm_validation.py`) and training script (`backend/scripts/train_severity_classifier.py`).

### Partially Implemented / Placeholder / Synthetic Elements
- **`POST /api/actions/simulate`**: Documented in `src/config/api.ts` as `awaiting_backend_confirmation`, button is permanently `disabled` in `PsoAgentView.tsx#L155-L163`, and no backend route exists.
- **`LandingPageSection.tsx` Simulator**: Uses static hardcoded `SCENARIOS` (`a`, `b`, `c`) and `STEPS` (`1`, `2`, `3`) as an interactive product showcase when an authenticated user has 0 persisted runs (`OverviewView.tsx#L26-L37`).
- **`UploadAnalyzeView.tsx` Sample Loader**: Embeds a 10-row `sample-telemetry.csv` string directly in `handleLoadSampleData` and also auto-submits it if the user submits an empty form (`UploadAnalyzeView.tsx#L168-L182`); meanwhile `docs/demo-sample.csv` holds a different 8-row dataset.
- **`SeverityClassifier` Training Data**: `backend/app/models/severity_training_data.csv` and `severity_classifier.joblib` are trained on **synthetic data labeled by deterministic rules `R1`–`R8`**, not human-verified incident severities.
- **`UserModel.role` & `AUTH_ENABLED`**: `UserModel` stores `role` (`"user"`) and `Settings` defines `auth_enabled: bool = True`, but neither role-based authorization nor toggling `auth_enabled=False` is wired into `routes.py` / `auth.py`.

### TODO / FIXME Comments
- **None found** across `src/`, `backend/app/`, `backend/scripts/`, or `e2e/` via case-insensitive scan for `TODO`, `FIXME`, `XXX`, `HACK`.

### Known Errors & Stale Documentation Observed
1. **Full `pytest` suite failure due to `conftest.py` module reload split**: Running `py -m pytest backend\tests -q` fails **9 of 35 tests** (`9 failed, 26 passed in 13.06s`) with `sqlalchemy.exc.InvalidRequestError: When initializing mapper Mapper[UserModel(users)], expression 'AnalysisRunModel' failed to locate a name ('AnalysisRunModel')`. Running `test_api_integration.py` (`3 passed`) or `test_auth_isolation.py` (`6 passed`) individually passes. Cause: `backend/tests/conftest.py#L20-L21` reloads `database`, `models`, `repository`, `routes`, and `main`, replacing `Base` and `models`, while `app.services.auth` is **not** reloaded and continues referencing stale `UserModel` / `RefreshTokenModel` classes bound to the superseded mapper/registry.
2. **Stale documentation files**:
   - `docs/architecture/architecture-overview.md` and `docs/audit/production-readiness-checklist.md` claim auth, rate limiting, Alembic migrations, and E2E tests are "not implemented" and cite Vite proxy port `8001` (actual is `8000`).
   - `docs/architecture/api-reference.md` and `src/config/api.ts#L35` omit `SeverityClassifier` from `/api/health`'s `models` array; `src/config/api.ts` also omits `/api/auth/*` and `/api/history/{run_id}/events` from `DOCUMENTED_BACKEND_ENDPOINTS`.
   - `docs/architecture/data-flow.md` states a 30s client timeout for `/api/analyze` (actual `src/services/api/analysis.ts#L71` is `180000` ms / 180s).
   - `docs/severity-classifier.md` documents the 3,000-row single-batch metrics (`accuracy 0.9983`), whereas the committed `severity_classifier.meta.json` reports 22,500 pooled synthetic rows (`accuracy 1.0`, `mean_confidence 0.9957`).

---

## 8. Quality & Technical Risks

### Critical & High Risks
1. **Broken Full-Suite Test Run (`backend/tests/conftest.py`)**: All 9 API/auth/endpoint integration tests fail when running `py -m pytest backend\tests -q` together due to missing `app.services.auth` in the module reload list, masking regressions if CI executes the whole directory.
2. **Scalability / Memory Bottleneck in `GET /api/history` & Dual Persistence (`repository.py`)**:
   - `AnalysisRepository.save_completed_run` stores the entire `events` array inside `analysis_runs.result_json` **and** duplicates every event as a row in `event_records`.
   - `GET /api/history` (`list_runs`) returns `[run.result_json for run in runs]` for up to `20–100` runs with full per-event `feature_contributions`. A few 100k-row uploads will make `GET /api/history` return tens or hundreds of megabytes on every page load (`loadWorkspaceData()`), even though `GET /api/history/{run_id}/events` exists specifically for run events.
3. **Synchronous In-Memory Parsing & Unbounded Event Count (`routes.py`, `ingestion.py`)**: While `MAX_UPLOAD_SIZE_MB = 25` caps raw bytes (`_validate_content_length` / `raw_bytes`), the full string/JSON is buffered in RAM, `IsolationForest` + `RandomForest` + JSON serialization execute synchronously per request with no rate limit or concurrency semaphore on `/api/analyze`. Concurrent 25 MB uploads can exhaust CPU/RAM.
4. **Weak Production `.env.example` Secret Bypass Risk (`config.py#L31`)**: `backend/.env.example` sets `JWT_SECRET=replace-with-a-random-secret-of-at-least-32-characters` (52 chars, >16 unique chars, does not start with `local-`). If an operator copies `.env.example` and changes only `APP_ENV=production`, `require_production_secret` **accepts** this committed placeholder secret!
5. **Process-Local Rate Limiter (`routes.py#L27`)**: `slowapi.Limiter(key_func=get_remote_address)` uses memory storage; running multiple Uvicorn workers bypasses per-worker limits, and `get_remote_address` behind a reverse proxy without trusted proxy middleware limits the proxy IP rather than the client IP.

### Medium & Low Risks / Bugs
6. **Client vs. Server Validation Mismatch (`src/utils/analysisEngine.ts#L236-L258`)**: `validateRawRecord` silently coerces missing/out-of-range telemetry numbers (`toNumber` fallback `0` or `200`, clamping `error_rate` and `cpu_pct`) during preflight preview, whereas the backend rejects invalid records with HTTP `422`. Users see `"Validated: N CSV records"` before receiving a server `422`.
7. **CSV Export Escaping & Missing Fields (`src/utils/analysisEngine.ts#L373-L411`)**: `exportEventsToCsv` joins fields with `','` without RFC-4180 quoting/escaping (corrupts CSV if `service` or `event_id` contains commas) and omits `payload_bytes`, `ml_severity`, `ml_severity_confidence`, and `message`.
8. **Null-to-Zero Sorting Coercion (`src/utils/analysisEngine.ts#L365`)**: `Number(a[options.sortBy]) - Number(b[options.sortBy])` coerces `null` telemetry values on generic logs to `0`, mixing missing values with `0` values.
9. **Duplicate Message Panel (`src/components/AnomaliesTableView.tsx#L561,L680`)**: In the event inspector aside, `activeEvent.message` is rendered twice—once in `"Raw log message"` and again at the bottom under `"Log Message / Context"`.
10. **Logout Fails When Access Token Expired (`routes.py#L112`)**: `POST /api/auth/logout` requires `get_current_user` (Bearer access JWT). If the access token is invalid/expired and refresh fails, calling `/auth/logout` returns `401` and does not revoke the cookie server-side.
11. **Malformed `Content-Length` Header (`routes.py#L224`)**: `int(value)` lacks `ValueError` handling if an upstream proxy passes a non-numeric header.
12. **Code Duplication**:
    - The 10-row sample CSV string is duplicated verbatim in `src/components/UploadAnalyzeView.tsx` (`handleLoadSampleData` lines 74–84 and `handleSubmit` lines 169–179).
    - Severity regexes and rank maps (`_LEVEL_RE`, `_LEVEL_RANK`/`_SEVERITY_RANK`, `_ERROR_RE`, `_WARNING_RE`, `_EXCEPTION_RE`) are duplicated between `backend/app/services/ingestion.py` and `backend/app/services/severity_classifier.py`.
13. **Client-Only Tab Routing (`src/App.tsx#L28`)**: Navigating via React state without URL syncing means browser back/forward and deep links (`/#history`) do not restore the target tab.
14. **Test Coverage Gaps**:
    - Frontend has only 6 unit tests (`analysisEngine.test.ts`); `client.ts` (401 single-flight refresh, timeout/abort, error parsing), `AuthGate`, `UploadAnalyzeView`, `AnomaliesTableView`, `PsoAgentView`, `HistoryReportsView`, and `ApiContractModal` lack unit tests.
    - Backend lacks direct unit tests for `SeverityClassifier` on `generic_log` inputs, `AnalysisRepository` pagination edge cases, and `AnalysisOrchestrator` error rollback.
    - Playwright E2E specs (`e2e/`) were not executed during this analysis run.
    - `DashboardView.tsx:58` has 1 ESLint `react-hooks/exhaustive-deps` warning.

---

## 9. How to Run the Project

*(Commands verified against `README.md`, `package.json`, `AGENTS.md`, `playwright.config.ts`, `pyproject.toml`, `scripts/start-tracemind.ps1`, and `scripts/start-tracemind.sh`.)*

### 1. Environment Configuration
- Backend: Copy `backend/.env.example` to `backend/.env` and customize `JWT_SECRET` (required to be unique/high-entropy if `APP_ENV=production`).
- Frontend (optional, defaults to `/api` Vite proxy → `http://127.0.0.1:8000`): Copy `.env.example` to `.env.local` if overriding `VITE_API_BASE_URL` or `VITE_BACKEND_PROXY_TARGET`.

### 2. Install Dependencies
**Windows (PowerShell):**
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
npm.cmd ci
```
*(Use `npm.cmd` in restricted PowerShell environments where `npm.ps1` script execution is blocked; on Linux/macOS use `python3 -m venv .venv`, `source .venv/bin/activate`, and `npm ci` or `npm install`.)*

### 3. Database Setup & Migrations
```powershell
$env:PYTHONPATH = "backend"
py -m alembic -c backend\alembic.ini upgrade head
```
*(Linux/macOS: `PYTHONPATH=backend python -m alembic -c backend/alembic.ini upgrade head`.)*

### 4. Run Backend & Frontend Development Servers
**One-command launchers:**
- Windows: `Start-TraceMind.bat` (or `powershell -ExecutionPolicy Bypass -File scripts\start-tracemind.ps1`)
- Linux/macOS: `./scripts/start-tracemind.sh`

**Manual startup (two terminals):**
```powershell
# Terminal 1 — FastAPI backend (http://127.0.0.1:8000)
$env:PYTHONPATH = "backend"
py -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Vite frontend (http://localhost:3000)
npm.cmd run dev
```

### 5. Run Tests, Linters & Validation
| Check | Command (Windows PowerShell) | Observed Result in This Session |
|---|---|---|
| TypeScript + ESLint | `npm.cmd run lint` | Passed (0 errors, 1 warning in `DashboardView.tsx:58`) |
| Frontend unit tests | `npm.cmd test` | Passed (`6 passed`, `analysisEngine.test.ts`) |
| Backend linter | `py -m ruff check backend` | Passed (`All checks passed!`) |
| Backend full suite | `$env:PYTHONPATH='backend'; py -m pytest backend\tests -q` | **Failed (`9 failed, 26 passed`)** due to `conftest.py` module reload issue |
| Backend isolated API/Auth tests | `$env:PYTHONPATH='backend'; py -m pytest backend\tests\test_api_integration.py -q` / `test_auth_isolation.py -q` | Passed individually (`3 passed`, `6 passed`) |
| Browser E2E (Playwright) | `npx playwright test` | *Not executed in this session* |
| Algorithm validation report | `$env:PYTHONPATH='backend'; py backend/scripts/run_algorithm_validation.py --output docs/validation/algorithm-validation-report.md` | *Not executed in this session* |

### 6. Production Build
```powershell
npm.cmd run build
```
*(Verified: builds bundled assets and local fonts into `dist/` in `547ms`.)*

---

## 10. Important Technical Decisions

1. **Deterministic In-Process Agent Over LLMs (`ADR-001`, `docs/architecture/agent-architecture.md`)**
   - *Rationale*: TraceMind needs auditable, repeatable, zero-external-dependency explanations grounded strictly in Isolation Forest and PSO outputs without hallucination or external API latency/cost.
   - *Trade-offs*: Zero external execution or reasoning flexibility; the agent strictly echoes PSO's choice without re-scoring (`why_action_selected`) and has no cross-run memory. Future extensions requiring multi-step workflow approvals must introduce explicit durable workflow state rather than mutating this pure-function boundary.
2. **Demonstrative Single-Action Max-Fitness Binary PSO (`pso_optimizer.py`, `docs/validation/pso-design-rationale.md`)**
   - *Rationale*: The UI displays one optimal read-only action. `_enforce_constraints` limits particle bits to ≤ 2 actions and ≤ `$50`, while `_position_fitness` evaluates `max(action_fitness)` so PSO always aligns with `exhaustive_best_action` over the 5-item catalog.
   - *Trade-offs*: Mathematically trivial (`O(5)` exhaustive search exists), so PSO demonstrates convergence telemetry rather than solving an NP-hard problem. Future changes must preserve the Isolation Forest and PSO JSON response contracts (`AGENTS.md`).
3. **Additive `SeverityClassifier` Trained on Rule-Derived Synthetic Data (`severity_classifier.py`)**
   - *Rationale*: Enables supervised `critical` / `medium` / `normal` predictions with confidence scores without breaking existing `severity` bands or failing runs if the `.joblib` artifact is missing (auto-falls back to training from `severity_training_data.csv`).
   - *Trade-offs*: Training labels come from deterministic rules `R1`–`R8`, not human operators, so `1.0` hold-out accuracy only verifies rule reproduction on synthetic data.
4. **In-Memory Access JWT + `HttpOnly` Rotating Refresh Token Family (`auth.py`, `client.ts`)**
   - *Rationale*: Protects bearer tokens from `localStorage` XSS exfiltration while preserving seamless session restoration on reload via `POST /api/auth/refresh` and detecting refresh token theft via atomic `family_id` revocation.
   - *Trade-offs*: Requires `credentials: 'include'` and explicit CORS origins (`*` rejected in production), and strict cookie path `/api/auth`.
5. **Dual Storage of Full `result_json` + Normalized `event_records` (`models.py`, `repository.py`)**
   - *Rationale*: Keeps persisted historical runs self-contained and backwards-compatible as single JSON snapshots (`AnalysisRun`), avoiding complex joins on historical reads.
   - *Trade-offs*: Severe payload bloat in `GET /api/history` for large datasets until a summary projection (`list_runs` omitting `events`) is introduced.
6. **Alembic Migrations + `create_all` Lifespan Safety Net (`main.py`, `migrations/`)**
   - *Rationale*: Preserves backward compatibility for fresh checkouts while supporting incremental schema evolution (`0000_initial` → `0001_auth_ownership` → `0002_refresh_families`) and keeping pre-auth ownerless runs (`owner_id = NULL`) isolated rather than auto-claimed.
   - *Constraint*: Production schema changes must add Alembic revisions and keep historical `result_json` shapes readable by frontend normalization (`validateAnalysisRunResponse`).
7. **Strict CORS Allow-Lists (`main.py#L42-L48`)**
   - *Constraint*: Only `GET`, `POST`, and `DELETE` are permitted in `allow_methods`. Any future `PUT` or `PATCH` endpoint must update `allow_methods` in `backend/app/main.py` or browser preflight will fail.
