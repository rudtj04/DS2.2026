import Sidebar from '@/components/Sidebar';
import { getReviewCount } from '@/lib/papers';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const reviewCount = await getReviewCount();
  return (
    <div className="shell">
      <Sidebar reviewCount={reviewCount} />
      <main className="main">{children}</main>
    </div>
  );
}
