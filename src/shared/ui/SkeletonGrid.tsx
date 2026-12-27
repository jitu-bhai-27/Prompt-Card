export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading prompt cards"
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 flex flex-col gap-3 animate-pulse"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-1">
              <div className="w-5 h-5 rounded-xs bg-light-surface-container-high dark:bg-dark-surface-container-high" />
              <div className="flex flex-col gap-1.5 flex-1">
                <div className="h-4 w-2/3 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high" />
                <div className="h-3 w-1/3 rounded bg-light-surface-container dark:bg-dark-surface-container-highest" />
              </div>
            </div>
            <div className="w-6 h-6 rounded bg-light-surface-container dark:bg-dark-surface-container-highest" />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-3.5 w-full rounded bg-light-surface-container dark:bg-dark-surface-container-highest" />
            <div className="h-3.5 w-5/6 rounded bg-light-surface-container dark:bg-dark-surface-container-highest" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="h-5 w-16 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high" />
            <div className="h-5 w-16 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high" />
          </div>
        </div>
      ))}
    </div>
  );
}
