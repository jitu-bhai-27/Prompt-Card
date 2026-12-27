import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/40">
      <div className="w-12 h-12 rounded-full bg-light-primary-container/60 dark:bg-dark-primary-container/50 text-light-primary dark:text-dark-primary flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-headline text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
        {title}
      </h3>
      <p className="mt-1 text-[14px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
        {description}
      </p>
      {(primaryAction || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
