"""Snapshot persistence, creation, diff."""

from __future__ import annotations

from typing import Any, Optional

import pandas as pd

from .dataframe import get_client, read_parquet, save_parquet


def get_snapshot(snapshot_id: str) -> dict:
    client = get_client()
    res = (
        client.table("snapshots")
        .select("*")
        .eq("id", snapshot_id)
        .single()
        .execute()
    )
    return res.data


def load_snapshot_df(snapshot_id: str) -> tuple[pd.DataFrame, dict]:
    snap = get_snapshot(snapshot_id)
    df = read_parquet(snap["storage_path"])
    return df, snap


def next_snapshot_version(project_id: str) -> int:
    client = get_client()
    res = (
        client.table("snapshots")
        .select("id", count="exact")
        .eq("project_id", project_id)
        .execute()
    )
    return (res.count or 0) + 1


def auto_name(project_id: str, operation: str) -> str:
    v = next_snapshot_version(project_id)
    slug = operation.replace(" ", "_").lower()
    return f"v{v}_{slug}"


def create_snapshot(
    *,
    project_id: str,
    df: pd.DataFrame,
    operation: str,
    parent_snapshot_id: Optional[str],
    label: Optional[str] = None,
    split_type: Optional[str] = None,
    name: Optional[str] = None,
) -> dict:
    client = get_client()
    storage_path = save_parquet(df, project_id)
    if name is None:
        name = auto_name(project_id, operation)
    payload = {
        "project_id": project_id,
        "name": name,
        "label": label,
        "operation": operation,
        "storage_path": storage_path,
        "parent_snapshot_id": parent_snapshot_id,
        "split_type": split_type,
        "row_count": int(df.shape[0]),
        "col_count": int(df.shape[1]),
    }
    res = client.table("snapshots").insert(payload).execute()
    snap = res.data[0]
    client.table("projects").update(
        {"active_snapshot_id": snap["id"], "updated_at": "now()"}
    ).eq("id", project_id).execute()
    return snap


def label_snapshot(snapshot_id: str, label: str) -> None:
    client = get_client()
    client.table("snapshots").update({"label": label}).eq("id", snapshot_id).execute()


def diff_snapshots(a_id: str, b_id: str) -> dict[str, Any]:
    a_df, _ = load_snapshot_df(a_id)
    b_df, _ = load_snapshot_df(b_id)

    a_cols = set(a_df.columns)
    b_cols = set(b_df.columns)
    cols_added = sorted(b_cols - a_cols)
    cols_dropped = sorted(a_cols - b_cols)

    rows_added = max(0, len(b_df) - len(a_df))
    rows_dropped = max(0, len(a_df) - len(b_df))

    shared = sorted(a_cols & b_cols)
    n = min(len(a_df), len(b_df))
    cells_modified = 0
    sample: list[dict] = []
    if n > 0 and shared:
        a_slice = a_df[shared].iloc[:n].reset_index(drop=True)
        b_slice = b_df[shared].iloc[:n].reset_index(drop=True)
        diff_mask = a_slice.astype(str).ne(b_slice.astype(str))
        cells_modified = int(diff_mask.values.sum())
        for row_i in range(min(n, 50)):
            for col in shared:
                if bool(diff_mask.at[row_i, col]):
                    sample.append(
                        {
                            "row": int(row_i),
                            "column": col,
                            "before": _jsonable(a_slice.at[row_i, col]),
                            "after": _jsonable(b_slice.at[row_i, col]),
                        }
                    )
                    if len(sample) >= 100:
                        break
            if len(sample) >= 100:
                break

    return {
        "rows_added": int(rows_added),
        "rows_dropped": int(rows_dropped),
        "cols_added": cols_added,
        "cols_dropped": cols_dropped,
        "cells_modified": cells_modified,
        "sample_changed": sample,
    }


def _jsonable(v: Any) -> Any:
    import math
    try:
        if v is None:
            return None
        if isinstance(v, float) and math.isnan(v):
            return None
        if hasattr(v, "item"):
            return v.item()
        return v
    except Exception:
        return str(v)
