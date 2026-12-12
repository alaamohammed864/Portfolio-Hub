import { Box, Code2, ExternalLink, Globe, Smartphone, Triangle } from 'lucide-react';
import type { PortfolioProject, UiLanguage } from '../types/portfolio';
import { getProjectDeploymentInfo } from '../utils/portfolio';
import { ProjectVisual } from './ProjectVisual';

interface ProjectCardProps {
  project: PortfolioProject;
  lang: UiLanguage;
  onSelect: (project: PortfolioProject) => void;
}

export function ProjectCard({ project, lang, onSelect }: ProjectCardProps) {
  const isAr = lang === 'ar';
  const { kind, liveUrl, vercelUrl, repoUrl, hostLabel } = getProjectDeploymentInfo(project);
  const displayTags = [
    ...(project.category && project.category !== 'أخرى' ? [project.category] : []),
    ...project.tech,
  ]
    .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx)
    .slice(0, 3);

  return (
    <article className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-[11px] border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#08baf4] dark:border-[#2a4965] dark:bg-transparent dark:ph-card-dark">
      <div>
        {/* Card Visual Preview (151px desktop, click opens modal) */}
        <button
          type="button"
          onClick={() => onSelect(project)}
          aria-label={
            isAr ? `عرض تفاصيل مشروع ${project.title}` : `Inspect ${project.title} details`
          }
          className="ph-visual-fade relative block h-[168px] sm:h-[151px] w-full overflow-hidden text-start focus-visible:outline-2 focus-visible:outline-[#08baf4]"
        >
          <ProjectVisual project={project} size="card" />

          {kind === 'vercel' ? (
            <span className="absolute top-[9px] right-[9px] z-[2] inline-flex items-center gap-1.5 rounded-[20px] border border-[#08b95f] bg-[#064b2bdf] px-2.5 py-[4px] text-[11px] font-semibold text-[#9bffd0]">
              <span className="h-2 w-2 rounded-full bg-[#00ee80]" aria-hidden="true" />
              <span>{isAr ? 'مباشر · Vercel' : 'Live · Vercel'}</span>
            </span>
          ) : kind === 'web' ? (
            <span className="absolute top-[9px] right-[9px] z-[2] inline-flex items-center gap-1.5 rounded-[20px] border border-emerald-400/70 bg-[#053b4bde] px-2.5 py-[4px] text-[11px] font-semibold text-emerald-200">
              <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{isAr ? 'مباشر · ويب' : 'Live · Web'}</span>
            </span>
          ) : !repoUrl && project.source === 'manual' ? (
            <span className="absolute top-[9px] right-[9px] z-[2] inline-flex items-center gap-1.5 rounded-[20px] border border-[#2d76a8] bg-[#061c34e6] px-2.5 py-[4px] text-[11px] font-semibold text-[#9be4ff]">
              <Box className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
              <span>{isAr ? 'نموذج 3D' : '3D Model'}</span>
            </span>
          ) : (
            <span className="absolute top-[9px] right-[9px] z-[2] inline-flex items-center gap-1.5 rounded-[20px] border border-[#2d76a8] bg-[#061c34e6] px-2.5 py-[4px] text-[11px] font-semibold text-[#9be4ff]">
              <Smartphone className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
              <span>{isAr ? 'تطبيق هاتف' : 'Mobile App'}</span>
            </span>
          )}
        </button>

        {/* Card Content */}
        <div className="p-[11px]">
          <h3 className="mb-[7px] truncate text-[16px] font-bold text-[#10243a] dark:text-[#f4f8ff]">
            <button
              type="button"
              onClick={() => onSelect(project)}
              className="w-full truncate text-start hover:text-[#087cf0] dark:hover:text-[#08baf4] transition-colors"
            >
              {project.title}
            </button>
          </h3>

          <p className="mb-[8px] min-h-[40px] text-[12px] leading-[1.6] text-[#50677e] dark:text-[#c0d0df] line-clamp-2">
            {project.purpose ||
              (isAr
                ? 'مستودع مضاف للمعرض بانتظار التلخيص التفصيلي.'
                : 'Repository included in portfolio hub.')}
          </p>

          {/* Deployment / Mobile App Indicator */}
          {liveUrl ? (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              title={liveUrl}
              className="mb-[8px] flex items-center gap-1.5 truncate font-mono text-[11px] font-medium text-[#087cf0] hover:underline dark:text-[#38bdf8]"
            >
              <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{hostLabel}</span>
            </a>
          ) : (
            <div className="mb-[8px] flex items-center gap-1.5 truncate text-[11px] font-medium text-[#50677e] dark:text-[#9bd4f5]">
              {!repoUrl && project.source === 'manual' ? (
                <Box className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
              ) : (
                <Smartphone className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
              )}
              <span className="truncate">
                {repoUrl
                  ? isAr
                    ? 'تطبيق هاتف · مستودع GitHub'
                    : 'Mobile App · GitHub Repo'
                  : isAr
                    ? 'نموذج هندسي 3D · مشروع مستقل'
                    : '3D Engineering Model · Standalone'}
              </span>
            </div>
          )}

          {/* Pill Tag Chips */}
          <div className="mb-[9px] flex min-h-[24px] flex-wrap gap-[5px]">
            {displayTags.map((tag) => (
              <span
                key={`${project.id}-tag-${tag}`}
                className="rounded-[14px] border border-sky-200 bg-sky-50 px-2 py-[3px] text-[10px] font-medium text-sky-700 dark:border-[#145d7e] dark:bg-[#073653] dark:text-[#5bdfff]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="flex items-center gap-[6px] px-[11px] pb-[11px]">
        {repoUrl && (
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isAr ? `فتح مستودع GitHub لمشروع ${project.title}` : `GitHub repo for ${project.title}`}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-[18px] border border-slate-300 bg-[#f3f8fd] px-1.5 py-[7px] text-[11px] font-medium text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#304e69] dark:bg-[#06172a] dark:text-[#eaf4ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap"
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        )}

        {vercelUrl && (
          <a
            href={vercelUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isAr ? `صفحة مشروع Vercel لـ ${project.title}` : `Vercel project for ${project.title}`}
            title={isAr ? 'لوحة المشروع على Vercel' : 'Vercel Project Dashboard'}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-[18px] border border-slate-300 bg-[#f3f8fd] px-1.5 py-[7px] text-[11px] font-medium text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#304e69] dark:bg-[#06172a] dark:text-[#eaf4ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap"
          >
            <Triangle className="h-2.5 w-2.5 fill-current shrink-0" aria-hidden="true" />
            <span>Vercel</span>
          </a>
        )}

        {liveUrl ? (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isAr ? `مشاهدة الموقع الحي لمشروع ${project.title}` : `Visit live site for ${project.title}`}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-[18px] border border-sky-400/60 bg-sky-50 px-1.5 py-[7px] text-[11px] font-semibold text-sky-700 hover:border-[#08baf4] hover:bg-[#08baf4] hover:text-white dark:border-[#304e69] dark:bg-[#06172a] dark:text-[#eaf4ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isAr ? 'مشاهدة الموقع' : 'Live Site'}</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(project)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-[18px] border border-slate-300 bg-[#f3f8fd] px-1.5 py-[7px] text-[11px] font-medium text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#304e69] dark:bg-[#06172a] dark:text-[#eaf4ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap"
          >
            <span>{isAr ? 'التفاصيل' : 'Details'}</span>
          </button>
        )}
      </div>
    </article>
  );
}
