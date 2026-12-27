import { useEffect, useRef, type RefObject } from 'react';
import { useBodyScrollLock } from './useBodyScrollLock';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const modalStack: symbol[] = [];

interface UseModalBehaviorOptions {
  active: boolean;
  onClose: () => void;
  containerRef: RefObject<HTMLElement | null>;
  enableBackButton?: boolean;
}

/**
 * Shared accessible popup behavior:
 * - Ref-counted mobile-safe background scroll lock
 * - Escape key closes only the topmost open popup
 * - Focus trap inside container + restore focus on close
 * - Android hardware/gesture back button closes the popup via history.pushState/popstate
 */
export function useModalBehavior({
  active,
  onClose,
  containerRef,
  enableBackButton = true,
}: UseModalBehaviorOptions): void {
  useBodyScrollLock(active);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active) return;

    const modalToken = Symbol('modal');
    modalStack.push(modalToken);
    const previousFocus = document.activeElement as HTMLElement | null;

    // Move initial focus inside popup if not already there
    const focusTimer = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      if (container.contains(document.activeElement)) return;
      const autoFocusEl = container.querySelector<HTMLElement>('[autofocus]');
      if (autoFocusEl) {
        autoFocusEl.focus();
        return;
      }
      const firstFocusable = container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    }, 0);

    // Push a history entry so Android Back closes the popup cleanly
    let pushedHistory = false;
    let closedByPop = false;
    if (enableBackButton) {
      const currentState =
        window.history.state && typeof window.history.state === 'object'
          ? (window.history.state as Record<string, unknown>)
          : {};
      window.history.pushState(
        { ...currentState, __pcModal: String(modalStack.length) },
        '',
        window.location.href
      );
      pushedHistory = true;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const isTop = modalStack[modalStack.length - 1] === modalToken;
      if (!isTop) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const container = containerRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!current || current === first || !container.contains(current)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!current || current === last || !container.contains(current)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    const handlePopState = () => {
      const isTop = modalStack[modalStack.length - 1] === modalToken;
      if (!isTop) return;
      closedByPop = true;
      onCloseRef.current();
    };

    document.addEventListener('keydown', handleKeyDown, true);
    if (enableBackButton) {
      window.addEventListener('popstate', handlePopState);
    }

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (enableBackButton) {
        window.removeEventListener('popstate', handlePopState);
      }
      const idx = modalStack.lastIndexOf(modalToken);
      if (idx !== -1) modalStack.splice(idx, 1);

      if (pushedHistory && !closedByPop) {
        const st = window.history.state as Record<string, unknown> | null;
        if (st && '__pcModal' in st) {
          window.history.back();
        }
      }

      if (previousFocus && typeof previousFocus.focus === 'function') {
        window.setTimeout(() => previousFocus.focus(), 0);
      }
    };
  }, [active, containerRef, enableBackButton]);
}
