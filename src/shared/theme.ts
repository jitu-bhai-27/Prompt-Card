export const THEME_CLASSES = {
  surfaceLowest:
    'bg-light-surface-container-lowest dark:bg-dark-surface-container-low',
  surfaceCard:
    'bg-light-surface-container-lowest dark:bg-dark-surface-container',
  surfaceLow:
    'bg-light-surface-container-low dark:bg-dark-surface-container',
  border:
    'border-light-outline-variant dark:border-dark-outline-variant',
  borderSubtle:
    'border-light-outline-variant/60 dark:border-dark-outline-variant/60',
  textPrimary:
    'text-light-on-surface dark:text-dark-on-surface',
  textMuted:
    'text-light-on-surface-variant dark:text-dark-on-surface-variant',
  primaryBtn:
    'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-100',
  secondaryBtn:
    'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-100',
  dangerBtn:
    'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[14px] font-semibold hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error transition-colors duration-100',
  inputBase:
    'w-full min-h-[44px] px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant text-[14px] focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none',
  countCell:
    'w-8 text-right font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0',
} as const;
