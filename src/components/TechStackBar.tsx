import { Settings2 } from 'lucide-react';
import { useState } from 'react';
import type { UiLanguage } from '../types/portfolio';

interface TechStackBarProps {
  lang: UiLanguage;
  activeQuery: string;
  onSelectTech: (tech: string) => void;
}

const PRIMARY_TECHS = [
  'React',
  'Three.js',
  'TypeScript',
  'HTML',
  'Kotlin',
  'JavaScript',
  'Python',
  'Vercel',
  'GitHub',
];

const EXTRA_TECHS = ['CAD', 'BIM', 'P&ID', 'WALK MODE', 'Digital Twin'];

export function TechStackBar({ lang, activeQuery, onSelectTech }: TechStackBarProps) {
  const [showMore, setShowMore] = useState(false);
  const isAr = lang === 'ar';
  const list = showMore ? [...PRIMARY_TECHS, ...EXTRA_TECHS] : PRIMARY_TECHS;

  return (
    <section
      aria-label={isAr ? 'التقنيات التي أعمل بها' : 'Technologies I Work With'}
      className="mx-[1%] my-5 rounded-[13px] border border-slate-200 bg-[#f7fbff] p-[14px] dark:border-[#1d405e] dark:bg-[#071b30]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 text-[15px] sm:text-[16px] font-bold text-[#087cf0] dark:text-[#3bd0ff] whitespace-nowrap shrink-0">
          <Settings2 className="h-4 w-4 text-[#08baf4]" aria-hidden="true" />
          <span>{isAr ? 'التقنيات التي أعمل بها' : 'Technologies'}</span>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {list.map((tech) => {
            const isSelected = activeQuery.trim().toLowerCase() === tech.toLowerCase();
            return (
              <button
                key={tech}
                type="button"
                onClick={() => onSelectTech(isSelected ? '' : tech)}
                aria-pressed={isSelected}
                className={`rounded-[24px] border px-[13px] py-[7px] font-mono text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-[#08baf4] bg-[#08baf4] text-[#031426] font-bold'
                    : 'border-slate-300 bg-white text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#31516e] dark:bg-[#0a223b] dark:text-[#e5f0fc] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4]'
                }`}
              >
                {tech}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="rounded-[24px] border border-slate-300 bg-white px-[13px] py-[7px] text-[12px] font-medium text-[#5d7288] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#31516e] dark:bg-[#0a223b] dark:text-[#e5f0fc] dark:hover:border-[#08baf4] transition-colors whitespace-nowrap shrink-0"
          >
            {showMore ? (isAr ? 'أقل' : 'Less') : isAr ? 'والمزيد...' : 'More...'}
          </button>
        </div>
      </div>
    </section>
  );
}
