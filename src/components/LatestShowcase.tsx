import { Plus, X, Zap } from 'lucide-react';
import { useState } from 'react';
import type { PortfolioProject, UiLanguage } from '../types/portfolio';
import { formatDisplayDate, getProjectDeploymentInfo } from '../utils/portfolio';
import { ProjectVisual } from './ProjectVisual';

interface LatestShowcaseProps {
  lang: UiLanguage;
  projects: PortfolioProject[];
  onSelectProject: (project: PortfolioProject) => void;
  onShowAllUpdates: () => void;
}

export function LatestShowcase({
  lang,
  projects,
  onSelectProject,
  onShowAllUpdates,
}: LatestShowcaseProps) {
  const [collapsed, setCollapsed] = useState(false);
  const isAr = lang === 'ar';

  if (projects.length === 0) return null;

  if (collapsed) {
    return (
      <aside
        id="updates"
        className="rounded-[11px] border border-slate-200 bg-[#f7fbff] p-3.5 dark:border-[#24445f] dark:bg-[#071b30]"
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex w-full items-center justify-between text-sm font-bold text-[#10243a] dark:text-[#f4f8ff]"
        >
          <span className="inline-flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#ffc44d]" aria-hidden="true" />
            <span>{isAr ? 'أحدث ما نُشر' : 'Latest Updates'}</span>
          </span>
          <span className="text-xs text-[#08baf4]">{isAr ? 'إظهار' : 'Show'}</span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      id="updates"
      aria-label={isAr ? 'أحدث ما نُشر' : 'Latest Updates'}
      className="h-max rounded-[11px] border border-slate-200 bg-[#f7fbff] p-[14px] dark:border-[#24445f] dark:bg-[#071b30]"
    >
      <div className="mb-2 flex items-center justify-between text-[18px] font-bold text-[#10243a] dark:text-[#f4f8ff]">
        <h2 className="inline-flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#ffc44d]" aria-hidden="true" />
          <span>{isAr ? 'أحدث ما نُشر' : 'Latest Activity'}</span>
        </h2>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label={isAr ? 'طي قائمة أحدث ما نُشر' : 'Collapse latest activity'}
          className="rounded p-1 text-[#71869a] hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-[#0b2540] dark:hover:text-white transition-colors"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-[#1a3b58]">
        {projects.map((proj) => {
          const { kind } = getProjectDeploymentInfo(proj);
          const statusNote =
            kind === 'vercel'
              ? isAr
                ? 'منشور على Vercel'
                : 'Published on Vercel'
              : kind === 'web'
                ? isAr
                  ? 'منشور على الويب'
                  : 'Published on Web'
                : isAr
                  ? 'تطبيق هاتف · GitHub'
                  : 'Mobile App · GitHub';

          return (
            <div key={proj.id} className="flex items-center gap-[10px] py-[11px]">
              <button
                type="button"
                onClick={() => onSelectProject(proj)}
                aria-label={proj.title}
                className="h-[54px] w-[57px] shrink-0 overflow-hidden rounded-[8px] border border-slate-200 bg-[#123c5d] dark:border-[#24445f]"
              >
                <ProjectVisual project={proj} size="thumb" />
              </button>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#5d7288] dark:text-[#9eb2c7]">
                  {statusNote}
                </p>
                <b className="mt-0.5 block truncate text-[12px] font-bold text-[#10243a] dark:text-[#f4f8ff]">
                  {proj.title}
                </b>
                <small className="mt-1 block text-[11px] text-[#5d7288] dark:text-[#9eb2c7] tabular-nums">
                  {formatDisplayDate(proj.pushedAt, lang)}
                </small>
                <button
                  type="button"
                  onClick={() => onSelectProject(proj)}
                  className="mt-1 inline-block text-[11px] font-medium text-[#087cf0] hover:underline dark:text-[#35caff]"
                >
                  {isAr ? 'عرض التفاصيل' : 'View details'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onShowAllUpdates}
        className="mt-1 flex w-full items-center justify-center gap-1.5 pt-2.5 pb-0.5 text-[12px] font-medium text-[#087cf0] hover:underline dark:text-[#39cfff]"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isAr ? 'عرض جميع التحديثات' : 'View all updates'}</span>
      </button>
    </aside>
  );
}
