import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { PAPER_COLS, toPaper } from '@/lib/papers';
import { EDITABLE_FIELDS, type EditableField } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) return NextResponse.json({ ok: false, error: '잘못된 id' }, { status: 400 });

  let body: { fields?: Record<string, unknown>; review?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: '요청 형식 오류' }, { status: 400 });
  }

  const incoming = body.fields ?? {};
  const sets: string[] = [];
  const vals: unknown[] = [];
  const changed: Record<string, string> = {};

  for (const f of EDITABLE_FIELDS) {
    if (!(f in incoming)) continue;
    const v = String(incoming[f] ?? '').trim();
    vals.push(v === '' ? null : v);
    sets.push(`${f} = $${vals.length}`);
    changed[f] = v;
  }

  // 저자 목록을 고치면 저자 수도 맞춘다
  if ('authors' in changed) {
    const n = changed.authors ? changed.authors.split(',').map((x) => x.trim()).filter(Boolean).length : 0;
    vals.push(n);
    sets.push(`author_count = $${vals.length}`);
  }

  if (sets.length === 0 && !body.review) {
    return NextResponse.json({ ok: false, error: '변경된 내용이 없습니다' }, { status: 400 });
  }

  const pool = getPool();
  try {
    if (Object.keys(changed).length) {
      // 기존 manual_fields에 이번 수정 필드를 합친다 (jsonb/json 모두 대응)
      const cur = await pool.query(`SELECT manual_fields FROM public.papers WHERE id = $1`, [pid]);
      if (cur.rowCount === 0) return NextResponse.json({ ok: false, error: '논문을 찾지 못했습니다' }, { status: 404 });
      const prev = (cur.rows[0].manual_fields ?? {}) as Record<string, unknown>;
      vals.push(JSON.stringify({ ...prev, ...changed }));
      sets.push(`manual_fields = $${vals.length}::jsonb`);
      sets.push(`manual_updated_at = now()`);
    }
    if (body.review) sets.push(`needs_review = false`);

    vals.push(pid);
    const r = await pool.query(
      `UPDATE public.papers SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING ${PAPER_COLS}`,
      vals,
    );
    if (r.rowCount === 0) return NextResponse.json({ ok: false, error: '논문을 찾지 못했습니다' }, { status: 404 });
    return NextResponse.json({ ok: true, paper: toPaper(r.rows[0]) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String((e as Error).message) }, { status: 500 });
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) return NextResponse.json({ ok: false, error: '잘못된 id' }, { status: 400 });
  const email = (req.headers.get('x-paperagent-user-email') || '').toLowerCase();
  const admins = (process.env.ADMIN_EMAILS || '').split(',').map((v) => v.trim().toLowerCase()).filter(Boolean);
  if (!email || !admins.includes(email)) {
    return NextResponse.json({ ok: false, error: '논문 삭제는 관리자만 할 수 있습니다.' }, { status: 403 });
  }
  try {
    const r = await getPool().query(`DELETE FROM public.papers WHERE id = $1`, [pid]);
    return NextResponse.json({ ok: true, deleted: r.rowCount });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String((e as Error).message) }, { status: 500 });
  }
}

export type { EditableField };
