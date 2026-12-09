import DbClient from '@/components/DbClient';
import DbError from '@/components/DbError';
import { getAllPapers } from '@/lib/papers';
import type { Paper } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function DbPage() {
  let rows: Paper[] = [];
  try {
    rows = await getAllPapers();
  } catch (e) {
    return <DbError message={(e as Error).message} />;
  }
  return <DbClient rows={rows} />;
}
