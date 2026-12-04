"""Shared log severity tokens and text-signal regexes used by ingestion and classification."""

from __future__ import annotations

import re

LEVEL_RE = re.compile(r"\b(CRITICAL|FATAL|ERROR|ERR|WARN|WARNING|INFO|DEBUG|TRACE)\b", re.I)
ERROR_RE = re.compile(r"\b(error|failed|failure|fatal|critical)\b", re.I)
WARNING_RE = re.compile(r"\b(warn|warning|retry|degraded)\b", re.I)
EXCEPTION_RE = re.compile(r"\b(exception|traceback|stacktrace|caused by)\b", re.I)

SEVERITY_RANK: dict[str, int] = {
    "TRACE": 0,
    "DEBUG": 1,
    "INFO": 2,
    "WARN": 3,
    "WARNING": 3,
    "ERROR": 4,
    "ERR": 4,
    "FATAL": 5,
    "CRITICAL": 5,
}
