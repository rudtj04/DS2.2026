import DbError from '@/components/DbError';
import ReviewClient from '@/components/ReviewClient';
import { getReviewPapers } from '@/lib/papers';
import type { Paper } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ReviewPage() {
  let rows: Paper[] = [];
  try {
    rows = await getReviewPapers();
  } catch (e) {
    return <DbError message={(e as Error).message} />;
  }
  return <ReviewClient initial={rows} />;
}
