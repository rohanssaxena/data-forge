"""Section 6: Train/Test Split."""

from __future__ import annotations

from typing import Any, Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sklearn.model_selection import train_test_split

from services.log import log_operation
from services.snapshot import create_snapshot, label_snapshot, load_snapshot_df

router = APIRouter()


class SplitRequest(BaseModel):
    snapshot_id: str
    ratio: float = 0.8
    stratify: Optional[str] = None
    seed: int = 42
    kfold: Optional[int] = None


@router.post("")
def split(req: SplitRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    if req.ratio <= 0 or req.ratio >= 1:
        raise HTTPException(400, "ratio must be between 0 and 1")

    strat = None
    if req.stratify and req.stratify in df.columns:
        strat = df[req.stratify]

    train_df, test_df = train_test_split(
        df,
        train_size=req.ratio,
        random_state=req.seed,
        stratify=strat,
        shuffle=True,
    )
    train_df = train_df.reset_index(drop=True)
    test_df = test_df.reset_index(drop=True)

    label_snapshot(req.snapshot_id, "SPLIT ORIGIN")
    train_snap = create_snapshot(
        project_id=snap["project_id"],
        df=train_df,
        operation="split_train",
        parent_snapshot_id=req.snapshot_id,
        label="TRAIN",
        split_type="train",
    )
    test_snap = create_snapshot(
        project_id=snap["project_id"],
        df=test_df,
        operation="split_test",
        parent_snapshot_id=req.snapshot_id,
        label="TEST",
        split_type="test",
    )
    log_operation(
        project_id=snap["project_id"],
        section=6,
        operation="train_test_split",
        parameters={
            "ratio": req.ratio,
            "stratify": req.stratify,
            "seed": req.seed,
            "kfold": req.kfold,
        },
        columns_affected=list(df.columns),
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=train_snap["id"],
    )

    # refetch origin to get updated label
    from services.snapshot import get_snapshot as _get
    origin = _get(req.snapshot_id)
    return {"origin": origin, "train": train_snap, "test": test_snap}
