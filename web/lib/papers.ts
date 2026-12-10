import { getPool } from './db';
import type { Paper } from './types';

export const PAPER_COLS = `id, title, authors, author_count, journal, volume_issue, pages, pub_date,
  doi, issn, author_role, role_evidence_quote, role_evidence_page, role_evidence_position,
  review_note, applicant_name, source_file, needs_review, author_keywords, topic_keywords,
  topic_keywords_ko, main_topic, manual_updated_at`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toPaper(r: any): Paper {
  const s = (v: unknown) => (v === null || v === undefined ? null : String(v));
  return {
    id: Number(r.id),
    title: s(r.title),
    authors: s(r.authors),
    author_count: r.author_count === null || r.author_count === undefined ? null : Number(r.author_count),
    journal: s(r.journal),
    volume_issue: s(r.volume_issue),
    pages: s(r.pages),
    pub_date: s(r.pub_date),
    doi: s(r.doi),
    issn: s(r.issn),
    author_role: s(r.author_role),
    role_evidence_quote: s(r.role_evidence_quote),
    role_evidence_page: s(r.role_evidence_page),
    role_evidence_position: s(r.role_evidence_position),
    review_note: s(r.review_note),
    applicant_name: String(r.applicant_name ?? ''),
    source_file: s(r.source_file),
    needs_review: Boolean(r.needs_review),
    author_keywords: s(r.author_keywords),
    topic_keywords: s(r.topic_keywords),
    topic_keywords_ko: s(r.topic_keywords_ko),
    main_topic: s(r.main_topic),
    manual_updated_at: r.manual_updated_at ? new Date(r.manual_updated_at).toISOString() : null,
  };
}

export async function getAllPapers(): Promise<Paper[]> {
  const r = await getPool().query(
    `SELECT ${PAPER_COLS} FROM public.papers ORDER BY applicant_name, source_file`,
  );
  return r.rows.map(toPaper);
}

export async function getReviewPapers(): Promise<Paper[]> {
  const r = await getPool().query(
    `SELECT ${PAPER_COLS} FROM public.papers WHERE needs_review = true ORDER BY applicant_name, source_file`,
  );
  return r.rows.map(toPaper);
}

export async function getReviewCount(): Promise<number | null> {
  try {
    const r = await getPool().query(
      `SELECT count(*)::int AS n FROM public.papers WHERE needs_review = true`,
    );
    return r.rows[0].n as number;
  } catch {
    return null;
  }
}
