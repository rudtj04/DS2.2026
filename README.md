# PaperAgent

AI 기반 논문 분석 결과를 조회·검색하고, 지원자별 연구 실적을 비교하며, 검토가 필요한 논문을 수동으로 보정하는 웹 애플리케이션입니다.

이 저장소에는 **Next.js 웹 애플리케이션**이 포함됩니다. PDF 분리·텍스트 추출·AI 분석은 별도로 운영하는 n8n 워크플로우가 수행하며, 결과는 PostgreSQL의 public.papers 테이블에 저장됩니다.

## 주요 기능

- **ZIP 업로드 (/)**: ZIP 파일을 n8n Webhook으로 전달하고 DB 건수 변화를 확인합니다.
- **전체 논문 DB (/db)**: 논문·지원자·주저자·검수 현황 조회, 저자/제목/키워드 검색, 지원자·발행연도 필터, Excel 내보내기를 지원합니다.
- **검수 필요 (/review)**: 검토 대상 논문의 서지정보와 판정 근거를 수정하고, 검수 완료 또는 삭제 처리합니다.
- **화면 설정**: 라이트/다크 모드 및 사이드바 검수 건수 표시를 지원합니다.

## 기술 스택

- Next.js 15 (App Router), React 19, TypeScript
- PostgreSQL (pg), ExcelJS
- n8n Webhook

## 동작 구조

~~~text
Browser → Next.js → n8n Webhook → PDF 분석 워크플로우
             ↕                         ↓
         PostgreSQL ←───────────────────┘
          public.papers
~~~

## 실행 환경 및 설치

필요 환경: Node.js 20 이상, npm, PostgreSQL, ZIP 분석용 n8n 인스턴스.

1. 의존성 설치

~~~bash
npm ci
~~~

2. 환경변수 파일 생성

Windows PowerShell:

~~~powershell
Copy-Item .env.example .env.local
~~~

macOS / Linux:

~~~bash
cp .env.example .env.local
~~~

3. .env.local에 실제 접속 정보를 입력

~~~env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
N8N_WEBHOOK_URL=http://localhost:5678/webhook/paperagent-upload
~~~

- DATABASE_URL은 n8n이 논문을 저장하는 PostgreSQL과 동일한 DB를 가리켜야 합니다.
- N8N_WEBHOOK_URL에는 활성화된 n8n Webhook의 Production URL을 입력합니다.
- 실제 비밀번호와 토큰은 .env.local에만 저장하고 GitHub에 올리지 마세요.

4. 개발 서버 실행

~~~bash
npm run dev
~~~

브라우저에서 http://localhost:3000 을 엽니다.

배포용 빌드는 다음 명령으로 확인합니다.

~~~bash
npm run build
npm start
~~~

## n8n Webhook 설정

- Method: POST
- Path: paperagent-upload
- Binary Property Name: paper
- Response Mode: Immediately 또는 On Received
- Production URL 사용 및 워크플로우 Active 상태 필요

이 소스는 job_id/run_id 진행상황 콜백을 사용하지 않습니다. 업로드 전후 public.papers 전체 건수를 8초 간격으로 확인하고, 새 레코드 수가 증가한 뒤 일정 시간 변하지 않으면 완료로 표시합니다. 동시 업로드나 기존 레코드 upsert처럼 전체 건수가 증가하지 않는 작업에서는 완료 표시가 정확하지 않을 수 있습니다.

## 데이터베이스

애플리케이션은 기존 public.papers 테이블을 사용하며, 메인 테이블을 자동 생성하지 않습니다. id, title, authors, journal, pub_date, doi, issn, author_role, role_evidence_*, applicant_name, source_file, needs_review 및 키워드 관련 컬럼이 필요합니다.

수동 검수 기능에는 manual_fields (jsonb)와 manual_updated_at (timestamptz)가 필요합니다. 누락된 경우 DB 백업 후 db/001_manual_review_columns.sql을 검토해 적용하세요. 자세한 내용은 docs/DATABASE.md를 참고하세요.

## 프로젝트 구조

~~~text
app/          페이지 및 API 라우트
components/   업로드·DB·검수 UI
lib/          DB 연결, 데이터 조회, 타입 및 포맷 유틸리티
db/           수동 검수용 SQL
docs/         DB 및 n8n 연동 문서
~~~

## 보안 및 테스트 주의사항

- 현재 버전에는 로그인 및 사용자 권한 관리가 없습니다. 인터넷에 공개 배포하지 말고 로컬 또는 접근이 제한된 내부 네트워크에서 사용하세요.
- .env.local, DB 비밀번호, API 키, n8n Credential은 커밋하지 마세요.
- 운영 DB에 SQL을 적용하기 전에 백업하고 테스트 DB에서 먼저 확인하세요.
- 이 제출 소스는 패키지 설치 및 빌드 검증이 완료되지 않았습니다. 실행 환경에서 npm ci와 npm run build를 확인해야 합니다.

연동 세부사항은 docs/N8N_INTEGRATION.md, docs/DATABASE.md를 참고하세요.
