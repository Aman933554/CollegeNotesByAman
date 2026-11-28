import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getLocalUploadsDir } from "@/lib/local-db";

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { searchParams } = new URL(request.url);
  const downloadName = searchParams.get("download");
  if (downloadName) {
    const auth = await requireApiAuth();
    if (auth.error || !auth.ctx?.userId) {
      return NextResponse.json(
        { error: "Login required to download files.", requiresAuth: true },
        { status: 401 }
      );
    }
  }

  const { path: segments } = await context.params;
  const baseDir = path.resolve(getLocalUploadsDir());
  const requested = path.resolve(baseDir, ...segments);

  // Prevent directory traversal
  if (!requested.startsWith(baseDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!fs.existsSync(requested) || !fs.statSync(requested).isFile()) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(requested).toLowerCase();
  const contentType =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".docx"
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/octet-stream";

  const buffer = fs.readFileSync(requested);

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Content-Length": String(buffer.byteLength),
    "Cache-Control": "public, max-age=3600",
  };
  if (downloadName) {
    headers["Content-Disposition"] = `attachment; filename="${downloadName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`;
  }

  return new NextResponse(buffer, { status: 200, headers });
}
