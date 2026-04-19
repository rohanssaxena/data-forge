import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("project_id");
  if (!projectId) return NextResponse.json({ error: "project_id required" }, { status: 400 });
  const sb = getSupabaseServer();
  const { data, error } = await sb
    .from("snapshots")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ snapshots: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { id: string; name: string };
  const sb = getSupabaseServer();
  const { error } = await sb.from("snapshots").update({ name: body.name }).eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    project_id: string;
    snapshot_id: string;
    action: "set_active";
  };
  const sb = getSupabaseServer();
  if (body.action === "set_active") {
    const { error } = await sb
      .from("projects")
      .update({ active_snapshot_id: body.snapshot_id, updated_at: new Date().toISOString() })
      .eq("id", body.project_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
