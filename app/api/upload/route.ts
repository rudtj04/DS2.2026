import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const DEFAULT_URL = 'http://localhost:5678/webhook/paperagent-upload';

export async function POST(req: Request) {
  const url = process.env.N8N_WEBHOOK_URL || DEFAULT_URL;
  const webhookSecret = process.env.N8N_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, error: 'N8N_WEBHOOK_SECRET 환경변수가 설정되지 않았습니다.' },
      { status: 500 },
    );
  }

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get('file');
    if (f instanceof File) file = f;
  } catch {
    return NextResponse.json({ ok: false, error: '업로드 형식이 올바르지 않습니다' }, { status: 400 });
  }
  if (!file) return NextResponse.json({ ok: false, error: '파일이 없습니다' }, { status: 400 });
  if (!/\.zip$/i.test(file.name)) {
    return NextResponse.json({ ok: false, error: 'ZIP 파일만 올릴 수 있습니다' }, { status: 400 });
  }

  // n8n Webhook Header Auth credential must use this exact header name.
  const out = new FormData();
  out.append('paper', file, file.name);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'x-paperagent-secret': webhookSecret },
      body: out,
      signal: AbortSignal.timeout(120_000),
    });
    const text = await res.text();
    if (!res.ok) {
      const hint =
        res.status === 404
          ? 'n8n 워크플로우가 Active(활성)인지, Webhook 주소가 맞는지 확인하세요.'
          : res.status === 401 || res.status === 403
            ? 'n8n Webhook 인증 키가 일치하는지 확인하세요.'
            : '';
      return NextResponse.json(
        { ok: false, error: `n8n 응답 오류 (${res.status}) ${hint}`.trim(), detail: text.slice(0, 300) },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, message: text.slice(0, 200) });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: `n8n에 연결하지 못했습니다. n8n이 실행 중인지, N8N_WEBHOOK_URL이 맞는지 확인하세요. (${(e as Error).message})`,
      },
      { status: 502 },
    );
  }
}
