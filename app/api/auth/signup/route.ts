import { NextResponse } from 'next/server';
import { getSupabaseAuthConfig } from '@/lib/auth-config';
import { setSessionCookies } from '@/lib/auth-cookies';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json() as { email?: string; password?: string };
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ ok: false, error: '올바른 이메일 주소를 입력하세요.' }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ ok: false, error: '비밀번호는 8자 이상 입력하세요.' }, { status: 400 });

    const { url, anonKey } = getSupabaseAuthConfig();
    const redirectTo = new URL('/login', req.url).toString();
    const response = await fetch(`${url}/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.msg || data.message || data.error_description || '회원가입에 실패했습니다.';
      return NextResponse.json({ ok: false, error: String(message) }, { status: response.status });
    }

    const result = NextResponse.json({
      ok: true,
      confirmationRequired: !data.access_token,
      message: data.access_token ? '가입이 완료되었습니다.' : '인증 메일을 보냈습니다. 이메일 인증 후 로그인해 주세요.',
    });
    if (data.access_token && data.refresh_token) {
      setSessionCookies(result, data);
    }
    return result;
  } catch (error) {
    return NextResponse.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
