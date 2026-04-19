const API_KEY = (process.env.NOTION_API_KEY || "").trim();
const DATABASE_ID = (process.env.NOTION_DATABASE_ID || "").trim();
const NOTION_VERSION = "2022-06-28";
const BASE_URL = "https://api.notion.com/v1";

function validateEnv() {
  if (!API_KEY) throw new Error("NOTION_API_KEY 환경 변수가 설정되지 않았습니다");
  if (!DATABASE_ID) throw new Error("NOTION_DATABASE_ID 환경 변수가 설정되지 않았습니다");
}

export interface ExpenseRecord {
  id?: string;
  storeName: string;
  items: string;
  category: string;
  amount: number;
  department: string;
  date: string;
  receiptUrl?: string;
  memo?: string;
  createdAt?: string;
}

type NotionPropertyValue =
  | { title: Array<{ text: { content: string } }> }
  | { rich_text: Array<{ text: { content: string } }> }
  | { select: { name: string } }
  | { number: number }
  | { date: { start: string } }
  | {
      files: Array<{
        type: "external";
        name: string;
        external: { url: string };
      }>;
    };

type NotionFilter = {
  property: string;
  select?: { equals: string };
  date?: { on_or_after?: string; on_or_before?: string };
};

interface NotionPropertyResponse {
  title?: Array<{ plain_text?: string }>;
  rich_text?: Array<{ plain_text?: string }>;
  select?: { name?: string } | null;
  number?: number | null;
  date?: { start?: string } | null;
  files?: Array<{
    external?: { url?: string };
    file?: { url?: string };
  }>;
}

interface NotionPage {
  id: string;
  created_time?: string;
  properties: Record<string, NotionPropertyResponse>;
}

interface NotionQueryResponse {
  results?: NotionPage[];
}

interface NotionPageResponse {
  id?: string;
}

interface NotionErrorResponse {
  object: "error";
  code: string;
  message: string;
}

async function notionFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  validateEnv();
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const data = (await response.json()) as T | NotionErrorResponse;
  if ((data as NotionErrorResponse).object === "error") {
    const err = data as NotionErrorResponse;
    throw new Error(`Notion API error: ${err.code} - ${err.message}`);
  }
  return data as T;
}

// Notion DB에 지출 내역 추가
export async function addExpense(expense: ExpenseRecord) {
  const properties: Record<string, NotionPropertyValue> = {
    "항목": {
      title: [{ text: { content: expense.storeName } }],
    },
    "설명": {
      rich_text: [{ text: { content: expense.items } }],
    },
    "분류": {
      select: { name: expense.category },
    },
    "금액": {
      number: expense.amount,
    },
    "부서": {
      select: { name: expense.department },
    },
    "집행날짜": {
      date: { start: expense.date },
    },
    "메모": {
      rich_text: [{ text: { content: expense.memo || "" } }],
    },
    "수지": {
      select: { name: "지출" },
    },
  };

  if (expense.receiptUrl) {
    properties["영수증파일/사진"] = {
      files: [
        {
          type: "external",
          name: "영수증",
          external: { url: expense.receiptUrl },
        },
      ],
    };
  }

  const response = await notionFetch<NotionPageResponse>("/pages", {
    method: "POST",
    body: JSON.stringify({
      parent: { database_id: DATABASE_ID },
      properties,
    }),
  });
  return response;
}

// 지출 내역 조회
export async function getExpenses(filter?: {
  department?: string;
  startDate?: string;
  endDate?: string;
}) {
  const filters: NotionFilter[] = [];

  if (filter?.department) {
    filters.push({
      property: "부서",
      select: { equals: filter.department },
    });
  }
  if (filter?.startDate) {
    filters.push({
      property: "집행날짜",
      date: { on_or_after: filter.startDate },
    });
  }
  if (filter?.endDate) {
    filters.push({
      property: "집행날짜",
      date: { on_or_before: filter.endDate },
    });
  }

  const queryBody: {
    sorts: Array<{ property: string; direction: "ascending" | "descending" }>;
    filter?: NotionFilter | { and: NotionFilter[] };
  } = {
    sorts: [{ property: "집행날짜", direction: "descending" }],
  };

  if (filters.length > 1) {
    queryBody.filter = { and: filters };
  } else if (filters.length === 1) {
    queryBody.filter = filters[0];
  }

  const response = await notionFetch<NotionQueryResponse>(
    `/databases/${DATABASE_ID}/query`,
    {
      method: "POST",
      body: JSON.stringify(queryBody),
    }
  );

  return (response.results || []).map((page) => {
    const props = page.properties;
    return {
      id: page.id,
      storeName: props["항목"]?.title?.[0]?.plain_text || "",
      items: props["설명"]?.rich_text?.[0]?.plain_text || "",
      category: props["분류"]?.select?.name || "",
      amount: props["금액"]?.number || 0,
      department: props["부서"]?.select?.name || "",
      date: props["집행날짜"]?.date?.start || "",
      receiptUrl:
        props["영수증파일/사진"]?.files?.[0]?.external?.url ||
        props["영수증파일/사진"]?.files?.[0]?.file?.url ||
        "",
      memo: props["메모"]?.rich_text?.[0]?.plain_text || "",
      createdAt: page.created_time || "",
    } satisfies ExpenseRecord;
  });
}

// 요약 통계
export async function getExpenseSummary() {
  const expenses = await getExpenses();
  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

  const byDepartment: Record<string, number> = {};
  const byCategory: Record<string, number> = {};

  expenses.forEach((e) => {
    byDepartment[e.department] = (byDepartment[e.department] || 0) + e.amount;
    byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
  });

  return {
    totalAmount,
    count: expenses.length,
    byDepartment,
    byCategory,
  };
}

// Notion DB 초기 설정 (프로퍼티 생성)
export async function setupDatabase() {
  try {
    await notionFetch<unknown>(`/databases/${DATABASE_ID}`, {
      method: "PATCH",
      body: JSON.stringify({
        properties: {
          "항목": { title: {} },
          "설명": { rich_text: {} },
          "분류": {
            select: {
              options: [
                { name: "식비", color: "orange" },
                { name: "교통비", color: "blue" },
                { name: "숙박비", color: "purple" },
                { name: "재료비", color: "green" },
                { name: "인쇄/복사", color: "yellow" },
                { name: "기타", color: "gray" },
              ],
            },
          },
          "금액": { number: { format: "number" } },
          "부서": {
            select: {
              options: [
                { name: "아동부", color: "blue" },
                { name: "중등부", color: "purple" },
                { name: "고등부", color: "orange" },
                { name: "기타", color: "gray" },
              ],
            },
          },
          "집행날짜": { date: {} },
          "메모": { rich_text: {} },
        },
      }),
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}
