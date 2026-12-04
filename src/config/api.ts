import { BackendEndpointSpec } from '../types/tracemind';

const rawEnvBaseUrl = import.meta.env?.VITE_API_BASE_URL;

export const API_CONFIG = {
  /**
   * Configured via VITE_API_BASE_URL (e.g. "http://localhost:8000/api" or "/api").
   * Falls back to "/api" relative proxy path when VITE_API_BASE_URL is not explicitly set.
   */
  baseUrl:
    typeof rawEnvBaseUrl === 'string' && rawEnvBaseUrl.trim().length > 0
      ? rawEnvBaseUrl.trim().replace(/\/$/, '')
      : '/api',
  hasExplicitEnvConfig:
    typeof rawEnvBaseUrl === 'string' && rawEnvBaseUrl.trim().length > 0,
  defaultTimeoutMs: 10000,
  healthTimeoutMs: 3500,
  endpoints: {
    health: '/health',
    analyze: '/analyze',
    history: '/history',
    historyDetail: (runId: string) => `/history/${encodeURIComponent(runId)}`,
    runEvents: (runId: string) => `/history/${encodeURIComponent(runId)}/events`,
  },
} as const;

export const DOCUMENTED_BACKEND_ENDPOINTS: BackendEndpointSpec[] = [
  {
    method: 'POST',
    path: `${API_CONFIG.baseUrl}/auth/register`,
    integrationStatus: 'integrated',
    description:
      'Creates a new user account with Argon2 password hashing and issues a short-lived JWT access token plus an HttpOnly refresh cookie.',
    requestSchema: '{ "email": string, "password": string }',
    responseSchema: '{ "user": { "id", "email", "role" }, "access_token": string, "token_type": "bearer", "expires_in": number }',
  },
  {
    method: 'POST',
    path: `${API_CONFIG.baseUrl}/auth/login`,
    integrationStatus: 'integrated',
    description: 'Authenticates an existing account and rotates a fresh session token pair.',
    requestSchema: '{ "email": string, "password": string }',
    responseSchema: '{ "user": { "id", "email", "role" }, "access_token": string, "token_type": "bearer", "expires_in": number }',
  },
  {
    method: 'POST',
    path: `${API_CONFIG.baseUrl}/auth/refresh`,
    integrationStatus: 'integrated',
    description:
      'Rotates the HttpOnly tracemind_refresh cookie with reuse detection across token families and returns a fresh JWT access token.',
    responseSchema: '{ "user": { "id", "email", "role" }, "access_token": string, "token_type": "bearer", "expires_in": number }',
  },
  {
    method: 'POST',
    path: `${API_CONFIG.baseUrl}/auth/logout`,
    integrationStatus: 'integrated',
    description: 'Revokes the active refresh token and clears the HttpOnly refresh cookie.',
    responseSchema: '204 No Content',
  },
  {
    method: 'GET',
    path: `${API_CONFIG.baseUrl}/auth/me`,
    integrationStatus: 'integrated',
    description: 'Returns the currently authenticated user profile.',
    responseSchema: '{ "id": number, "email": string, "role": string }',
  },
  {
    method: 'GET',
    path: `${API_CONFIG.baseUrl}/health`,
    integrationStatus: 'integrated',
    description:
      'Verifies FastAPI service status, SQLite database readiness, and loaded ML pipeline components.',
    responseSchema:
      '{ "status": "ok", "database": "sqlite_connected", "models": ["IsolationForest", "PSO", "IntelligentAgent", "SeverityClassifier"] }',
  },
  {
    method: 'POST',
    path: `${API_CONFIG.baseUrl}/analyze`,
    integrationStatus: 'integrated',
    description:
      'Uploads a CSV, JSON, JSONL, or plain-text log file (up to 25 MB) and runs Isolation Forest, Random Forest SeverityClassifier, Binary PSO, and the deterministic Intelligent Agent.',
    requestSchema:
      'multipart/form-data (file, dataset_name, format, config fields) OR application/json { "dataset_name": string, "format": "CSV"|"JSON"|"JSONL"|"LOG"|"TEXT", "content": string, "config": AnalysisConfig }',
    responseSchema:
      'AnalysisRun (run_id, isolation_forest, severity_classification, pso_optimization, agent_recommendation, events[])',
  },
  {
    method: 'GET',
    path: `${API_CONFIG.baseUrl}/history`,
    integrationStatus: 'integrated',
    description:
      'Fetches persisted analysis run summaries owned by the signed-in user (pass include_events=true to inline events).',
    responseSchema: '{ "runs": AnalysisRun[], "limit": number, "offset": number }',
  },
  {
    method: 'GET',
    path: `${API_CONFIG.baseUrl}/history/:run_id`,
    integrationStatus: 'integrated',
    description:
      'Retrieves the full event-level Isolation Forest, SeverityClassifier, PSO, and Intelligent Agent report for a specific historical run.',
    responseSchema: 'AnalysisRun',
  },
  {
    method: 'GET',
    path: `${API_CONFIG.baseUrl}/history/:run_id/events`,
    integrationStatus: 'integrated',
    description: 'Retrieves only the evaluated event records persisted for a specific analysis run.',
    responseSchema: '{ "events": EvaluatedEventRecord[] }',
  },
  {
    method: 'DELETE',
    path: `${API_CONFIG.baseUrl}/history/:run_id`,
    integrationStatus: 'integrated',
    description:
      'Deletes a persisted analysis run and its associated event records owned by the signed-in user.',
    responseSchema: '204 No Content',
    notes: 'Deletion is committed atomically in SQLite before returning 204.',
  },
];
