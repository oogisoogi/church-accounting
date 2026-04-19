import { NextResponse } from "next/server";
import { getExpenseSummary } from "@/lib/notion";

export async function GET() {
  try {
    const summary = await getExpenseSummary();
    return NextResponse.json({ success: true, summary });
  } catch (error) {
    console.error("[api/summary GET]", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
