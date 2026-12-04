# TraceMind Data Flow

## 1. Input submission

The Analyze UI accepts a local `.csv`, `.json`, `.jsonl`/`.ndjson`, or plain-text log file (`.log`, `.txt`, `.out`, `.syslog`, `.trace`) up to 25 MB, or pasted text. `submitEventLogAnalysis` performs client-side structural validation and sends one of two supported forms to `POST /api/analyze`:

- `multipart/form-data` for a selected file, with `file`, `dataset_name`, `format`, and each analysis configuration field.
- `application/json` for pasted content, with `dataset_name`, `format`, `content`, and a nested `config` object.

The client timeout for analysis submission is **180 seconds (`180000` ms)** to support large uploads (up to 100,000+ rows). History run hydration uses 30 seconds; other API requests default to 10 seconds; health checks use 3.5 seconds.

## 2. Server validation and normalization

`_read_analysis_request` validates the `Content-Length` header, checks `Content-Type`, enforces `MAX_UPLOAD_SIZE_MB` (default 25 MB), and validates hyperparameters using `AnalysisConfig`. The ingestion service then:

1. Detects structured telemetry vs generic-log profiles across CSV, JSON, JSONL, and plain text (Spark, ISO-8601, Apache).
2. Requires at least two records.
3. For structured telemetry, requires `event_id`, `timestamp`, `service`, `latency_ms`, `error_rate`, `cpu_pct`, `memory_mb`, `payload_bytes`, and integer `status_code` (`100..599`), rejects duplicate event IDs, normalizes timestamps to UTC ISO-8601 `Z`, and validates numeric ranges (`error_rate` `0..1`, `cpu_pct` `0..100`, non-negative metrics). Partial telemetry CSVs lacking required columns fail clearly with HTTP 422.
4. For generic logs, extracts timestamps, severity ranks, components, and 13+ text/template/frequency features using shared regex definitions (`backend/app/services/log_signals.py`) without fabricating telemetry metrics.

The backend is always the authoritative trust boundary; client preflight validation mirrors server strictness for early feedback.

## 3. 6-stage analysis pipeline

```text
1. validated events (ingestion.py + log_signals.py)
   → 2. Isolation Forest anomaly detection + z-score feature attribution (anomaly_detection.py)
   → 3. Random Forest severity classification (severity_classifier.py + severity_labeling.py)
   → 4. data-derived read-only candidate actions + Binary PSO selection (action_catalog.py + pso_optimizer.py)
   → 5. deterministic BDI-inspired investigation agent (agent/* -> DecisionTrace + guardrails)
   → 6. atomic SQLite transaction (AnalysisRepository.save_completed_run)
   → HTTP 200 JSON AnalysisRun response
```

The orchestrator runs inside FastAPI's worker threadpool (`run_in_threadpool`), stamps `run_id` and UTC `created_at` after computation finishes, normalizes numpy/NaN values via `_json_safe`, and writes `AnalysisRunModel` + `EventRecordModel` rows atomically.

## 4. Result consumption, projected history, and exports

- On sign-in, the client restores its session via `POST /api/auth/refresh` + `GET /api/auth/me`, checks `GET /api/health`, and fetches lightweight run summaries via `GET /api/history` (`include_events=false` by default).
- When opening or exporting a historical run whose `events` array has not been loaded yet, the client hydrates the full report on demand via `GET /api/history/{run_id}` and caches it in React state.
- CSV exports (`exportEventsToCsv`) use RFC-4180 escaping and include telemetry metrics, Isolation Forest scores, Random Forest `ml_severity` + confidence, `primary_driver`, and `message`.
- History deletion requires explicit in-UI confirmation and awaits `DELETE /api/history/{run_id}` before removing the item from state.
