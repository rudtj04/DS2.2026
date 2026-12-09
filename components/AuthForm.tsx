'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Props = { mode: 'login' | 'signup' };

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    if (!accessToken || !refreshToken) return;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_token: accessToken, refresh_token: refreshToken }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || '이메일 인증에 실패했습니다.');
      router.replace('/');
      router.refresh();
    }).catch((e) => setError(e.message));
  }, [router]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || '요청을 처리하지 못했습니다.');
      if (mode === 'signup' && data.confirmationRequired) {
        setMessage(data.message || '인증 메일을 확인해 주세요.');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const isSignup = mode === 'signup';

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand"><span className="brand-mark" />PaperAgent</div>
        <div className="auth-eyebrow">SHARED RESEARCH WORKSPACE</div>
        <h1>{isSignup ? '계정 만들기' : '다시 오셨군요'}</h1>
        <p className="auth-sub">{isSignup ? '계정을 만들면 공용 논문 데이터베이스를 함께 사용할 수 있습니다.' : '로그인 후 논문 업로드와 공용 DB를 이용할 수 있습니다.'}</p>

        <label className="auth-label" htmlFor="email">이메일</label>
        <input id="email" className="input auth-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />

        <label className="auth-label" htmlFor="password">비밀번호</label>
        <input id="password" className="input auth-input" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8자 이상" />

        {error && <div className="msg err auth-message">{error}</div>}
        {message && <div className="msg ok auth-message">{message}</div>}

        <button className="btn primary auth-submit" disabled={busy} type="submit">
          {busy ? '처리 중…' : isSignup ? '회원가입' : '로그인'}
        </button>
        <p className="auth-switch">
          {isSignup ? '이미 계정이 있나요? ' : '처음 이용하시나요? '}
          <Link href={isSignup ? '/login' : '/signup'}>{isSignup ? '로그인' : '회원가입'}</Link>
        </p>
        <p className="auth-note">공용 DB 방식입니다. 가입한 모든 사용자가 동일한 논문 데이터를 조회하고 함께 작업합니다.</p>
      </form>
    </main>
  );
}
