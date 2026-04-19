"""Section 5: Encode Categorical Variables."""

from __future__ import annotations

from typing import Any, Literal, Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.log import log_operation
from services.snapshot import create_snapshot, load_snapshot_df

router = APIRouter()


class EncodeRequest(BaseModel):
    snapshot_id: str
    column: str
    method: Literal["onehot", "label", "target"]
    order: Optional[list[str]] = None
    target_column: Optional[str] = None


@router.post("")
def encode(req: EncodeRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    if req.column not in df.columns:
        raise HTTPException(400, "Column not found")

    src = df[req.column].astype("object")
    mapping: dict[str, Any] = {"method": req.method, "source": req.column}

    if req.method == "onehot":
        dummies = pd.get_dummies(src, prefix=req.column)
        df = pd.concat([df, dummies], axis=1)
        mapping["columns"] = list(dummies.columns)
    elif req.method == "label":
        order = req.order or sorted([x for x in src.dropna().unique().tolist()])
        lookup = {v: i for i, v in enumerate(order)}
        new_col = f"{req.column}_label"
        df[new_col] = src.map(lookup)
        mapping["order"] = order
        mapping["new_column"] = new_col
    else:  # target
        if not req.target_column or req.target_column not in df.columns:
            raise HTTPException(400, "target_column required for target encoding")
        target = pd.to_numeric(df[req.target_column], errors="coerce")
        means = target.groupby(src).mean()
        new_col = f"{req.column}_target"
        df[new_col] = src.map(means)
        mapping["mean_by_category"] = {str(k): float(v) for k, v in means.items()}
        mapping["new_column"] = new_col

    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation=f"encode_{req.method}_{req.column}",
        parent_snapshot_id=req.snapshot_id,
    )
    log_operation(
        project_id=snap["project_id"],
        section=5,
        operation=f"encode_{req.method}",
        parameters={"column": req.column, "order": req.order, "target_column": req.target_column},
        columns_affected=[req.column],
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap, "mapping": mapping}
