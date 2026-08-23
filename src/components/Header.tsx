'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Upload' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/community', label: 'Community' },
    { href: '/settings', label: 'Settings' },
  ];

  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="header-logo">
          Screen<span>Time</span>
        </Link>
        <nav className="header-nav">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`header-link ${pathname === link.href ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
