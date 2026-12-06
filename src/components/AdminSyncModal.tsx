import { ImagePlus, KeyRound, RefreshCw, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { UiLanguage } from '../types/portfolio';
import { formatDisplayDate } from '../utils/portfolio';

interface AdminSyncModalProps {
  open: boolean;
  lang: UiLanguage;
  onClose: () => void;
  onSyncCompleted: () => void;
  onOpenAdminPage: () => void;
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

export function AdminSyncModal({
  open,
  lang,
  onClose,
  onSyncCompleted,
  onOpenAdminPage,
}: AdminSyncModalProps) {
  const isAr = lang === 'ar';
  const [authToken, setAuthToken] = useState('');
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [configurationRequired, setConfigurationRequired] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResponse | null>(null);
  const [syncError, setSyncError] = useState('');

  const [isGeneratingCovers, setIsGeneratingCovers] = useState(false);
  const [coverMessage, setCoverMessage] = useState('');
  const [coverError, setCoverError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCheckingAuth(true);
    fetch('/api/admin')
      .then((res) => res.json())
      .then((data: { needsBootstrap?: boolean; configurationRequired?: boolean }) => {
        setNeedsBootstrap(Boolean(data.needsBootstrap));
        setConfigurationRequired(Boolean(data.configurationRequired));
      })
      .catch(() => {
        setAuthError(isAr ? 'تعذر التحقق من حالة الإدارة.' : 'Failed checking admin status.');
      })
      .finally(() => setCheckingAuth(false));
  }, [open, isAr]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, bootstrap: needsBootstrap }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || (isAr ? 'فشل تسجيل الدخول.' : 'Authentication failed.'));
        return;
      }
      setAuthToken(data.token);
      setPassword('');
      setNeedsBootstrap(false);
    } catch {
      setAuthError(isAr ? 'تعذر الاتصال بالخادم.' : 'Network error.');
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
        setSyncError(data.details || data.error || (isAr ? 'فشلت عملية المزامنة.' : 'Sync failed.'));
        return;
      }
      setSyncResult(data);
      onSyncCompleted();
    } catch {
      setSyncError(isAr ? 'حدث خطأ في الشبكة أثناء المزامنة.' : 'Network error during sync.');
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleGenerateCovers() {
    if (!authToken) return;
    setIsGeneratingCovers(true);
    setCoverError('');
    setCoverMessage('');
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
        setCoverError(data.message || data.error || (isAr ? 'تعذر توليد الصور.' : 'Cover generation failed.'));
        return;
      }
      setCoverMessage(
        data.message ||
          (isAr
            ? `تم توليد ${data.generatedNow ?? 0} صورة بالذكاء الاصطناعي.`
            : `Generated ${data.generatedNow ?? 0} AI covers.`)
      );
      if ((data.generatedNow ?? 0) > 0) {
        onSyncCompleted();
      }
    } catch {
      setCoverError(isAr ? 'تعذر الاتصال بخدمة توليد الصور.' : 'Network error generating covers.');
    } finally {
      setIsGeneratingCovers(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000a] p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-modal-title"
        className="w-full max-w-lg rounded-[16px] border border-slate-200 bg-white p-6 shadow-[0_25px_80px_#000a] dark:border-[#28709a] dark:bg-[#071d33]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#183b5a]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#08baf4]/15 text-[#08baf4]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="sync-modal-title" className="text-base font-bold text-[#10243a] dark:text-[#f4f8ff]">
                {isAr ? 'مزامنة GitHub وVercel وتوليد الصور' : 'Sync GitHub, Vercel & AI Covers'}
              </h2>
              <p className="text-xs text-[#5d7288] dark:text-[#9fb4ca]">
                {isAr ? 'يتطلب كلمة مرور الإدارة لتشغيل التحديث والتلخيص' : 'Admin password required'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق نافذة المزامنة' : 'Close sync modal'}
            className="rounded-full border border-slate-300 p-1.5 text-slate-500 hover:border-[#08baf4] hover:text-[#08baf4] dark:border-[#47637d] dark:bg-[#06172a] dark:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {checkingAuth ? (
          <div className="mt-5 h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-[#0a2038]" />
        ) : configurationRequired ? (
          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-300">
            {isAr
              ? 'يجب ضبط المتغير ADMIN_PASSWORD في إعدادات البيئة على Vercel لتفعيل المزامنة من المتصفح.'
              : 'Set ADMIN_PASSWORD in Vercel Environment Variables to enable admin sync.'}
          </div>
        ) : !authToken ? (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            {needsBootstrap && (
              <p className="rounded-lg border border-[#08baf4]/30 bg-[#08baf4]/10 p-3 text-xs text-[#087cf0] dark:text-[#5bdfff]">
                {isAr
                  ? 'لم يُضبط المتغير ADMIN_PASSWORD بعد. عيّن كلمة مرور (6 أحرف فأكثر) لحماية المزامنة.'
                  : 'ADMIN_PASSWORD is not set yet. Claim an admin password (min 6 chars) to continue.'}
              </p>
            )}

            <div>
              <label
                htmlFor="modal-admin-password"
                className="block text-xs font-semibold text-[#10243a] dark:text-[#e2edf8]"
              >
                {needsBootstrap
                  ? isAr
                    ? 'تعيين كلمة مرور الإدارة'
                    : 'Set Admin Password'
                  : isAr
                    ? 'كلمة مرور الإدارة'
                    : 'Admin Password'}
              </label>
              <input
                id="modal-admin-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isAr ? 'أدخل كلمة المرور...' : 'Enter password...'}
                className="mt-1.5 w-full rounded-[12px] border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-[#10243a] focus:border-[#08baf4] focus:outline-none dark:border-[#294762] dark:bg-[#041629] dark:text-white"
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
              className="ph-primary-btn w-full rounded-[13px] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 transition-all"
            >
              {isSubmittingAuth
                ? isAr
                  ? 'جاري التحقق...'
                  : 'Verifying...'
                : needsBootstrap
                  ? isAr
                    ? 'حفظ كلمة المرور والدخول'
                    : 'Save & Continue'
                  : isAr
                    ? 'تحقق للمزامنة'
                    : 'Authenticate'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-3.5">
            <p className="text-xs leading-relaxed text-[#50677e] dark:text-[#c0d0df]">
              {isAr
                ? 'يجلب التحديث مستودعات GitHub وروابط Vercel ويلخّص حتى 10 مشاريع مع توليد أغلفة الذكاء الاصطناعي للمستودعات الجديدة.'
                : 'Fetches GitHub repos, links Vercel deployments, summarizes up to 10 repos, and generates bespoke AI covers.'}
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleRunSync}
                disabled={isSyncing || isGeneratingCovers}
                className="ph-primary-btn inline-flex flex-1 items-center justify-center gap-2 rounded-[13px] px-4 py-2.5 text-xs sm:text-sm font-bold text-white disabled:opacity-60 transition-all whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>
                  {isSyncing
                    ? isAr
                      ? 'جاري المزامنة...'
                      : 'Syncing...'
                    : isAr
                      ? 'بدء التحديث الآن'
                      : 'Start Sync Now'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleGenerateCovers}
                disabled={isGeneratingCovers || isSyncing}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[13px] border border-[#2c5574] bg-[#0a2038] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#5bdfff] hover:border-[#08baf4] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <ImagePlus className={`h-4 w-4 ${isGeneratingCovers ? 'animate-pulse' : ''}`} aria-hidden="true" />
                <span>
                  {isGeneratingCovers
                    ? isAr
                      ? 'جاري التوليد...'
                      : 'Generating...'
                    : isAr
                      ? 'توليد صور الذكاء الاصطناعي'
                      : 'Generate AI Covers'}
                </span>
              </button>
            </div>

            {syncError && (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                {syncError}
              </p>
            )}

            {coverError && (
              <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                {coverError}
              </p>
            )}

            {coverMessage && (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                {coverMessage}
              </p>
            )}

            {syncResult && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-[#183b5a] dark:bg-[#041629]">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[#5d7288] dark:text-[#9fb4ca]">{isAr ? 'مستودعات GitHub:' : 'GitHub Repos:'}</span>{' '}
                    <strong className="font-mono">{syncResult.totalGithubRepos ?? 0}</strong>
                  </div>
                  <div>
                    <span className="text-[#5d7288] dark:text-[#9fb4ca]">{isAr ? 'مرتبطة بـ Vercel:' : 'Vercel Linked:'}</span>{' '}
                    <strong className="font-mono text-[#08baf4]">{syncResult.vercelLinkedCount ?? 0}</strong>
                  </div>
                  <div>
                    <span className="text-[#5d7288] dark:text-[#9fb4ca]">{isAr ? 'لُخّص الآن:' : 'Summarized:'}</span>{' '}
                    <strong className="font-mono">{syncResult.summarizedNow ?? 0}</strong>
                  </div>
                  <div>
                    <span className="text-[#5d7288] dark:text-[#9fb4ca]">{isAr ? 'صور مولّدة الآن:' : 'AI Covers:'}</span>{' '}
                    <strong className="font-mono text-[#00df7c]">{syncResult.coversGeneratedNow ?? 0}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[#5d7288] dark:text-[#9fb4ca]">{isAr ? 'التحديث:' : 'Updated:'}</span>{' '}
                    <strong>{formatDisplayDate(syncResult.updated, lang)}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex justify-end border-t border-slate-200 pt-3 dark:border-[#183b5a]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdminPage();
            }}
            className="text-xs font-medium text-[#087cf0] hover:underline dark:text-[#35caff]"
          >
            {isAr ? 'فتح لوحة الإدارة الكاملة ←' : 'Open full admin console ->'}
          </button>
        </div>
      </div>
    </div>
  );
}
