"""Log helper."""

from __future__ import annotations

from typing import Any, Optional

from .dataframe import get_client


def log_operation(
    *,
    project_id: str,
    section: int,
    operation: str,
    parameters: dict[str, Any],
    columns_affected: list[str],
    snapshot_before_id: Optional[str],
    snapshot_after_id: Optional[str],
) -> None:
    client = get_client()
    client.table("logs").insert(
        {
            "project_id": project_id,
            "section": section,
            "operation": operation,
            "parameters": parameters,
            "columns_affected": columns_affected,
            "snapshot_before_id": snapshot_before_id,
            "snapshot_after_id": snapshot_after_id,
        }
    ).execute()


def list_logs(project_id: str) -> list[dict[str, Any]]:
    client = get_client()
    res = (
        client.table("logs")
        .select("*")
        .eq("project_id", project_id)
        .order("created_at", desc=True)
        .execute()
    )
    return res.data or []
