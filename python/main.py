"""DataForge FastAPI service.

Runs on port 8000 and exposes all data operations backing the 10 sections.
"""

from __future__ import annotations

import logging
import os
from typing import Any

from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

_ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_ROOT_DIR / ".env")

logging.basicConfig(
    level=os.environ.get("LOG_LEVEL", "INFO"),
    format="%(asctime)s || %(levelname)-5s || %(name)s || %(message)s",
)

from routers import (  # noqa: E402
    inspect,
    missing,
    outliers,
    engineer,
    encode,
    split,
    relationships,
    scale,
    pca,
    export,
    preview,
    logs,
    snapshots,
    ingest,
)

app = FastAPI(title="DataForge API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exc_handler(request: Request, exc: Exception) -> JSONResponse:
    logging.exception("Unhandled error on %s", request.url)
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL_ERROR", "message": str(exc)}},
    )


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok"}


app.include_router(inspect.router, prefix="/inspect", tags=["inspect"])
app.include_router(missing.router, prefix="/missing", tags=["missing"])
app.include_router(outliers.router, prefix="/outliers", tags=["outliers"])
app.include_router(engineer.router, prefix="/engineer", tags=["engineer"])
app.include_router(encode.router, prefix="/encode", tags=["encode"])
app.include_router(split.router, prefix="/split", tags=["split"])
app.include_router(relationships.router, prefix="/relationships", tags=["relationships"])
app.include_router(scale.router, prefix="/scale", tags=["scale"])
app.include_router(pca.router, prefix="/pca", tags=["pca"])
app.include_router(export.router, prefix="/export", tags=["export"])
app.include_router(preview.router, prefix="/preview", tags=["preview"])
app.include_router(logs.router, prefix="/logs", tags=["logs"])
app.include_router(snapshots.router, prefix="/snapshots", tags=["snapshots"])
app.include_router(ingest.router, prefix="/ingest", tags=["ingest"])


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=os.environ.get("FASTAPI_HOST", "0.0.0.0"),
        port=int(os.environ.get("FASTAPI_PORT", "8000")),
        reload=os.environ.get("FASTAPI_RELOAD", "true").lower() == "true",
    )
