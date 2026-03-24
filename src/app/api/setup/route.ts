import { NextResponse } from "next/server";
import { setupDatabase } from "@/lib/notion";

export async function POST() {
  try {
    const result = await setupDatabase();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
