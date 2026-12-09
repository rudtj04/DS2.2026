'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { EditableField, Paper } from '@/lib/types';
import { noteParts } from '@/lib/format';

type Form = Record<EditableField, string>;

const ROLES = ['주저자', '부저자', '공동저자', '확인 불가'];

function toForm(p: Paper): Form {
  return {
    title: p.title ?? '',
    authors: p.authors ?? '',
    journal: p.journal ?? '',
    volume_issue: p.volume_issue ?? '',
    pages: p.pages ?? '',
    pub_date: p.pub_date ?? '',
    doi: p.doi ?? '',
    issn: p.issn ?? '',
    author_role: p.author_role ?? '',
    author_keywords: p.author_keywords ?? '',
    topic_keywords: p.topic_keywords ?? '',
    topic_keywords_ko: p.topic_keywords_ko ?? '',
    main_topic: p.main_topic ?? '',
    review_note: p.review_note ?? '',
  };
}

function Card({ paper, onDone }: { paper: Paper; onDone: (id: number) => void }) {
  const [orig, setOrig] = useState<Form>(toForm(paper));
  const [form, setForm] = useState<Form>(toForm(paper));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const changed = (Object.keys(form) as EditableField[]).filter((k) => form[k] !== orig[k]);
  const dirty = changed.length > 0;

  function set(k: EditableField, v: string) {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save(review: boolean) {
    setBusy(true);
    setErr(null);
    try {
      const fields: Record<string, string> = {};
      changed.forEach((k) => (fields[k] = form[k]));
      const res = await fetch(`/api/papers/${paper.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields, review }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || '저장에 실패했습니다');
      if (review) {
        onDone(paper.id);
      } else {
        setOrig(form);
        setSaved(true);
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`"${paper.title ?? paper.source_file}" 논문 기록을 DB에서 삭제할까요?`)) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(`/api/papers/${paper.id}`, { method: 'DELETE' });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || '삭제에 실패했습니다');
      onDone(paper.id);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  const roleOptions = ROLES.includes(form.author_role) || !form.author_role ? ROLES : [form.author_role, ...ROLES];

  return (
    <div className="review-card">
      <div className="review-head">
        <span className="review-name">{paper.applicant_name}</span>
        <span className="review-file">{paper.source_file}</span>
      </div>

      {paper.review_note && (
        <div className="warn-box">
          <strong>⚠ 확인 사유</strong> · {noteParts(paper.review_note).join(' / ')}
        </div>
      )}

      <div className="field">
        <label className="field-label">논문 제목</label>
        <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} />
      </div>
      <div className="field">
        <label className="field-label">저자 목록</label>
        <input className="input" value={form.authors} onChange={(e) => set('authors', e.target.value)} />
      </div>

      <div className="grid4">
        <div className="field">
          <label className="field-label">학술지</label>
          <input className="input" value={form.journal} onChange={(e) => set('journal', e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label">발행연도/게재일</label>
          <input className="input" value={form.pub_date} onChange={(e) => set('pub_date', e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label">DOI</label>
          <input className="input" value={form.doi} onChange={(e) => set('doi', e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label">ISSN</label>
          <input className="input" value={form.issn} onChange={(e) => set('issn', e.target.value)} />
        </div>

        <div className="field">
          <label className="field-label">권호</label>
          <input className="input" value={form.volume_issue} onChange={(e) => set('volume_issue', e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label">페이지</label>
          <input className="input" value={form.pages} onChange={(e) => set('pages', e.target.value)} />
        </div>
        <div className="field span2">
          <label className="field-label">주제 요약</label>
          <input className="input" value={form.main_topic} onChange={(e) => set('main_topic', e.target.value)} />
        </div>

        <div className="field">
          <label className="field-label">지원자 역할</label>
          <select className="select" value={form.author_role} onChange={(e) => set('author_role', e.target.value)}>
            {!form.author_role && <option value="">(미정)</option>}
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field-label">저자 키워드</label>
          <input className="input" value={form.author_keywords} onChange={(e) => set('author_keywords', e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label">주제 키워드</label>
          <input className="input" value={form.topic_keywords} onChange={(e) => set('topic_keywords', e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label">검토 메모</label>
          <input className="input" value={form.review_note} onChange={(e) => set('review_note', e.target.value)} />
        </div>
      </div>

      {paper.role_evidence_quote && (
        <p className="hint" style={{ margin: '0 0 14px' }}>
          역할 근거: {paper.role_evidence_page ?? '?'}페이지 {paper.role_evidence_position ?? ''} — “{paper.role_evidence_quote}”
        </p>
      )}

      <div className="row">
        <button className="btn primary" disabled={busy} onClick={() => save(true)}>
          저장하고 검수 완료
        </button>
        <button className="btn" disabled={busy || !dirty} onClick={() => save(false)}>
          저장만
        </button>
        <button className="btn danger" disabled={busy} onClick={remove}>
          삭제
        </button>
        {saved && <span className="hint">저장했습니다.</span>}
        {err && <span style={{ color: 'var(--danger)' }}>{err}</span>}
      </div>
    </div>
  );
}

export default function ReviewClient({ initial }: { initial: Paper[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const reasons = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => noteParts(r.review_note).forEach((n) => m.set(n, (m.get(n) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows]);
  const byApplicant = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => m.set(r.applicant_name, (m.get(r.applicant_name) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows]);

  function done(id: number) {
    setRows((r) => r.filter((p) => p.id !== id));
    router.refresh(); // 사이드바 배지 갱신
  }

  return (
    <>
      <div className="card-title" style={{ fontSize: 15, margin: '10px 0 14px' }}>
        수기 확인 필요 · {rows.length}편
      </div>
      {rows.length > 0 && (
        <div className="card">
          <div className="card-title">한눈에 보기</div>
          <div className="summary-line">
            <span className="summary-key">지원자별</span>
            {byApplicant.map(([n, c]) => (
              <span key={n} className="pill">{n.split('_')[0]} {c}편</span>
            ))}
          </div>
          <div className="summary-line">
            <span className="summary-key">확인 사유</span>
            {reasons.length === 0 && <span className="hint">기록된 사유 없음</span>}
            {reasons.map(([n, c]) => (
              <span key={n} className="pill long">{n} · {c}</span>
            ))}
          </div>
        </div>
      )}
      {rows.length === 0 && <div className="card empty">확인이 필요한 논문이 없습니다.</div>}
      {rows.map((p) => (
        <Card key={p.id} paper={p} onDone={done} />
      ))}
    </>
  );
}
