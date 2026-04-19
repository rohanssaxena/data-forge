"""Section 7: Find Relationships Between Features."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

from services.log import log_operation
from services.snapshot import load_snapshot_df

router = APIRouter()


class RelRequest(BaseModel):
    snapshot_id: str
    threshold: float = 0.85


class ScatterRequest(BaseModel):
    snapshot_id: str
    x: str
    y: str


@router.post("")
def correlations(req: RelRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    numeric = df.select_dtypes(include=[np.number])
    if numeric.shape[1] < 2:
        return {"columns": list(numeric.columns), "matrix": [], "flagged": []}

    corr = numeric.corr(method="pearson").fillna(0.0)
    columns = list(corr.columns)
    matrix = corr.values.tolist()

    flagged: list[dict[str, Any]] = []
    for i, a in enumerate(columns):
        for j in range(i + 1, len(columns)):
            v = float(corr.iat[i, j])
            if abs(v) >= req.threshold:
                flagged.append({"a": a, "b": columns[j], "value": v})

    log_operation(
        project_id=snap["project_id"],
        section=7,
        operation="correlations",
        parameters={"threshold": req.threshold},
        columns_affected=columns,
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=req.snapshot_id,
    )
    return {"columns": columns, "matrix": matrix, "flagged": flagged}


@router.post("/scatter")
def scatter(req: ScatterRequest) -> dict[str, Any]:
    df, _ = load_snapshot_df(req.snapshot_id)
    x = pd.to_numeric(df[req.x], errors="coerce")
    y = pd.to_numeric(df[req.y], errors="coerce")
    mask = x.notna() & y.notna()
    points = [{"x": float(a), "y": float(b)} for a, b in zip(x[mask], y[mask])]
    return {"points": points[:5000]}
