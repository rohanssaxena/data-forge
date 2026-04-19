"""Section 4: Feature Engineering."""

from __future__ import annotations

import math
import re
from typing import Any

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.log import log_operation
from services.snapshot import create_snapshot, load_snapshot_df

router = APIRouter()


class EngineerRequest(BaseModel):
    snapshot_id: str
    new_column: str
    expression: str


class BinRequest(BaseModel):
    snapshot_id: str
    source_column: str
    new_column: str
    edges: list[float]
    labels: list[str]


class DateExtractRequest(BaseModel):
    snapshot_id: str
    column: str
    parts: list[str]  # year, month, day, dow, quarter, week


SAFE_FUNCS = {
    "log": np.log,
    "log2": np.log2,
    "log10": np.log10,
    "ln": np.log,
    "sqrt": np.sqrt,
    "sin": np.sin,
    "cos": np.cos,
    "tan": np.tan,
    "arcsin": np.arcsin,
    "arccos": np.arccos,
    "arctan": np.arctan,
    "floor": np.floor,
    "ceil": np.ceil,
    "round": np.round,
    "abs": np.abs,
    "exp": np.exp,
    "pow": np.power,
    "min": np.minimum,
    "max": np.maximum,
    "pi": math.pi,
    "e": math.e,
}


def _safe_eval(expression: str, df: pd.DataFrame) -> pd.Series:
    # Replace "mod" with "%" if written that way — pandas.eval supports %
    expr = expression
    env: dict[str, Any] = {c: df[c] for c in df.columns}
    env.update(SAFE_FUNCS)
    # numexpr doesn't support numpy funcs; use python engine
    try:
        result = pd.eval(expr, engine="python", local_dict=env)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Bad expression: {e}")
    if isinstance(result, (int, float, np.floating, np.integer)):
        result = pd.Series([result] * len(df), index=df.index)
    if not isinstance(result, pd.Series):
        result = pd.Series(result, index=df.index)
    return result


@router.post("")
def engineer(req: EngineerRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    result = _safe_eval(req.expression, df)
    df[req.new_column] = result

    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation=f"engineer_{req.new_column}",
        parent_snapshot_id=req.snapshot_id,
    )
    referenced = sorted(set(re.findall(r"[A-Za-z_][A-Za-z0-9_]*", req.expression)) & set(df.columns))
    log_operation(
        project_id=snap["project_id"],
        section=4,
        operation="engineer_expression",
        parameters={"new_column": req.new_column, "expression": req.expression},
        columns_affected=referenced + [req.new_column],
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap}


@router.post("/bin")
def bin_column(req: BinRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    if req.source_column not in df.columns:
        raise HTTPException(400, "Column not found")
    if len(req.labels) != len(req.edges) - 1:
        raise HTTPException(400, "labels length must equal edges length - 1")
    series = pd.to_numeric(df[req.source_column], errors="coerce")
    df[req.new_column] = pd.cut(
        series, bins=req.edges, labels=req.labels, include_lowest=True
    ).astype("object")

    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation=f"bin_{req.new_column}",
        parent_snapshot_id=req.snapshot_id,
    )
    log_operation(
        project_id=snap["project_id"],
        section=4,
        operation="bin",
        parameters={
            "source_column": req.source_column,
            "new_column": req.new_column,
            "edges": req.edges,
            "labels": req.labels,
        },
        columns_affected=[req.source_column, req.new_column],
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap}


class DropRequest(BaseModel):
    snapshot_id: str
    column: str


@router.post("/drop")
def drop_column(req: DropRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    if req.column not in df.columns:
        raise HTTPException(400, "Column not found")
    df = df.drop(columns=[req.column])
    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation=f"drop_{req.column}",
        parent_snapshot_id=req.snapshot_id,
        label=snap.get("label"),
        split_type=snap.get("split_type"),
    )
    log_operation(
        project_id=snap["project_id"],
        section=4,
        operation="drop_column",
        parameters={"column": req.column},
        columns_affected=[req.column],
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap}


@router.post("/date")
def date_extract(req: DateExtractRequest) -> dict[str, Any]:
    df, snap = load_snapshot_df(req.snapshot_id)
    if req.column not in df.columns:
        raise HTTPException(400, "Column not found")
    parsed = pd.to_datetime(df[req.column], errors="coerce")
    new_cols: list[str] = []
    for p in req.parts:
        key = p.lower()
        col = f"{req.column}_{key}"
        new_cols.append(col)
        if key == "year":
            df[col] = parsed.dt.year
        elif key == "month":
            df[col] = parsed.dt.month
        elif key == "day":
            df[col] = parsed.dt.day
        elif key in ("dow", "day_of_week", "weekday"):
            df[col] = parsed.dt.weekday
        elif key == "quarter":
            df[col] = parsed.dt.quarter
        elif key in ("week", "week_number"):
            df[col] = parsed.dt.isocalendar().week.astype("Int64")
        else:
            raise HTTPException(400, f"Unknown date part: {p}")

    new_snap = create_snapshot(
        project_id=snap["project_id"],
        df=df,
        operation=f"date_extract_{req.column}",
        parent_snapshot_id=req.snapshot_id,
    )
    log_operation(
        project_id=snap["project_id"],
        section=4,
        operation="date_extract",
        parameters={"column": req.column, "parts": req.parts},
        columns_affected=[req.column] + new_cols,
        snapshot_before_id=req.snapshot_id,
        snapshot_after_id=new_snap["id"],
    )
    return {"snapshot": new_snap}
