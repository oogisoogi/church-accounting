import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import * as fs from "fs";
import * as path from "path";

const isVercel = !!process.env.VERCEL;
const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads");

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "파일이 없습니다" },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop() || "jpg";
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

    if (isVercel) {
      // Vercel Blob 스토리지 사용
      const blob = await put(`receipts/${filename}`, file, {
        access: "public",
      });

      return NextResponse.json({
        success: true,
        url: blob.url,
        filename,
      });
    } else {
      // 로컬 개발: 파일 시스템 사용
      if (!fs.existsSync(LOCAL_UPLOAD_DIR)) {
        fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
      }

      const filepath = path.join(LOCAL_UPLOAD_DIR, filename);
      const bytes = await file.arrayBuffer();
      fs.writeFileSync(filepath, Buffer.from(bytes));

      const host = request.headers.get("host") || "localhost:3000";
      const protocol = request.headers.get("x-forwarded-proto") || "http";
      const fileUrl = `${protocol}://${host}/api/files/${filename}`;

      return NextResponse.json({ success: true, url: fileUrl, filename });
    }
  } catch (error) {
    console.error("[api/upload POST]", error);
    const message = error instanceof Error ? error.message : "파일 업로드에 실패했습니다";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
