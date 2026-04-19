"""Load/save parquet DataFrames to Supabase Storage."""

from __future__ import annotations

import base64
import io
import json
import os
import re
from typing import Any, Optional
from uuid import uuid4

import pandas as pd
from supabase import Client, create_client

BUCKET = "dataforge"

_client: Optional[Client] = None


def _jwt_payload_no_verify(key: str) -> Optional[dict[str, Any]]:
    """Decode Supabase JWT payload without verifying signature (local sanity checks only)."""
    try:
        parts = key.strip().split(".")
        if len(parts) != 3:
            return None
        payload_b64 = parts[1]
        pad = "=" * (-len(payload_b64) % 4)
        raw = base64.urlsafe_b64decode(payload_b64 + pad)
        return json.loads(raw.decode("utf-8"))
    except Exception:
        return None


def get_client() -> Client:
    global _client
    if _client is not None:
        return _client
    url = (os.environ.get("SUPABASE_URL") or "").strip().rstrip("/")
    key = (os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or "").strip()
    if not url or not key:
        raise RuntimeError("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY")

    payload = _jwt_payload_no_verify(key)
    if payload:
        role = payload.get("role")
        if role == "anon":
            raise RuntimeError(
                "SUPABASE_SERVICE_ROLE_KEY is the anon (publishable) key. "
                "Paste the service_role secret from Supabase → Project Settings → API "
                "(never expose it to the browser)."
            )
        jwt_ref = payload.get("ref")
        m = re.match(r"^https://([^.]+)\.supabase\.co$", url)
        url_ref = m.group(1) if m else None
        if jwt_ref and url_ref and jwt_ref != url_ref:
            raise RuntimeError(
                f"SUPABASE_URL project ref ({url_ref}) does not match the key's ref ({jwt_ref}). "
                "Use the Project URL and service_role key from the same Supabase project."
            )

    _client = create_client(url, key)
    return _client


def read_parquet(storage_path: str) -> pd.DataFrame:
    client = get_client()
    data = client.storage.from_(BUCKET).download(storage_path)
    buf = io.BytesIO(data)
    return pd.read_parquet(buf)


def save_parquet(df: pd.DataFrame, project_id: str) -> str:
    """Write a parquet file to storage and return its storage_path."""
    client = get_client()
    buf = io.BytesIO()
    df.to_parquet(buf, index=False)
    buf.seek(0)
    key = f"projects/{project_id}/snapshots/{uuid4()}.parquet"
    client.storage.from_(BUCKET).upload(
        path=key,
        file=buf.getvalue(),
        file_options={"contentType": "application/octet-stream", "upsert": "true"},
    )
    return key


def df_from_csv_bytes(data: bytes) -> pd.DataFrame:
    return pd.read_csv(io.BytesIO(data))


def df_from_xlsx_bytes(data: bytes) -> pd.DataFrame:
    return pd.read_excel(io.BytesIO(data))


def df_to_csv_bytes(df: pd.DataFrame) -> bytes:
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return buf.getvalue().encode("utf-8")


def df_to_xlsx_bytes(df: pd.DataFrame) -> bytes:
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="data")
    return buf.getvalue()
