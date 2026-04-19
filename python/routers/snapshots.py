"""Snapshot operations: diff, rollback."""

from __future__ import annotations

from fastapi import APIRouter

from services.snapshot import diff_snapshots

router = APIRouter()


@router.get("/diff")
def diff(a: str, b: str) -> dict:
    return diff_snapshots(a, b)
