import { NextRequest, NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads");

// 로컬 개발 전용 - Vercel에서는 Blob URL을 직접 사용
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  if (process.env.VERCEL) {
    return NextResponse.json(
      { error: "Vercel 환경에서는 Blob URL을 직접 사용하세요" },
      { status: 404 }
    );
  }

  const { filename } = await params;
  const safeName = path.basename(filename);
  const filepath = path.join(LOCAL_UPLOAD_DIR, safeName);

  if (!fs.existsSync(filepath)) {
    return NextResponse.json(
      { error: "파일을 찾을 수 없습니다" },
      { status: 404 }
    );
  }

  const file = fs.readFileSync(filepath);
  const ext = safeName.split(".").pop()?.toLowerCase();
  const contentType =
    ext === "png"
      ? "image/png"
      : ext === "webp"
        ? "image/webp"
        : ext === "gif"
          ? "image/gif"
          : "image/jpeg";

  return new NextResponse(file, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000",
    },
  });
}
