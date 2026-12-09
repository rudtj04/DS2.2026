import { NextResponse } from 'next/server';
import { getSupabaseAuthConfig } from '@/lib/auth-config';
import { setSessionCookies } from '@/lib/auth-cookies';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json() as { access_token?: string; refresh_token?: string };
    const accessToken = String(body.access_token || '');
    const refreshToken = String(body.refresh_token || '');
    if (!accessToken || !refreshToken) return NextResponse.json({ ok: false, error: '인증 정보가 없습니다.' }, { status: 400 });
    const { url, anonKey } = getSupabaseAuthConfig();
    const verify = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
    if (!verify.ok) return NextResponse.json({ ok: false, error: '이메일 인증이 만료되었거나 올바르지 않습니다.' }, { status: 401 });
    const response = NextResponse.json({ ok: true });
    setSessionCookies(response, { access_token: accessToken, refresh_token: refreshToken, expires_in: 3600 });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
