"""Ingest raw row data from Next.js and persist as parquet in storage."""

from __future__ import annotations

from typing import Any

import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

from services.dataframe import save_parquet

router = APIRouter()


class IngestCSV(BaseModel):
    project_id: str
    columns: list[str]
    rows: list[dict[str, Any]]


@router.post("/csv")
def ingest_csv(req: IngestCSV) -> dict[str, Any]:
    df = pd.DataFrame(req.rows, columns=req.columns)
    # best-effort numeric coercion per column
    for col in df.columns:
        if df[col].dtype == object:
            coerced = pd.to_numeric(df[col], errors="coerce")
            if coerced.notna().mean() > 0.9:
                df[col] = coerced
    storage_path = save_parquet(df, req.project_id)
    return {"storage_path": storage_path, "rows": int(df.shape[0]), "cols": int(df.shape[1])}
