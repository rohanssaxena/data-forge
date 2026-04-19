"""Section 2: Fix Missing & Invalid Data."""

from __future__ import annotations

from typing import Any, Literal

import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

from services.log import log_operation
from services.snapshot import create_snapshot, load_snapshot_df

router = APIRouter()


class Rule(BaseModel):
    column: str
    invalid_values: list[str] = []
    treat_nan_as_invalid: bool = True
    treat_empty_as_invalid: bool = True
    action: Literal["drop", "impute_mean", "impute_median", "impute_mode", "fill"]
    fill_value: Any | None = None


class FixRequest(BaseModel):
    snapshot_id: str
    rules: list[Rule]


class DetectRequest(BaseModel):
    snapshot_id: str
    rules: list[Rule]


def _invalid_mask(series: pd.Series, rule: Rule) -> pd.Series:
    mask = pd.Series(False, index=series.index)
    if rule.treat_nan_as_invalid:
        mask = mask | series.isna()
    if rule.treat_empty_as_invalid:
        mask = mask | series.astype(str).str.strip().eq("")
    if rule.invalid_values:
        mask = mask | series.astype(str).isin([str(v) for v in rule.invalid_values])
    return mask


@router.post("/detect")
def detect(req: DetectRequest) -> dict[str, Any]:
    df, _ = load_snapshot_df(req.snapshot_id)
    result: dict[str, Any] = {}
    for rule in req.rules:
        if rule.column not in df.columns:
            continue
        mask = _invalid_mask(df[rule.column], rule)
        result[rule.column] = {
            "count": int(mask.sum()),
            "indices": [int(i) for i in df.index[mask].tolist()[:5000]],
        }
    return {"by_column": result}


@router.post("")
def fix(req: FixRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    affected: dict[str, int] = {}

    for rule in req.rules:
        if rule.column not in df.columns:
            continue
        series = df[rule.column]
        mask = _invalid_mask(series, rule)
        affected[rule.column] = int(mask.sum())
        if mask.sum() == 0:
            continue

        if rule.action == "drop":
            df = df.loc[~mask].reset_index(drop=True)
        elif rule.action == "impute_mean":
            numeric = pd.to_numeric(series, errors="coerce")
            val = float(numeric.mean())
            df.loc[mask, rule.column] = val
        elif rule.action == "impute_median":
            numeric = pd.to_numeric(series, errors="coerce")
            val = float(numeric.median())
            df.loc[mask, rule.column] = val
        elif rule.action == "impute_mode":
            mode = series[~mask].mode()
            val = mode.iloc[0] if len(mode) else None
            df.loc[mask, rule.column] = val
        elif rule.action == "fill":
            df.loc[mask, rule.column] = rule.fill_value

    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation="fix_missing",
        parent_snapshot_id=req.snapshot_id,
    )
    log_operation(
        project_id=snap["project_id"],
        section=2,
        operation="fix_missing",
        parameters={"rules": [r.model_dump() for r in req.rules]},
        columns_affected=list(affected.keys()),
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap, "affected": affected}
