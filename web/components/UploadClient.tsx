'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type Stats = { total: number; review: number };

function fmtSize(n: number) {
  if (n > 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(n / 1024))}KB`;
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export default function UploadClient() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [base, setBase] = useState<Stats | null>(null);
  const [now, setNow] = useState<Stats | null>(null);

  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const stable = useRef(0);
  const last = useRef<number | null>(null);

  // 경과 시간 (완료되면 멈춤)
  useEffect(() => {
    if (!sent || !startedAt || done) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, [sent, startedAt, done]);

  // 업로드 후 8초마다 DB를 확인한다. 편수가 늘어난 뒤 3번 연속 그대로면 완료로 본다.
  useEffect(() => {
    if (!sent || done || !base) return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch('/api/stats', { cache: 'no-store' });
        const j = await r.json();
        if (stop || !j.ok) return;
        setNow({ total: j.total, review: j.review });
        if (j.total > base.total) {
          if (last.current === j.total) stable.current += 1;
          else stable.current = 0;
          last.current = j.total;
          if (stable.current >= 2) setDone(true);
        }
      } catch {}
    };
    tick();
    const t = setInterval(tick, 8000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [sent, done, base]);

  function pick(f: File | null | undefined) {
    setError(null);
    setSent(false);
    setDone(false);
    stable.current = 0;
    last.current = null;
    setElapsed(0);
    if (!f) return;
    if (!/\.zip$/i.test(f.name)) {
      setError('ZIP 파일만 올릴 수 있습니다.');
      return;
    }
    setFile(f);
  }

  async function start() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const s = await fetch('/api/stats', { cache: 'no-store' }).then((r) => r.json());
      if (s.ok) setBase({ total: s.total, review: s.review });
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || '업로드에 실패했습니다');
      setStartedAt(Date.now());
      setElapsed(0);
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const added = base && now ? now.total - base.total : null;

  return (
    <div className="card">
      <div
        className={`dropzone${drag ? ' drag' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="drop-icon">↑</div>
        <div className="drop-title">
          {file ? `${file.name} (${fmtSize(file.size)})` : 'ZIP 파일을 끌어다 놓거나 클릭해서 선택'}
        </div>
        <div className="hint">지원자별 ZIP이 들어 있는 .zip 파일</div>
        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip"
          hidden
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      <div style={{ marginTop: 22 }}>
        <button className="btn primary" disabled={!file || busy} onClick={start}>
          {busy ? '전송 중…' : '분석 시작'}
        </button>
      </div>

      {error && <div className="msg err">{error}</div>}

      {sent && !done && (
        <div className="progress-box">
          <div className="progress-head">
            <strong>처리 중</strong>
            <span className="hint">경과 {fmtTime(elapsed)}</span>
          </div>
          <div className="progress-track"><div className="progress-bar" /></div>
          <ol className="progress-steps">
            <li>ZIP 풀기 · PDF 분리</li>
            <li>AI가 논문 정보 추출</li>
            <li>저자·역할 검증 · Crossref 보완</li>
            <li>DB 저장</li>
          </ol>
          <p className="hint" style={{ margin: 0 }}>
            논문 수에 따라 보통 7~15분 걸립니다. 이 창을 열어 둔 채로 기다리면 완료 시 자동으로 알려줍니다.
            {elapsed > 1500 && ' 25분이 넘었습니다. n8n의 Executions 탭에서 오류가 났는지 확인해 주세요.'}
          </p>
        </div>
      )}

      {sent && done && (
        <div className="msg ok">
          완료되었습니다. 소요 시간 {fmtTime(elapsed)}
          {added !== null && ` · 이번 업로드로 +${added}편`}
          {base && now && now.review - base.review > 0 && ` · 확인 필요 +${now.review - base.review}편`}
          {' '}
          <Link href="/db" style={{ color: 'inherit', fontWeight: 700 }}>
            전체 DB
          </Link>
          {' · '}
          <Link href="/review" style={{ color: 'inherit', fontWeight: 700 }}>
            검수 필요
          </Link>
        </div>
      )}
    </div>
  );
}
