import type {
  InstalledReleaseRecord,
  LibraryState,
  PromptPackRelease,
  ReleaseManifest,
} from '../../types';
import { applyImport, parseImportInput } from '../../services/backupLogic';

function isSafePackUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('./') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolvePackUrl(packUrl: string, manifestUrl: string): string | null {
  const trimmed = packUrl.trim();
  if (!isSafePackUrl(trimmed)) return null;
  if (trimmed.startsWith('https://')) return trimmed;
  try {
    const base =
      manifestUrl.startsWith('https://') || manifestUrl.startsWith('http://')
        ? manifestUrl
        : new URL(manifestUrl, 'https://local.app/').toString();
    const resolved = new URL(trimmed, base).toString();
    if (manifestUrl.startsWith('./') || manifestUrl.startsWith('/')) {
      return resolved.replace('https://local.app', '');
    }
    return resolved;
  } catch {
    return null;
  }
}

export function parseReleaseManifest(raw: unknown): {
  manifest: ReleaseManifest | null;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { manifest: null, error: 'Release manifest must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.releases)) {
    return { manifest: null, error: 'Release manifest must contain a "releases" array.' };
  }

  const releases: PromptPackRelease[] = [];
  const seenIds = new Set<string>();

  for (const item of obj.releases) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const entry = item as Record<string, unknown>;
    const id = typeof entry.id === 'string' ? entry.id.trim() : '';
    const version = typeof entry.version === 'string' ? entry.version.trim() : '';
    const title = typeof entry.title === 'string' ? entry.title.trim() : '';
    const releasedAt = typeof entry.releasedAt === 'string' ? entry.releasedAt.trim() : '';
    const notes = typeof entry.notes === 'string' ? entry.notes.trim() : '';
    const packUrl = typeof entry.packUrl === 'string' ? entry.packUrl.trim() : '';
    const cardCount =
      typeof entry.cardCount === 'number' && Number.isFinite(entry.cardCount) && entry.cardCount >= 0
        ? Math.floor(entry.cardCount)
        : 0;

    if (!id || !title || !packUrl || seenIds.has(id)) continue;
    if (!isSafePackUrl(packUrl)) continue;
    seenIds.add(id);

    releases.push({
      id,
      version: version || '1.0.0',
      title,
      releasedAt,
      notes,
      cardCount,
      packUrl,
      bundled: Boolean(entry.bundled),
    });
  }

  return {
    manifest: {
      manifestVersion:
        typeof obj.manifestVersion === 'number' && Number.isFinite(obj.manifestVersion)
          ? obj.manifestVersion
          : 1,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : '',
      releases,
    },
  };
}

export interface MergedReleaseResult {
  error?: string;
  nextState: LibraryState;
  added: number;
  skipped: number;
  invalid: number;
  collectionsImported: number;
  packId?: string;
  packVersion?: string;
  packTitle?: string;
}

/**
 * Merges a JSON prompt pack into the user's offline library WITHOUT ever
 * overwriting edited cards, deleting custom cards, or resurrecting trashed cards.
 */
export function mergeReleasePack(
  current: LibraryState,
  rawJsonText: string
): MergedReleaseResult {
  let packId: string | undefined;
  let packVersion: string | undefined;
  let packTitle: string | undefined;

  try {
    const parsedMeta = JSON.parse(rawJsonText) as Record<string, unknown> | null;
    if (parsedMeta && typeof parsedMeta === 'object' && !Array.isArray(parsedMeta)) {
      if (typeof parsedMeta.packId === 'string' && parsedMeta.packId.trim()) {
        packId = parsedMeta.packId.trim();
      }
      if (typeof parsedMeta.packVersion === 'string' && parsedMeta.packVersion.trim()) {
        packVersion = parsedMeta.packVersion.trim();
      }
      if (typeof parsedMeta.title === 'string' && parsedMeta.title.trim()) {
        packTitle = parsedMeta.title.trim();
      }
    }
  } catch {
    // parseImportInput reports clean JSON error below
  }

  const allExistingCards = [...current.cards, ...current.deletedCards];
  const parsed = parseImportInput(rawJsonText, allExistingCards);

  if (parsed.parseError) {
    return {
      error: parsed.parseError,
      nextState: current,
      added: 0,
      skipped: 0,
      invalid: 0,
      collectionsImported: 0,
    };
  }

  const applied = applyImport(
    current,
    parsed.rows,
    parsed.categories,
    parsed.collections,
    'merge-skip'
  );

  const invalidCount = parsed.counts.invalid;
  const duplicateSkipped = Math.max(0, applied.skipped - invalidCount);

  return {
    nextState: applied.nextState,
    added: applied.added,
    skipped: duplicateSkipped,
    invalid: invalidCount,
    collectionsImported: applied.collectionsImported,
    packId,
    packVersion,
    packTitle,
  };
}

export function mergeReleaseLists(
  bundledReleases: PromptPackRelease[],
  remoteReleases: PromptPackRelease[]
): PromptPackRelease[] {
  const byId = new Map<string, PromptPackRelease>();
  for (const r of bundledReleases) {
    byId.set(r.id, r);
  }
  for (const r of remoteReleases) {
    // Remote metadata takes priority for notes/title/packUrl unless already marked bundled
    const existing = byId.get(r.id);
    if (existing?.bundled) {
      byId.set(r.id, { ...existing, notes: r.notes || existing.notes, title: r.title || existing.title });
    } else {
      byId.set(r.id, r);
    }
  }
  return Array.from(byId.values()).sort((a, b) => {
    const dateDiff = (Date.parse(b.releasedAt) || 0) - (Date.parse(a.releasedAt) || 0);
    if (dateDiff !== 0) return dateDiff;
    return b.version.localeCompare(a.version, undefined, { numeric: true });
  });
}

export function getPendingReleaseCount(
  releases: PromptPackRelease[],
  installed: InstalledReleaseRecord[],
  dismissedIds: string[]
): number {
  const installedSet = new Set(installed.map((r) => r.id));
  const dismissedSet = new Set(dismissedIds);
  return releases.filter((r) => !installedSet.has(r.id) && !dismissedSet.has(r.id)).length;
}
