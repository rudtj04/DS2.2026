# PaperAgent — AI 에이전트 기반 논문 평가·분류 자동화 시스템

교수 채용·재임용 심사에서 지원자별 논문 PDF를 검토하는 작업을 자동화하는 시스템이다.
논문 PDF(ZIP)를 올리면 서지정보와 저자 역할을 추출·검증해 DB에 쌓고, 웹에서 검색·비교·수정하고, 교수님 양식의 엑셀로 내려받는다.

- 팀: 2조 (한미송, 남경서, 박하늘) — 캡스톤디자인2
- AI 결과는 최종 심사 결과가 아니다. 불확실한 값은 `검토 필요`로 표시하고 사람이 확인한다.
- 점수 산정은 평가 기준이 확정되지 않아 의도적으로 제외했다.

## 전체 흐름

```
웹(Next.js) ── ZIP 업로드 ──> n8n Webhook ──> PDF 분리/텍스트 추출
   ▲                                              │
   │                                    LLM 추출 → 코드 후처리 → 역할 분석 → 검증
   │                                              │
   │                                         Crossref 보완
   │                                              ▼
   └── 검색·비교·수정·엑셀 ◀──────── Supabase(PostgreSQL) `papers`
```

자세한 구조: [docs/01-architecture.md](docs/01-architecture.md)

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `web/` | Next.js 웹 (업로드 / 전체 DB / 검수 필요) |
| `n8n/` | n8n 워크플로우 JSON (`paperagent_workflow_02_A3_1208.json`) |
| `docs/` | 설계도, 데이터 스키마·이용 조건, 테스트 로그, AI·외부 코드 활용 내역 |
| `tools/` | 정확도 측정 스크립트 |
| `screens/` | 실행 화면 캡처 |

## 실행 방법

사전 준비: Docker, Node 20 이상, n8n(Docker), PostgreSQL(Supabase 등)

1. n8n에서 `n8n/paperagent_workflow_02_A3_1208.json`을 import하고, 크레덴셜(LLM API, Postgres)을 본인 값으로 연결한 뒤 **Publish** 한다.
2. DB에 `papers` 테이블을 만든다. 컬럼은 [docs/02-data-schema-and-terms.md](docs/02-data-schema-and-terms.md) 참고.
3. 웹 실행
   ```bash
   cd web
   cp .env.example .env.local   # DATABASE_URL, N8N_WEBHOOK_URL 채우기
   npm install
   npm run dev                   # http://localhost:3000
   ```

API 키와 DB 비밀번호는 코드에 넣지 않고 n8n Credentials와 `.env.local`에만 둔다. `.env.local`은 저장소에 올리지 않는다.

## 웹 기능

- 업로드: 지원자별 ZIP 업로드, 처리 중 경과 시간 표시, 완료 시 추가된 논문 수 표시
- 전체 DB: 누적 요약, 지원자별 요약표, 키워드·저자·논문명 검색, 지원자·연도 필터, 논문 상세(역할 근거 원문)
- 지원자 비교: 논문 수·발행 기간·역할별 논문 수(차트)·키워드·논문 목록 나란히 비교
- 검수 필요: 검토 사유별 정리, 값 수정 후 저장(수정 이력은 `manual_fields`), 삭제
- 엑셀 출력: 선택 지원자 / 선택 논문 / 검색 결과 (11개 평가 열 + 지원자)

## 실행 화면

`screens/` 폴더 참고.

| 화면 | 파일 |
|---|---|
| 업로드 | `screens/01-upload.png` |
| 전체 DB | `screens/02-db.png` |
| 키워드 검색 | `screens/03-search.png` |
| 지원자 비교 | `screens/04-compare.png` |
| 검수 필요 | `screens/05-review.png` |

## 성능 (측정 범위 내)

개발에 쓰지 않은 시험셋 20편, 176칸 기준 엄격 96.6% / 관대 98.3%. 표본이 작고 표시 없는 오답이 176칸 중 2칸 있었다.
측정 조건과 한계는 [docs/03-test-log.md](docs/03-test-log.md)에 있다.

## 한계

- 저자 역할은 저자 순서에 기반한 임시 규칙이며 교수님 기준이 확정되면 다시 맞춰야 한다.
- 스캔본 PDF는 OCR 단계가 없어 글자층이 없으면 자동 처리되지 않는다.
- 로그인이 없다. 외부 공개 배포하지 않는다.
- 검색은 키워드가 정확히 일치해야 한다(동의어 처리 없음).

## 이용 조건

[docs/02-data-schema-and-terms.md](docs/02-data-schema-and-terms.md)의 "이용 조건" 참고. 심사 자료는 이 저장소에 포함하지 않는다.
