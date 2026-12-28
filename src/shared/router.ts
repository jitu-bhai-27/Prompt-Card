import type { AppRoute } from '../types';

export function parseHashRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === '/' || clean === '/cards') {
    return { page: 'cards' };
  }
  if (clean === '/login') {
    return { page: 'login' };
  }
  if (clean === '/deleted' || clean === '/trash') {
    return { page: 'deleted' };
  }
  if (clean === '/updates' || clean === '/releases') {
    return { page: 'updates' };
  }
  if (clean === '/collections') {
    return { page: 'collections', collectionId: null };
  }
  if (clean.startsWith('/collections/')) {
    const rawId = clean.slice('/collections/'.length).split('?')[0] ?? '';
    const decoded = rawId ? decodeURIComponent(rawId) : null;
    return { page: 'collections', collectionId: decoded || null };
  }
  return { page: 'cards' };
}

export function buildHashRoute(route: AppRoute): string {
  switch (route.page) {
    case 'login':
      return '#/login';
    case 'deleted':
      return '#/deleted';
    case 'updates':
      return '#/updates';
    case 'collections':
      return route.collectionId
        ? `#/collections/${encodeURIComponent(route.collectionId)}`
        : '#/collections';
    case 'cards':
    default:
      return '#/cards';
  }
}

export function navigateToRoute(route: AppRoute, replace = false): void {
  const targetHash = buildHashRoute(route);
  if (window.location.hash === targetHash) return;
  if (replace) {
    window.history.replaceState(window.history.state, '', targetHash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = targetHash;
  }
}
