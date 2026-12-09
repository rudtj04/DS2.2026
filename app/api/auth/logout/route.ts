import { NextResponse } from 'next/server';
import { ACCESS_COOKIE, clearSessionCookies } from '@/lib/auth-cookies';
import { getSupabaseAuthConfig } from '@/lib/auth-config';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST() {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  try {
    if (token) {
      const { url, anonKey } = getSupabaseAuthConfig();
      await fetch(`${url}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
    }
  } catch {
    // Always clear the local session even if remote sign-out is unavailable.
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
