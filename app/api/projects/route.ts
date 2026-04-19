import { NextRequest, NextResponse } from "next/server";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { getSupabaseServer, STORAGE_BUCKET } from "@/lib/supabase/server";

// Node runtime (needed for Buffer + supabase-js + xlsx)
export const runtime = "nodejs";

async function uploadParquetViaPython(
  projectId: string,
  rows: Record<string, unknown>[],
  columns: string[]
): Promise<string> {
  // We don't have pyarrow in Node. Instead, we upload a CSV to storage at a
  // temp path, then ask FastAPI to convert it to parquet and register the
  // snapshot. To keep the stack minimal, we store the initial dataset as CSV
  // under projects/<id>/snapshots/<uuid>.csv and let FastAPI treat any file
  // whose path ends with .csv/.xlsx as source-on-read via a single conversion
  // endpoint. Simpler: we call FastAPI `/ingest` which handles upload+convert.
  const base = process.env.FASTAPI_URL || "http://localhost:8000";
  let res: Response;
  try {
    res = await fetch(`${base}/ingest/csv`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, columns, rows }),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(
      `FastAPI unreachable at ${base} (${msg}). Run \`npm run py\` in another terminal, or \`npm run dev:all\` to start Next + Python together.`
    );
  }
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`FastAPI ingest failed: ${t}`);
  }
  const json = await res.json();
  return json.storage_path as string;
}

export async function GET() {
  const sb = getSupabaseServer();
  const { data, error } = await sb
    .from("projects")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // attach a lightweight preview via latest snapshot dims
  const ids = (data ?? []).map((p) => p.id);
  let snaps: any[] = [];
  if (ids.length) {
    const { data: snapData } = await sb
      .from("snapshots")
      .select("*")
      .in("project_id", ids)
      .order("created_at", { ascending: false });
    snaps = snapData ?? [];
  }
  const projects = (data ?? []).map((p) => {
    const latest = snaps.find((s) => s.project_id === p.id);
    return { ...p, latest_snapshot: latest ?? null };
  });
  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    name: string;
    file_name: string;
    file_b64: string;
  };
  if (!body.name || !body.file_b64) {
    return NextResponse.json({ error: "name and file_b64 required" }, { status: 400 });
  }

  const sb = getSupabaseServer();
  const { data: project, error: projErr } = await sb
    .from("projects")
    .insert({ name: body.name })
    .select("*")
    .single();
  if (projErr || !project) {
    return NextResponse.json({ error: projErr?.message || "create failed" }, { status: 500 });
  }

  // Parse the uploaded file into columns + rows
  const bytes = Buffer.from(body.file_b64, "base64");
  let columns: string[] = [];
  let rows: Record<string, unknown>[] = [];
  const lower = body.file_name.toLowerCase();
  if (lower.endsWith(".csv")) {
    const text = bytes.toString("utf-8");
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
    });
    rows = parsed.data.filter(Boolean);
    columns = parsed.meta.fields ?? Object.keys(rows[0] ?? {});
  } else if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const wb = XLSX.read(bytes, { type: "buffer" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
    columns = rows.length ? Object.keys(rows[0]) : [];
  } else {
    await sb.from("projects").delete().eq("id", project.id);
    return NextResponse.json({ error: "Unsupported file type. Use CSV or XLSX." }, { status: 400 });
  }

  if (columns.length === 0) {
    await sb.from("projects").delete().eq("id", project.id);
    return NextResponse.json({ error: "No columns detected in file" }, { status: 400 });
  }

  let storagePath: string;
  try {
    storagePath = await uploadParquetViaPython(project.id, rows, columns);
  } catch (e: any) {
    await sb.from("projects").delete().eq("id", project.id);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  // Create first snapshot record
  const { data: snapshot, error: snapErr } = await sb
    .from("snapshots")
    .insert({
      project_id: project.id,
      name: "v1_import",
      operation: "import",
      label: "ACTIVE",
      storage_path: storagePath,
      parent_snapshot_id: null,
      row_count: rows.length,
      col_count: columns.length,
    })
    .select("*")
    .single();
  if (snapErr || !snapshot) {
    return NextResponse.json({ error: snapErr?.message || "snapshot failed" }, { status: 500 });
  }

  await sb.from("projects").update({ active_snapshot_id: snapshot.id }).eq("id", project.id);

  return NextResponse.json({ project, snapshot });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { id: string; name?: string; active_snapshot_id?: string };
  const sb = getSupabaseServer();
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.name) update.name = body.name;
  if (body.active_snapshot_id) update.active_snapshot_id = body.active_snapshot_id;
  const { error } = await sb.from("projects").update(update).eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const sb = getSupabaseServer();
  const { error } = await sb.from("projects").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
