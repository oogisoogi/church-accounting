import { NextRequest, NextResponse } from "next/server";
import { addExpense, getExpenses } from "@/lib/notion";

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
    return NextResponse.json(
      { success: false, error: String(error) },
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
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
