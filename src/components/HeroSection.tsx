import { ArrowLeft, ArrowRight, Clock, Code2, FolderGit2, Globe, Rocket } from 'lucide-react';
import type { PortfolioStats, UiLanguage } from '../types/portfolio';
import { formatIsoDateShort } from '../utils/portfolio';

interface HeroSectionProps {
  lang: UiLanguage;
  stats: PortfolioStats;
  isLoading: boolean;
}

export function HeroSection({ lang, stats, isLoading }: HeroSectionProps) {
  const isAr = lang === 'ar';

  return (
    <section id="top" className="mx-[1%]">
      {/* Panoramic Refinery + Engineer + Sonar Rings Banner */}
      <div className="ph-hero relative flex min-h-[250px] sm:min-h-[280px] items-center justify-center overflow-hidden rounded-b-[13px]">
        <div
          aria-hidden="true"
          className="ph-hero-refinery pointer-events-none absolute inset-y-0 left-0 w-[50%] opacity-25 sm:w-[29%] sm:opacity-60 lg:w-[34%] xl:w-[38%] xl:opacity-95"
        />
        <div
          aria-hidden="true"
          className="ph-hero-engineer pointer-events-none absolute inset-y-0 right-0 w-[50%] opacity-25 sm:w-[25%] sm:opacity-65 lg:w-[27%] xl:w-[32%] xl:opacity-95"
        />
        <div
          aria-hidden="true"
          className="ph-hero-tech pointer-events-none absolute inset-0"
        />

        {/* Centered Hero Copy */}
        <div className="relative z-[2] w-[92%] max-w-[650px] py-5 text-center sm:w-[70%] lg:w-[56%]">
          <div className="text-[11px] sm:text-[12px] tracking-[2px] text-[#42d3ff] font-medium uppercase">
            ENGINEERING · SOFTWARE · DIGITAL INNOVATION
          </div>

          <h1 className="mt-2 mb-1 text-[34px] font-bold leading-tight text-white sm:text-[46px] lg:text-[56px]">
            {isAr ? (
              <>
                المهندس <span className="text-[#10c4f8]">علاء محمد</span>
              </>
            ) : (
              <>
                Eng. <span className="text-[#10c4f8]">Alaa Mohammed</span>
              </>
            )}
          </h1>

          <h2 className="text-[16px] font-semibold text-white sm:text-[20px] lg:text-[23px]">
            {isAr
              ? 'مهندس برمجيات Full-Stack ومصمم واجهات'
              : 'Full-Stack Software Engineer & UI Designer'}
          </h2>

          <p className="mx-auto mt-3.5 mb-4 max-w-xl text-[13px] leading-relaxed text-[#d0deeb] sm:text-[16px]">
            {isAr
              ? 'أبني حلولاً رقمية مبتكرة تجمع بين الهندسة والتقنية والذكاء الاصطناعي'
              : 'Building innovative digital twins, engineering simulations, and AI-powered web systems'}
          </p>

          <a
            href="#projects"
            className="ph-primary-btn inline-flex items-center gap-2.5 rounded-[28px] px-[27px] py-[12px] text-sm font-bold text-white transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#08baf4]"
          >
            <span>{isAr ? 'استعرض مشاريعي' : 'Explore My Projects'}</span>
            {isAr ? (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </a>
        </div>
      </div>

      {/* Connected 5-Column Live Stats Strip */}
      <dl
        aria-label={isAr ? 'إحصائيات المعرض الحية' : 'Live Portfolio Statistics'}
        className="grid grid-cols-2 overflow-hidden rounded-b-[14px] border border-t-0 border-slate-200 bg-[#f7fbff] shadow-[0_12px_30px_#0001] dark:border-[#142f49] dark:bg-[#071a2c] dark:shadow-[0_12px_30px_#0005] sm:grid-cols-3 lg:grid-cols-5"
      >
        <div className="flex flex-col items-center justify-center border-b border-e border-slate-200 px-2 py-3 text-center dark:border-b-[#24445f] dark:border-e-[#1c7899] lg:border-b-0 lg:border-e-2">
          <dt className="text-[13px] sm:text-[14px] text-[#50677e] dark:text-[#d4e0eb]">
            {isAr ? 'المشاريع' : 'Projects'}
          </dt>
          <dd className="mt-0.5 flex items-center justify-center gap-2 font-mono text-[22px] sm:text-[24px] font-bold text-[#10243a] dark:text-[#f4f8ff] tabular-nums">
            <span>{isLoading ? '—' : stats.totalProjects}</span>
            <Rocket className="h-5 w-5 text-[#ffc44d]" aria-hidden="true" />
          </dd>
        </div>

        <div className="flex flex-col items-center justify-center border-b border-slate-200 px-2 py-3 text-center dark:border-b-[#24445f] dark:border-e-[#1c7899] sm:border-e lg:border-b-0 lg:border-e-2">
          <dt className="text-[13px] sm:text-[14px] text-[#50677e] dark:text-[#d4e0eb]">
            {isAr ? 'المستودعات' : 'Repositories'}
          </dt>
          <dd className="mt-0.5 flex items-center justify-center gap-2 font-mono text-[22px] sm:text-[24px] font-bold text-[#10243a] dark:text-[#f4f8ff] tabular-nums">
            <span>{isLoading ? '—' : stats.totalRepos}</span>
            <FolderGit2 className="h-5 w-5 text-[#08c2ff]" aria-hidden="true" />
          </dd>
        </div>

        <div className="flex flex-col items-center justify-center border-b border-e border-slate-200 px-2 py-3 text-center dark:border-b-[#24445f] dark:border-e-[#1c7899] sm:border-e-0 lg:border-b-0 lg:border-e-2">
          <dt className="text-[13px] sm:text-[14px] text-[#50677e] dark:text-[#d4e0eb]">
            {isAr ? 'لغات البرمجة' : 'Languages'}
          </dt>
          <dd className="mt-0.5 flex items-center justify-center gap-2 font-mono text-[22px] sm:text-[24px] font-bold text-[#10243a] dark:text-[#f4f8ff] tabular-nums">
            <span>{isLoading ? '—' : stats.uniqueLanguages}</span>
            <Code2 className="h-5 w-5 text-[#818cf8]" aria-hidden="true" />
          </dd>
        </div>

        <div className="flex flex-col items-center justify-center border-b border-slate-200 px-2 py-3 text-center dark:border-b-[#24445f] dark:border-e-[#1c7899] sm:border-b-0 sm:border-e lg:border-e-2">
          <dt className="text-[13px] sm:text-[14px] text-[#50677e] dark:text-[#d4e0eb]">
            {isAr ? 'المواقع الحية' : 'Live Sites'}
          </dt>
          <dd className="mt-0.5 flex items-center justify-center gap-2 font-mono text-[22px] sm:text-[24px] font-bold text-[#059669] dark:text-[#00df7c] tabular-nums">
            <span>{isLoading ? '—' : stats.liveCount}</span>
            <Globe className="h-5 w-5 text-[#00df7c]" aria-hidden="true" />
          </dd>
        </div>

        <div className="col-span-2 flex flex-col items-center justify-center px-2 py-3 text-center sm:col-span-2 lg:col-span-1">
          <dt className="text-[13px] sm:text-[14px] text-[#50677e] dark:text-[#d4e0eb]">
            {isAr ? 'آخر تحديث' : 'Last Sync'}
          </dt>
          <dd className="mt-1 flex items-center justify-center gap-2 font-mono text-[17px] sm:text-[18px] font-bold text-[#10243a] dark:text-[#f4f8ff] tabular-nums">
            <span>{isLoading ? '—' : formatIsoDateShort(stats.lastUpdatedIso)}</span>
            <Clock className="h-5 w-5 text-[#08c2ff]" aria-hidden="true" />
          </dd>
        </div>
      </dl>
    </section>
  );
}
