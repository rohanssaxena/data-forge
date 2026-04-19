"""Data preview endpoint for AG Grid."""

from __future__ import annotations

import math
from typing import Any

from fastapi import APIRouter
import pandas as pd

from services.snapshot import load_snapshot_df

router = APIRouter()


def _jsonable(v: Any) -> Any:
    if v is None:
        return None
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return None
        return v
    if hasattr(v, "item"):
        try:
            return v.item()
        except Exception:
            return str(v)
    if isinstance(v, (int, str, bool)):
        return v
    return str(v)


@router.get("")
def preview(snapshot_id: str, limit: int = 2000) -> dict[str, Any]:
    df, snap = load_snapshot_df(snapshot_id)
    columns = [str(c) for c in df.columns]
    preview_df = df.head(limit)
    rows: list[dict[str, Any]] = []
    for idx, row in preview_df.iterrows():
        obj: dict[str, Any] = {"__row": int(idx)}
        for c in columns:
            obj[c] = _jsonable(row[c])
        rows.append(obj)
    return {
        "columns": columns,
        "rows": rows,
        "row_count": int(df.shape[0]),
    }
