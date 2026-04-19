import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

async function forward(req: NextRequest, path: string[]) {
  const base = process.env.FASTAPI_URL || "http://localhost:8000";
  const search = req.nextUrl.search;
  const url = `${base}/${path.join("/")}${search}`;

  const init: RequestInit = { method: req.method, headers: {} };
  const contentType = req.headers.get("content-type");
  if (contentType) (init.headers as Record<string, string>)["Content-Type"] = contentType;
  if (!["GET", "HEAD"].includes(req.method)) {
    init.body = await req.text();
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e: any) {
    return NextResponse.json(
      { error: `FastAPI unreachable at ${base}: ${e.message}` },
      { status: 502 }
    );
  }
  const body = await res.arrayBuffer();
  const headers = new Headers();
  const ct = res.headers.get("Content-Type");
  if (ct) headers.set("Content-Type", ct);
  return new NextResponse(body, { status: res.status, headers });
}

export async function GET(
  req: NextRequest,
  ctx: { params: { path: string[] } }
) {
  return forward(req, ctx.params.path);
}
export async function POST(
  req: NextRequest,
  ctx: { params: { path: string[] } }
) {
  return forward(req, ctx.params.path);
}
export async function PATCH(
  req: NextRequest,
  ctx: { params: { path: string[] } }
) {
  return forward(req, ctx.params.path);
}
export async function DELETE(
  req: NextRequest,
  ctx: { params: { path: string[] } }
) {
  return forward(req, ctx.params.path);
}
