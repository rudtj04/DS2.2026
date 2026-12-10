import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const r = await getPool().query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE needs_review)::int AS review
         FROM public.papers`,
    );
    return NextResponse.json({ ok: true, ...r.rows[0] });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String((e as Error).message) }, { status: 500 });
  }
}
