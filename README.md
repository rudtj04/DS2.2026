# PaperAgent 공개 서비스

기존 PaperAgent 화면과 기능을 유지하면서 Supabase Auth 로그인/회원가입을 추가한 Next.js 서비스입니다.

## 서비스 동작
- 누구나 이메일과 비밀번호로 회원가입할 수 있습니다.
- 로그인한 사용자만 업로드, 전체 DB, 검수 화면과 API를 이용할 수 있습니다.
- 모든 로그인 사용자는 동일한 `public.papers` PostgreSQL 테이블을 공유합니다.
- ZIP 업로드는 n8n Production Webhook으로 전달하며 binary 필드명은 `paper`를 사용합니다.
- PDF 원본 저장 기능은 포함하지 않습니다.
- 논문 수정/검수 완료는 로그인 사용자에게 허용됩니다. 영구 삭제는 `ADMIN_EMAILS`에 지정된 관리자만 가능합니다.

## 로컬 실행
1. Node.js 20 이상을 설치합니다.
2. 프로젝트 루트에서 `.\setup-env.ps1`을 실행합니다. `.env.local`이 없으면 생성하고, 기존 파일이 있으면 누락된 환경변수만 추가한 뒤 메모장을 엽니다. 기존 DB 비밀번호와 n8n 주소는 덮어쓰지 않습니다.
3. `.env.local`에서 다음 값을 채웁니다.
   - `DATABASE_URL`: Supabase PostgreSQL 연결 문자열. 실제 DB 비밀번호를 입력합니다. 비밀번호에 `@`, `#`, `/`, `:` 등 특수문자가 있으면 URL 인코딩해야 합니다.
   - `N8N_WEBHOOK_URL`: n8n의 Production Webhook URL. 로컬 테스트에서는 `http://localhost:5678/webhook/paperagent-upload`를 사용합니다.
   - `NEXT_PUBLIC_SUPABASE_URL`: Supabase Project URL.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon public key 또는 publishable key. `service_role`/secret key를 넣지 않습니다.
   - `ADMIN_EMAILS`: 논문 영구 삭제를 허용할 관리자 이메일.
4. `npm.cmd install`
5. `npm.cmd run dev`
6. `http://localhost:3000`에 접속해 회원가입합니다.

## Supabase Auth 설정
Supabase Dashboard → Authentication → URL Configuration에서 다음을 설정합니다.
- Site URL: 로컬 테스트는 `http://localhost:3000`, 외부 배포 후에는 실제 HTTPS 도메인.
- Redirect URLs: `http://localhost:3000/login` 및 외부 배포 도메인의 `/login` 주소.
- 이메일 인증을 켜 두는 것을 권장합니다. 인증 메일의 링크는 `/login`으로 돌아옵니다.

## 외부 배포
이 프로젝트는 Next.js 애플리케이션입니다. 배포 플랫폼에서 GitHub 저장소를 연결하고 Node.js 20 이상 환경을 사용합니다.
- Build command: `npm run build`
- Start command: `npm run start`
- 환경변수: `.env.example`에 기재된 값을 배포 플랫폼의 환경변수 설정에 등록합니다.
- `N8N_WEBHOOK_URL`: 배포된 웹사이트 서버에서 접근 가능한 n8n HTTPS Production Webhook URL을 입력합니다. `localhost` 주소는 외부 서버에서 사용할 수 없습니다.
- 배포 후 실제 HTTPS 도메인을 Supabase Auth의 Site URL과 Redirect URLs에 추가합니다.
- 회원가입, 로그인, ZIP 업로드, 전체 DB 조회, 검수 저장, 엑셀 추출을 각각 테스트합니다.

## 보안 주의
- `DATABASE_URL`은 서버 전용이며 브라우저에 노출하지 않습니다.
- Supabase `service_role` 키는 사용하지 않습니다. Auth 공개 키만 사용합니다.
- `.env.local`은 `.gitignore` 및 `.dockerignore` 대상입니다.
- 공용 DB이므로 로그인한 사용자는 같은 논문 데이터를 봅니다. 삭제는 관리자 이메일만 허용합니다.
- 공개 가입을 켜면 누구나 계정을 만들 수 있습니다. 실제 운영 전 Supabase Auth의 이메일 인증, CAPTCHA/가입 제한, 백업 및 DB 용량을 확인하세요.

## 화면 레이아웃 수정
- 업로드/전체 DB/검수 화면은 `app/(workspace)/` 경로만 사용합니다.
- 루트 `app/page.tsx`, `app/db/page.tsx`, `app/review/page.tsx` 중복 파일을 제거해 WorkspaceLayout의 사이드바가 실제 화면에 적용되도록 정리했습니다.
- 900px 이하 화면에서는 사이드바가 상단 메뉴로 전환됩니다.
