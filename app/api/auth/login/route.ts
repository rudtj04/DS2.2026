import { NextResponse } from 'next/server';
import { getSupabaseAuthConfig } from '@/lib/auth-config';
import { setSessionCookies } from '@/lib/auth-cookies';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json() as { email?: string; password?: string };
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return NextResponse.json({ ok: false, error: '이메일과 비밀번호를 입력하세요.' }, { status: 400 });

    const { url, anonKey } = getSupabaseAuthConfig();
    const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token || !data.refresh_token) {
      const message = data.msg || data.message || data.error_description || '이메일 또는 비밀번호를 확인하세요.';
      return NextResponse.json({ ok: false, error: String(message) }, { status: 401 });
    }

    const result = NextResponse.json({ ok: true, message: '로그인되었습니다.' });
    setSessionCookies(result, data);
    return result;
  } catch (error) {
    return NextResponse.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
