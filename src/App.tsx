import { AlertTriangle, FolderGit2, FolderSearch, RefreshCw, Star } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AdminSyncModal } from './components/AdminSyncModal';
import { ContactFooter } from './components/ContactFooter';
import { FilterToolbar } from './components/FilterToolbar';
import { HeroSection } from './components/HeroSection';
import { LatestShowcase } from './components/LatestShowcase';
import { Navbar } from './components/Navbar';
import { ProjectCard } from './components/ProjectCard';
import { ProjectModal } from './components/ProjectModal';
import { ProjectSkeletonGrid } from './components/ProjectSkeletonGrid';
import { TechStackBar } from './components/TechStackBar';
import type {
  FilterCriteria,
  PortfolioProject,
  ProjectsApiResponse,
  UiLanguage,
} from './types/portfolio';
import {
  computePortfolioStats,
  extractAvailableLanguages,
  filterAndSortProjects,
  selectFeaturedProjects,
  selectLatestPublished,
} from './utils/portfolio';

const AdminPage = lazy(() => import('./components/AdminPage'));

const DEFAULT_FILTERS: FilterCriteria = {
  query: '',
  category: 'الكل',
  language: 'الكل',
  liveMode: 'all',
  sortMode: 'newest',
};

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [isDark, setIsDark] = useState<boolean>(true);
  const [lang, setLang] = useState<UiLanguage>('ar');

  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [filters, setFilters] = useState<FilterCriteria>(DEFAULT_FILTERS);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState<boolean>(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = (e: MediaQueryListEvent) => {
      setIsDark(!e.matches);
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((nextPath: string, sectionId?: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      if (sectionId) {
        requestAnimationFrame(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as ProjectsApiResponse;
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setLastUpdated(data.updated || '');
    } catch {
      setLoadError(
        isAr
          ? 'تعذر تحميل قائمة المشاريع في الوقت الحالي. يرجى المحاولة مرة أخرى.'
          : 'Unable to load projects right now. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const stats = useMemo(
    () => computePortfolioStats(projects, lastUpdated),
    [projects, lastUpdated]
  );

  const availableLanguages = useMemo(
    () => extractAvailableLanguages(projects),
    [projects]
  );

  const featuredProjects = useMemo(
    () => selectFeaturedProjects(projects, 4),
    [projects]
  );

  const latestProjects = useMemo(
    () => selectLatestPublished(projects, 5),
    [projects]
  );

  const filteredProjects = useMemo(
    () => filterAndSortProjects(projects, filters),
    [projects, filters]
  );

  const hasActiveFilter =
    filters.query.trim() !== '' ||
    filters.category !== 'الكل' ||
    filters.language !== 'الكل' ||
    filters.liveMode !== 'all';

  const isAdminRoute = pathname === '/admin' || pathname === '/admin/';

  function handleSelectTech(tech: string) {
    setFilters((prev) => ({ ...prev, query: tech }));
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleShowAllUpdates() {
    setFilters({ ...DEFAULT_FILTERS, sortMode: 'newest' });
    document.getElementById('all-repositories')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen text-[#10243a] dark:text-[#f4f8ff]">
      <Navbar
        lang={lang}
        isDark={isDark}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onNavigateHome={(sectionId) => navigateTo('/', sectionId)}
      />

      {isAdminRoute ? (
        <Suspense
          fallback={
            <div className="mx-auto max-w-2xl px-4 py-12">
              <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#071b30]" />
            </div>
          }
        >
          <AdminPage
            onBackHome={() => navigateTo('/')}
            onSyncCompleted={fetchProjects}
          />
        </Suspense>
      ) : (
        <main>
          <HeroSection lang={lang} stats={stats} isLoading={isLoading} />

          {/* Main Interactive Workspace: Toolbar + 4-Col Grids + 294px Latest Activity Aside */}
          <section id="projects" className="mx-[1%] mt-[13px]">
            <FilterToolbar
              lang={lang}
              criteria={filters}
              languages={availableLanguages}
              totalMatched={filteredProjects.length}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
              onOpenSync={() => setSyncModalOpen(true)}
            />

            <div className="mt-[17px] grid grid-cols-1 gap-[17px] lg:grid-cols-[minmax(0,1fr)_270px] xl:grid-cols-[minmax(0,1fr)_294px] lg:items-start">
              {/* Main Column: Featured 4-Col Showcase + All Repositories 4-Col Catalog */}
              <div className="min-w-0 space-y-8">
                {isLoading ? (
                  <ProjectSkeletonGrid />
                ) : loadError ? (
                  <div
                    role="alert"
                    className="flex flex-col items-center justify-center rounded-[14px] border border-rose-500/30 bg-rose-500/5 p-10 text-center"
                  >
                    <AlertTriangle className="h-8 w-8 text-rose-500" aria-hidden="true" />
                    <p className="mt-3 text-base font-semibold text-[#10243a] dark:text-[#f4f8ff]">
                      {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={fetchProjects}
                      className="ph-primary-btn mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Featured Showcase Section */}
                    {!hasActiveFilter && featuredProjects.length > 0 && (
                      <div>
                        <div className="mx-1 mb-[13px] flex items-center justify-between gap-4">
                          <h2 className="inline-flex items-center gap-2 text-[20px] sm:text-[21px] font-bold text-[#10243a] dark:text-[#f4f8ff]">
                            <span>{isAr ? 'مشاريعي المميزة' : 'Featured Projects'}</span>
                            <Star className="h-5 w-5 fill-[#ffc44d] text-[#ffc44d]" aria-hidden="true" />
                          </h2>
                          <a
                            href="#all-repositories"
                            className="text-[12px] font-medium text-[#087cf0] hover:underline dark:text-[#9fb4ca] dark:hover:text-[#08baf4]"
                          >
                            {isAr
                              ? `عرض كل المستودعات (${projects.length})`
                              : `View all (${projects.length})`}
                          </a>
                        </div>

                        <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2 xl:grid-cols-4">
                          {featuredProjects.map((project) => (
                            <ProjectCard
                              key={`featured-${project.id}`}
                              project={project}
                              lang={lang}
                              onSelect={setSelectedProject}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Complete Repositories & Live Sites Catalog */}
                    <div id="all-repositories">
                      <div className="mx-1 mb-[13px] flex items-center justify-between gap-4">
                        <h2 className="inline-flex items-center gap-2 text-[19px] sm:text-[21px] font-bold text-[#10243a] dark:text-[#f4f8ff]">
                          <FolderGit2 className="h-5 w-5 text-[#08baf4]" aria-hidden="true" />
                          <span>
                            {isAr
                              ? 'جميع المستودعات والمشاريع المرتبطة'
                              : 'All Repositories & Live Deployments'}
                          </span>
                        </h2>
                        <span className="font-mono text-[12px] text-[#5d7288] dark:text-[#9fb4ca] tabular-nums">
                          {filteredProjects.length}
                        </span>
                      </div>

                      {filteredProjects.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#34516c] bg-white p-10 text-center dark:bg-[#071b30]">
                          <FolderSearch className="h-9 w-9 text-[#5d7288] dark:text-[#9fb4ca]" aria-hidden="true" />
                          <h3 className="mt-3 text-base font-bold text-[#10243a] dark:text-[#f4f8ff]">
                            {isAr ? 'لا توجد مشاريع مطابقة' : 'No matching projects'}
                          </h3>
                          <p className="mt-1 text-sm text-[#5d7288] dark:text-[#9fb4ca]">
                            {isAr
                              ? 'جرّب تغيير كلمات البحث أو إزالة الفلاتر المحددة.'
                              : 'Try adjusting your search or filter criteria.'}
                          </p>
                          <button
                            type="button"
                            onClick={() => setFilters(DEFAULT_FILTERS)}
                            className="ph-primary-btn mt-4 rounded-full px-5 py-2 text-xs font-bold text-white"
                          >
                            {isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                          </button>
                        </div>
                      ) : (
                        <div
                          data-testid="projects-grid"
                          className="grid grid-cols-1 gap-[13px] sm:grid-cols-2 xl:grid-cols-4"
                        >
                          {filteredProjects.map((project) => (
                            <ProjectCard
                              key={project.id}
                              project={project}
                              lang={lang}
                              onSelect={setSelectedProject}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Sidebar Column: Latest Published Feed */}
              <div className="lg:sticky lg:top-[84px]">
                <LatestShowcase
                  lang={lang}
                  projects={latestProjects}
                  onSelectProject={setSelectedProject}
                  onShowAllUpdates={handleShowAllUpdates}
                />
              </div>
            </div>
          </section>

          <TechStackBar
            lang={lang}
            activeQuery={filters.query}
            onSelectTech={handleSelectTech}
          />
        </main>
      )}

      <ContactFooter lang={lang} showAbout={!isAdminRoute} />

      <ProjectModal
        lang={lang}
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <AdminSyncModal
        open={syncModalOpen}
        lang={lang}
        onClose={() => setSyncModalOpen(false)}
        onSyncCompleted={fetchProjects}
        onOpenAdminPage={() => navigateTo('/admin')}
      />
    </div>
  );
}
