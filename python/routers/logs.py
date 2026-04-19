"""Logs listing."""

from __future__ import annotations

from fastapi import APIRouter

from services.log import list_logs

router = APIRouter()


@router.get("")
def get_logs(project_id: str) -> dict:
    return {"logs": list_logs(project_id)}
