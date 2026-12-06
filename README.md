# معرض الأعمال المركزي — المهندس علاء محمد (Portfolio Hub)

## الافتراضات المسجلة (Assumptions)
1. **حسابات المصدر**: تم اعتماد اسم المستخدم `alaamohammed864` لجلب مستودعات GitHub العامة واستبعاد النسخ المنسوخة (`forks`) والمستودع الخاص بالمعرض نفسه (`portfolio-hub`)، وربط مشاريع Vercel عبر `VERCEL_TEAM_ID` (مثل حساب `alaamohammed864s-projects`).
2. **التشغيل المحلي للمسارات الخلفية دون Express**: تعتمد المنصة في الإنتاج على **Vercel Serverless Functions** داخل مجلد `api/` بصيغة Node (`@vercel/node`) دون استخدام Express. ولتشغيل نقاط `/api/*` محلياً أثناء التطوير عبر `npm run dev`، يوجّه إضافة Vite خفيفة في `vite.config.ts` طلبات `/api/*` مباشرة إلى الدوال الموجودة في `api/`.
3. **التخزين والنسخة الاحتياطية**: يتم حفظ `projects.json` في **Vercel Blob** عند توفر `BLOB_READ_WRITE_TOKEN`، وفي حال عدم توفره محلياً يُستخدم تخزين مؤقت داخل `.data/projects.cache.json` مع الرجوع التلقائي إلى الملف الثابت `data/projects.seed.json` المولّد من المستودعات العامة الحقيقية.
4. **بريدج حماية `/admin` قبل ضبط الأسرار**: عند ضبط `ADMIN_PASSWORD` في متغيرات البيئة يتم التحقق منه مباشرة على الخادم؛ وفي حال كان فارغاً في بيئة المعاينة، يعرض المسار `/admin` نموذج تهيئة لمرة واحدة لتعيين كلمة مرور مشفّرة بـ `scrypt`.
5. **حد الدفعات**: تعالج كل دورة `/api/sync` بحد أقصى **10 مستودعات** جديدة أو محدّثة (`pushed_at` متغيّر) لتفادي مهلة الدالة السحابية، وتُستكمل البقية تلقائياً في التشغيلات التالية بشكل آمن (`idempotent`).

---

## المزايا الرئيسية
- **واجهة عربية احترافية (RTL)** بتصميم هندسي داكن افتراضياً مع دعم الوضع الفاتح وتبديل الثيم، وخطي `IBM Plex Sans Arabic` و`IBM Plex Mono`.
- **مزامنة ذكية تلقائية**: جلب مستودعات GitHub العامة + ربط روابط الإنتاج الحية من Vercel (`/v9/projects`) + دمج المشاريع اليدوية من `data/manual-projects.json`.
- **تلخيص ذكي بالذكاء الاصطناعي**: يستخدم **Gemini (`gemini-4-hydrogen`)** افتراضياً عبر `GEMINI_API_KEY`، مع إمكانية التبديل إلى **Claude** عبر `LLM_PROVIDER=anthropic` في `api/_lib/llm.ts`.
- **تشغيل مجدول + فوري**: عبر Vercel Cron يومياً (`vercel.json`)، وGitHub Actions كل ساعة أو يدوياً (`.github/workflows/trigger-sync.yml`)، إضافةً إلى زر محمي خلف `/admin`.

---

## التشغيل المحلي (Local Development)

1. تثبيت الاعتماديات:
   ```bash
   npm install
   ```
2. إنشاء ملف `.env` انطلاقاً من `.env.example` وتعبئة المفاتيح المطلوبة:
   ```bash
   cp .env.example .env
   ```
3. تشغيل خادم التطوير على المنفذ `3000`:
   ```bash
   npm run dev
   ```
4. تشغيل الاختبارات الوحدية وفحص الأنواع:
   ```bash
   npx tsx --test src/utils/portfolio.test.ts
   npx tsx --test api/_lib/sanitize.test.ts
   npm run lint
   npm run build
   ```

---

## متغيرات البيئة (Environment Variables)

| المتغير | الغرض |
| --- | --- |
| `GITHUB_TOKEN` | توكن GitHub (اختياري للمستودعات العامة، موصى به لرفع حد الطلبات) |
| `VERCEL_TOKEN` | توكن Vercel API لقراءة المشاريع وروابط الإنتاج الحية |
| `VERCEL_TEAM_ID` | معرف الفريق/الحساب في Vercel (`alaamohammed864s-projects` أو Team ID) |
| `LLM_PROVIDER` | مزوّد التلخيص: `gemini` (افتراضي) أو `anthropic` |
| `GEMINI_API_KEY` | مفتاح Google Gemini API |
| `ANTHROPIC_API_KEY` | مفتاح Anthropic Claude (اختياري عند اختيار `anthropic`) |
| `BLOB_READ_WRITE_TOKEN` | توكن القراءة والكتابة لـ Vercel Blob |
| `SYNC_SECRET` | مفتاح سري لحماية نقطة `/api/sync` عند الاستدعاء من GitHub Actions |
| `ADMIN_PASSWORD` | كلمة مرور الدخول إلى صفحة `/admin` لتشغيل المزامنة يدوياً |

---

## خطوات النشر على Vercel

1. **رفع المشروع إلى GitHub** باسم مستودع `portfolio-hub` تحت حساب `alaamohammed864`.
2. **ربط المستودع بـ Vercel**: أنشئ مشروعاً جديداً في Vercel واختر مستودع `portfolio-hub` (سيكتشف `Vite` وإعدادات `vercel.json` تلقائياً).
3. **تفعيل Vercel Blob**: من تبويب **Storage** في مشروع Vercel، أنشئ Blob Store واربطه بالمشروع ليُضاف `BLOB_READ_WRITE_TOKEN` تلقائياً.
4. **إضافة متغيرات البيئة**: من **Settings → Environment Variables** أضف `GITHUB_TOKEN`، `VERCEL_TOKEN`، `VERCEL_TEAM_ID`، `GEMINI_API_KEY`، `SYNC_SECRET`، و`ADMIN_PASSWORD` (و`ANTHROPIC_API_KEY` إن رغبت)، ثم أضف `PORTFOLIO_URL` و`SYNC_SECRET` في **GitHub Repository Secrets** ليعمل الـ Workflow الساعي.
5. **تشغيل أول Sync يدوياً**: افتح الرابط `/admin` في موقعك المنشور، سجّل الدخول بكلمة مرور `ADMIN_PASSWORD`، واضغط **"تحديث الآن"** (أو استدعِ `POST /api/sync` مع ترويسة `Authorization: Bearer <SYNC_SECRET>`).
