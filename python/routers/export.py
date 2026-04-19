"""Section 10: Export."""

from __future__ import annotations

import io
import zipfile
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.dataframe import df_to_csv_bytes, df_to_xlsx_bytes
from services.snapshot import load_snapshot_df

router = APIRouter()


class ExportRequest(BaseModel):
    snapshot_ids: list[str]
    format: Literal["csv", "xlsx", "zip"]


@router.post("")
def export(req: ExportRequest):
    if not req.snapshot_ids:
        raise HTTPException(400, "No snapshots provided")

    if req.format == "zip":
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
            for sid in req.snapshot_ids:
                df, snap = load_snapshot_df(sid)
                z.writestr(f"{snap['name']}.csv", df_to_csv_bytes(df))
                z.writestr(f"{snap['name']}.xlsx", df_to_xlsx_bytes(df))
        buf.seek(0)
        return StreamingResponse(
            buf,
            media_type="application/zip",
            headers={"Content-Disposition": "attachment; filename=dataforge_export.zip"},
        )

    if len(req.snapshot_ids) != 1:
        raise HTTPException(400, "CSV/XLSX export requires exactly one snapshot")
    sid = req.snapshot_ids[0]
    df, snap = load_snapshot_df(sid)
    if req.format == "csv":
        data = df_to_csv_bytes(df)
        return StreamingResponse(
            io.BytesIO(data),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={snap['name']}.csv"},
        )
    data = df_to_xlsx_bytes(df)
    return StreamingResponse(
        io.BytesIO(data),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={snap['name']}.xlsx"},
    )
