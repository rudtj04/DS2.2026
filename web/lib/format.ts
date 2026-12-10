import type { Paper } from './types';

const NA_RE = /^(확인 불가|직접 확인 필요|검토 필요|null|n\/a|none)$/i;

export function isNA(v: string | null | undefined): boolean {
  return v === null || v === undefined || v.trim() === '' || NA_RE.test(v.trim());
}

export function yearOf(p: Paper): string | null {
  const m = (p.pub_date ?? '').match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : null;
}

export function splitList(v: string | null | undefined): string[] {
  if (isNA(v)) return [];
  return String(v)
    .split(/[,;·、，；]/)
    .map((x) => x.trim())
    .filter((x) => x && !NA_RE.test(x));
}

/** 화면에 보여 줄 키워드: 한국어 주제어 → 주제어 → 저자 키워드 순서 */
export function keywordsOf(p: Paper): string[] {
  const ko = splitList(p.topic_keywords_ko);
  if (ko.length) return ko;
  const en = splitList(p.topic_keywords);
  if (en.length) return en;
  return splitList(p.author_keywords);
}

/** 검색 대상 문자열(소문자) */
export function searchText(p: Paper, field: 'keyword' | 'author' | 'title'): string {
  if (field === 'author') return (p.authors ?? '').toLowerCase();
  if (field === 'title') return (p.title ?? '').toLowerCase();
  return [p.author_keywords, p.topic_keywords, p.topic_keywords_ko, p.main_topic]
    .filter((x) => !isNA(x))
    .join(' ')
    .toLowerCase();
}

export function displayName(applicant: string): string {
  return applicant;
}

/** review_note의 " / " 구분을 보기 좋게 */
export function noteParts(note: string | null): string[] {
  if (!note) return [];
  return note
    .split(' / ')
    .map((x) => x.trim())
    .filter(Boolean);
}
