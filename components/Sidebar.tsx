'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const ITEMS = [
  { href: '/', label: '업로드', icon: '↑' },
  { href: '/db', label: '전체 DB', icon: '▤' },
  { href: '/review', label: '검수 필요', icon: '!' },
];

export default function Sidebar({ reviewCount }: { reviewCount: number | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute('data-theme') === 'dark');
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    if (next) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('pa-theme', next ? 'dark' : 'light'); } catch {}
  }

  async function logout() {
    setLoggingOut(true);
    try { await fetch('/api/auth/logout', { method: 'POST' }); } finally {
      router.replace('/login');
      router.refresh();
      setLoggingOut(false);
    }
  }

  return (
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark" />PaperAgent</div>
      <div className="menu-label">메뉴</div>
      {ITEMS.map((it) => {
        const active = it.href === '/' ? pathname === '/' : pathname.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className={`nav-item${active ? ' active' : ''}`}>
            <span className="nav-icon">{it.icon}</span>
            {it.label}
            {it.href === '/review' && reviewCount !== null && reviewCount > 0 && <span className="nav-badge">{reviewCount}</span>}
          </Link>
        );
      })}
      <div className="sidebar-bottom">
        <button className="theme-btn" onClick={toggle}>{dark ? '라이트 모드' : '다크 모드'}</button>
        <button className="theme-btn logout-btn" onClick={logout} disabled={loggingOut}>{loggingOut ? '로그아웃 중…' : '로그아웃'}</button>
      </div>
    </aside>
  );
}
