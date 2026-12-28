import type { PromptPackRelease, ReleaseManifest } from '../types';
import {
  BUNDLED_BASE_PACK_PATH,
  BUNDLED_MANIFEST_PATH,
  RELEASES_MANIFEST_URL,
} from '../config/appTarget';
import {
  mergeReleaseLists,
  parseReleaseManifest,
  resolvePackUrl,
} from '../features/releases/releaseLogic';

const REMOTE_CACHE_KEY = 'prompt-card-offline:remoteManifest:v1';
const FETCH_TIMEOUT_MS = 8000;

async function fetchTextWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    window.clearTimeout(timer);
  }
}

function readCachedRemoteManifest(): ReleaseManifest | null {
  try {
    const raw = window.localStorage.getItem(REMOTE_CACHE_KEY);
    if (!raw) return null;
    const { manifest } = parseReleaseManifest(JSON.parse(raw));
    return manifest;
  } catch {
    return null;
  }
}

function saveCachedRemoteManifest(manifest: ReleaseManifest): void {
  try {
    window.localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify(manifest));
  } catch {
    // ignore storage quota errors
  }
}

export interface LoadedReleasesResult {
  releases: PromptPackRelease[];
  manifestSourceMap: Record<string, string>;
  remoteStatus: 'ok' | 'offline' | 'skipped';
  lastCheckedAt: string | null;
  error?: string;
}

export const releaseService = {
  async fetchBundledBasePackText(): Promise<string> {
    return fetchTextWithTimeout(BUNDLED_BASE_PACK_PATH, 10000);
  },

  async loadBundledReleases(): Promise<{ releases: PromptPackRelease[]; sourceMap: Record<string, string> }> {
    const sourceMap: Record<string, string> = {};
    try {
      const text = await fetchTextWithTimeout(BUNDLED_MANIFEST_PATH, 5000);
      const { manifest } = parseReleaseManifest(JSON.parse(text));
      const releases = (manifest?.releases ?? []).map((r) => ({ ...r, bundled: true }));
      for (const r of releases) {
        sourceMap[r.id] = BUNDLED_MANIFEST_PATH;
      }
      return { releases, sourceMap };
    } catch {
      return { releases: [], sourceMap };
    }
  },

  async loadAvailableReleases(checkRemote: boolean): Promise<LoadedReleasesResult> {
    const { releases: bundledReleases, sourceMap } = await this.loadBundledReleases();
    const cachedRemote = readCachedRemoteManifest();

    let remoteReleases: PromptPackRelease[] = cachedRemote?.releases ?? [];
    let remoteStatus: LoadedReleasesResult['remoteStatus'] = 'skipped';
    let lastCheckedAt: string | null = cachedRemote?.updatedAt || null;
    let error: string | undefined;

    for (const r of remoteReleases) {
      if (!sourceMap[r.id]) {
        sourceMap[r.id] = RELEASES_MANIFEST_URL;
      }
    }

    if (checkRemote && RELEASES_MANIFEST_URL) {
      try {
        const text = await fetchTextWithTimeout(RELEASES_MANIFEST_URL);
        const parsed = parseReleaseManifest(JSON.parse(text));
        if (parsed.manifest) {
          remoteReleases = parsed.manifest.releases;
          saveCachedRemoteManifest(parsed.manifest);
          remoteStatus = 'ok';
          lastCheckedAt = new Date().toISOString();
          for (const r of remoteReleases) {
            if (!sourceMap[r.id]) {
              sourceMap[r.id] = RELEASES_MANIFEST_URL;
            }
          }
        } else {
          remoteStatus = 'offline';
          error = parsed.error || 'Could not parse remote releases list.';
        }
      } catch {
        remoteStatus = 'offline';
        error = 'Offline or release server not reachable yet — showing bundled & cached packs.';
      }
    }

    return {
      releases: mergeReleaseLists(bundledReleases, remoteReleases),
      manifestSourceMap: sourceMap,
      remoteStatus,
      lastCheckedAt,
      error,
    };
  },

  async fetchPackJson(
    release: PromptPackRelease,
    manifestSourceUrl: string
  ): Promise<string> {
    const resolved = resolvePackUrl(release.packUrl, manifestSourceUrl);
    if (!resolved) {
      throw new Error('This release pack URL is not valid or secure (must be HTTPS or bundled).');
    }
    return fetchTextWithTimeout(resolved, 20000);
  },
};
