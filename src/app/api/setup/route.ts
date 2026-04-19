import { NextResponse } from "next/server";
import { setupDatabase } from "@/lib/notion";

export async function POST() {
  try {
    const result = await setupDatabase();
    return NextResponse.json(result);
  } catch (error) {
    console.error("[api/setup POST]", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
