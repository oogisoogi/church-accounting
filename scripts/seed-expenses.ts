import * as fs from "fs";
import * as path from "path";

// Load .env.local
const envPath = path.resolve(__dirname, "../.env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
envContent.split("\n").forEach((line) => {
  const match = line.match(/^(\w+)=(.+)$/);
  if (match) process.env[match[1]] = match[2].trim();
});

const API_KEY = process.env.NOTION_API_KEY!;
const DATABASE_ID = process.env.NOTION_DATABASE_ID!;
const API_VERSION = "2022-06-28";

interface SampleExpense {
  storeName: string;
  items: string;
  category: string;
  amount: number;
  department: string;
  date: string;
  memo: string;
}

const sampleData: SampleExpense[] = [
  // ===== 아동부 (10개) =====
  { storeName: "다이소 강남점", items: "색종이, 풀, 가위 세트", category: "재료비", amount: 15000, department: "아동부", date: "2026-03-01", memo: "주일학교 만들기 활동 재료" },
  { storeName: "교보문고", items: "어린이 성경 워크북 5권", category: "재료비", amount: 45000, department: "아동부", date: "2026-03-08", memo: "분기별 교재 구입" },
  { storeName: "맘스터치 역삼점", items: "싸이버거 세트 15개", category: "식비", amount: 82500, department: "아동부", date: "2026-03-15", memo: "아동부 봄 소풍 점심" },
  { storeName: "버스대절 해피투어", items: "25인승 버스 1대", category: "교통비", amount: 250000, department: "아동부", date: "2026-03-15", memo: "봄 소풍 버스 대절" },
  { storeName: "쿠팡", items: "풍선, 리본, 파티용품", category: "재료비", amount: 23000, department: "아동부", date: "2026-03-22", memo: "부활절 행사 장식" },
  { storeName: "빵꾸똥꾸 문구", items: "상장 용지 50매, 스티커", category: "인쇄/복사", amount: 12000, department: "아동부", date: "2026-03-29", memo: "성경암송 대회 상장" },
  { storeName: "GS25 교회앞점", items: "음료수, 과자 세트", category: "식비", amount: 35000, department: "아동부", date: "2026-04-05", memo: "주일학교 간식" },
  { storeName: "아트박스", items: "물감 세트, 붓, 스케치북", category: "재료비", amount: 38000, department: "아동부", date: "2026-04-12", memo: "미술 활동 재료" },
  { storeName: "배달의민족", items: "피자 라지 3판", category: "식비", amount: 69000, department: "아동부", date: "2026-04-19", memo: "아동부 교사 회의 식사" },
  { storeName: "복사집 프린트올", items: "활동지 200부 인쇄", category: "인쇄/복사", amount: 20000, department: "아동부", date: "2026-04-26", memo: "4월 활동지 인쇄" },

  // ===== 중등부 (10개) =====
  { storeName: "교보문고 온라인", items: "청소년 묵상집 20권", category: "재료비", amount: 120000, department: "중등부", date: "2026-03-02", memo: "2분기 묵상집 구입" },
  { storeName: "스타벅스 교대점", items: "음료 15잔", category: "식비", amount: 67500, department: "중등부", date: "2026-03-07", memo: "중등부 리더 모임" },
  { storeName: "BBQ치킨 서초점", items: "황금올리브 5마리", category: "식비", amount: 95000, department: "중등부", date: "2026-03-14", memo: "금요 모임 저녁" },
  { storeName: "네이버 스마트스토어", items: "조별 활동 보드게임 3세트", category: "재료비", amount: 54000, department: "중등부", date: "2026-03-21", memo: "친교 활동용 보드게임" },
  { storeName: "CGV 강남", items: "영화 관람권 20매", category: "기타", amount: 200000, department: "중등부", date: "2026-03-28", memo: "중등부 문화 활동" },
  { storeName: "김밥천국 역삼점", items: "김밥 20줄, 떡볶이 5인분", category: "식비", amount: 56000, department: "중등부", date: "2026-04-04", memo: "토요 모임 점심" },
  { storeName: "카카오택시", items: "택시비 3건", category: "교통비", amount: 45000, department: "중등부", date: "2026-04-11", memo: "심방 교통비" },
  { storeName: "쿠팡", items: "텀블러 20개 (새신자 선물)", category: "기타", amount: 80000, department: "중등부", date: "2026-04-13", memo: "부활절 새신자 선물" },
  { storeName: "올리브영", items: "손소독제, 마스크", category: "기타", amount: 28000, department: "중등부", date: "2026-04-18", memo: "위생용품 구입" },
  { storeName: "복사집 프린트올", items: "주보 300부, 포스터 10장", category: "인쇄/복사", amount: 45000, department: "중등부", date: "2026-04-25", memo: "중등부 부흥회 홍보물" },

  // ===== 고등부 (10개) =====
  { storeName: "yes24", items: "수련회 교재 30권", category: "재료비", amount: 180000, department: "고등부", date: "2026-03-03", memo: "봄 수련회 교재" },
  { storeName: "수련원 은혜의동산", items: "숙박 1박 30명", category: "숙박비", amount: 450000, department: "고등부", date: "2026-03-10", memo: "봄 수련회 숙박비" },
  { storeName: "수련원 식당", items: "식사 30명 x 3끼", category: "식비", amount: 270000, department: "고등부", date: "2026-03-10", memo: "수련회 식사비" },
  { storeName: "고속버스 단체권", items: "왕복 버스 30명", category: "교통비", amount: 300000, department: "고등부", date: "2026-03-10", memo: "수련회 교통비" },
  { storeName: "이마트 트레이더스", items: "간식, 음료 대량 구매", category: "식비", amount: 85000, department: "고등부", date: "2026-03-20", memo: "수련회 간식 준비" },
  { storeName: "악기사랑 악기점", items: "기타줄 5세트, 카포 3개", category: "재료비", amount: 35000, department: "고등부", date: "2026-03-27", memo: "찬양팀 악기 소모품" },
  { storeName: "도미노피자", items: "피자 라지 5판, 사이드 3개", category: "식비", amount: 115000, department: "고등부", date: "2026-04-03", memo: "고등부 환영회" },
  { storeName: "네이버페이", items: "MT 레크레이션 용품", category: "기타", amount: 42000, department: "고등부", date: "2026-04-10", memo: "MT 준비물" },
  { storeName: "투썸플레이스 교대점", items: "케이크 1개, 음료 12잔", category: "식비", amount: 78000, department: "고등부", date: "2026-04-17", memo: "졸업생 축하 모임" },
  { storeName: "온누리인쇄", items: "졸업 앨범 15부", category: "인쇄/복사", amount: 150000, department: "고등부", date: "2026-04-24", memo: "고등부 졸업 앨범 제작" },
];

async function createPage(expense: SampleExpense) {
  const response = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Notion-Version": API_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      parent: { database_id: DATABASE_ID },
      properties: {
        "항목": { title: [{ text: { content: expense.storeName } }] },
        "설명": { rich_text: [{ text: { content: expense.items } }] },
        "분류": { select: { name: expense.category } },
        "금액": { number: expense.amount },
        "부서": { select: { name: expense.department } },
        "집행날짜": { date: { start: expense.date } },
        "메모": { rich_text: [{ text: { content: expense.memo } }] },
        "수지": { select: { name: "지출" } },
      },
    }),
  });
  return response.json();
}

async function main() {
  console.log(`Starting to seed ${sampleData.length} expenses...\n`);

  let success = 0;
  let fail = 0;

  for (const expense of sampleData) {
    const result = await createPage(expense);
    if (result.id) {
      success++;
      console.log(
        `[${success}/${sampleData.length}] ${expense.department} - ${expense.storeName} (${expense.amount.toLocaleString()}원)`
      );
    } else {
      fail++;
      console.error(`FAIL: ${expense.department} - ${expense.storeName}: ${result.message}`);
    }
  }

  console.log(`\nResult: ${success} success, ${fail} failed out of ${sampleData.length} total`);
}

main().catch(console.error);
