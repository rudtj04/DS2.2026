import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/Sidebar';
import { getReviewCount } from '@/lib/papers';

export const metadata: Metadata = {
  title: 'PaperAgent',
  description: '논문 정보 추출 · 검색 · 지원자 비교',
};

export const dynamic = 'force-dynamic';

const themeScript = `(function(){try{var t=localStorage.getItem('pa-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const reviewCount = await getReviewCount();
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="shell">
          <Sidebar reviewCount={reviewCount} />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
