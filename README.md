# 교회 여름수련회 회계 관리 시스템

영수증 사진을 찍으면 Claude AI가 자동으로 인식해 Notion DB에 지출 내역을 등록하는 모바일 친화적 웹앱입니다.

## 주요 기능

- 📸 **영수증 OCR**: 카메라로 영수증을 찍으면 Claude가 상호명·항목·금액·날짜를 자동 추출
- 📝 **수동 입력 + 보정**: OCR 결과를 사용자가 확인·수정 가능
- 📊 **대시보드**: 부서별·분류별 지출 합계와 비율 시각화
- 🗂️ **Notion 연동**: 모든 데이터가 Notion DB에 저장되어 별도 가공·공유 가능
- 📱 **모바일 우선 UI**: 현장에서 바로 사용 가능

## 기술 스택

- **프레임워크**: Next.js 16 (App Router) + React 19 + TypeScript
- **스타일**: Tailwind CSS v4
- **AI**: Anthropic Claude (영수증 OCR)
- **DB**: Notion API
- **파일 스토리지**: Vercel Blob (운영) / 로컬 파일시스템 (개발)
- **배포**: Vercel

## 빠른 시작

### 1. 저장소 클론 & 의존성 설치

```bash
git clone https://github.com/oogisoogi/church-accounting.git
cd church-accounting
npm install
```

### 2. Notion DB 준비

[Notion](https://www.notion.so)에서 새 데이터베이스를 만든 후, 아래 속성을 정확히 동일한 이름·타입으로 추가하세요.

| 속성명 | 타입 | 옵션 (Select인 경우) |
|--------|------|----------------------|
| `항목` | Title | — |
| `설명` | Text (Rich text) | — |
| `분류` | Select | 식비, 교통비, 숙박비, 재료비, 인쇄/복사, 기타 |
| `금액` | Number | — |
| `부서` | Select | 아동부, 중등부, 고등부, 기타 (자유롭게 변경 가능) |
| `집행날짜` | Date | — |
| `메모` | Text (Rich text) | — |
| `수지` | Select | 지출 (필요 시 수입 등 추가) |
| `영수증파일/사진` | Files & media | — |

> ⚠️ 속성 이름이 정확히 일치해야 합니다. 한 글자라도 다르면 등록이 실패합니다.

부서/분류 옵션은 자유롭게 바꿀 수 있지만, `src/lib/constants.ts`도 함께 수정해야 폼 select에 반영됩니다.

#### Notion API 통합 만들기

1. https://www.notion.so/my-integrations 에서 "New integration" 생성
2. 발급된 **Internal Integration Token**을 복사 (`NOTION_API_KEY`로 사용)
3. 위에서 만든 데이터베이스를 열고 우측 상단 ⋯ → "Connect to" → 방금 만든 integration 선택
4. 데이터베이스 URL의 32자리 ID를 복사 (`NOTION_DATABASE_ID`로 사용)
   - URL 예: `https://www.notion.so/workspace/<DATABASE_ID>?v=...`

### 3. Anthropic API 키 발급

1. https://console.anthropic.com 가입 후 API 키 발급
2. `ANTHROPIC_API_KEY`로 사용

### 4. 환경변수 설정

`.env.local.example`을 복사해 `.env.local`을 만들고 실제 값을 채워넣으세요.

```bash
cp .env.local.example .env.local
```

```env
NOTION_API_KEY=secret_xxxxxxxxxxxxx
NOTION_DATABASE_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
```

> 🔒 **`.env.local`은 절대 Git에 커밋하지 마세요.** `.gitignore`에 이미 등록되어 있습니다.

### 5. 개발 서버 실행

```bash
npm run dev
```

http://localhost:3000 접속 → 영수증 촬영 → 등록 테스트.

## Vercel 배포

### 1. Vercel 프로젝트 연결

```bash
npm i -g vercel
vercel
```

또는 https://vercel.com 에서 GitHub 저장소를 import.

### 2. 환경변수 등록

Vercel 대시보드 → Project → Settings → Environment Variables 에서 위 3개 키를 모두 등록.

### 3. Vercel Blob 활성화 (영수증 이미지 저장용)

운영 환경에서는 영수증 이미지를 Vercel Blob에 저장합니다.

1. Vercel 대시보드 → Storage → Create → Blob
2. 프로젝트와 연결하면 `BLOB_READ_WRITE_TOKEN` 환경변수가 자동 추가됨

### 4. 배포

```bash
vercel --prod
```

또는 GitHub에 push하면 자동 배포됩니다.

## 프로젝트 구조

```
src/
├── app/
│   ├── api/
│   │   ├── expenses/      # 지출 등록·조회 API
│   │   ├── ocr/           # Claude OCR 호출 API
│   │   ├── upload/        # 영수증 업로드 (Vercel Blob)
│   │   ├── files/         # 로컬 개발용 파일 서빙
│   │   ├── summary/       # 대시보드 통계 API
│   │   └── setup/         # Notion DB 초기 설정 (주의: select 옵션 덮어쓰기)
│   ├── layout.tsx
│   └── page.tsx           # 메인 페이지 (탭 네비게이션)
├── components/
│   ├── ExpenseForm.tsx    # 영수증 촬영 + 지출 입력 폼
│   ├── ExpenseList.tsx    # 지출 내역 목록
│   └── Dashboard.tsx      # 부서별/분류별 통계
└── lib/
    ├── notion.ts          # Notion API 래퍼
    ├── ocr.ts             # Claude OCR 래퍼
    └── constants.ts       # 부서/분류 상수
```

## 자주 묻는 질문

### Q. Notion DB의 "수지" 속성은 왜 필요한가요?

수입과 지출을 같은 DB에서 함께 관리할 수 있도록 한 구분 컬럼입니다. 본 앱은 지출만 등록하지만, Notion에서 수동으로 수입 항목을 추가해 통합 관리할 수 있습니다.

### Q. 분류·부서 옵션을 바꾸고 싶어요.

1. Notion DB의 select 옵션 수정
2. `src/lib/constants.ts`의 `CATEGORIES`, `DEPARTMENTS` 동일하게 수정
3. 재배포

### Q. "Notion DB 초기 설정" 버튼은 무엇인가요?

대시보드 하단의 setup 버튼은 Notion DB의 속성을 일괄 생성합니다. **이미 데이터가 있는 운영 DB에 실행하면 select 옵션이 덮어쓰기되어 기존 데이터가 손상될 수 있습니다.** 최초 1회만 사용하세요.

### Q. 영수증 이미지가 안 올라가요.

- 로컬 개발: `uploads/` 폴더에 저장됩니다 (gitignore 처리됨)
- 운영: Vercel Blob 토큰(`BLOB_READ_WRITE_TOKEN`)이 등록되어 있는지 확인

## 라이선스

MIT License — 자유롭게 사용·수정·배포 가능합니다. 자세한 내용은 [LICENSE](LICENSE) 참조.

## 기여

이슈와 PR을 환영합니다. 본 프로젝트는 특정 교회의 여름수련회 회계 처리를 위해 만들어졌으나, 다른 단체에서도 자유롭게 fork해 사용·수정해 주세요.
