import { useEffect } from 'react';

let lockCount = 0;
let savedScrollY = 0;
let savedBodyStyles: {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
} | null = null;
let savedHtmlOverflow = '';

function acquireLock(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  lockCount += 1;
  if (lockCount > 1) return;

  savedScrollY = window.scrollY || window.pageYOffset || 0;
  const body = document.body;
  const html = document.documentElement;

  savedBodyStyles = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    overflow: body.style.overflow,
  };
  savedHtmlOverflow = html.style.overflow;

  html.style.overflow = 'hidden';
  body.style.position = 'fixed';
  body.style.top = `-${savedScrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
  body.style.overflow = 'hidden';
}

function releaseLock(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (lockCount === 0) return;
  lockCount -= 1;
  if (lockCount > 0) return;

  const body = document.body;
  const html = document.documentElement;

  html.style.overflow = savedHtmlOverflow;
  if (savedBodyStyles) {
    body.style.position = savedBodyStyles.position;
    body.style.top = savedBodyStyles.top;
    body.style.left = savedBodyStyles.left;
    body.style.right = savedBodyStyles.right;
    body.style.width = savedBodyStyles.width;
    body.style.overflow = savedBodyStyles.overflow;
  } else {
    body.style.position = '';
    body.style.top = '';
    body.style.left = '';
    body.style.right = '';
    body.style.width = '';
    body.style.overflow = '';
  }

  savedBodyStyles = null;
  window.scrollTo(0, savedScrollY);
}

/**
 * Ref-counted background scroll lock that also blocks touch-scroll chaining
 * on iOS Safari and Android Chrome while any popup, modal, drawer, or sheet is open.
 */
export function useBodyScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    acquireLock();
    return () => releaseLock();
  }, [active]);
}
