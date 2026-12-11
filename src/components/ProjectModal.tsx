import { Code2, ExternalLink, Globe, Smartphone, Triangle, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { PortfolioProject, UiLanguage } from '../types/portfolio';
import {
  formatDisplayDate,
  getProjectDeploymentInfo,
} from '../utils/portfolio';
import { ProjectVisual } from './ProjectVisual';

interface ProjectModalProps {
  lang: UiLanguage;
  project: PortfolioProject | null;
  onClose: () => void;
}

export function ProjectModal({ lang, project, onClose }: ProjectModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const isAr = lang === 'ar';

  useEffect(() => {
    if (!project) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const { kind, liveUrl, vercelUrl, repoUrl } = getProjectDeploymentInfo(project);
  const deploymentStatusLabel =
    kind === 'vercel'
      ? isAr
        ? 'منشور على Vercel'
        : 'Published on Vercel'
      : kind === 'web'
        ? isAr
          ? 'منشور على الويب'
          : 'Published on Web'
        : isAr
          ? 'تطبيق هاتف'
          : 'Mobile App';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000a] p-5 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="max-h-[90vh] w-full max-w-[590px] overflow-y-auto rounded-[16px] border border-slate-200 bg-white shadow-[0_25px_80px_#000a] dark:border-[#28709a] dark:bg-[#071d33]"
      >
        {/* Visual header */}
        <div className="ph-visual-fade relative h-[190px] w-full overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#0b3a60] to-[#06182b] dark:border-[#24445f]">
          <ProjectVisual project={project} size="card" />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق نافذة تفاصيل المشروع' : 'Close project details'}
            className="absolute top-3 left-3 z-[3] inline-flex h-[35px] w-[35px] items-center justify-center rounded-full border border-[#47637d] bg-[#06172a] text-white hover:border-[#08baf4] hover:text-[#08baf4] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5d7288] dark:text-[#9fb4ca]">
            <span className="rounded-[14px] border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:border-[#145d7e] dark:bg-[#073653] dark:text-[#5bdfff]">
              {project.category || (isAr ? 'غير مصنف' : 'Uncategorized')}
            </span>
            <span
              className={
                kind === 'mobile'
                  ? 'inline-flex items-center gap-1 rounded-[14px] border border-[#2d76a8] bg-[#072642]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#087cf0] dark:bg-[#061c34] dark:text-[#9be4ff]'
                  : 'inline-flex items-center gap-1 rounded-[14px] border border-[#08b95f]/60 bg-[#064b2b]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] dark:bg-[#064b2b] dark:text-[#9bffd0]'
              }
            >
              {kind === 'mobile' ? (
                <Smartphone className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>{deploymentStatusLabel}</span>
            </span>
            {project.language && project.language !== 'غير محدد' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{project.language}</span>
              </>
            )}
            {project.pushedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatDisplayDate(project.pushedAt, lang)}</span>
              </>
            )}
          </div>

          <h2
            id="project-modal-title"
            className="mt-2.5 text-xl font-bold text-[#10243a] dark:text-[#f4f8ff] sm:text-2xl"
          >
            {project.title}
          </h2>

          <div className="mt-4 space-y-4 text-sm leading-[1.8] text-[#344f6a] dark:text-[#c0d0df]">
            <div>
              <h3 className="text-xs font-semibold text-[#087cf0] dark:text-[#08baf4]">
                {isAr ? 'الغرض من المشروع' : 'Purpose'}
              </h3>
              <p className="mt-1 text-[#10243a] dark:text-[#f4f8ff]">
                {project.purpose ||
                  (isAr
                    ? 'لم يُضف وصف تفصيلي لهذا المشروع حتى الآن.'
                    : 'No detailed description recorded yet.')}
              </p>
            </div>

            {project.usage && (
              <div>
                <h3 className="text-xs font-semibold text-[#087cf0] dark:text-[#08baf4]">
                  {isAr ? 'الاستخدامات' : 'Usage'}
                </h3>
                <p className="mt-1">{project.usage}</p>
              </div>
            )}

            {project.benefits && (
              <div>
                <h3 className="text-xs font-semibold text-[#087cf0] dark:text-[#08baf4]">
                  {isAr ? 'الفوائد والقيمة الهندسية' : 'Engineering Value'}
                </h3>
                <p className="mt-1">{project.benefits}</p>
              </div>
            )}

            {project.features.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-[#087cf0] dark:text-[#08baf4]">
                  {isAr ? 'أبرز المميزات المستخلصة من الكود' : 'Key Features'}
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 ps-5">
                  {project.features.map((feat, i) => (
                    <li key={`${project.id}-feat-${i}`}>{feat}</li>
                  ))}
                </ul>
              </div>
            )}

            {!project.usage && !project.benefits && project.features.length === 0 && (
              <p className="rounded-[10px] border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-[#5d7288] dark:border-[#183b5a] dark:bg-[#041629] dark:text-[#9fb4ca]">
                {isAr
                  ? 'تُستخلص تفاصيل الاستخدام والفوائد والمميزات تلقائياً من شيفرة المستودع عند تشغيل المزامنة الذكية.'
                  : 'Usage, benefits, and features are extracted automatically from repository source during AI sync.'}
              </p>
            )}

            {project.tech.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-[#087cf0] dark:text-[#08baf4]">
                  {isAr ? 'التقنيات والأدوات' : 'Technologies'}
                </h3>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {project.tech.map((t) => (
                    <span
                      key={`${project.id}-modal-tech-${t}`}
                      className="rounded-[14px] border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-mono text-[11px] text-sky-700 dark:border-[#145d7e] dark:bg-[#073653] dark:text-[#5bdfff]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Deployment & Repository Links Breakdown */}
            <div className="rounded-[12px] border border-slate-200 bg-slate-50/80 p-3.5 dark:border-[#183b5a] dark:bg-[#041629]">
              <h3 className="text-xs font-semibold text-[#087cf0] dark:text-[#08baf4]">
                {isAr ? 'حالة النشر والربط مع GitHub و Vercel' : 'Deployment & Repository Links'}
              </h3>
              <dl className="mt-2 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-[#5d7288] dark:text-[#9fb4ca]">
                    {isAr ? 'نوع التطبيق:' : 'Distribution:'}
                  </dt>
                  <dd className="font-semibold text-[#10243a] dark:text-[#f4f8ff]">
                    {kind === 'vercel'
                      ? isAr
                        ? 'موقع ويب منشور على vercel.com'
                        : 'Web app deployed on vercel.com'
                      : kind === 'web'
                        ? isAr
                          ? 'موقع ويب مباشر'
                          : 'Live web deployment'
                        : isAr
                          ? 'تطبيق هاتف (غير منشور كموقع على Vercel)'
                          : 'Mobile App (GitHub repository)'}
                  </dd>
                </div>

                {repoUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">
                      {isAr ? 'مستودع GitHub:' : 'GitHub Repo:'}
                    </dt>
                    <dd className="min-w-0 max-w-full">
                      <a
                        href={repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="block truncate font-mono text-[11px] text-[#087cf0] hover:underline dark:text-[#38bdf8]"
                      >
                        {repoUrl}
                      </a>
                    </dd>
                  </div>
                )}

                {liveUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">
                      {kind === 'vercel'
                        ? isAr
                          ? 'الموقع على Vercel:'
                          : 'Vercel Site:'
                        : isAr
                          ? 'رابط الموقع:'
                          : 'Live URL:'}
                    </dt>
                    <dd className="min-w-0 max-w-full">
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="block truncate font-mono text-[11px] text-[#059669] hover:underline dark:text-[#00df7c]"
                      >
                        {liveUrl}
                      </a>
                    </dd>
                  </div>
                )}

                {vercelUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">
                      {isAr ? 'لوحة Vercel:' : 'Vercel Project:'}
                    </dt>
                    <dd className="min-w-0 max-w-full">
                      <a
                        href={vercelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="block truncate font-mono text-[11px] text-[#087cf0] hover:underline dark:text-[#38bdf8]"
                      >
                        {vercelUrl}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Direct Links Row */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-[#183b5a]">
            <span className="font-mono text-xs text-[#5d7288] dark:text-[#9fb4ca]">
              {project.slug}
            </span>

            <div className="flex flex-wrap items-center gap-2.5">
              {repoUrl && (
                <a
                  href={repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[24px] border border-slate-300 bg-[#f3f8fd] px-4 py-2 text-xs font-semibold text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c5574] dark:bg-[#06172a] dark:text-[#eaf4ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap shrink-0"
                >
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'المستودع على GitHub' : 'GitHub Repo'}</span>
                </a>
              )}

              {vercelUrl && (
                <a
                  href={vercelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[24px] border border-slate-300 bg-[#f3f8fd] px-4 py-2 text-xs font-semibold text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c5574] dark:bg-[#06172a] dark:text-[#eaf4ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors whitespace-nowrap shrink-0"
                >
                  <Triangle className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>{isAr ? 'لوحة Vercel' : 'Vercel Project'}</span>
                </a>
              )}

              {liveUrl && (
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ph-primary-btn inline-flex items-center gap-2 rounded-[24px] px-4 py-2 text-xs font-bold text-white transition-all whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'فتح الموقع الحي' : 'Open Live Site'}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
