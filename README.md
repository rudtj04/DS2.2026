# PaperAgent

AI 기반 논문 정보 추출 결과를 조회·검색하고, 지원자별 연구 실적을 비교하며, 검토가 필요한 논문을 수동으로 보정하는 웹 애플리케이션입니다.

이 저장소는 **Next.js 웹 애플리케이션 소스**를 포함합니다. 논문 PDF 분석 자체는 별도로 운영하는 n8n 워크플로우가 수행하고, 추출 결과는 PostgreSQL의 `public.papers` 테이블에 저장됩니다.

## 주요 기능

### 1. ZIP 업로드 (`/`)
- ZIP 파일 선택 및 드래그 앤 드롭 업로드
- Next.js API를 통해 n8n Webhook으로 파일 전달
- 업로드 전후 PostgreSQL 논문 건수를 확인해 처리 완료 여부 표시

### 2. 전체 논문 DB (`/db`)
- 누적 논문·지원자·주저자·검수 필요 건수 표시
- 키워드, 저자, 논문 제목 검색
- 지원자 및 발행연도 필터
- 지원자별 논문 수와 저자 역할 비교
- 논문 상세 정보 및 역할 판정 근거 확인
- 검색 결과 또는 선택한 논문을 Excel로 내보내기

### 3. 검수 필요 (`/review`)
- `needs_review = true`인 논문 목록 표시
- 논문 제목, 저자, 학술지, 발행일, DOI, ISSN, 저자 역할, 키워드, 검토 메모 수정
- 수정값을 `manual_fields`에 기록하고 `manual_updated_at` 갱신
- 저장 후 검수 완료 처리 또는 논문 레코드 삭제

### 4. 화면 설정
- 라이트 모드 / 다크 모드 전환
- 검수 필요 논문 수를 사이드바에 표시

## 기술 스택

- Next.js 15 (App Router)
- React 19
- TypeScript
- PostgreSQL (`pg`)
- ExcelJS
- n8n Webhook 연동

## 시스템 구성

```text
사용자 브라우저
      │
      ▼
Next.js 웹 애플리케이션
  ├─ /              ZIP 업로드 화면
  ├─ /db            전체 논문 조회·검색·비교
  ├─ /review        수동 검수·수정
  └─ /api/*         업로드·통계·수정·엑셀 API
      │                         │
      │ ZIP 파일                │ SQL 조회·수정
      ▼                         ▼
 n8n Webhook  ───────────► PostgreSQL
      │                    public.papers
      ▼
 PDF 분리·텍스트 추출·AI 분석·Crossref 보완
```

## 실행 환경

- Node.js 20 이상
- npm
- PostgreSQL 또는 Supabase PostgreSQL
- ZIP 업로드 분석을 위한 n8n 인스턴스 및 활성화된 Webhook 워크플로우

## 설치 및 실행

### 1. 소스 다운로드 및 패키지 설치

```bash
npm ci
```

### 2. 환경변수 설정

`.env.example`을 `.env.local`로 복사합니다.

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS / Linux:

```bash
cp .env.example .env.local
```

`.env.local`을 열어 실제 접속 정보를 입력합니다.

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
N8N_WEBHOOK_URL=http://localhost:5678/webhook/paperagent-upload
```

- `DATABASE_URL`: 웹사이트가 조회·수정할 PostgreSQL 연결 문자열입니다. n8n에서 논문을 저장하는 DB와 반드시 동일해야 합니다.
- `N8N_WEBHOOK_URL`: n8n Webhook의 **Production URL**입니다. 워크플로우가 Active 상태여야 합니다.
- 비밀번호에 `@`, `#`, `/`, `%` 등 특수문자가 포함되어 있으면 URL 인코딩이 필요합니다.
- `.env.local`은 GitHub에 올리지 마세요.

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

### 4. 배포용 빌드 및 실행

```bash
npm run build
npm start
```

## n8n 연동 설정

웹사이트의 `/api/upload`는 업로드한 ZIP을 다음 형식으로 n8n에 전달합니다.

- HTTP Method: `POST`
- Webhook Path: `paperagent-upload`
- Binary Property Name: `paper`
- Response Mode: `Immediately` 또는 `On Received`
- URL: Webhook의 Production URL

n8n의 ZIP 처리 노드와 PDF 처리 노드는 입력 Binary Property 이름을 `paper`로 사용해야 합니다. OpenAI 및 PostgreSQL Credential은 n8n 환경에 맞게 직접 지정해야 합니다.

**중요:** 이 소스 버전은 `job_id` / `run_id` 진행상황 콜백을 사용하지 않습니다. 업로드 전후 `public.papers` 전체 건수를 비교하고, 새 레코드 수가 증가한 뒤 일정 시간 변하지 않으면 완료로 표시합니다. 따라서 n8n의 PostgreSQL Credential과 웹사이트의 `DATABASE_URL`은 같은 DB를 가리켜야 합니다.

현재 업로드 완료 감지는 전체 DB 건수 기반입니다. 동시에 여러 업로드를 진행하거나, 업로드 결과가 기존 레코드에 대한 upsert로만 반영되어 전체 건수가 증가하지 않는 경우에는 완료 표시가 정확하지 않을 수 있습니다.

## 데이터베이스 요구사항

웹 애플리케이션은 `public.papers` 테이블을 사용합니다. 아래 컬럼이 존재해야 합니다.

| 컬럼 | 용도 |
|---|---|
| `id` | 논문 레코드 ID |
| `title`, `authors`, `author_count` | 논문 제목 및 저자 정보 |
| `journal`, `volume_issue`, `pages`, `pub_date` | 학술지·권호·페이지·게재일 |
| `doi`, `issn` | 논문 식별 정보 |
| `author_role` | 지원자 저자 역할 |
| `role_evidence_quote`, `role_evidence_page`, `role_evidence_position` | 저자 역할 판정 근거 |
| `review_note`, `needs_review` | 검토 사유 및 검수 상태 |
| `applicant_name`, `source_file` | 지원자 및 원본 파일 정보 |
| `author_keywords`, `topic_keywords`, `topic_keywords_ko`, `main_topic` | 키워드 및 주제 정보 |
| `manual_fields`, `manual_updated_at` | 수동 수정값 및 수정 시각 |

기존 `papers` 테이블을 사용한다면 핵심 컬럼을 먼저 확인하세요. 수동 수정용 컬럼이 없다면 `db/001_manual_review_columns.sql`을 검토한 뒤 적용할 수 있습니다. 이 SQL은 두 컬럼만 추가하며 기존 논문 데이터를 삭제하지 않습니다.

## API 목록

| Method | Endpoint | 기능 |
|---|---|---|
| `POST` | `/api/upload` | ZIP 파일을 n8n Webhook으로 전달 |
| `GET` | `/api/stats` | 전체 논문 수 및 검수 필요 건수 조회 |
| `PATCH` | `/api/papers/:id` | 논문 필드 수정 및 검수 완료 처리 |
| `DELETE` | `/api/papers/:id` | 논문 레코드 삭제 |
| `POST` | `/api/export` | 선택한 논문을 Excel 파일로 내보내기 |

## 프로젝트 구조

```text
paperagent-web/
├─ app/
│  ├─ api/
│  │  ├─ export/route.ts
│  │  ├─ papers/[id]/route.ts
│  │  ├─ stats/route.ts
│  │  └─ upload/route.ts
│  ├─ db/page.tsx
│  ├─ review/page.tsx
│  ├─ globals.css
│  ├─ layout.tsx
│  └─ page.tsx
├─ components/
│  ├─ DbClient.tsx
│  ├─ DbError.tsx
│  ├─ ReviewClient.tsx
│  ├─ Sidebar.tsx
│  └─ UploadClient.tsx
├─ db/
│  └─ 001_manual_review_columns.sql
├─ docs/
│  ├─ DATABASE.md
│  └─ N8N_INTEGRATION.md
├─ lib/
│  ├─ db.ts
│  ├─ format.ts
│  ├─ papers.ts
│  └─ types.ts
├─ .env.example
├─ .gitignore
├─ next.config.mjs
├─ package.json
└─ package-lock.json
```

## GitHub에 게시하기

GitHub 저장소 생성 및 업로드 절차는 [`docs/GITHUB_PUBLISH.md`](docs/GITHUB_PUBLISH.md)에 정리했습니다. 저장소를 새로 만들 때는 빈 저장소로 생성하고, README / `.gitignore` / License 자동 생성 옵션은 선택하지 않는 것을 권장합니다.

## 보안 및 운영 주의사항

- 현재 버전에는 로그인 및 사용자 권한 관리가 구현되어 있지 않습니다.
- 수정 및 삭제 API가 인증 없이 호출될 수 있으므로 인터넷에 공개 배포하지 마세요.
- 로컬 PC 또는 접근이 제한된 내부 네트워크에서 사용하세요.
- `.env.local`, DB 비밀번호, API 키, n8n Credential 정보는 저장소에 커밋하지 마세요.
- 운영 DB에 SQL을 적용하기 전 백업하고, 별도 테스트 DB에서 먼저 확인하세요.

## 테스트 상태

이 제출 패키지는 첨부된 소스코드를 기준으로 정리한 버전입니다. 패키지 설치 및 빌드 검증은 실행 환경의 npm 패키지 다운로드 제한으로 완료하지 못했습니다. 실제 실행 전 `npm ci`와 `npm run build`를 수행해야 합니다.

