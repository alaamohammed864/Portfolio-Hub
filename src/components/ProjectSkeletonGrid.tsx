export function ProjectSkeletonGrid() {
  return (
    <div
      aria-label="جاري تحميل المشاريع"
      className="grid grid-cols-1 gap-[13px] sm:grid-cols-2 xl:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={`skeleton-${index}`}
          className="rounded-[11px] border border-slate-200 bg-white p-4 dark:border-[#2a4965] dark:bg-[#071b30]"
        >
          <div className="h-[135px] w-full animate-pulse rounded-lg bg-slate-200 dark:bg-[#0b2540]" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-[#123c5d]" />
          <div className="mt-2.5 space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-[#0b2540]" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-[#0b2540]" />
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 pt-2">
            <div className="h-7 flex-1 animate-pulse rounded-[18px] bg-slate-200 dark:bg-[#06172a]" />
            <div className="h-7 flex-1 animate-pulse rounded-[18px] bg-slate-200 dark:bg-[#06172a]" />
          </div>
        </div>
      ))}
    </div>
  );
}
