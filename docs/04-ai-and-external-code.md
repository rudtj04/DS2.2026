# 외부 코드 및 AI 활용 내역

## 1. 서비스 안에서 쓰는 AI

| 용도 | 모델 | 설정 |
|---|---|---|
| 서지정보 추출, 역할 분석, 검증 (n8n 노드 3개) | gemini-3.1-flash-lite | temperature 0 |

- 연결 방식(학교 AI 플랫폼 / 직접 API)과 외부 전송 허용 여부: (팀에서 확인 후 기입)
- 실험 비교용으로만 사용한 모델: DeepSeek flash, Claude Haiku, GPT mini (최종 구성에는 사용하지 않음)
- AI는 값을 추출·검증하고, 형식 정규화·역할 규칙·저장·엑셀 생성은 코드가 한다. 점수 산정은 하지 않는다.

## 2. 개발 과정에서 사용한 AI 도구

- Claude(Anthropic): 시스템 구조 검토, 웹(Next.js) 코드 작성과 수정, n8n 워크플로우 설계 검토, 정확도 측정 스크립트와 정답표 초안 작성, 발표 대본 작성 보조.
- 사람이 한 일: 요구 사항과 설계 결정, n8n·Docker·DB 환경 구축과 실행, 코드 실행과 동작 확인, 정답표의 PDF 원문 대조 검수, 결과 해석과 발표.
- AI가 쓴 코드와 문서는 팀이 직접 실행·검토한 뒤 사용했다.

## 3. 외부 소프트웨어·서비스

| 이름 | 용도 | 라이선스/조건 |
|---|---|---|
| n8n | 워크플로우 실행 (Docker) | Sustainable Use License (fair-code) |
| Docker | n8n 실행 환경 | — |
| Supabase / PostgreSQL | 프로젝트 DB | 서비스 약관, PostgreSQL License |
| Crossref REST API | DOI·ISSN 등 서지정보 보완 | 공개 API |
| Next.js, React | 웹 프레임워크 | MIT |
| pg | PostgreSQL 클라이언트 | MIT |
| exceljs | 엑셀 파일 생성 | MIT |
| TypeScript | 언어 | Apache-2.0 |
| openpyxl | 측정 스크립트 | MIT |

정확한 버전은 `web/package.json`을 따른다.

## 4. 참고한 자료

- 초기 n8n 워크플로우 구성은 팀원이 먼저 만든 워크플로우의 노드 구성을 참고했고, 이후 팀 환경에 맞게 새로 구성했다.
- 웹 화면 디자인은 팀이 정한 PaperAgent 화면 시안을 따랐다.
