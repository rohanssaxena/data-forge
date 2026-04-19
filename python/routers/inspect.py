"""Section 1: Initial Data Inspection."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

from services.log import log_operation
from services.snapshot import load_snapshot_df

router = APIRouter()


class InspectRequest(BaseModel):
    snapshot_id: str


def _detect_datetime(s: pd.Series) -> tuple[bool, str | None]:
    if pd.api.types.is_datetime64_any_dtype(s):
        return True, None
    if s.dtype != object:
        return False, None
    sample = s.dropna().astype(str).head(30).tolist()
    if not sample:
        return False, None
    formats = [
        "%Y-%m-%d",
        "%Y-%m-%d %H:%M:%S",
        "%m/%d/%Y",
        "%d/%m/%Y",
        "%Y/%m/%d",
        "%m-%d-%Y",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M:%SZ",
    ]
    for fmt in formats:
        try:
            parsed = pd.to_datetime(sample, format=fmt, errors="coerce")
            if parsed.notna().mean() > 0.8:
                return True, fmt
        except Exception:
            continue
    parsed = pd.to_datetime(sample, errors="coerce")
    if parsed.notna().mean() > 0.8:
        return True, None
    return False, None


def _classify(s: pd.Series) -> str:
    is_dt, _ = _detect_datetime(s)
    if is_dt:
        return "datetime"
    if pd.api.types.is_bool_dtype(s):
        return "boolean"
    if pd.api.types.is_numeric_dtype(s):
        nunique = s.nunique(dropna=True)
        if nunique <= 10 and s.dropna().apply(lambda v: float(v).is_integer() if pd.notna(v) else False).all():
            # low-cardinality integer → still treat as numerical; auto-detect is guidance only
            return "numerical"
        return "numerical"
    return "categorical"


def _column_info(df: pd.DataFrame, col: str) -> dict[str, Any]:
    s = df[col]
    kind = _classify(s)
    info: dict[str, Any] = {
        "name": col,
        "dtype": str(s.dtype),
        "kind": kind,
        "null_count": int(s.isna().sum()),
        "unique_count": int(s.nunique(dropna=True)),
        "min": None,
        "max": None,
        "mean": None,
        "median": None,
        "std": None,
        "top_categories": None,
        "date_format": None,
    }
    if kind == "numerical":
        numeric = pd.to_numeric(s, errors="coerce")
        if numeric.notna().any():
            info["min"] = float(numeric.min())
            info["max"] = float(numeric.max())
            info["mean"] = float(numeric.mean())
            info["median"] = float(numeric.median())
            info["std"] = float(numeric.std())
    elif kind == "datetime":
        is_dt, fmt = _detect_datetime(s)
        info["date_format"] = fmt
        parsed = pd.to_datetime(s, errors="coerce")
        if parsed.notna().any():
            info["min"] = str(parsed.min())
            info["max"] = str(parsed.max())
    else:
        counts = s.astype(str).value_counts().head(10)
        info["top_categories"] = [
            {"value": str(k), "count": int(v)} for k, v in counts.items()
        ]
    return info


@router.post("")
def inspect(req: InspectRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    columns = [_column_info(df, c) for c in df.columns]
    report = {"shape": [int(df.shape[0]), int(df.shape[1])], "columns": columns}

    log_operation(
        project_id=snap["project_id"],
        section=1,
        operation="inspect",
        parameters={},
        columns_affected=[c["name"] for c in columns],
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=req.snapshot_id,
    )
    return {"report": report}
