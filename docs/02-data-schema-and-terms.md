# 데이터 샘플·스키마·이용 조건

## 1. `papers` 테이블 (프로젝트 DB)

| 컬럼 | 의미 |
|---|---|
| id | 행 식별자 |
| title | 논문 제목 |
| authors | 저자 목록 (쉼표로 구분) |
| author_count | 전체 저자 수 |
| journal | 학술지/학회명 |
| volume_issue | 권(호) |
| pages | 쪽수 |
| pub_date | 게재일 |
| doi | DOI |
| issn | ISSN |
| applicant_match | 지원자가 저자 목록에 포함되는지 |
| matched_author | 논문에 실제로 적힌 지원자 이름 표기 |
| author_role | 지원자 역할 (주저자 / 부저자 / 공동저자 / 확인 불가) |
| role_evidence_quote / role_evidence_page / role_evidence_position | 역할 판단 근거 원문, 쪽, 위치 |
| review_note | 검토 사유 (` / `로 구분) |
| needs_review | 사람이 확인해야 하는지 (true/false) |
| applicant_name | 지원자 (예: `홍길동_Gildong Hong`) |
| source_file | 원본 PDF 파일명 |
| run_id | 실행 식별자 |
| raw_llm_json | LLM 원본 출력 |
| author_keywords / topic_keywords / topic_keywords_ko / main_topic | 키워드·주제 |
| manual_fields | 사람이 수정한 필드 기록 (jsonb) |
| manual_updated_at | 수정 시각 (timestamptz) |

유일 제약: `(title, applicant_name)`, `(applicant_name, source_file)`.
값을 찾지 못하면 `확인 불가`, 직접 확인이 필요하면 `직접 확인 필요`로 저장한다.

## 2. 엑셀 출력 열

논문명, 저자목록, 저자수, 저널이름, 권호, 페이지, 게재일, DOI, ISSN, 지원자_역할, 역할_근거, 지원자
(교수님 양식의 AM~BA 열 구조를 기준으로 한 것이며, 원본 양식 대조는 최종 확정 전 확인 항목이다.)

## 3. 데이터 샘플

아래는 **형식을 보여 주기 위한 가상 예시**이며 실제 지원자·논문 정보가 아니다.

| title | authors | author_count | journal | volume_issue | pages | pub_date | doi | author_role | needs_review |
|---|---|---|---|---|---|---|---|---|---|
| (예시) A Study on Example Methods | Gildong Hong, Example Kim, Sample Lee | 3 | Journal of Example Studies | 12(3) | 45-58 | 2021-06 | 10.0000/example.0001 | 주저자 | false |
| (예시) 예시 논문 제목 | 홍길동, 김예시 | 2 | 확인 불가 | 확인 불가 | 확인 불가 | 2020 | 직접 확인 필요 | 확인 불가 | true |

실제 데이터는 지원자별 심사용 논문(비공개)이라 저장소에 포함하지 않는다.

## 4. 이용 조건

- 입력 논문은 교수님이 제공한 지원자 심사 자료로, 캡스톤디자인 수행 목적으로만 사용했다. 저장소·발표자료에 원본 PDF와 지원자 개인정보를 공개하지 않는다.
- 논문 첫 쪽 텍스트가 외부 LLM API와 Crossref API로 전송된다. 외부 전송 허용 여부와 이용 범위는 [ ] 교수님/학교 확인 완료 [ ] 확인 필요 — (팀에서 확인 후 표시)
- 공용 DB 비밀번호와 API 키는 저장소에 포함하지 않으며, 프로젝트 종료 후 폐기·교체한다.
- 웹에는 로그인이 없으므로 외부에 공개하지 않는다.
- 이 저장소의 소스코드 이용 조건: (팀에서 정한 라이선스를 기입. 정하지 않았다면 "과제 제출용, 별도 허락 없이 재배포 금지")
