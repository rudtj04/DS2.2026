import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'pa_access_token';
const REFRESH_COOKIE = 'pa_refresh_token';

function authConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  return url && key ? { url, key } : null;
}

function isPublicPath(pathname: string) {
  return pathname === '/login' || pathname === '/signup' || pathname.startsWith('/api/auth/');
}

function jsonUnauthorized(message: string) {
  return NextResponse.json({ ok: false, error: message }, { status: 401 });
}

function setAuthCookies(response: NextResponse, accessToken: string, refreshToken: string, expiresIn = 3600) {
  const secure = process.env.NODE_ENV === 'production';
  response.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: Math.max(60, expiresIn),
  });
  response.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
}

function clearAuthCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
}

async function getUser(url: string, key: string, token: string) {
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  return await response.json() as { id?: string; email?: string };
}

function continueAsUser(request: NextRequest, email?: string) {
  const headers = new Headers(request.headers);
  if (email) headers.set('x-paperagent-user-email', email.toLowerCase());
  else headers.delete('x-paperagent-user-email');
  return NextResponse.next({ request: { headers } });
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (isPublicPath(pathname)) return NextResponse.next();

  const config = authConfig();
  if (!config) {
    if (pathname.startsWith('/api/')) return NextResponse.json({ ok: false, error: '로그인 설정이 필요합니다. Supabase Auth 환경변수를 확인하세요.' }, { status: 503 });
    const login = new URL('/login?setup=auth', request.url);
    return NextResponse.redirect(login);
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (accessToken) {
    const user = await getUser(config.url, config.key, accessToken).catch(() => null);
    if (user) return continueAsUser(request, user.email);
  }

  if (refreshToken) {
    try {
      const refreshed = await fetch(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: config.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: 'no-store',
      });
      if (refreshed.ok) {
        const session = await refreshed.json() as { access_token: string; refresh_token: string; expires_in?: number };
        const user = await getUser(config.url, config.key, session.access_token).catch(() => null);
        if (user) {
          const response = continueAsUser(request, user.email);
          setAuthCookies(response, session.access_token, session.refresh_token, session.expires_in);
          return response;
        }
      }
    } catch {
      // Expired/invalid refresh token falls through to sign-in.
    }
  }

  if (pathname.startsWith('/api/')) return jsonUnauthorized('로그인이 필요합니다. 다시 로그인해 주세요.');

  const login = new URL('/login', request.url);
  login.searchParams.set('next', pathname);
  const response = NextResponse.redirect(login);
  clearAuthCookies(response);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)'],
};
