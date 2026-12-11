import { Award, ChevronDown, RefreshCw, Search, X } from 'lucide-react';
import {
  PROJECT_CATEGORIES,
  type FilterCriteria,
  type LiveFilterMode,
  type SortMode,
  type UiLanguage,
} from '../types/portfolio';

interface FilterToolbarProps {
  lang: UiLanguage;
  criteria: FilterCriteria;
  languages: string[];
  totalMatched: number;
  onChange: (next: FilterCriteria) => void;
  onReset: () => void;
  onOpenSync: () => void;
}

export function FilterToolbar({
  lang,
  criteria,
  languages,
  totalMatched,
  onChange,
  onReset,
  onOpenSync,
}: FilterToolbarProps) {
  const isAr = lang === 'ar';
  const hasActiveFilters =
    criteria.query.trim() !== '' ||
    criteria.category !== 'الكل' ||
    criteria.language !== 'الكل' ||
    criteria.liveMode !== 'all';

  return (
    <div className="rounded-[14px] border border-slate-200 bg-[#f7fbff] p-3.5 dark:border-[#183b5a] dark:bg-[#071b30]">
      <div className="flex flex-wrap items-center gap-3">
        {/* Sync Now Button (first in RTL row matching reference) */}
        <button
          type="button"
          onClick={onOpenSync}
          className="ph-primary-btn inline-flex items-center justify-center gap-2 rounded-[13px] px-[18px] py-[11px] text-xs sm:text-sm font-bold text-white transition-all whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? 'تحديث المشاريع' : 'Sync Projects'}</span>
        </button>

        {/* Pill Search Box */}
        <div className="relative min-w-[200px] flex-1">
          <label htmlFor="portfolio-search" className="sr-only">
            {isAr ? 'البحث في مشاريعي' : 'Search my projects'}
          </label>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5d7288] dark:text-[#9fb4ca]"
            aria-hidden="true"
          />
          <input
            id="portfolio-search"
            type="search"
            value={criteria.query}
            onChange={(e) => onChange({ ...criteria, query: e.target.value })}
            placeholder={isAr ? 'البحث في مشاريعي...' : 'Search repositories & live sites...'}
            className="w-full rounded-[25px] border border-slate-300 bg-white py-2.5 ps-10 pe-9 text-xs sm:text-sm text-[#10243a] placeholder:text-slate-400 focus:border-[#08baf4] focus:outline-none dark:border-[#294762] dark:bg-[#041629] dark:text-white dark:placeholder:text-[#9fb4ca]/70"
          />
          {criteria.query && (
            <button
              type="button"
              onClick={() => onChange({ ...criteria, query: '' })}
              aria-label={isAr ? 'مسح نص البحث' : 'Clear search'}
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category Select */}
        <div className="relative min-w-[140px] flex-1 sm:flex-none">
          <label htmlFor="filter-category" className="sr-only">
            {isAr ? 'تصفية حسب التصنيف' : 'Filter by category'}
          </label>
          <select
            id="filter-category"
            value={criteria.category}
            onChange={(e) => onChange({ ...criteria, category: e.target.value })}
            className="w-full appearance-none rounded-[24px] border border-slate-300 bg-white py-2.5 ps-4 pe-9 text-xs font-medium text-[#10243a] focus:border-[#08baf4] focus:outline-none dark:border-[#2a4966] dark:bg-[#071b30] dark:text-[#eaf5ff]"
          >
            <option value="الكل">{isAr ? 'جميع التصنيفات' : 'All Categories'}</option>
            {PROJECT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>

        {/* Language Select */}
        <div className="relative min-w-[130px] flex-1 sm:flex-none">
          <label htmlFor="filter-language" className="sr-only">
            {isAr ? 'تصفية حسب اللغة' : 'Filter by language'}
          </label>
          <select
            id="filter-language"
            value={criteria.language}
            onChange={(e) => onChange({ ...criteria, language: e.target.value })}
            className="w-full appearance-none rounded-[24px] border border-slate-300 bg-white py-2.5 ps-4 pe-9 text-xs font-medium text-[#10243a] focus:border-[#08baf4] focus:outline-none dark:border-[#2a4966] dark:bg-[#071b30] dark:text-[#eaf5ff]"
          >
            <option value="الكل">{isAr ? 'جميع اللغات' : 'All Languages'}</option>
            {languages.map((langName) => (
              <option key={langName} value={langName}>
                {langName}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>

        {/* Live Mode Select */}
        <div className="relative min-w-[125px] flex-1 sm:flex-none">
          <label htmlFor="filter-live" className="sr-only">
            {isAr ? 'حالة النشر' : 'Deployment status'}
          </label>
          <select
            id="filter-live"
            value={criteria.liveMode}
            onChange={(e) => onChange({ ...criteria, liveMode: e.target.value as LiveFilterMode })}
            className="w-full appearance-none rounded-[24px] border border-slate-300 bg-white py-2.5 ps-4 pe-9 text-xs font-medium text-[#10243a] focus:border-[#08baf4] focus:outline-none dark:border-[#2a4966] dark:bg-[#071b30] dark:text-[#eaf5ff]"
          >
            <option value="all">{isAr ? 'الكل' : 'All Status'}</option>
            <option value="live">{isAr ? 'منشور على Vercel / ويب' : 'Live on Vercel / Web'}</option>
            <option value="repo-only">{isAr ? 'تطبيقات هاتف (GitHub)' : 'Mobile Apps (GitHub)'}</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>

        {/* Sort Select */}
        <div className="relative min-w-[150px] flex-1 sm:flex-none">
          <label htmlFor="sort-projects" className="sr-only">
            {isAr ? 'ترتيب المشاريع' : 'Sort projects'}
          </label>
          <Award
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ffc44d]"
            aria-hidden="true"
          />
          <select
            id="sort-projects"
            value={criteria.sortMode}
            onChange={(e) => onChange({ ...criteria, sortMode: e.target.value as SortMode })}
            className="w-full appearance-none rounded-[24px] border border-slate-300 bg-white py-2.5 ps-9 pe-9 text-xs font-medium text-[#10243a] focus:border-[#08baf4] focus:outline-none dark:border-[#2a4966] dark:bg-[#071b30] dark:text-[#eaf5ff]"
          >
            <option value="featured">{isAr ? 'المميزة أولاً' : 'Featured First'}</option>
            <option value="newest">{isAr ? 'الأحدث في GitHub' : 'Newest on GitHub'}</option>
            <option value="alpha">{isAr ? 'الاسم أ–ي' : 'Alphabetical'}</option>
            <option value="stars">{isAr ? 'الأكثر نجوماً' : 'Most Stars'}</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Active filter summary & quick reset (shown when filtered) */}
      {hasActiveFilters && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2 text-[11px] text-[#5d7288] dark:border-[#183b5a] dark:text-[#9fb4ca]">
          <span className="tabular-nums">
            {isAr ? 'النتائج المعروضة:' : 'Matching projects:'}{' '}
            <strong className="font-mono text-[#10243a] dark:text-[#08baf4]">{totalMatched}</strong>
          </span>

          <button
            type="button"
            onClick={onReset}
            className="font-semibold text-[#087cf0] hover:underline dark:text-[#08baf4]"
          >
            {isAr ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
          </button>
        </div>
      )}
    </div>
  );
}
