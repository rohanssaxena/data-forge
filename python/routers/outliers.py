"""Section 3: Outliers."""

from __future__ import annotations

from typing import Any, Literal, Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

from services.log import log_operation
from services.snapshot import create_snapshot, load_snapshot_df

router = APIRouter()


class DetectRequest(BaseModel):
    snapshot_id: str
    column: str
    method: Literal["iqr", "zscore", "hard"]
    z: float = 3.0
    lower: Optional[float] = None
    upper: Optional[float] = None


class ResolveRequest(BaseModel):
    snapshot_id: str
    column: str
    indices: list[int]
    action: Literal["drop", "cap", "keep"]
    lower: Optional[float] = None
    upper: Optional[float] = None


@router.post("/detect")
def detect(req: DetectRequest) -> dict[str, Any]:
    df, _ = load_snapshot_df(req.snapshot_id)
    if req.column not in df.columns:
        return {"indices": [], "values": [], "stats": {}}
    s = pd.to_numeric(df[req.column], errors="coerce")

    stats: dict[str, float] = {}
    if req.method == "iqr":
        q1 = float(s.quantile(0.25))
        q3 = float(s.quantile(0.75))
        iqr = q3 - q1
        lo = q1 - 1.5 * iqr
        hi = q3 + 1.5 * iqr
        mask = (s < lo) | (s > hi)
        stats = {"q1": q1, "q3": q3, "iqr": iqr, "lower": lo, "upper": hi}
    elif req.method == "zscore":
        mean = float(s.mean())
        std = float(s.std()) or 1.0
        z = (s - mean) / std
        mask = z.abs() > req.z
        stats = {"mean": mean, "std": std, "z": req.z}
    else:  # hard
        mask = pd.Series(False, index=s.index)
        if req.lower is not None:
            mask = mask | (s < req.lower)
        if req.upper is not None:
            mask = mask | (s > req.upper)
        stats = {"lower": req.lower or 0.0, "upper": req.upper or 0.0}

    mask = mask & s.notna()
    indices = [int(i) for i in s.index[mask].tolist()]
    values = [float(v) for v in s[mask].tolist()]
    return {"indices": indices, "values": values, "stats": stats}


@router.post("/resolve")
def resolve(req: ResolveRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    if req.column not in df.columns:
        return {"snapshot": snap}

    if req.action == "drop":
        df = df.drop(index=req.indices, errors="ignore").reset_index(drop=True)
    elif req.action == "cap":
        s = pd.to_numeric(df[req.column], errors="coerce")
        if req.lower is not None:
            df.loc[s < req.lower, req.column] = req.lower
        if req.upper is not None:
            df.loc[s > req.upper, req.column] = req.upper

    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation=f"outliers_{req.action}",
        parent_snapshot_id=req.snapshot_id,
    )
    log_operation(
        project_id=snap["project_id"],
        section=3,
        operation=f"outliers_{req.action}",
        parameters={
            "column": req.column,
            "indices_count": len(req.indices),
            "lower": req.lower,
            "upper": req.upper,
        },
        columns_affected=[req.column],
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap}
