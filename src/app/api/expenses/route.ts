import { NextRequest, NextResponse } from "next/server";
import { addExpense, getExpenses } from "@/lib/notion";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await addExpense(body);
    if (!result.id) {
      return NextResponse.json(
        { success: false, error: "Notion 응답에 id가 없습니다", detail: result },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, id: result.id });
  } catch (error) {
    console.error("[api/expenses POST]", error);
    return NextResponse.json(
      { success: false, error: errorMessage(error) },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const department = searchParams.get("department") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const expenses = await getExpenses({ department, startDate, endDate });
    return NextResponse.json({ success: true, expenses });
  } catch (error) {
    console.error("[api/expenses GET]", error);
    return NextResponse.json(
      { success: false, error: errorMessage(error) },
      { status: 500 }
    );
  }
}
