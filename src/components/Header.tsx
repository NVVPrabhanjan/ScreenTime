'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = [
    { href: '/', label: 'Upload' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/rooms', label: 'Squad Rooms' },
    { href: '/settings', label: 'Settings' },
  ];

  const handleOpenOnboarding = () => {
    setMobileMenuOpen(false);
    window.dispatchEvent(new Event('openOnboardingModal'));
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="header-logo" onClick={() => setMobileMenuOpen(false)}>
          Screen<span>Time</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="header-nav desktop-nav">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`header-link ${pathname === link.href ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
          <button
            onClick={handleOpenOnboarding}
            className="how-it-works-btn"
          >
            How it Works
          </button>
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? (
            <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>✕</span>
          ) : (
            <div className="hamburger-icon">
              <span />
              <span />
              <span />
            </div>
          )}
        </button>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className="mobile-drawer animate-in">
          <nav className="mobile-drawer-nav">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`mobile-nav-link ${pathname === link.href ? 'active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
            <button
              onClick={handleOpenOnboarding}
              className="mobile-how-it-works-btn"
            >
              How it Works
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
