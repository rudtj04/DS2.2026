# PaperAgent 웹 (Next.js)

n8n 워크플로우(`paperagent-upload` 웹훅)와 Supabase `papers` 테이블 위에 올린 화면.
업로드 / 전체 DB(검색·지원자 비교·엑셀 추출) / 검수 필요(수기 수정) 3페이지.

## 실행
1. Node 20 이상 설치 후 이 폴더에서 `npm install`
2. `.env.example`을 `.env.local`로 복사하고 값 채우기
   - `DATABASE_URL`: Supabase session pooler 주소 (`[비밀번호]` 자리에 실제 비밀번호)
   - `N8N_WEBHOOK_URL`: 기본 `http://localhost:5678/webhook/paperagent-upload`
     (n8n 워크플로우가 **Active** 상태여야 함. 테스트용 URL `/webhook-test/...`이 아님)
3. `npm run dev` → http://localhost:3000

## 구조
- `/` 업로드: ZIP → `/api/upload` → n8n 웹훅(바이너리 필드명 `paper`)
- `/db` 전체 DB: 키워드/저자/논문명 검색, 지원자·연도 필터, 지원자 비교, 선택 엑셀 추출
- `/review` 검수 필요: `needs_review=true` 논문 수정 후 저장(수정값은 `manual_fields`에도 기록), 삭제
- 엑셀 열: 논문명, 저자목록, 저자수, 저널이름, 권호, 페이지, 게재일, DOI, ISSN, 지원자_역할, 역할_근거, 지원자

## 주의
- 로그인이 없다. 외부 공개 배포 금지 (로컬 실행 또는 학교망 내부용).
- `.env.local`은 커밋하지 말 것.
