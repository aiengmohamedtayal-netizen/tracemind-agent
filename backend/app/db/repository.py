from __future__ import annotations

import json
import threading
from collections import OrderedDict
from datetime import datetime

from sqlalchemy import delete, func, insert, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.db.models import AnalysisRunModel, EventRecordModel

_SUMMARY_CACHE_MAX = 256
_SUMMARY_CACHE_LOCK = threading.Lock()
_SUMMARY_CACHE: OrderedDict[tuple[str, str], dict] = OrderedDict()


def _db_cache_scope(session: Session) -> str:
    bind = session.get_bind()
    return str(bind.url) if bind is not None else ""


def _build_run_summary(payload: dict) -> dict:
    summary = {key: value for key, value in payload.items() if key != "events"}
    agent = summary.get("agent_recommendation")
    if isinstance(agent, dict) and "decision_trace" in agent:
        summary["agent_recommendation"] = {
            key: value for key, value in agent.items() if key != "decision_trace"
        }
    summary["events"] = []
    return summary


class AnalysisRepository:
    """Persistence boundary for analysis reports and their event-level records."""

    def save_completed_run(self, session: Session, result: dict, *, owner_id: int) -> None:
        run = AnalysisRunModel(
            run_id=result["run_id"],
            dataset_name=result["dataset_name"],
            file_format=result["file_format"],
            status=result["status"],
            created_at=datetime.fromisoformat(result["created_at"].replace("Z", "+00:00")),
            total_events=result["isolation_forest"]["total_events"],
            anomaly_count=result["isolation_forest"]["anomalous_events_count"],
            result_json=result,
            owner_id=owner_id,
        )
        session.add(run)
        session.flush()
        event_rows = [
            {
                "run_id": run.run_id,
                "event_id": event["event_id"],
                "is_anomaly": event["is_anomaly"],
                "anomaly_score": event["anomaly_score"],
                "event_json": event,
            }
            for event in result["events"]
        ]
        if event_rows:
            session.execute(insert(EventRecordModel), event_rows)

    def list_runs(
        self,
        session: Session,
        owner_id: int,
        limit: int = 20,
        offset: int = 0,
        *,
        include_events: bool = False,
    ) -> list[dict]:
        if include_events:
            runs = session.scalars(
                select(AnalysisRunModel)
                .where(AnalysisRunModel.owner_id == owner_id)
                .order_by(AnalysisRunModel.created_at.desc())
                .limit(limit)
                .offset(offset)
            ).all()
            return [run.result_json for run in runs]

        ordered_ids = list(
            session.scalars(
                select(AnalysisRunModel.run_id)
                .where(AnalysisRunModel.owner_id == owner_id)
                .order_by(AnalysisRunModel.created_at.desc())
                .limit(limit)
                .offset(offset)
            ).all()
        )
        if not ordered_ids:
            return []

        scope = _db_cache_scope(session)
        by_id: dict[str, dict] = {}
        missing_ids: list[str] = []
        with _SUMMARY_CACHE_LOCK:
            for run_id in ordered_ids:
                cached = _SUMMARY_CACHE.get((scope, run_id))
                if cached is not None:
                    _SUMMARY_CACHE.move_to_end((scope, run_id))
                    by_id[run_id] = cached
                else:
                    missing_ids.append(run_id)

        if missing_ids:
            bind = session.get_bind()
            if bind is not None and bind.dialect.name == "sqlite":
                rows = session.execute(
                    select(
                        AnalysisRunModel.run_id,
                        func.json_remove(
                            AnalysisRunModel.result_json,
                            "$.events",
                            "$.agent_recommendation.decision_trace",
                        ),
                    ).where(
                        AnalysisRunModel.owner_id == owner_id,
                        AnalysisRunModel.run_id.in_(missing_ids),
                    )
                ).all()
                fetched = {
                    run_id: _build_run_summary(json.loads(raw) if isinstance(raw, str) else dict(raw))
                    for run_id, raw in rows
                }
            else:
                runs = session.scalars(
                    select(AnalysisRunModel).where(
                        AnalysisRunModel.owner_id == owner_id,
                        AnalysisRunModel.run_id.in_(missing_ids),
                    )
                ).all()
                fetched = {run.run_id: _build_run_summary(run.result_json) for run in runs}

            with _SUMMARY_CACHE_LOCK:
                for run_id, summary in fetched.items():
                    key = (scope, run_id)
                    _SUMMARY_CACHE[key] = summary
                    _SUMMARY_CACHE.move_to_end(key)
                    while len(_SUMMARY_CACHE) > _SUMMARY_CACHE_MAX:
                        _SUMMARY_CACHE.popitem(last=False)
            by_id.update(fetched)

        return [by_id[run_id] for run_id in ordered_ids if run_id in by_id]

    def get_run(self, session: Session, run_id: str, owner_id: int) -> dict:
        run = session.scalar(select(AnalysisRunModel).where(AnalysisRunModel.run_id == run_id, AnalysisRunModel.owner_id == owner_id))
        if run is None:
            raise NotFoundError(f"Analysis run '{run_id}' was not found.")
        return run.result_json

    def get_events(self, session: Session, run_id: str, owner_id: int) -> list[dict]:
        self.get_run(session, run_id, owner_id)
        events = session.scalars(
            select(EventRecordModel).where(EventRecordModel.run_id == run_id).order_by(EventRecordModel.id)
        ).all()
        return [event.event_json for event in events]

    def delete_run(self, session: Session, run_id: str, owner_id: int) -> None:
        run = session.scalar(select(AnalysisRunModel).where(AnalysisRunModel.run_id == run_id, AnalysisRunModel.owner_id == owner_id))
        if run is None:
            raise NotFoundError(f"Analysis run '{run_id}' was not found.")
        scope = _db_cache_scope(session)
        with _SUMMARY_CACHE_LOCK:
            _SUMMARY_CACHE.pop((scope, run_id), None)
        session.delete(run)

    def delete_all_runs(self, session: Session, owner_id: int) -> int:
        run_ids = list(
            session.scalars(
                select(AnalysisRunModel.run_id).where(AnalysisRunModel.owner_id == owner_id)
            ).all()
        )
        if not run_ids:
            return 0
        scope = _db_cache_scope(session)
        with _SUMMARY_CACHE_LOCK:
            for run_id in run_ids:
                _SUMMARY_CACHE.pop((scope, run_id), None)
        session.execute(
            delete(EventRecordModel).where(
                EventRecordModel.run_id.in_(
                    select(AnalysisRunModel.run_id).where(AnalysisRunModel.owner_id == owner_id)
                )
            )
        )
        session.execute(
            delete(AnalysisRunModel).where(AnalysisRunModel.owner_id == owner_id)
        )
        return len(run_ids)
