'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Paper } from '@/lib/types';
import { isNA, keywordsOf, noteParts, searchText, yearOf } from '@/lib/format';

type Field = 'keyword' | 'author' | 'title';

async function download(ids: number[], name: string, onError: (m: string) => void) {
  try {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, name }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => null);
      throw new Error(j?.error || '엑셀 생성에 실패했습니다');
    }
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  } catch (e) {
    onError((e as Error).message);
  }
}

export default function DbClient({ rows }: { rows: Paper[] }) {
  const router = useRouter();
  const [field, setField] = useState<Field>('keyword');
  const [q, setQ] = useState('');
  const [applicant, setApplicant] = useState('');
  const [year, setYear] = useState('');
  const [selApp, setSelApp] = useState<Set<string>>(new Set());
  const [selPaper, setSelPaper] = useState<Set<number>>(new Set());
  const [compare, setCompare] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [detail, setDetail] = useState<Paper | null>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (compare) compareRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [compare]);

  const applicants = useMemo(() => [...new Set(rows.map((r) => r.applicant_name))].sort(), [rows]);
  const years = useMemo(
    () => [...new Set(rows.map((r) => yearOf(r)).filter((y): y is string => !!y))].sort().reverse(),
    [rows],
  );

  const stats = useMemo(
    () => ({
      total: rows.length,
      applicants: applicants.length,
      first: rows.filter((r) => r.author_role === '주저자').length,
      review: rows.filter((r) => r.needs_review).length,
    }),
    [rows, applicants],
  );

  const summary = useMemo(() => {
    return applicants.map((name) => {
      const ps = rows.filter((r) => r.applicant_name === name);
      const ys = ps.map((p) => yearOf(p)).filter((y): y is string => !!y).sort();
      return {
        name,
        count: ps.length,
        first: ps.filter((p) => p.author_role === '주저자').length,
        second: ps.filter((p) => p.author_role === '부저자').length,
        co: ps.filter((p) => p.author_role === '공동저자').length,
        review: ps.filter((p) => p.needs_review).length,
        period: ys.length ? (ys[0] === ys[ys.length - 1] ? ys[0] : `${ys[0]}–${ys[ys.length - 1]}`) : '-',
      };
    });
  }, [rows, applicants]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (applicant && r.applicant_name !== applicant) return false;
      if (year && yearOf(r) !== year) return false;
      if (reviewOnly && !r.needs_review) return false;
      if (needle && !searchText(r, field).includes(needle)) return false;
      return true;
    });
  }, [rows, q, field, applicant, year, reviewOnly]);

  const groups = useMemo(() => {
    const m = new Map<string, Paper[]>();
    for (const r of filtered) {
      if (!m.has(r.applicant_name)) m.set(r.applicant_name, []);
      m.get(r.applicant_name)!.push(r);
    }
    return [...m.entries()];
  }, [filtered]);

  function toggleApp(name: string) {
    setSelApp((s) => {
      const n = new Set(s);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });
  }
  function togglePaper(id: number) {
    setSelPaper((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function clearSel() {
    setSelApp(new Set());
    setSelPaper(new Set());
    setCompare(false);
  }
  function reset() {
    setField('keyword');
    setQ('');
    setApplicant('');
    setYear('');
    setReviewOnly(false);
  }

  const compareApps = [...selApp];
  const compareData = useMemo(() => {
    return compareApps.map((name) => {
      const ps = rows.filter((r) => r.applicant_name === name);
      const ys = ps.map((p) => yearOf(p)).filter((y): y is string => !!y).sort();
      const freq = new Map<string, number>();
      ps.forEach((p) => keywordsOf(p).forEach((k) => freq.set(k, (freq.get(k) ?? 0) + 1)));
      const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
      return {
        name,
        count: ps.length,
        period: ys.length ? (ys[0] === ys[ys.length - 1] ? ys[0] : `${ys[0]}–${ys[ys.length - 1]}`) : '-',
        first: ps.filter((p) => p.author_role === '주저자').length,
        second: ps.filter((p) => p.author_role === '부저자').length,
        co: ps.filter((p) => p.author_role === '공동저자').length,
        review: ps.filter((p) => p.needs_review).length,
        top,
        titles: ps.map((p) => p.title ?? '(제목 없음)'),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, selApp]);

  const hasSel = selApp.size > 0 || selPaper.size > 0;

  function exportApplicants() {
    const ids = rows.filter((r) => selApp.has(r.applicant_name)).map((r) => r.id);
    const name = selApp.size === 1 ? `${[...selApp][0]}_논문` : `선택지원자_${selApp.size}명`;
    download(ids, name, setErr);
  }
  function exportPapers() {
    download([...selPaper], `선택논문_${selPaper.size}편`, setErr);
  }
  function exportFiltered() {
    download(
      filtered.map((r) => r.id),
      `검색결과_${filtered.length}편`,
      setErr,
    );
  }

  return (
    <>
      <div className="topbar">
        <button className="btn" onClick={() => router.refresh()}>
          ↻ 새로고침
        </button>
        <button className="btn primary" disabled={filtered.length === 0} onClick={exportFiltered}>
          검색 결과 엑셀
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-label">누적 논문</div>
          <div className="stat-num">{stats.total}</div>
        </div>
        <div className="stat">
          <div className="stat-label">지원자</div>
          <div className="stat-num">{stats.applicants}</div>
        </div>
        <div className="stat">
          <div className="stat-label">주저자</div>
          <div className="stat-num">{stats.first}</div>
        </div>
        <div
          className="stat clickable"
          role="button"
          tabIndex={0}
          title="눌러서 확인 필요 논문만 보기"
          onClick={() => setReviewOnly((v) => !v)}
          onKeyDown={(e) => e.key === 'Enter' && setReviewOnly((v) => !v)}
        >
          <div className="stat-label">확인 필요 {reviewOnly ? '(필터 켜짐)' : '· 눌러서 보기'}</div>
          <div className="stat-num warn">{stats.review}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">지원자별 요약 · 행을 누르면 해당 지원자만 보기</div>
        <table className="table summary">
          <thead>
            <tr>
              <th>지원자</th>
              <th>논문</th>
              <th>주저자</th>
              <th>부저자</th>
              <th>공동저자</th>
              <th>확인 필요</th>
              <th>발행 기간</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((r) => (
              <tr
                key={r.name}
                className={`clickable-row${applicant === r.name ? ' active' : ''}`}
                onClick={() => setApplicant(applicant === r.name ? '' : r.name)}
              >
                <td><strong>{r.name.split('_')[0]}</strong>{r.name.includes('_') && <span className="hint"> {r.name.split('_').slice(1).join('_')}</span>}</td>
                <td>{r.count}편</td>
                <td>{r.first}</td>
                <td>{r.second}</td>
                <td>{r.co}</td>
                <td>{r.review > 0 ? <span className="review-dot">{r.review}편</span> : <span className="hint">없음</span>}</td>
                <td>{r.period}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-title">전체 논문 검색 및 선택</div>
        <div className="row" style={{ marginBottom: 14 }}>
          <select className="select" value={field} onChange={(e) => setField(e.target.value as Field)}>
            <option value="keyword">키워드</option>
            <option value="author">저자</option>
            <option value="title">논문명</option>
          </select>
          <input
            className="input grow"
            placeholder="검색어를 입력하세요"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="btn" onClick={reset}>
            초기화
          </button>
        </div>
        <div className="row">
          <select className="select" style={{ minWidth: 200 }} value={applicant} onChange={(e) => setApplicant(e.target.value)}>
            <option value="">전체 지원자</option>
            {applicants.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">연도 전체</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <label className="check-inline">
            <input type="checkbox" className="checkbox" checked={reviewOnly} onChange={(e) => setReviewOnly(e.target.checked)} />
            확인 필요만
          </label>
          <span className="hint">{filtered.length}건 검색됨 &nbsp; 체크박스로 지원자 또는 논문을 선택하세요.</span>
        </div>

      </div>

      <div className="card sticky-card">
        <div className="selection-bar">
          <div>
            <div className="selection-title">선택 항목</div>
            <div className="selection-sub">
              지원자 {selApp.size}명 · 논문 {selPaper.size}편
            </div>
          </div>
          <div className="row">
            <button className="btn" disabled={selApp.size < 2} onClick={() => setCompare(true)}>
              지원자 비교
            </button>
            <button className="btn primary" disabled={selApp.size === 0} onClick={exportApplicants}>
              선택 지원자 엑셀
            </button>
            <button className="btn" disabled={selPaper.size === 0} onClick={exportPapers}>
              선택 논문 엑셀
            </button>
            <button className="btn" disabled={filtered.length === 0} onClick={exportFiltered}>
              검색 결과 엑셀
            </button>
            {hasSel && (
              <button className="btn" onClick={clearSel}>
                선택 해제
              </button>
            )}
          </div>
        </div>
        {err && <div className="msg err">{err}</div>}
        <div className="chip-row">
          {applicants.map((a) => (
            <button
              key={a}
              className={`chip${selApp.has(a) ? ' on' : ''}`}
              onClick={() => toggleApp(a)}
              title={a}
            >
              {a.split('_')[0]}
            </button>
          ))}
        </div>
      </div>

      {compare && compareData.length >= 2 && (
        <div className="card" ref={compareRef} style={{ scrollMarginTop: 215 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>
              지원자 비교 (선택 지원자의 전체 누적 논문 기준)
            </div>
            <button className="btn" onClick={() => setCompare(false)}>
              닫기
            </button>
          </div>
          <table className="compare">
            <thead>
              <tr>
                <th className="row-label" />
                {compareData.map((c) => (
                  <th key={c.name}>{c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="row-label">논문 수</th>
                {compareData.map((c) => (
                  <td key={c.name}>{c.count}편</td>
                ))}
              </tr>
              <tr>
                <th className="row-label">발행 기간</th>
                {compareData.map((c) => (
                  <td key={c.name}>{c.period}</td>
                ))}
              </tr>
              <tr>
                <th className="row-label">주저자</th>
                {compareData.map((c) => (
                  <td key={c.name}>{c.first}</td>
                ))}
              </tr>
              <tr>
                <th className="row-label">부저자</th>
                {compareData.map((c) => (
                  <td key={c.name}>{c.second}</td>
                ))}
              </tr>
              <tr>
                <th className="row-label">공동저자</th>
                {compareData.map((c) => (
                  <td key={c.name}>{c.co}</td>
                ))}
              </tr>
              <tr>
                <th className="row-label">검수 필요</th>
                {compareData.map((c) => (
                  <td key={c.name}>{c.review}편</td>
                ))}
              </tr>
              <tr>
                <th className="row-label">주요 키워드</th>
                {compareData.map((c) => (
                  <td key={c.name}>
                    {c.top.length ? c.top.map((k) => <span key={k} className="pill">{k}</span>) : '-'}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="row-label">논문 목록</th>
                {compareData.map((c) => (
                  <td key={c.name}>
                    <ul>
                      {c.titles.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <hr className="divider" />
          <div className="card-title">역할별 논문 수 비교</div>
          <div className="role-chart">
            {compareData.map((c) => {
              const other = Math.max(0, c.count - c.first - c.second - c.co);
              const segs = [
                { n: c.first, cls: 'r1', label: '주저자' },
                { n: c.second, cls: 'r2', label: '부저자' },
                { n: c.co, cls: 'r3', label: '공동저자' },
                { n: other, cls: 'r4', label: '기타/확인 불가' },
              ].filter((x) => x.n > 0);
              const max = Math.max(...compareData.map((d) => d.count), 1);
              return (
                <div className="role-row" key={c.name}>
                  <div className="role-name">{c.name}</div>
                  <div className="role-bar" style={{ width: `${(c.count / max) * 100}%`, minWidth: 40 }}>
                    {segs.map((x) => (
                      <div key={x.label} className={`role-seg ${x.cls}`} style={{ flex: x.n }} title={`${x.label} ${x.n}편`}>
                        {x.n}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="role-legend">
            <span><i style={{ background: 'var(--primary)' }} />주저자</span>
            <span><i style={{ background: '#9b86e6' }} />부저자</span>
            <span><i style={{ background: '#c9bff0' }} />공동저자</span>
            <span><i style={{ background: 'var(--faint)' }} />기타/확인 불가</span>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-title">
          논문 {filtered.length}편 · 지원자 {groups.length}명
        </div>
        {groups.length === 0 && <div className="empty">조건에 맞는 논문이 없습니다.</div>}
        {groups.map(([name, ps]) => (
          <Fragment key={name}>
            <div className="group-head">
              <input
                type="checkbox"
                className="checkbox"
                checked={selApp.has(name)}
                onChange={() => toggleApp(name)}
                aria-label={`${name} 선택`}
              />
              {name}
              <span className="group-count">{ps.length}편</span>
            </div>
            <table className="table">
              <colgroup>
                <col style={{ width: 56 }} />
                <col style={{ width: '26%' }} />
                <col style={{ width: '16%' }} />
                <col />
                <col style={{ width: 70 }} />
                <col style={{ width: '12%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>선택</th>
                  <th>논문 제목</th>
                  <th>저자</th>
                  <th>키워드</th>
                  <th>연도</th>
                  <th>학술지</th>
                </tr>
              </thead>
              <tbody>
                {ps.map((p) => {
                  const kws = keywordsOf(p);
                  return (
                    <tr key={p.id}>
                      <td>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={selPaper.has(p.id)}
                          onChange={() => togglePaper(p.id)}
                          aria-label="논문 선택"
                        />
                      </td>
                      <td>
                        <button className="title-link" onClick={() => setDetail(p)}>{p.title}</button>
                        {p.needs_review && <span className="review-dot">검수</span>}
                        {p.needs_review && p.review_note && (
                          <div className="inline-note">⚠ {noteParts(p.review_note).join(' / ')}</div>
                        )}
                      </td>
                      <td>{p.authors}</td>
                      <td>
                        {!isNA(p.main_topic) && <span className="pill long">{p.main_topic}</span>}
                        <div>
                          {kws.slice(0, 5).map((k) => (
                            <span key={k} className="pill">
                              {k}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>{yearOf(p) ?? '-'}</td>
                      <td>{isNA(p.journal) ? '-' : p.journal}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Fragment>
        ))}
      </div>
      {detail && (
        <div className="modal-bg" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{detail.title}</h2>
            <span className="hint">{detail.applicant_name} · {detail.source_file}</span>
            <dl>
              <dt>저자</dt><dd>{detail.authors} ({detail.author_count}명)</dd>
              <dt>지원자 역할</dt><dd>{detail.author_role ?? '-'}</dd>
              <dt>학술지</dt><dd>{isNA(detail.journal) ? '-' : detail.journal}</dd>
              <dt>권호 / 쪽수</dt><dd>{detail.volume_issue ?? '-'} / {detail.pages ?? '-'}</dd>
              <dt>게재일</dt><dd>{detail.pub_date ?? '-'}</dd>
              <dt>DOI</dt><dd>{detail.doi ?? '-'}</dd>
              <dt>ISSN</dt><dd>{detail.issn ?? '-'}</dd>
              {detail.review_note && (<><dt>확인 사유</dt><dd>{detail.review_note}</dd></>)}
            </dl>
            {detail.role_evidence_quote && (
              <div className="quote">
                역할 근거 ({detail.role_evidence_page ?? '?'}페이지 {detail.role_evidence_position ?? ''})<br />
                “{detail.role_evidence_quote}”
              </div>
            )}
            <div style={{ marginTop: 20, textAlign: 'right' }}>
              <button className="btn" onClick={() => setDetail(null)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
