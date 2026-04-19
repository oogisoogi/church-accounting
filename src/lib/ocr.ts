import Anthropic, { APIError } from "@anthropic-ai/sdk";
import { CATEGORIES } from "./constants";

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY 환경 변수가 설정되지 않았습니다");
  return new Anthropic({ apiKey });
}

function toFriendlyMessage(error: unknown): string {
  if (error instanceof APIError) {
    const raw =
      typeof error.message === "string" ? error.message.toLowerCase() : "";
    if (error.status === 401) {
      return "Anthropic API 키가 유효하지 않습니다. 관리자에게 문의해주세요.";
    }
    if (error.status === 429) {
      return "Anthropic API 호출 한도를 초과했습니다. 잠시 후 다시 시도해주세요.";
    }
    if (
      error.status === 400 &&
      (raw.includes("credit balance") || raw.includes("billing"))
    ) {
      return "Anthropic API 크레딧이 부족하여 영수증을 인식할 수 없습니다. 관리자에게 결제/충전을 요청해주세요. (수동 입력은 가능합니다)";
    }
    return `영수증 인식 서비스 오류 (${error.status}). 잠시 후 다시 시도해주세요.`;
  }
  return error instanceof Error ? error.message : String(error);
}

export interface ReceiptData {
  storeName: string;
  items: string;
  category: string;
  amount: number;
  date: string;
}

export async function parseReceipt(
  imageBase64: string,
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif"
): Promise<ReceiptData> {
  const anthropic = getClient();
  const categoryList = CATEGORIES.map((c) => `"${c}"`).join(", ");

  let response;
  try {
    response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: imageBase64 },
            },
            {
              type: "text",
              text: `이 영수증 이미지를 분석해서 다음 정보를 JSON으로 추출해주세요.
반드시 아래 형식의 JSON만 응답해주세요. 다른 텍스트는 포함하지 마세요.

{
  "storeName": "상호명",
  "items": "구매 항목들 (쉼표로 구분)",
  "category": "분류 - 다음 중 정확히 하나의 값으로만 응답: ${categoryList}",
  "amount": 총금액(숫자만),
  "date": "YYYY-MM-DD 형식의 날짜"
}

- 금액은 숫자만 입력 (원 단위)
- 날짜를 알 수 없으면 오늘 날짜 사용
- 분류 값은 위 목록의 한국어 문자열을 그대로 사용 (예: "인쇄/복사"는 슬래시 포함 단일 항목)
- 교회 여름수련회 맥락에서 가장 적합한 분류 선택`,
            },
          ],
        },
      ],
    });
  } catch (error) {
    throw new Error(toFriendlyMessage(error));
  }

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON not found in response");
    return JSON.parse(jsonMatch[0]) as ReceiptData;
  } catch {
    return {
      storeName: "인식 실패",
      items: "수동 입력 필요",
      category: "기타",
      amount: 0,
      date: new Date().toISOString().split("T")[0],
    };
  }
}
