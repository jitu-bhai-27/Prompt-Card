export type AppTarget = 'web' | 'android';

const rawTarget = (import.meta.env?.VITE_APP_TARGET ?? '').toString().trim().toLowerCase();

export const APP_TARGET: AppTarget = rawTarget === 'android' ? 'android' : 'web';

export const IS_ANDROID_OFFLINE = APP_TARGET === 'android';

const DEFAULT_RELEASES_MANIFEST_URL =
  'https://jitu-bhai-27.github.io/Prompt-Card/packs/releases.json';

export const RELEASES_MANIFEST_URL: string = (() => {
  const configured = (import.meta.env?.VITE_RELEASES_MANIFEST_URL ?? '').toString().trim();
  if (configured) return configured;
  return DEFAULT_RELEASES_MANIFEST_URL;
})();

export const BUNDLED_BASE_PACK_PATH = `${import.meta.env.BASE_URL}packs/base-pack.json`;
export const BUNDLED_MANIFEST_PATH = `${import.meta.env.BASE_URL}packs/releases.json`;
