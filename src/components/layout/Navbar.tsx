'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Leaf, Sun, Moon, Menu, X, Phone } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import type { LangCode } from '@/lib/i18n/types';

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, t, theme, toggleTheme, brand } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/portal', label: t.nav.portal },
    { href: '/crew', label: t.nav.crew },
    { href: '/downloads', label: 'PDF Kit' },
    { href: '/admin', label: t.nav.admin },
    { href: '/setup', label: 'Setup' },
  ];

  const langs: Array<{ code: LangCode; label: string }> = [
    { code: 'en', label: 'EN' },
    { code: 'es', label: 'ES' },
    { code: 'pt', label: 'PT' },
  ];

  return (
    <header className="sticky top-0 z-40 glass-card border-x-0 border-t-0">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl btn-emerald flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-bold text-base sm:text-lg tracking-tight text-[var(--text-primary)]">
              {brand.company_name || t.brand.name}
            </div>
            <div className="text-[11px] font-medium text-[var(--text-muted)] hidden sm:block">
              {brand.heritage_badge || t.brand.heritageBadge}
            </div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Instant Trilingual Toggle */}
          <div
            className="inline-flex rounded-xl p-0.5 border border-[var(--border-strong)] bg-[var(--surface-muted)]"
            role="group"
            aria-label="Language switcher"
          >
            {langs.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLang(item.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  lang === item.code
                    ? 'bg-[var(--accent-emerald)] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            title={theme === 'alabaster' ? t.nav.themeDark : t.nav.themeLight}
          >
            {theme === 'alabaster' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <Link
            href="/#instant-quote"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold btn-copper shadow-sm"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{t.nav.quoteCta}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--border-glass)] px-4 py-3 space-y-1.5 bg-[var(--surface-elevated)]">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
