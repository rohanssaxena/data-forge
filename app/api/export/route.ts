import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const base = process.env.FASTAPI_URL || "http://localhost:8000";
  let res: Response;
  try {
    res = await fetch(`${base}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        error: `FastAPI unreachable at ${base} (${msg}). Run \`npm run py\` or \`npm run dev:all\`.`,
      },
      { status: 502 }
    );
  }
  if (!res.ok) {
    const t = await res.text();
    return NextResponse.json({ error: t }, { status: res.status });
  }
  const buf = await res.arrayBuffer();
  const headers = new Headers();
  headers.set(
    "Content-Type",
    res.headers.get("Content-Type") || "application/octet-stream"
  );
  headers.set(
    "Content-Disposition",
    res.headers.get("Content-Disposition") || "attachment; filename=export"
  );
  return new NextResponse(buf, { status: 200, headers });
}
