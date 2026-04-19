import { NextRequest, NextResponse } from "next/server";
import { parseReceipt } from "@/lib/ocr";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("receipt") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "영수증 파일이 없습니다" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");

    const mediaType = file.type as
      | "image/jpeg"
      | "image/png"
      | "image/webp"
      | "image/gif";

    const result = await parseReceipt(base64, mediaType);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[api/ocr POST]", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
