# 설계도

## 시스템 구성

```mermaid
flowchart LR
  U[사용자 / 웹 Next.js] -->|ZIP 업로드| W[n8n Webhook<br/>paperagent-upload]
  W --> Z1[ZIP 해제<br/>지원자별 분리]
  Z1 --> Z2[PDF 분리]
  Z2 --> X[PDF 텍스트 추출]
  X --> L1[LLM 추출<br/>서지정보·저자·공동기여 문구]
  L1 --> C1[코드 후처리<br/>형식 정규화·쪽수 계산·이름 매칭·역할 규칙]
  C1 --> L2[LLM 검증<br/>의심 항목 확인]
  L2 --> CR[Crossref 보완<br/>DOI·ISSN·권호 등 빠진 값]
  CR --> DB[(Supabase PostgreSQL<br/>papers)]
  DB --> U
  DB --> XL[엑셀 출력]
```

## LLM과 코드의 역할 분리

| LLM | 코드 |
|---|---|
| 서지정보 추출, 공동기여 문구·저자 줄 추출, 의심 항목 검증 | 형식 정규화, 이름 매칭, 역할 규칙, 쪽수 계산, 저장, 엑셀 생성 |

같은 입력이면 같은 결과가 나오도록 temperature를 0으로 고정하고, 판정 근거(원문 문장·쪽·위치)를 DB에 남긴다.

## 처음 구상과 최종 구조

처음에는 4개 에이전트(추출·평가·검증·통합)를 구상했으나, 에이전트 수를 늘려도 정확도가 오르지 않는다는 실험 결과(91/89/89점)에 따라 LLM 단계 3개(추출·역할·검증)와 코드로 줄였다.

## n8n 노드 구성

Webhook → Compression(ZIP) → split_zips → Compression(ZIP) → split_pdfs → Extract from File → Basic LLM Chain(추출) → Code(후처리) → role_chain / role_calc → verify_chain / verify_merge → Crossref Needed / Lookup / Parse / Merge → Code → Insert rows(Postgres) → Execute SQL → Convert to File(XLSX)

## 데이터베이스

- n8n 자체 DB와 프로젝트 DB(`papers`)는 별개다.
- 프로젝트 DB는 Supabase PostgreSQL. 웹은 `pg`로 직접 연결하고, n8n은 Postgres 노드로 저장한다.
- 중복 방지: n8n 저장은 `(source_file, applicant_name)` 기준 upsert, DB에는 `(title, applicant_name)` 유일 제약이 있다.
