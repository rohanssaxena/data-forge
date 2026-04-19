"""Section 9: PCA."""

from __future__ import annotations

from typing import Any, Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sklearn.decomposition import PCA

from services.log import log_operation
from services.snapshot import create_snapshot, load_snapshot_df

router = APIRouter()


class PCARequest(BaseModel):
    train_snapshot_id: str
    test_snapshot_id: Optional[str] = None
    variance: Optional[float] = 0.95
    n_components: Optional[int] = None


@router.post("")
def pca(req: PCARequest) -> dict[str, Any]:
    train_df, train_snap = load_snapshot_df(req.train_snapshot_id)
    numeric_train = train_df.select_dtypes(include=[np.number]).fillna(0.0)
    non_numeric = [c for c in train_df.columns if c not in numeric_train.columns]
    if numeric_train.shape[1] == 0:
        raise HTTPException(400, "No numeric columns to run PCA on")

    if req.n_components:
        n = min(req.n_components, numeric_train.shape[1])
        model = PCA(n_components=n)
    else:
        v = req.variance if req.variance is not None else 0.95
        model = PCA(n_components=v, svd_solver="full")

    train_pc = model.fit_transform(numeric_train.values)
    ncomp = train_pc.shape[1]
    comp_cols = [f"PC{i+1}" for i in range(ncomp)]

    train_out = train_df[non_numeric].copy().reset_index(drop=True)
    train_out = pd.concat(
        [train_out, pd.DataFrame(train_pc, columns=comp_cols)], axis=1
    )

    new_train = create_snapshot(
        project_id=train_snap["project_id"],
        df=train_out,
        operation="pca_train",
        parent_snapshot_id=req.train_snapshot_id,
        label=train_snap.get("label"),
        split_type=train_snap.get("split_type"),
    )

    new_test = None
    if req.test_snapshot_id:
        test_df, test_snap = load_snapshot_df(req.test_snapshot_id)
        numeric_test = test_df[numeric_train.columns].fillna(0.0)
        test_pc = model.transform(numeric_test.values)
        test_out = test_df[non_numeric].copy().reset_index(drop=True)
        test_out = pd.concat(
            [test_out, pd.DataFrame(test_pc, columns=comp_cols)], axis=1
        )
        new_test = create_snapshot(
            project_id=test_snap["project_id"],
            df=test_out,
            operation="pca_test",
            parent_snapshot_id=req.test_snapshot_id,
            label=test_snap.get("label"),
            split_type=test_snap.get("split_type"),
        )

    explained = [float(v) for v in model.explained_variance_ratio_.tolist()]
    cumulative = [float(v) for v in np.cumsum(model.explained_variance_ratio_).tolist()]

    log_operation(
        project_id=train_snap["project_id"],
        section=9,
        operation="pca",
        parameters={
            "variance": req.variance,
            "n_components": ncomp,
        },
        columns_affected=list(numeric_train.columns),
        snapshot_before_id=req.train_snapshot_id,
        snapshot_after_id=new_train["id"],
    )
    return {
        "train": new_train,
        "test": new_test,
        "explained": explained,
        "cumulative": cumulative,
    }
