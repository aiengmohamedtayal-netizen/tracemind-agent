from app.services.anomaly_detection import detect_anomalies


def test_detection_returns_event_aligned_scores(valid_events):
    result = detect_anomalies(valid_events, contamination=0.2, n_estimators=100, random_seed=42)
    assert len(result.events) == len(valid_events)
    assert result.summary["total_events"] == len(valid_events)
    assert all(0 <= event["anomaly_score"] <= 1 for event in result.events)


def test_detection_is_reproducible(valid_events):
    first = detect_anomalies(valid_events, contamination=0.2, n_estimators=50, random_seed=42)
    second = detect_anomalies(valid_events, contamination=0.2, n_estimators=50, random_seed=42)
    assert [event["anomaly_score"] for event in first.events] == [event["anomaly_score"] for event in second.events]


def test_score_distribution_bins_partition_events_without_overlap(valid_events):
    result = detect_anomalies(valid_events, contamination=0.2, n_estimators=50, random_seed=42)
    dist = result.summary["score_distribution"]
    assert len(dist) == 5
    assert sum(b["normal_count"] for b in dist) == result.summary["normal_events_count"]
    assert sum(b["anomaly_count"] for b in dist) == result.summary["anomalous_events_count"]
    assert sum(b["normal_count"] + b["anomaly_count"] for b in dist) == result.summary["total_events"]
