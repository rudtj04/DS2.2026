export type Paper = {
  id: number;
  title: string | null;
  authors: string | null;
  author_count: number | null;
  journal: string | null;
  volume_issue: string | null;
  pages: string | null;
  pub_date: string | null;
  doi: string | null;
  issn: string | null;
  author_role: string | null;
  role_evidence_quote: string | null;
  role_evidence_page: string | null;
  role_evidence_position: string | null;
  review_note: string | null;
  applicant_name: string;
  source_file: string | null;
  needs_review: boolean;
  author_keywords: string | null;
  topic_keywords: string | null;
  topic_keywords_ko: string | null;
  main_topic: string | null;
  manual_updated_at: string | null;
};

export const EDITABLE_FIELDS = [
  'title',
  'authors',
  'journal',
  'volume_issue',
  'pages',
  'pub_date',
  'doi',
  'issn',
  'author_role',
  'author_keywords',
  'topic_keywords',
  'topic_keywords_ko',
  'main_topic',
  'review_note',
] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];
export type EditablePatch = Partial<Record<EditableField, string>>;
