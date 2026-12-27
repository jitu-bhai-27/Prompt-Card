import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';

export interface PopoverMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  dividerBefore?: boolean;
  onSelect: () => void;
}

interface PopoverMenuProps {
  ariaLabel: string;
  items: PopoverMenuItem[];
  align?: 'right' | 'left';
  bottomSafeOffset?: number;
}

/**
 * Smart three-dot menu that renders via portal with fixed viewport positioning,
 * automatically flipping upward or downward to remain fully visible on screen
 * (including on the last cards and above the sticky selection bar).
 */
export function PopoverMenu({
  ariaLabel,
  items,
  bottomSafeOffset = 12,
}: PopoverMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    placement: 'down' | 'up';
    maxHeight: number;
  }>({ top: 0, left: 0, placement: 'down', maxHeight: 320 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const computePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = menuRef.current?.offsetWidth || 208;
    const menuHeight = menuRef.current?.offsetHeight || Math.min(items.length * 46 + 16, 340);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;
    const bottomBoundary = vh - Math.max(margin, bottomSafeOffset);

    const spaceBelow = bottomBoundary - rect.bottom - 4;
    const spaceAbove = rect.top - margin - 4;

    const shouldFlipUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;
    const placement: 'down' | 'up' = shouldFlipUp ? 'up' : 'down';

    let top = placement === 'down' ? rect.bottom + 4 : rect.top - menuHeight - 4;
    const maxHeight = Math.max(120, placement === 'down' ? spaceBelow : spaceAbove);

    if (top < margin) top = margin;
    if (top + menuHeight > bottomBoundary) {
      top = Math.max(margin, bottomBoundary - menuHeight);
    }

    let left = rect.right - menuWidth;
    if (left < margin) left = margin;
    if (left + menuWidth > vw - margin) {
      left = Math.max(margin, vw - menuWidth - margin);
    }

    setPosition({ top, left, placement, maxHeight });
  };

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
    const raf = window.requestAnimationFrame(computePosition);
    return () => window.cancelAnimationFrame(raf);
  }, [open, items.length, bottomSafeOffset]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleReposition = () => computePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
      >
        <MoreVertical className="w-5 h-5" aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            data-placement={position.placement}
            style={{
              position: 'fixed',
              top: `${position.top}px`,
              left: `${position.left}px`,
              maxHeight: `${position.maxHeight}px`,
            }}
            className="w-52 overflow-y-auto overscroll-contain rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-xl py-1 z-[80]"
          >
            {items.map((item) => (
              <div key={item.id}>
                {item.dividerBefore && (
                  <div className="my-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60" />
                )}
                <button
                  role="menuitem"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    item.onSelect();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 min-h-[44px] text-left text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary ${
                    item.danger
                      ? 'text-light-error dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/40'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
