# TraceMind — Academic Defense & Architecture Guide

> Concise engineering reference grounded directly in the TraceMind codebase and verified test outputs.

---

## 1. Project Overview & Problem Statement

Modern web services and distributed runtimes emit high-volume operational logs (`CSV`, `JSON`, `JSONL`, plain `.log`). Manually isolating abnormal events, estimating triage priority, and deciding which diagnostic check to perform first is slow and error-prone.

**TraceMind** addresses this by providing a local-first, **strictly read-only and advisory** event-log anomaly detection and incident triage platform. Operators upload authorized logs, receive ranked outlier scores with transparent per-feature deviations, obtain supervised severity classifications (`critical`, `medium`, `normal`), and reason through findings via a deterministic **BDI (Belief–Desire–Intention) Intelligent Agent** that produces an inspectable `DecisionTrace`—without external LLM calls or live system mutations.

---

## 2. Project Objectives

1. **Multi-format log ingestion:** Parse structured 9-column service telemetry and unstructured/semi-structured `generic_log` streams (`CSV`, `JSON`, `JSONL`, `.log`/`.txt`) up to `25 MB` with strict validation (`422` on malformed input, never silent coercion).
2. **Unsupervised anomaly detection:** Identify rare operational behavior using `StandardScaler` + scikit-learn `IsolationForest`, paired with per-metric z-score explanations.
3. **Supervised severity triage:** Predict `critical`, `medium`, or `normal` per event via a pretrained 200-tree `RandomForestClassifier` (`SeverityClassifier`).
4. **Constrained diagnostic selection:** Rank 5 candidate read-only inspection steps per input profile via discrete **Binary PSO** over the Action Catalog.
5. **BDI agent reasoning & decision traceability:** Transform raw detector and optimizer outputs into formal **Evidence → Beliefs → Goals (Desires) → Candidate Plans → Selected Intention** structures with explicit uncertainty, guardrails, and an immutable `DecisionTrace`.
6. **Multi-user persistence & isolation:** Authenticate operators locally (Argon2 + JWT + rotating `HttpOnly` refresh cookies) and persist runs atomically in SQLite WAL scoped to `owner_id`.

---

## 3. System Architecture

TraceMind is structured as a modular monolith with an MPA frontend:

```text
Browser
 ├── / & /#/docs   (index.html: Landing Overview + Consolidated Documentation)
 └── /app          (app.html: React 19 + TypeScript + Tailwind v4 Workbench)
        │  /api (Vite dev proxy / REST JSON)
        ▼
FastAPI Backend (backend/app/main.py + api/routes.py)
 ├── SlowAPI Rate Limiter + CORS + Request Context Headers
 ├── Auth Service (Argon2 + HS256 JWT + Rotating Refresh Families)
 └── AnalysisOrchestrator (run_in_threadpool -> Atomic Transaction)
      ├── 1. ingestion.py           (CSV / JSON / JSONL / LOG parser)
      ├── 2. anomaly_detection.py   (StandardScaler + IsolationForest + z-scores)
      ├── 3. severity_classifier.py (15-feature RandomForestClassifier)
      ├── 4. pso_optimizer.py       (Action Catalog + Binary PSO optimization)
      ├── 5. intelligent_agent.py   (BDI Reasoning Agent: Beliefs/Goals/Plans/DecisionTrace)
      └── 6. db/repository.py       (SQLAlchemy ORM -> SQLite WAL + Alembic)
```

---

## 4. Technology Stack & Selection Rationale

| Layer | Technology | Why Selected |
|---|---|---|
| **Landing & Docs** | Vanilla HTML/CSS/JS ([index.html](index.html)) | Zero framework bloat (`dist/index.html` ~`182 kB`, `~41 kB` gzip); clean MPA separation from workbench CSS. |
| **Workbench UI** | React 19, TypeScript, Vite 8, Tailwind CSS v4 ([app.html](app.html), `src/`) | Strong type safety for complex event/run/agent contracts, fast builds, responsive 4-view UI. |
| **Backend API** | Python 3.13, FastAPI, Pydantic v2, SlowAPI | High-clarity typing, strict request/model validation, threadpool offloading for scikit-learn, rate limiting. |
| **ML & Optimization** | scikit-learn (`IsolationForest`, `RandomForestClassifier`, `StandardScaler`), NumPy, Binary PSO | Reproducible, explainable local inference with fixed random seeds and zero external API dependency. |
| **Reasoning Agent** | Deterministic BDI State Machine (`intelligent_agent.py`, `backend/app/services/agent/`) | Pure-function symbolic reasoning producing auditable `DecisionTrace` records with zero LLM hallucination risk. |
| **Database** | SQLite (`WAL`, `PRAGMA foreign_keys=ON`), SQLAlchemy, Alembic (`0000`–`0002`) | Zero-infrastructure ACID persistence with cascade cleanup, migrations, and cached summary queries. |
| **Security** | `pwdlib` (Argon2), `PyJWT` (`HS256`), `HttpOnly`/`SameSite=Strict` cookies | Memory-hard password hashing and refresh-token reuse detection to revoke stolen sessions. |

---

## 5. Main System Components

* **Frontend Entrypoints:** `/` ([index.html](index.html)) handles product overview and `#/docs` (including the dedicated BDI Agent docs section); `/app` ([app.html](app.html), [src/App.tsx](src/App.tsx)) renders `AuthGate` + 4 tabs (`Overview`, `Analyze`, `Investigate`, `History`).
* **Orchestrator ([analysis_orchestrator.py](backend/app/services/analysis_orchestrator.py)):** Coordinates the 6 pipeline stages in `run_in_threadpool`, converts NumPy scalars via `_json_safe`, and writes the completed run in one atomic `with session.begin():` block.
* **Shared Log Signals ([log_signals.py](backend/app/services/log_signals.py)):** Single source of truth for regexes and severity ranks shared between ingestion and classifier feature extraction to avoid train/serve skew.
* **BDI Intelligent Agent ([intelligent_agent.py](backend/app/services/intelligent_agent.py) + [`agent/`](backend/app/services/agent/)):** Consumes upstream outputs to construct formal `EvidenceItem`s, `Belief`s, `InvestigationGoal`s, `CandidatePlan`s, `SelectedIntention`, and `DecisionTrace`.
* **Repository ([repository.py](backend/app/db/repository.py)):** Isolates all SQLite queries by `owner_id`, projects lightweight run summaries via SQLite `json_remove(..., '$.events')` backed by a DB-scoped thread-safe cache, and exposes `delete_run` / `delete_all_runs`.

---

## 6. Data Flow (Input to Final Output)

1. **Upload / Validation:** Authenticated user posts CSV, JSON, JSONL, or `.log`/`.txt` (`<= 25 MB`) to `POST /api/analyze`.
2. **Profile Routing:** [ingestion.py](backend/app/services/ingestion.py) detects either the strict 9-column **telemetry** schema (`event_id`, `timestamp`, `service`, `latency_ms`, `error_rate`, `cpu_pct`, `memory_mb`, `payload_bytes`, `status_code`) or routes Spark/ISO-8601/Apache/schemaless CSV logs to **generic_log** (`12` derived features).
3. **Anomaly Scoring:** [anomaly_detection.py](backend/app/services/anomaly_detection.py) standardizes features, fits `IsolationForest` (`n_estimators=100`, `contamination=0.12` defaults), min-max normalizes anomaly scores to `[0, 1]` per run, and extracts per-metric z-score deviations (`primary_driver`, `severity` display band).
4. **Severity Prediction:** [severity_classifier.py](backend/app/services/severity_classifier.py) extracts a 15-feature vector per event and predicts `critical` / `medium` / `normal` probabilities (`ml_severity`, `ml_severity_confidence`, `ml_severity_explanation` + `severity_classification` summary).
5. **Action Selection (Action Catalog + Binary PSO):** [action_catalog.py](backend/app/services/action_catalog.py) builds 5 profile-specific read-only candidates (`ACT-*` or `ACT-LOG-*`); [pso_optimizer.py](backend/app/services/pso_optimizer.py) runs Binary PSO (`30` particles × `25` iterations default) and outputs `selected_action`.
6. **BDI Reasoning & DecisionTrace:** [intelligent_agent.py](backend/app/services/intelligent_agent.py) validates upstream evidence, constructs Beliefs, Goals, CandidatePlans, SelectedIntention, 3 advisory steps, 4 guardrails, and an immutable `DecisionTrace`.
7. **Persistence, Workbench & Export:** `AnalysisRepository` saves the run + events atomically. React renders Overview metrics, Flagged Events, Recommendation traces, and lets operators export **RFC-4180 CSV** or **JSON**, delete individual runs, or **Clear Cache** (`DELETE /api/history`).

---

## 7. ML & Optimization Engines (Honest Scope)

* **Isolation Forest (Unsupervised):** Finds statistical outliers by average tree path length. Scores are min-max normalized **within that run only**—they are relative rankings, not calibrated probabilities or proof of root cause.
* **SeverityClassifier (Supervised Random Forest):** `200`-tree classifier trained on `22,500` pooled synthetic events labeled by deterministic heuristic rules `R1`–`R8` (`backend/app/models/severity_classifier.meta.json`). Hold-out accuracy (`1.0000` on `4,500` synthetic test rows) measures rule reproduction on synthetic data, not human-labeled field ground truth.
* **Action Catalog + Binary PSO (Optimization):** Sigmoid velocity update maximizing `0.60·Efficacy − 0.18·min(100, Cost·2) − 0.15·Risk − 0.07·Latency`. Particle bitvectors enforce `< 2` active bits and `<= 50` `estimated_cost_usd` **catalog metadata units** during search before selecting `1` top action. Weights/costs are catalog metadata heuristics, not real dollars. Because each catalog profile has 5 actions, PSO is verified against `exhaustive_best_action`.

---

## 8. The BDI Intelligent Investigation Agent (Core Component)

### Role in Architecture & Source Entry Points

Statistical scores and raw PSO fitness numbers do not explain *why* an investigation step is justified, what evidence supports or weakens it, or what boundaries prevent unsafe actions. The BDI Agent closes this gap inside [analysis_orchestrator.py](backend/app/services/analysis_orchestrator.py#L34-L39):

* **Public entry point:** `build_recommendation(events, summary, optimization, *, dataset_metadata=None)` in [intelligent_agent.py](backend/app/services/intelligent_agent.py) (pure function — zero DB session, network client, OS subprocess, cross-run memory, or LLM call).
* **Submodules under `backend/app/services/agent/`:**
  * [`models.py`](backend/app/services/agent/models.py): Strict frozen Pydantic schemas (`AgentModel` with `extra="forbid", frozen=True`) defining `EvidenceItem`, `Belief`, `InvestigationGoal`, `CandidatePlan`, `SelectedIntention`, `DecisionTrace` (`trace_version="1.0"`), and `AgentState`.
  * [`evidence.py`](backend/app/services/agent/evidence.py): `build_evidence()` normalizes facts from **4 `EvidenceSource` groups** (`dataset_metadata`, `isolation_forest`, `evaluated_event`, `pso_optimization`) and records `missing_evidence` or internal `contradictions`.
  * [`beliefs.py`](backend/app/services/agent/beliefs.py): `build_beliefs()` generates epistemic states tagged `BeliefStatus.SUPPORTED`, `UNCERTAIN`, or `CONTRADICTED`.
  * [`planning.py`](backend/app/services/agent/planning.py): `generate_goals()`, `generate_candidate_plans()`, and `select_intention()`.
  * [`explanation.py`](backend/app/services/agent/explanation.py): `build_recommendation_payload()` produces `agent_recommendation` (`agent_version: "2.0.0-deterministic-state-machine"`).

### Actual Inputs, Outputs & Upstream Interactions

* **Inputs consumed directly by `build_recommendation`:**
  1. `events` (`detection.events`, requiring `event_id`, `service`, `is_anomaly`, `anomaly_score`, `primary_driver`; optional `severity` display band; events also carry parallel `SeverityClassifier` fields `ml_severity` / `ml_severity_confidence` / `ml_severity_explanation` in the run payload).
  2. `summary` (`detection.summary` from Isolation Forest: `total_events`, `anomalous_events_count`, `anomaly_rate_pct`).
  3. `optimization` (`pso_optimization` from Binary PSO + Action Catalog: `candidate_actions`, `selected_action`, and `is_selected` consistency check).
  4. `dataset_metadata` (`dataset_name`, `file_format`, `data_source`).
* **Outputs produced (`agent_recommendation`):**
  * `agent_version`, `summary_headline`, `root_cause_analysis` (explicitly scoped as investigation leads, never confirmed root causes), `why_action_selected`.
  * `evidence_coverage_pct` (completeness `0..100` across the 4 required evidence groups: `event`, `Isolation Forest`, `candidate`, `selected action`; mirrored as `confidence_score_pct` for legacy UI compatibility — explicitly *not* probability or certainty).
  * `risk_assessment`, `affected_services`, 3 human-oriented read-only `execution_steps`, 4 boolean `guardrails_checked` (`Read-only advisory boundary`, `Evidence traceability`, `PSO alignment`, `No root-cause guarantee`), and the full JSON `decision_trace`.

### How Beliefs, Desires (Goals) & Intentions Work in Code

* **Beliefs (`beliefs.py`):**
  * `belief-anomalies-observed` (`SUPPORTED`) or `belief-no-anomalies-observed` (`SUPPORTED`) linking `evidence-isolation-forest-summary` and anomalous `evidence-event-<id>` records.
  * `belief-service-<slug>` (`SUPPORTED`): counts anomalies per affected service.
  * `belief-driver-<slug>` (`SUPPORTED`): counts anomalies by `primary_driver`.
  * `belief-pso-selection-observed` (`SUPPORTED`): records `selected_action` without rescoring.
  * `belief-input-incomplete` (`UNCERTAIN`) and `belief-input-contradicted` (`CONTRADICTED`, e.g., `selected_action` missing from `candidate_actions` or `!= 1` candidate marked `is_selected`).
* **Desires / Goals (`planning.py -> generate_goals`):**
  * Generated only from `SUPPORTED` beliefs: `goal-review-anomalous-telemetry`, per-service `goal-service-<slug>`, and per-driver `goal-driver-<slug>`. Normal datasets produce no anomaly goals.
* **Candidate Plans & Intentions (`planning.py -> generate_candidate_plans`, `select_intention`):**
  * Every PSO candidate maps to a `CandidatePlan` (`plan-<action_id>`, `advisory_only=True`, mapped via `_ACTION_OBJECTIVES` covering all 10 `ACT-*` / `ACT-LOG-*` catalog IDs).
  * `select_intention` **fails closed** to `IntentionStatus.NO_RECOMMENDATION` (`execution_steps = []`) whenever evidence is missing, contradicted, contains 0 anomalies, or lacks a valid matching PSO plan. Otherwise it returns `IntentionStatus.SELECTED` locked strictly to the PSO-chosen plan.

### Binary PSO vs. BDI Reasoning Agent (Key Distinction)

| Dimension | Binary PSO (`pso_optimizer.py` + `action_catalog.py`) | BDI Intelligent Agent (`intelligent_agent.py` + `agent/`) |
|---|---|---|
| **Core Purpose** | Quantitative combinatorial selection over 5 candidate read-only diagnostics | Qualitative epistemic reasoning, consistency validation & explanation |
| **Mechanism** | Discrete particle swarm optimizing `0.60·Eff − 0.18·Cost − 0.15·Risk − 0.07·Lat` | Pure state machine: `Evidence → Beliefs → Goals → Plans → Intention` |
| **Authority** | Chooses `selected_action` (`ACT-*` or `ACT-LOG-*`) | Cannot rescore or override PSO; refuses selection if PSO data is inconsistent |
| **Guarantees** | Enforces search constraints (`<2` bits, `<=50` catalog units) | Enforces 4 guardrails, tracks uncertainty/limitations, emits `DecisionTrace` |

### Practical End-to-End Walkthrough (`docs/demo-sample.csv`)

1. **Input Event:** Row `evt-003` (`api-gateway`) has `latency_ms=8900`, `error_rate=0.95`, `cpu_pct=97`, `memory_mb=980`, `payload_bytes=2048`, `status_code=503`.
2. **Isolation Forest + Z-Scores + SeverityClassifier:** `anomaly_detection.py` flags `evt-003` (`is_anomaly=True`) with primary z-score driver (`latency_ms` / `error_rate`), while `severity_classifier.py` enriches it with `ml_severity="critical"`.
3. **Action Catalog + Binary PSO:** `action_catalog.py` generates 5 telemetry diagnostics; `pso_optimizer.py` evaluates fitness over swarm iterations and outputs `selected_action` (e.g., `ACT-ERROR` or `ACT-LATENCY`).
4. **BDI Cycle (`build_recommendation`):**
   * `evidence.py` creates `evidence-dataset-metadata`, `evidence-isolation-forest-summary`, `evidence-event-evt-003` (plus `evt-006`), `evidence-pso-candidate-*`, and `evidence-pso-selection`.
   * `beliefs.py` emits `belief-anomalies-observed`, `belief-service-api-gateway`, `belief-service-cache-service`, `belief-driver-*`, and `belief-pso-selection-observed`.
   * `planning.py` generates `goal-review-anomalous-telemetry`, `goal-service-api-gateway`, `goal-driver-*`, builds 5 `CandidatePlan`s, and selects `SelectedIntention(status="selected", advisory_only=True)` aligned with `pso["selected_action"]`.
5. **Final Explainable Output (`explanation.py`):** Produces `summary_headline` ("2 statistically unusual event(s) identified; recommended check: ..."), `evidence_coverage_pct: 100.0`, 3 human read-only `execution_steps`, 4 passed `guardrails_checked`, and the complete `decision_trace`.

---

## 9. Backend & Frontend Responsibilities

* **Backend (`backend/`):** Input validation, ML inference, optimization, deterministic BDI planning, Argon2/JWT security, SlowAPI throttling, ACID SQLite persistence. Handlers stay thin; domain logic lives strictly in services.
* **Frontend (`/` + `/app`):** `/` informs and documents cleanly without workspace JS/CSS leakage; `/app` enforces authenticated sessions (silent cookie refresh on startup), filters/sorts large event tables client-side, lazily hydrates large runs, renders the BDI `DecisionTrace` & guardrails inside **Investigate → Recommendation**, and generates RFC-4180 CSV / JSON downloads.

---

## 10. Database Design & Persistence

Defined in [models.py](backend/app/db/models.py) and managed by Alembic revisions `0000`–`0002`:
* `users`: `id`, unique indexed `email`, `password_hash`, `role`, `is_active`, `created_at`.
* `refresh_tokens`: `id`, `user_id` (`ON DELETE CASCADE`), unique `token_hash`, indexed `family_id`, `expires_at`, `revoked_at`, `replaced_by_id`.
* `analysis_runs`: `run_id` (PK), `dataset_name`, `file_format`, `status`, `created_at`, `total_events`, `anomaly_count`, `result_json`, `owner_id` (`ON DELETE CASCADE`).
* `event_records`: `id`, `run_id` (`ON DELETE CASCADE`), `event_id` (unique per `run_id`), `is_anomaly`, `anomaly_score`, `event_json`, indexed `(run_id, is_anomaly)`.

SQLite enables `PRAGMA foreign_keys=ON` and `PRAGMA journal_mode=WAL` on every connection ([database.py](backend/app/db/database.py)). `list_runs` strips inline `events` via `json_remove` and caches paginated summaries per DB path for sub-second Overview loads on large histories (including 100k-row runs).

---

## 11. Authentication & Security Mechanisms

* **Passwords:** Argon2 via `pwdlib` (`PasswordHash.recommended()`).
* **Access Tokens:** Short-lived `HS256` JWT (`10` minutes default, `sub` user ID, active user check). Production startup validates `JWT_SECRET` entropy/length and forbids `CORS_ORIGINS=["*"]`.
* **Refresh Rotation & Reuse Detection:** Refresh tokens travel only in `HttpOnly`, `SameSite=Strict` cookies (`path=/api/auth`). Reusing a revoked token immediately invalidates its entire `family_id`.
* **Ownership & Limits:** Every `/api/history*` query filters by `owner_id`. `SlowAPI` enforces `5/minute` on `/auth/register` & `/auth/login`, `10/minute` on `/auth/refresh` & `/auth/logout`, and `30/minute` on `/analyze`. Uploads > `25 MB` fail with `413`.
* **Security Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `X-Request-ID`.

---

## 12. How to Install & Run

**One-command startup:**
* **Windows:** `Start-TraceMind.bat` or `powershell -ExecutionPolicy Bypass -File scripts\start-tracemind.ps1`
* **Linux / macOS:** `./scripts/start-tracemind.sh`

**Manual commands:**
```powershell
# Backend (port 8000)
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
$env:PYTHONPATH = "backend"
py -m alembic -c backend\alembic.ini upgrade head
py -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Frontend & Landing Page (port 3000)
npm install
npm run dev
```

Open `http://localhost:3000` for the landing page & docs (`#/docs`), or click **Open App / Launch Workbench** (`http://localhost:3000/app`).

---

## 13. Live Demonstration Script

1. **Overview & Docs (`/`):** Show the 7-section overview, click an Architecture SVG layer (`FastAPI ML`, `React 19 UI`, `SQLite WAL`), and jump to `#/docs/agent` to highlight the BDI Agent & Binary PSO separation.
2. **Workbench Login (`/app`):** Click **Launch Workbench** and sign in (or register) with `demo@tracemind.app` / `TraceMind2026!Demo`.
3. **Upload & Analyze:** Open **Analyze**, click **Load Sample Data** (or upload [docs/demo-sample.csv](docs/demo-sample.csv)), and run the pipeline.
4. **Overview & Investigate:** Show the flagged anomalies (`evt-003` on `api-gateway`, `evt-006` on `cache-service`), per-metric z-scores, SeverityClassifier counts, Binary PSO candidate comparison table, and immutable BDI `DecisionTrace` (`Evidence → Beliefs → Goals → Plans → Intention` + 4 guardrails).
5. **History, Export & Clear Cache:** Show run history, export RFC-4180 CSV/JSON, and demonstrate single-run delete or **Clear Cache** (`DELETE /api/history`).

---

## 14. Actual Testing & Build Results

Verified across the complete workspace after final edits:
* **Backend Linter (`py -m ruff check backend`):** `All checks passed!` (`0` errors)
* **Backend Suite (`$env:PYTHONPATH='backend'; py -m pytest backend/tests -q`):** `38 passed` (`6` Starlette `TestClient` per-request `cookies=` deprecation warnings in pre-existing `test_auth_isolation.py`)
* **Frontend TypeScript & ESLint (`npm run lint`):** Exited `0` (`0` errors, `0` warnings)
* **Frontend Unit Tests (`npm test`):** `8 passed, 0 failed` (`analysisEngine.test.ts`)
* **Production Build (`npm run build`):** `✓ built` (`dist/index.html`, `dist/app.html`, `dist/assets/app-*.js`)
* **Playwright Chromium E2E (`npm run test:e2e`):** `6 passed` (`auth-flow`, `generic-logs`, `landing-page` desktop/tablet/mobile including `#docs-agent`, `large-log-upload` 100k-row CSV)

---

## 15. Known Limitations & Future Improvements

* **Single-Run Scope:** `DecisionTrace` notes explicitly that the agent has no cross-run memory and does not establish causality or measured remediation efficacy.
* **SeverityClassifier Training Data:** Trained on synthetic rule-generated telemetry (`22,500` rows); domain-labeled production incident corpora would improve field calibration.
* **Demonstrative PSO Catalog:** Because each input profile has 5 fixed candidate actions, exhaustive evaluation matches PSO on small catalogs; PSO scales cleanly if the catalog expands significantly.
* **Demo Auth Rate Limit & In-Process Summary Cache:** `AUTH_RATE_LIMIT` defaults to `5/minute`; evaluators can raise it to `30/minute` in `backend/.env`. Multi-worker scaling beyond one FastAPI worker would replace the per-process `_SUMMARY_CACHE` with shared caching.

---

## 16. Academic Defense Questions & Accurate Answers

1. **Q: Why build a deterministic BDI agent instead of calling an LLM or using simple `if/else` templates?**
   **A:** An LLM can hallucinate root causes, leak telemetry externally, and produce non-deterministic advice. Conversely, bare `if/else` print strings hide why an action was chosen. The BDI state machine (`agent/`) formalizes intermediate `EvidenceItem`, `Belief` (`supported`/`uncertain`/`contradicted`), `InvestigationGoal`, `CandidatePlan`, and `SelectedIntention` objects inside a `DecisionTrace`—staying 100% deterministic, offline, testable, and auditable.
2. **Q: What is the exact boundary between Binary PSO and the BDI Intelligent Agent?**
   **A:** Binary PSO (`pso_optimizer.py`) solves a numerical optimization problem over 5 fixed read-only actions from `action_catalog.py` using composite fitness. The BDI Agent (`intelligent_agent.py`) runs *after* PSO, validates consistency across upstream evidence, never rescores or overrides `selected_action`, explains why it matches observed beliefs/goals, and fails closed to `no_recommendation` if PSO evidence is missing or contradicted.
3. **Q: How does the BDI Agent interact with Isolation Forest and SeverityClassifier?**
   **A:** `AnalysisOrchestrator` calls `detect_anomalies` first, then `classify_severity` (which enriches events with `ml_severity`, `ml_severity_confidence`, and `ml_severity_explanation`), then `build_candidate_actions` + `optimize_actions`, and finally passes `detection.events`, `detection.summary`, `pso`, and `dataset_metadata` to `build_recommendation`. `agent/evidence.py` explicitly models `DATASET_METADATA`, `ISOLATION_FOREST`, `EVALUATED_EVENT`, and `PSO_OPTIMIZATION` evidence items.
4. **Q: What does `evidence_coverage_pct` (also `confidence_score_pct`) actually measure?**
   **A:** It measures completeness across four upstream evidence groups (`event`, `Isolation Forest`, `candidate`, `selected action`) in `agent/explanation.py` (`100.0` when all four are present), **not** statistical confidence or attack probability.
5. **Q: Does TraceMind take automated remediation actions on servers, and what happens on invalid CSVs?**
   **A:** **Never.** `intelligent_agent.py` is a pure function with zero shell/network/mutation paths, and `POST /api/actions/simulate` is omitted. Malformed or partial telemetry CSVs return `HTTP 422` with exact field/row details rather than silent coercion; raw logs (Spark, Apache, ISO-8601) route explicitly to `generic_log`.
