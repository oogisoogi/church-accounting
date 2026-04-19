import * as fs from "fs";
import * as path from "path";

// Load .env.local
const envPath = path.resolve(__dirname, "../.env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
envContent.split("\n").forEach((line) => {
  const match = line.match(/^(\w+)=(.+)$/);
  if (match) process.env[match[1]] = match[2].trim();
});

const NOTION_API_KEY = process.env.NOTION_API_KEY!;
const DATABASE_ID = process.env.NOTION_DATABASE_ID!;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY!;
const NOTION_VERSION = "2022-06-28";

interface ReceiptImage {
  url: string;
  filename: string;
  department: string;
}

const receiptImages: ReceiptImage[] = [
  // 아동부 3건
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/7/72/Kassabon1.jpg",
    filename: "kassabon1.jpg",
    department: "아동부",
  },
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/9/92/A_fine_bill_for_a_fine_meal%21.jpg",
    filename: "fine_bill.jpg",
    department: "아동부",
  },
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/c/ce/LBOT_ATM_TX_receipt_20161226.jpg",
    filename: "lbot_atm.jpg",
    department: "아동부",
  },
  // 중등부 3건
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/1/1d/TW_Costco_Photo_receipt_20130612.jpg",
    filename: "costco_tw.jpg",
    department: "중등부",
  },
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/8/86/Kvitto_biblioteca.jpg",
    filename: "kvitto.jpg",
    department: "중등부",
  },
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/9/93/Laundry_receipt_Oaxaca.jpg",
    filename: "laundry_oaxaca.jpg",
    department: "중등부",
  },
  // 고등부 3건
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/e/ee/2007.08.15.Kassazettel.WienerWasser.JPG",
    filename: "wiener_wasser.jpg",
    department: "고등부",
  },
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/a/a8/John_F._Kennedy_original_1963_groceries_receipt_wild_oats_purchase.jpg",
    filename: "jfk_groceries.jpg",
    department: "고등부",
  },
  {
    url: "https://upload.wikimedia.org/wikipedia/commons/7/7e/2015-03-09_Dalbath_Receipt_of_Yin_Yang_Restaurant_in_Thamel%2C_Kathmandu%2C_Nepal_%E3%83%80%E3%83%AB%E3%83%90%E3%83%BC%E3%83%88_DSCF6295.JPG",
    filename: "nepal_restaurant.jpg",
    department: "고등부",
  },
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function downloadImage(url: string, filepath: string): Promise<Buffer> {
  if (fs.existsSync(filepath)) {
    console.log(`  [캐시] ${path.basename(filepath)} 이미 다운로드됨`);
    return fs.readFileSync(filepath);
  }
  console.log(`  [다운로드] ${url.substring(0, 80)}...`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(filepath, buffer);
  return buffer;
}

async function ocrReceipt(
  imageBase64: string,
  mediaType: string
): Promise<{
  storeName: string;
  items: string;
  category: string;
  amount: number;
  date: string;
}> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType,
                data: imageBase64,
              },
            },
            {
              type: "text",
              text: `이 영수증 이미지를 분석해서 다음 정보를 JSON으로 추출해주세요.
반드시 아래 형식의 JSON만 응답해주세요. 다른 텍스트는 포함하지 마세요.

{
  "storeName": "상호명",
  "items": "구매 항목들 (쉼표로 구분)",
  "category": "분류 - 다음 중 정확히 하나의 값으로만 응답: \\"식비\\", \\"교통비\\", \\"숙박비\\", \\"재료비\\", \\"인쇄/복사\\", \\"기타\\"",
  "amount": 총금액(숫자만),
  "date": "YYYY-MM-DD 형식의 날짜"
}

- 금액은 숫자만 입력 (원 단위). 외국 통화인 경우 원래 금액 숫자만 입력.
- 날짜를 알 수 없으면 오늘 날짜(2026-03-16) 사용
- 분류 값은 위 목록의 한국어 문자열을 그대로 사용 (예: "인쇄/복사"는 슬래시 포함 단일 항목)
- 교회 맥락에서 가장 적합한 분류 선택`,
            },
          ],
        },
      ],
    }),
  });

  const data = await response.json();
  const text = data.content?.[0]?.text || "";

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON not found");
    return JSON.parse(jsonMatch[0]);
  } catch {
    return {
      storeName: "인식 실패",
      items: "수동 입력 필요",
      category: "기타",
      amount: 0,
      date: "2026-03-16",
    };
  }
}

async function registerToNotion(
  ocrResult: {
    storeName: string;
    items: string;
    category: string;
    amount: number;
    date: string;
  },
  department: string,
  imageUrl: string,
  filename: string
) {
  const response = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${NOTION_API_KEY}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      parent: { database_id: DATABASE_ID },
      properties: {
        항목: {
          title: [{ text: { content: ocrResult.storeName } }],
        },
        설명: {
          rich_text: [{ text: { content: ocrResult.items } }],
        },
        분류: {
          select: { name: ocrResult.category },
        },
        금액: {
          number: ocrResult.amount,
        },
        부서: {
          select: { name: department },
        },
        집행날짜: {
          date: { start: ocrResult.date },
        },
        "영수증파일/사진": {
          files: [
            {
              type: "external",
              name: filename,
              external: { url: imageUrl },
            },
          ],
        },
        메모: {
          rich_text: [
            { text: { content: "OCR 자동 인식으로 등록된 항목" } },
          ],
        },
        수지: {
          select: { name: "지출" },
        },
      },
    }),
  });

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("json")) {
    await sleep(2000);
    throw new Error("Non-JSON response (rate limited)");
  }
  return response.json();
}

async function main() {
  const receiptsDir = path.resolve(__dirname, "receipts");
  console.log(
    `\n===== 영수증 OCR 테스트 & Notion 등록 (${receiptImages.length}건) =====\n`
  );

  let success = 0;
  let fail = 0;

  for (let i = 0; i < receiptImages.length; i++) {
    const receipt = receiptImages[i];
    const filepath = path.join(receiptsDir, receipt.filename);

    console.log(
      `\n--- [${i + 1}/${receiptImages.length}] ${receipt.department} - ${receipt.filename} ---`
    );

    try {
      // 1. Download
      const imageBuffer = await downloadImage(receipt.url, filepath);
      const base64 = imageBuffer.toString("base64");
      const ext = receipt.filename.split(".").pop()?.toLowerCase();
      const mediaType =
        ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

      console.log(
        `  [이미지] ${(imageBuffer.length / 1024).toFixed(0)}KB, ${mediaType}`
      );

      // 2. OCR
      console.log(`  [OCR] Claude Sonnet으로 분석 중...`);
      const ocrResult = await ocrReceipt(base64, mediaType);
      console.log(`  [OCR 결과]`);
      console.log(`    상호명: ${ocrResult.storeName}`);
      console.log(`    항목: ${ocrResult.items}`);
      console.log(`    분류: ${ocrResult.category}`);
      console.log(`    금액: ${ocrResult.amount.toLocaleString()}`);
      console.log(`    날짜: ${ocrResult.date}`);

      // 3. Register to Notion
      await sleep(500);
      console.log(`  [Notion] 등록 중...`);
      const notionResult = await registerToNotion(
        ocrResult,
        receipt.department,
        receipt.url,
        receipt.filename
      );

      if (notionResult.id) {
        success++;
        console.log(`  [완료] Notion 페이지 ID: ${notionResult.id}`);
      } else {
        fail++;
        console.error(
          `  [실패] Notion 등록 실패: ${notionResult.message || JSON.stringify(notionResult)}`
        );
      }
    } catch (error) {
      fail++;
      console.error(`  [에러] ${error}`);
    }

    // Rate limit prevention
    if (i < receiptImages.length - 1) {
      await sleep(1000);
    }
  }

  console.log(
    `\n===== 결과: ${success}건 성공, ${fail}건 실패 (총 ${receiptImages.length}건) =====\n`
  );
}

main().catch(console.error);
