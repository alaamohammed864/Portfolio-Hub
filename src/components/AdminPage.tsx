import { ArrowRight, ImagePlus, KeyRound, RefreshCw } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { formatDisplayDate } from '../utils/portfolio';

interface AdminPageProps {
  onBackHome: () => void;
  onSyncCompleted: () => void;
}

interface SyncResponse {
  ok: boolean;
  updated?: string;
  totalGithubRepos?: number;
  vercelLinkedCount?: number;
  summarizedNow?: number;
  reusedFromCache?: number;
  pendingCount?: number;
  coversGeneratedNow?: number;
  coversPendingCount?: number;
  errors?: string[];
  error?: string;
  details?: string;
}

interface CoversResponse {
  ok: boolean;
  generatedNow?: number;
  remainingMissing?: number;
  quotaBlocked?: boolean;
  message?: string;
  error?: string;
}

export default function AdminPage({ onBackHome, onSyncCompleted }: AdminPageProps) {
  const [authToken, setAuthToken] = useState<string>('');
  const [needsBootstrap, setNeedsBootstrap] = useState<boolean>(false);
  const [configurationRequired, setConfigurationRequired] = useState<boolean>(false);
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true);
  const [password, setPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState<boolean>(false);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncResult, setSyncResult] = useState<SyncResponse | null>(null);
  const [syncError, setSyncError] = useState<string>('');

  const [isGeneratingCovers, setIsGeneratingCovers] = useState<boolean>(false);
  const [coverResult, setCoverResult] = useState<CoversResponse | null>(null);
  const [coverError, setCoverError] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin')
      .then((res) => res.json())
      .then((data: { needsBootstrap?: boolean; configurationRequired?: boolean }) => {
        if (!mounted) return;
        setNeedsBootstrap(Boolean(data.needsBootstrap));
        setConfigurationRequired(Boolean(data.configurationRequired));
      })
      .catch(() => {
        if (!mounted) return;
        setAuthError('تعذر التحقق من حالة الإدارة.');
      })
      .finally(() => {
        if (mounted) setCheckingAuth(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingAuth(true);

    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password,
          bootstrap: needsBootstrap,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'فشل تسجيل الدخول.');
        return;
      }
      setAuthToken(data.token);
      setPassword('');
      setNeedsBootstrap(false);
    } catch {
      setAuthError('تعذر الاتصال بالخادم أثناء التحقق.');
    } finally {
      setIsSubmittingAuth(false);
    }
  }

  async function handleRunSync() {
    if (!authToken) return;
    setIsSyncing(true);
    setSyncError('');
    setSyncResult(null);

    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = (await res.json()) as SyncResponse;
      if (!res.ok || !data.ok) {
        setSyncError(data.details || data.error || 'فشلت عملية المزامنة.');
        return;
      }
      setSyncResult(data);
      onSyncCompleted();
    } catch {
      setSyncError('حدث خطأ في الشبكة أثناء تنفيذ المزامنة.');
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleGenerateCovers() {
    if (!authToken) return;
    setIsGeneratingCovers(true);
    setCoverError('');
    setCoverResult(null);

    try {
      const res = await fetch('/api/covers', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = (await res.json()) as CoversResponse;
      if (!res.ok || !data.ok) {
        setCoverError(data.message || data.error || 'تعذر توليد الصور للمستودعات المتبقية.');
        return;
      }
      setCoverResult(data);
      if ((data.generatedNow ?? 0) > 0) {
        onSyncCompleted();
      }
    } catch {
      setCoverError('حدث خطأ في الشبكة أثناء طلب توليد صور الذكاء الاصطناعي.');
    } finally {
      setIsGeneratingCovers(false);
    }
  }

  return (
    <main className="mx-auto min-h-[75vh] max-w-2xl px-4 py-12 sm:px-6">
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5d7288] hover:text-[#08baf4] dark:text-[#9fb4ca] dark:hover:text-[#08baf4]"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>العودة إلى معرض الأعمال</span>
        </button>
      </div>

      <section className="rounded-[16px] border border-slate-200 bg-[#f7fbff] p-6 dark:border-[#24445f] dark:bg-[#071b30] sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#08baf4]/15 text-[#08baf4]">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#10243a] dark:text-[#f4f8ff]">
              لوحة إدارة المزامنة وتوليد الصور
            </h1>
            <p className="text-xs text-[#5d7288] dark:text-[#9fb4ca]">
              نقطة محمية لتشغيل مزامنة GitHub وVercel والتلخيص الذكي وصور المستودعات
            </p>
          </div>
        </div>

        {checkingAuth ? (
          <div className="mt-6 h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-[#0a2038]" />
        ) : configurationRequired ? (
          <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-300">
            يجب ضبط المتغير <code className="font-mono">ADMIN_PASSWORD</code> في إعدادات البيئة على Vercel لتفعيل لوحة الإدارة والمزامنة بشكل آمن.
          </div>
        ) : !authToken ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {needsBootstrap && (
              <p className="rounded-lg border border-[#08baf4]/30 bg-[#08baf4]/10 p-3 text-xs leading-relaxed text-[#087cf0] dark:text-[#5bdfff]">
                لم يُضبط المتغير <code className="font-mono">ADMIN_PASSWORD</code> بعد في البيئة. أدخل كلمة مرور جديدة (6 أحرف على الأقل) لحماية لوحة الإدارة في هذه المعاينة.
              </p>
            )}

            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-sm font-medium text-[#10243a] dark:text-[#e2edf8]"
              >
                {needsBootstrap ? 'تعيين كلمة مرور الإدارة' : 'كلمة مرور الإدارة'}
              </label>
              <input
                id="admin-password-input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور..."
                className="mt-1.5 w-full rounded-[12px] border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#10243a] focus:border-[#08baf4] focus:outline-none dark:border-[#294762] dark:bg-[#041629] dark:text-[#f4f8ff]"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-rose-500">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmittingAuth}
              className="ph-primary-btn inline-flex items-center justify-center rounded-[13px] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 transition-all"
            >
              {isSubmittingAuth
                ? 'جاري التحقق...'
                : needsBootstrap
                  ? 'حفظ كلمة المرور والدخول'
                  : 'تسجيل الدخول'}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            <p className="text-sm leading-relaxed text-[#50677e] dark:text-[#c0d0df]">
              يقرأ زر التحديث مستودعات <code className="font-mono">alaamohammed864</code> وروابط Vercel، ويولّد ملخصات عربية لما تغيّر فقط بحد أقصى 10 مستودعات في كل تشغيل مع توليد صور الذكاء الاصطناعي للمشاريع التي لم تُولَّد لها صور بعد.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRunSync}
                disabled={isSyncing || isGeneratingCovers}
                className="ph-primary-btn inline-flex items-center gap-2 rounded-[13px] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 transition-all"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncing ? 'جاري المزامنة والتلخيص...' : 'تحديث الآن'}</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateCovers}
                disabled={isGeneratingCovers || isSyncing}
                className="inline-flex items-center gap-2 rounded-[13px] border border-[#2c5574] bg-[#0a2038] px-5 py-2.5 text-sm font-semibold text-[#5bdfff] hover:border-[#08baf4] disabled:opacity-60 transition-colors"
              >
                <ImagePlus
                  className={`h-4 w-4 ${isGeneratingCovers ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isGeneratingCovers
                    ? 'جاري توليد صور الذكاء الاصطناعي...'
                    : 'توليد صور الذكاء الاصطناعي للمستودعات المتبقية'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAuthToken('')}
                className="rounded-[13px] border border-slate-300 px-4 py-2.5 text-xs font-medium text-[#50677e] hover:border-[#08baf4] dark:border-[#2c4e6c] dark:text-[#c0d0df]"
              >
                تسجيل الخروج
              </button>
            </div>

            {syncError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400"
              >
                {syncError}
              </div>
            )}

            {coverError && (
              <div
                role="alert"
                className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300"
              >
                {coverError}
              </div>
            )}

            {coverResult && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                {coverResult.message}
              </div>
            )}

            {syncResult && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-[#183b5a] dark:bg-[#041629]">
                <h2 className="text-sm font-bold text-[#10243a] dark:text-[#f4f8ff]">
                  نتيجة المزامنة
                </h2>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">مستودعات GitHub</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#10243a] dark:text-[#f4f8ff] tabular-nums">
                      {syncResult.totalGithubRepos ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">روابط Vercel</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#08baf4] tabular-nums">
                      {syncResult.vercelLinkedCount ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">لُخّص في هذه الدفعة</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#10243a] dark:text-[#f4f8ff] tabular-nums">
                      {syncResult.summarizedNow ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">صور مولّدة الآن</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#00df7c] tabular-nums">
                      {syncResult.coversGeneratedNow ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">متبقي للدفعة التالية</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#ffc44d] tabular-nums">
                      {syncResult.pendingCount ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5d7288] dark:text-[#9fb4ca]">وقت التحديث</dt>
                    <dd className="mt-0.5 text-xs font-semibold text-[#10243a] dark:text-[#e2edf8] tabular-nums">
                      {formatDisplayDate(syncResult.updated, 'ar')}
                    </dd>
                  </div>
                </dl>

                {Array.isArray(syncResult.errors) && syncResult.errors.length > 0 && (
                  <div className="mt-4 border-t border-slate-200 pt-3 dark:border-[#183b5a]">
                    <p className="text-xs font-semibold text-[#ffc44d]">
                      ملاحظات أثناء التشغيل:
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pr-4 text-xs text-[#5d7288] dark:text-[#9fb4ca]">
                      {syncResult.errors.map((err, i) => (
                        <li key={`sync-err-${i}`}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
