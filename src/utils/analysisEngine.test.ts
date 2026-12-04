import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportEventsToCsv,
  filterAndSortEvents,
  parseEventLogContent,
  validateAnalysisRunResponse,
} from './analysisEngine';
import { EvaluatedEventRecord } from '../types/tracemind';

const VALID_CSV = `event_id,timestamp,service,event_type,source_ip,latency_ms,error_rate,cpu_pct,memory_mb,payload_bytes,status_code
EVT-1001,2026-11-01T08:00:00Z,auth-service,TOKEN_VERIFY,10.0.1.12,42,0.002,34,920,1024,200
EVT-1002,2026-11-01T08:00:15Z,payment-gateway,CHARGE_AUTH,10.0.2.51,1480,0.420,94,3400,16384,503`;

test('parseEventLogContent validates and parses CSV event logs accurately', () => {
  const { records, detectedFormat } = parseEventLogContent(VALID_CSV);
  assert.equal(detectedFormat, 'CSV');
  assert.equal(records.length, 2);
  assert.equal(records[1].event_id, 'EVT-1002');
  assert.equal(records[1].latency_ms, 1480);
  assert.equal(records[1].status_code, 503);
});

test('parseEventLogContent validates and parses JSON event logs accurately', () => {
  const jsonPayload = JSON.stringify([
    {
      event_id: 'EVT-2001',
      service: 'search-index',
      latency_ms: 35,
      error_rate: 0.001,
      cpu_pct: 28,
    },
    {
      event_id: 'EVT-2002',
      service: 'search-index',
      latency_ms: 1950,
      error_rate: 0.65,
      cpu_pct: 97,
    },
  ]);
  const { records, detectedFormat } = parseEventLogContent(jsonPayload);
  assert.equal(detectedFormat, 'JSON');
  assert.equal(records.length, 2);
  assert.equal(records[1].event_id, 'EVT-2002');
  assert.equal(records[1].latency_ms, 1950);
});

test('parseEventLogContent handles generic text logs and rejects malformed structured input', () => {
  assert.throws(() => parseEventLogContent('   '), /cannot be empty/i);
  const generic = parseEventLogContent('invalid_col_1,invalid_col_2\n1,2');
  assert.equal(generic.detectedFormat, 'LOG');
  assert.equal(generic.records.length, 2);
  assert.equal(generic.records[0].cpu_pct, null);
  assert.throws(() => parseEventLogContent('{bad json'), /Invalid JSON syntax/i);
});

test('parseEventLogContent previews plain Spark text without default telemetry values', () => {
  const logs = parseEventLogContent('17/06/09 20:10:40 INFO spark.Context: Job started\n17/06/09 20:10:41 ERROR spark.Executor: Task failed', 'LOG');
  assert.equal(logs.detectedFormat, 'LOG');
  assert.equal(logs.records[0].service, 'spark.Context');
  assert.equal(logs.records[1].event_type, 'ERROR');
  assert.equal(logs.records[1].latency_ms, null);
});

test('validateAnalysisRunResponse rejects incomplete payloads and normalizes partial arrays', () => {
  assert.throws(() => validateAnalysisRunResponse(null), /expected an AnalysisRun/i);
  assert.throws(() => validateAnalysisRunResponse({ run_id: '' }), /missing required "run_id"/i);

  const normalized = validateAnalysisRunResponse({
    run_id: 'RUN-01',
    created_at: '2026-11-01T10:00:00Z',
    dataset_name: 'backend-test.csv',
    file_format: 'CSV',
    status: 'completed',
    duration_ms: 120,
    isolation_forest: {
      algorithm: 'IsolationForest',
      n_estimators: 100,
      contamination: 0.1,
      sample_size: 256,
      threshold_score: 0.65,
      total_events: 2,
      anomalous_events_count: 1,
      normal_events_count: 1,
      anomaly_rate_pct: 50,
      mean_anomaly_score: 0.55,
      max_anomaly_score: 0.85,
    },
    pso_optimization: {
      algorithm: 'ParticleSwarmOptimization',
      swarm_size: 30,
      max_iterations: 25,
      inertia_weight: 0.72,
      cognitive_coeff: 1.49,
      social_coeff: 1.49,
      converged_at_iteration: 14,
      best_fitness_score: 88.4,
      baseline_cost_usd: 200,
      optimized_cost_usd: 90,
      estimated_savings_pct: 55,
      selected_action: {
        action_id: 'ACT-1',
        action_code: 'SCALE',
        title: 'Scale',
        target_subsystem: 'api',
        description: 'Scale out',
        estimated_cost_usd: 90,
        mitigation_efficacy_pct: 92,
        sla_risk_score: 10,
        execution_latency_sec: 12,
        composite_fitness: 88.4,
        is_selected: true,
      },
      optimal_weights: {
        mitigation_weight: 0.5,
        cost_weight: 0.2,
        sla_safety_weight: 0.2,
        speed_weight: 0.1,
      },
    },
    agent_recommendation: {
      agent_version: '1.0',
      summary_headline: 'Scale API',
      root_cause_analysis: 'Spike',
      why_action_selected: 'Optimal fitness',
      confidence_score_pct: 91,
      risk_assessment: 'Low',
    },
  });

  assert.equal(normalized.data_source, 'live_api');
  assert.deepEqual(normalized.events, []);
  assert.deepEqual(normalized.isolation_forest.score_distribution, []);
  assert.deepEqual(normalized.pso_optimization.candidate_actions, []);
});

test('filterAndSortEvents filters and sorts backend event records without mutating scores', () => {
  const backendEvents: EvaluatedEventRecord[] = [
    {
      event_id: 'EVT-1',
      timestamp: '2026-11-01T08:00:00Z',
      service: 'auth',
      event_type: 'LOGIN',
      source_ip: '10.0.0.1',
      latency_ms: 40,
      error_rate: 0.01,
      cpu_pct: 30,
      memory_mb: 512,
      payload_bytes: 256,
      status_code: 200,
      anomaly_score: 0.31,
      isolation_depth: 9.8,
      is_anomaly: false,
      severity: 'normal',
      primary_driver: 'latency_ms',
      feature_contributions: [],
    },
    {
      event_id: 'EVT-2',
      timestamp: '2026-11-01T08:01:00Z',
      service: 'payments',
      event_type: 'CHARGE',
      source_ip: '10.0.0.9',
      latency_ms: 1650,
      error_rate: 0.45,
      cpu_pct: 95,
      memory_mb: 2048,
      payload_bytes: 8192,
      status_code: 503,
      anomaly_score: 0.89,
      isolation_depth: 3.4,
      is_anomaly: true,
      severity: 'critical',
      primary_driver: 'latency_ms',
      feature_contributions: [],
    },
  ];

  const onlyAnomalies = filterAndSortEvents(backendEvents, {
    searchQuery: '',
    onlyAnomalies: true,
    severityFilter: 'all',
    serviceFilter: 'all',
    sortBy: 'anomaly_score',
    sortDirection: 'desc',
  });

  assert.equal(onlyAnomalies.length, 1);
  assert.equal(onlyAnomalies[0].event_id, 'EVT-2');

  const csv = exportEventsToCsv(onlyAnomalies);
  assert.ok(csv.includes('EVT-2'));
});

test('parseEventLogContent rejects invalid numeric values in strict telemetry CSV', () => {
  const badStatus = `event_id,timestamp,service,latency_ms,error_rate,cpu_pct,memory_mb,payload_bytes,status_code
EVT-1,2026-11-01T08:00:00Z,auth,20,0.01,10,256,128,200.5
EVT-2,2026-11-01T08:01:00Z,auth,22,0.01,12,256,128,200`;
  assert.throws(() => parseEventLogContent(badStatus, 'CSV'), /status_code.*whole number/i);

  const badCpu = `event_id,timestamp,service,latency_ms,error_rate,cpu_pct,memory_mb,payload_bytes,status_code
EVT-1,2026-11-01T08:00:00Z,auth,20,0.01,150,256,128,200
EVT-2,2026-11-01T08:01:00Z,auth,22,0.01,12,256,128,200`;
  assert.throws(() => parseEventLogContent(badCpu, 'CSV'), /cpu_pct.*between 0 and 100/i);
});

test('filterAndSortEvents sinks null numeric metrics and exportEventsToCsv applies RFC-4180 escaping', () => {
  const mixedEvents: EvaluatedEventRecord[] = [
    {
      event_id: 'EVT-NULL',
      timestamp: '2026-11-01T08:00:00Z',
      service: 'spark.Executor',
      event_type: 'ERROR',
      source_ip: '',
      latency_ms: null,
      error_rate: null,
      cpu_pct: null,
      memory_mb: null,
      payload_bytes: null,
      status_code: null,
      anomaly_score: 0.92,
      isolation_depth: 2.1,
      is_anomaly: true,
      severity: 'critical',
      ml_severity: 'critical',
      ml_severity_confidence: 0.99,
      primary_driver: 'error_term',
      message: 'Failed on "stage 1", retrying\nnext line',
      feature_contributions: [],
    },
    {
      event_id: 'EVT-ZERO',
      timestamp: '2026-11-01T08:01:00Z',
      service: 'api',
      event_type: 'OK',
      source_ip: '10.0.0.1',
      latency_ms: 0,
      error_rate: 0,
      cpu_pct: 5,
      memory_mb: 128,
      payload_bytes: 64,
      status_code: 200,
      anomaly_score: 0.12,
      isolation_depth: 10.5,
      is_anomaly: false,
      severity: 'normal',
      ml_severity: 'normal',
      ml_severity_confidence: 0.98,
      primary_driver: 'latency_ms',
      message: 'ok',
      feature_contributions: [],
    },
  ];

  const asc = filterAndSortEvents(mixedEvents, {
    searchQuery: '',
    onlyAnomalies: false,
    severityFilter: 'all',
    serviceFilter: 'all',
    sortBy: 'latency_ms',
    sortDirection: 'asc',
  });
  assert.equal(asc[0].event_id, 'EVT-ZERO');
  assert.equal(asc[1].event_id, 'EVT-NULL');

  const csv = exportEventsToCsv(mixedEvents);
  assert.ok(csv.startsWith('event_id,timestamp,service,event_type,source_ip,latency_ms,error_rate,cpu_pct,memory_mb,payload_bytes,status_code,anomaly_score,isolation_depth,is_anomaly,severity,ml_severity,ml_severity_confidence,primary_driver,message'));
  assert.ok(csv.includes('"Failed on ""stage 1"", retrying\nnext line"'));
});
