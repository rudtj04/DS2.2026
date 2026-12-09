import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PaperAgent',
  description: '논문 정보 추출 · 검색 · 지원자 비교',
};

const themeScript = `(function(){try{var t=localStorage.getItem('pa-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
