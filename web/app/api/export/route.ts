import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

// 교수님 양식 열 순서(논문명 ~ 역할_근거 11개) 뒤에 지원자 열을 하나 더 붙인다.
const COLUMNS: { header: string; key: string; width: number }[] = [
  { header: '논문명', key: 'title', width: 50 },
  { header: '저자목록', key: 'authors', width: 40 },
  { header: '저자수', key: 'author_count', width: 8 },
  { header: '저널이름', key: 'journal', width: 32 },
  { header: '권호', key: 'volume_issue', width: 12 },
  { header: '페이지', key: 'pages', width: 12 },
  { header: '게재일', key: 'pub_date', width: 14 },
  { header: 'DOI', key: 'doi', width: 30 },
  { header: 'ISSN', key: 'issn', width: 18 },
  { header: '지원자_역할', key: 'author_role', width: 12 },
  { header: '역할_근거', key: 'role_evidence', width: 50 },
  { header: '지원자', key: 'applicant_name', width: 22 },
];

export async function POST(req: Request) {
  let body: { ids?: unknown; name?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: '요청 형식 오류' }, { status: 400 });
  }
  const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Number.isInteger) : [];
  if (ids.length === 0) return NextResponse.json({ ok: false, error: '내보낼 논문이 없습니다' }, { status: 400 });

  try {
    const r = await getPool().query(
      `SELECT title, authors, author_count, journal, volume_issue, pages, pub_date, doi, issn,
              COALESCE(author_role, '') AS author_role,
              CASE WHEN role_evidence_page IS NULL THEN ''
                   ELSE role_evidence_page || '페이지 ' || COALESCE(role_evidence_position, '') || ' — ' || COALESCE(role_evidence_quote, '')
              END AS role_evidence,
              applicant_name
         FROM public.papers
        WHERE id = ANY($1::int[])
        ORDER BY applicant_name, source_file`,
      [ids],
    );

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('paper_evaluation');
    ws.columns = COLUMNS;
    r.rows.forEach((row) => ws.addRow(row));
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: 'frozen', ySplit: 1 }];

    const buf = await wb.xlsx.writeBuffer();
    const rawName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'paper_evaluation';
    const fileName = `${rawName.replace(/[\\/:*?"<>|]/g, '_')}.xlsx`;
    return new Response(new Uint8Array(buf as ArrayBuffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String((e as Error).message) }, { status: 500 });
  }
}
