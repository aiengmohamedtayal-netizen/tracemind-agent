import { API_CONFIG } from '../../config/api';
import { AnalysisRun, EvaluatedEventRecord } from '../../types/tracemind';
import { validateAnalysisRunResponse } from '../../utils/analysisEngine';
import { apiRequest } from './client';

/**
 * Fetches persisted analysis run summaries from GET /history.
 * Returns only real backend records; never returns mock or localStorage data.
 */
export async function fetchAnalysisHistory(
  signal?: AbortSignal
): Promise<AnalysisRun[]> {
  const payload = await apiRequest<unknown>(API_CONFIG.endpoints.history, {
    method: 'GET',
    timeoutMs: 30000,
    signal,
  });

  const rawList: unknown[] = Array.isArray(payload)
    ? payload
    : payload &&
      typeof payload === 'object' &&
      Array.isArray((payload as Record<string, unknown>).runs)
    ? ((payload as Record<string, unknown>).runs as unknown[])
    : [];

  return rawList.map((item) => validateAnalysisRunResponse(item));
}

/**
 * Fetches a single complete analysis run (including all evaluated events) from GET /history/:run_id.
 */
export async function fetchAnalysisRunById(
  runId: string,
  signal?: AbortSignal
): Promise<AnalysisRun> {
  const payload = await apiRequest<unknown>(API_CONFIG.endpoints.historyDetail(runId), {
    method: 'GET',
    timeoutMs: 30000,
    signal,
  });
  return validateAnalysisRunResponse(payload);
}

/**
 * Fetches only the evaluated events for a specific run from GET /history/:run_id/events.
 */
export async function fetchAnalysisRunEvents(
  runId: string,
  signal?: AbortSignal
): Promise<EvaluatedEventRecord[]> {
  const payload = await apiRequest<{ events?: EvaluatedEventRecord[] }>(
    API_CONFIG.endpoints.runEvents(runId),
    {
      method: 'GET',
      timeoutMs: 30000,
      signal,
    }
  );
  return Array.isArray(payload?.events) ? payload.events : [];
}

/**
 * Sends a DELETE request to /history/:run_id to remove a persisted run on the backend.
 */
export async function deleteAnalysisRunById(
  runId: string,
  signal?: AbortSignal
): Promise<void> {
  await apiRequest<unknown>(API_CONFIG.endpoints.historyDetail(runId), {
    method: 'DELETE',
    signal,
  });
}

/**
 * Sends a DELETE request to /history to remove all persisted runs owned by the signed-in user.
 */
export async function clearAnalysisHistory(signal?: AbortSignal): Promise<void> {
  await apiRequest<unknown>(API_CONFIG.endpoints.history, {
    method: 'DELETE',
    timeoutMs: 30000,
    signal,
  });
}
