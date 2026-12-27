import type { CardType, Side } from '../../types';
import { CARD_TYPE_LABELS, SIDE_LABELS } from '../copy';

export function SideBadge({ side }: { side: Side }) {
  const isFrontend = side === 'frontend';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[12px] leading-4 font-semibold tracking-[0.02em] ${
        isFrontend
          ? 'bg-light-info-container text-light-on-info-container dark:bg-dark-info-container dark:text-dark-on-info-container'
          : 'bg-light-tertiary-container text-light-on-tertiary-container dark:bg-dark-tertiary-container dark:text-dark-on-tertiary-container'
      }`}
    >
      {SIDE_LABELS[side]}
    </span>
  );
}

export function TypeBadge({ type }: { type: CardType }) {
  const styles =
    type === 'default'
      ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
      : type === 'on-demand'
        ? 'bg-light-warning-container text-light-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container'
        : 'bg-light-surface-container-high text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[12px] leading-4 font-semibold tracking-[0.02em] ${styles}`}
    >
      {CARD_TYPE_LABELS[type]}
    </span>
  );
}
