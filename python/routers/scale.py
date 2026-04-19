"""Section 8: Scaling."""

from __future__ import annotations

from typing import Any, Literal, Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sklearn.preprocessing import MinMaxScaler, RobustScaler, StandardScaler

from services.log import log_operation
from services.snapshot import create_snapshot, load_snapshot_df

router = APIRouter()


class ScaleRequest(BaseModel):
    train_snapshot_id: str
    test_snapshot_id: Optional[str] = None
    method: Literal["standard", "minmax", "robust"]
    columns: list[str]


def _make_scaler(method: str):
    if method == "standard":
        return StandardScaler()
    if method == "minmax":
        return MinMaxScaler()
    return RobustScaler()


@router.post("")
def scale(req: ScaleRequest) -> dict[str, Any]:
    train_df, train_snap = load_snapshot_df(req.train_snapshot_id)
    cols = [c for c in req.columns if c in train_df.columns]
    if not cols:
        raise HTTPException(400, "No valid columns")

    scaler = _make_scaler(req.method)
    train_vals = train_df[cols].apply(pd.to_numeric, errors="coerce").fillna(0.0)
    scaler.fit(train_vals.values)
    train_df[cols] = scaler.transform(train_vals.values)

    new_train = create_snapshot(
        project_id=train_snap["project_id"],
        df=train_df,
        operation=f"scale_{req.method}_train",
        parent_snapshot_id=req.train_snapshot_id,
        label=train_snap.get("label"),
        split_type=train_snap.get("split_type"),
    )

    new_test = None
    if req.test_snapshot_id:
        test_df, test_snap = load_snapshot_df(req.test_snapshot_id)
        test_vals = test_df[cols].apply(pd.to_numeric, errors="coerce").fillna(0.0)
        test_df[cols] = scaler.transform(test_vals.values)
        new_test = create_snapshot(
            project_id=test_snap["project_id"],
            df=test_df,
            operation=f"scale_{req.method}_test",
            parent_snapshot_id=req.test_snapshot_id,
            label=test_snap.get("label"),
            split_type=test_snap.get("split_type"),
        )

    log_operation(
        project_id=train_snap["project_id"],
        section=8,
        operation=f"scale_{req.method}",
        parameters={"method": req.method, "columns": cols},
        columns_affected=cols,
        snapshot_before_id=req.train_snapshot_id,
        snapshot_after_id=new_train["id"],
    )
    return {"train": new_train, "test": new_test}
