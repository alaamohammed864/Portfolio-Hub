import { Globe, Home, LayoutGrid, Mail, Moon, Sun, User, Zap } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import type { UiLanguage } from '../types/portfolio';

interface NavbarProps {
  lang: UiLanguage;
  isDark: boolean;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onNavigateHome: (sectionId?: string) => void;
}

type NavKey = 'home' | 'projects' | 'updates' | 'about' | 'contact';

export function Navbar({
  lang,
  isDark,
  onToggleLang,
  onToggleTheme,
  onNavigateHome,
}: NavbarProps) {
  const [activeKey, setActiveKey] = useState<NavKey>('home');
  const isAr = lang === 'ar';

  function handleSectionLink(
    e: MouseEvent<HTMLAnchorElement>,
    key: NavKey,
    sectionId: string
  ) {
    setActiveKey(key);
    if (window.location.pathname !== '/') {
      e.preventDefault();
      onNavigateHome(sectionId);
    }
  }

  const navItems: Array<{
    key: NavKey;
    href: string;
    sectionId: string;
    ar: string;
    en: string;
    Icon: typeof Home;
  }> = [
    { key: 'home', href: '#top', sectionId: 'top', ar: 'الرئيسية', en: 'Home', Icon: Home },
    { key: 'projects', href: '#projects', sectionId: 'projects', ar: 'المشاريع', en: 'Projects', Icon: LayoutGrid },
    { key: 'updates', href: '#updates', sectionId: 'updates', ar: 'أحدث ما نُشر', en: 'Latest', Icon: Zap },
    { key: 'about', href: '#about', sectionId: 'about', ar: 'حولي', en: 'About', Icon: User },
    { key: 'contact', href: '#contact', sectionId: 'contact', ar: 'تواصل معي', en: 'Contact', Icon: Mail },
  ];

  return (
    <header className="sticky top-0 z-30 min-h-[69px] border-b border-slate-200 bg-[#f7fbff]/95 backdrop-blur-md dark:border-[#17456b] dark:bg-[#061a30ed]">
      <div className="mx-auto flex min-h-[69px] flex-wrap items-center justify-between gap-2.5 px-[2.2%] py-2 md:flex-nowrap md:py-0">
        {/* Brand Zone with rotated isometric cube mark */}
        <a
          href="/"
          onClick={(e) => handleSectionLink(e, 'home', 'top')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#08baf4]"
        >
          <span className="ph-brand-mark" aria-hidden="true">
            <span>⬡</span>
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[17px] sm:text-[19px] font-bold tracking-tight text-[#10243a] dark:text-[#f4f8ff]">
              Portfolio Hub
            </span>
            <span className="mt-0.5 text-[12px] font-normal text-[#5d7288] dark:text-[#a9bfd4]">
              Alaa Mohammed
            </span>
          </span>
        </a>

        {/* Navigation Links (full-height bottom active bar) */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="order-3 flex w-full flex-wrap items-center justify-center gap-x-3.5 gap-y-1 py-1 text-[12px] sm:gap-6 sm:text-[14px] md:order-none md:h-[69px] md:w-auto md:flex-nowrap md:gap-7 md:py-0 md:text-[15px]"
        >
          {navItems.map(({ key, href, sectionId, ar, en, Icon }) => {
            const isActive = activeKey === key;
            return (
              <a
                key={key}
                href={href}
                onClick={(e) => handleSectionLink(e, key, sectionId)}
                className={`inline-flex items-center gap-1.5 border-b-[3px] py-1 md:h-full md:py-0 md:pt-[3px] whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'border-[#08baf4] text-[#087cf0] dark:text-[#08baf4] font-semibold'
                    : 'border-transparent text-[#344f6a] hover:border-[#08baf4] hover:text-[#087cf0] dark:text-[#e2edf8] dark:hover:text-[#08baf4]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? ar : en}</span>
              </a>
            );
          })}
        </nav>

        {/* Utility Controls: Theme Switcher & Language */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              isDark
                ? isAr
                  ? 'التبديل إلى الوضع الفاتح'
                  : 'Switch to light mode'
                : isAr
                  ? 'التبديل إلى الوضع الداكن'
                  : 'Switch to dark mode'
            }
            title={isAr ? 'تبديل المظهر' : 'Toggle theme'}
            className="inline-flex items-center gap-1.5 rounded-[25px] border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c4e6c] dark:bg-[#0a2038] dark:text-[#f1f7ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors shrink-0"
          >
            <Sun
              className={`h-3.5 w-3.5 ${!isDark ? 'text-amber-500' : 'text-amber-300'}`}
              aria-hidden="true"
            />
            <span className="opacity-50">/</span>
            <Moon
              className={`h-3.5 w-3.5 ${isDark ? 'text-[#08baf4]' : 'text-slate-500'}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={isAr ? 'Switch interface to English' : 'التبديل إلى العربية'}
            className="inline-flex items-center gap-2 rounded-[25px] border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c4e6c] dark:bg-[#0a2038] dark:text-[#f1f7ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 text-[#08baf4]" aria-hidden="true" />
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
