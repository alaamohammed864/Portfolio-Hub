import { Code2, ExternalLink, Mail, Rocket, Triangle } from 'lucide-react';
import type { UiLanguage } from '../types/portfolio';
import { VERCEL_PROJECTS_DASHBOARD } from '../utils/portfolio';

interface ContactFooterProps {
  lang: UiLanguage;
  showAbout?: boolean;
}

export function ContactFooter({ lang, showAbout = true }: ContactFooterProps) {
  const isAr = lang === 'ar';

  return (
    <>
      {showAbout && (
        <section
          id="about"
          className="mx-[1%] my-5 rounded-[13px] border border-slate-200 bg-[#f7fbff] p-5 sm:p-6 dark:border-[#1d405e] dark:bg-[#071b30]"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <h2 className="text-lg font-bold text-[#10243a] dark:text-[#f4f8ff] sm:text-xl">
                {isAr ? 'حولي — التخصصات والخبرة الهندسية' : 'About Me — Engineering & Development'}
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#50677e] dark:text-[#c0d0df]">
                {isAr
                  ? 'مهندس نفط وطاقة ومطور أنظمة ويب متكاملة، أركّز على تحويل المفاهيم الهندسية المعقدة في المصافي والمضخات والسلامة الصناعية إلى تطبيقات تفاعلية ثلاثية الأبعاد ومنصات تعليمية تعمل بسلاسة في المتصفح.'
                  : 'Petroleum & Energy Engineer and Full-Stack Developer transforming refinery systems, pump hydraulics, and industrial safety workflows into interactive 3D web simulations and educational platforms.'}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <a
                  href="https://github.com/alaamohammed864"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[25px] border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c4e6c] dark:bg-[#0a2038] dark:text-[#f1f7ff] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors"
                >
                  <Code2 className="h-4 w-4 text-[#08baf4]" aria-hidden="true" />
                  <span>GitHub (alaamohammed864)</span>
                </a>

                <a
                  href={VERCEL_PROJECTS_DASHBOARD}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[25px] border border-[#08baf4]/50 bg-[#08baf4]/15 px-4 py-2 text-xs font-semibold text-[#087cf0] hover:bg-[#08baf4] hover:text-[#031426] dark:text-[#5bdfff] transition-colors"
                >
                  <Triangle className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>{isAr ? 'كل المشاريع على Vercel' : 'All Vercel Projects'}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-5">
              <div className="rounded-[11px] border border-slate-200 bg-white p-3.5 dark:border-[#24445f] dark:bg-[#0a2038]">
                <h3 className="text-xs sm:text-sm font-bold text-[#10243a] dark:text-[#f4f8ff]">
                  {isAr ? '01. التوائم الرقمية' : '01. Digital Twins'}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#50677e] dark:text-[#9fb4ca]">
                  {isAr
                    ? 'محاكاة ثلاثية الأبعاد للمصافي ووضع التجول الحر ورسومات P&ID.'
                    : '3D refinery environments, WALK MODE, and interactive P&ID.'}
                </p>
              </div>

              <div className="rounded-[11px] border border-slate-200 bg-white p-3.5 dark:border-[#24445f] dark:bg-[#0a2038]">
                <h3 className="text-xs sm:text-sm font-bold text-[#10243a] dark:text-[#f4f8ff]">
                  {isAr ? '02. أنظمة النفط والطاقة' : '02. Energy Systems'}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#50677e] dark:text-[#9fb4ca]">
                  {isAr
                    ? 'أكاديمية المضخات وتصاريح العمل الآمنة والسلامة ISO 45001.'
                    : 'Centrifugal pump simulators, PTW, and HSE platforms.'}
                </p>
              </div>

              <div className="rounded-[11px] border border-slate-200 bg-white p-3.5 dark:border-[#24445f] dark:bg-[#0a2038]">
                <h3 className="text-xs sm:text-sm font-bold text-[#10243a] dark:text-[#f4f8ff]">
                  {isAr ? '03. التعليم والتشخيص' : '03. EdTech & 3D'}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#50677e] dark:text-[#9fb4ca]">
                  {isAr
                    ? 'تطبيقات تعليمية عربية مثل عدسة التشريح ومنصات التدريب.'
                    : 'Arabic educational web & offline Android apps.'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <footer
        id="contact"
        className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-[#f7fbff] px-[2.5%] py-5 text-center text-[12px] text-[#50677e] dark:border-[#1a4567] dark:bg-[#041528] dark:text-[#b5c8db] md:flex-row md:text-start"
      >
        {/* Links + Copyright */}
        <div className="flex flex-col items-center gap-1.5 md:items-start">
          <nav
            aria-label={isAr ? 'روابط التذييل' : 'Footer links'}
            className="flex flex-wrap items-center justify-center gap-2 font-medium"
          >
            <a href="#top" className="hover:text-[#08baf4] transition-colors">
              {isAr ? 'الرئيسية' : 'Home'}
            </a>
            <span aria-hidden="true">|</span>
            <a href="#projects" className="hover:text-[#08baf4] transition-colors">
              {isAr ? 'المشاريع' : 'Projects'}
            </a>
            <span aria-hidden="true">|</span>
            <a href="#about" className="hover:text-[#08baf4] transition-colors">
              {isAr ? 'حولي' : 'About'}
            </a>
            <span aria-hidden="true">|</span>
            <a href="#contact" className="hover:text-[#08baf4] transition-colors">
              {isAr ? 'تواصل معي' : 'Contact'}
            </a>
          </nav>
          <p>
            © {new Date().getFullYear()}{' '}
            {isAr
              ? 'المهندس علاء محمد. جميع الحقوق محفوظة.'
              : 'Eng. Alaa Mohammed. All rights reserved.'}
          </p>
        </div>

        {/* Platform Icon Links */}
        <div className="flex items-center gap-2.5">
          <a
            href="https://www.instagram.com/alaamohammmadsalih/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isAr ? 'التواصل المباشر' : 'Direct Contact'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c4e6c] dark:bg-[#0a2038] dark:text-[#e2edf8] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="https://github.com/alaamohammed864"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c4e6c] dark:bg-[#0a2038] dark:text-[#e2edf8] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href={VERCEL_PROJECTS_DASHBOARD}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Vercel Projects"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-[#10243a] hover:border-[#08baf4] hover:text-[#087cf0] dark:border-[#2c4e6c] dark:bg-[#0a2038] dark:text-[#e2edf8] dark:hover:border-[#08baf4] dark:hover:text-[#08baf4] transition-colors"
          >
            <Triangle className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          </a>
        </div>

        {/* Closing tagline */}
        <p className="inline-flex items-center gap-2 font-medium">
          <Rocket className="h-4 w-4 text-[#08baf4]" aria-hidden="true" />
          <span>{isAr ? 'معاً نحو مستقبل رقمي أكثر إبداعاً' : 'Engineering the digital future'}</span>
        </p>
      </footer>
    </>
  );
}
