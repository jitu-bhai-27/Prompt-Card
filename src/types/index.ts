export type Side = 'frontend' | 'backend';
export type CardType = 'default' | 'on-demand' | 'optional';

export interface PromptCard {
  id: string;
  label: string;
  prompt: string;
  effect: string;
  side: Side;
  type: CardType;
  category: string;
  subCategory: string;
  order: number;
  deletedAt?: string | null;
}

export interface CategoryRecord {
  side: Side;
  name: string;
  order: number;
  subCategories: string[];
}

export interface CollectionRecord {
  id: string;
  title: string;
  description: string;
  cardIds: string[];
  order: number;
}

export interface BackupData {
  version: 1;
  exportedAt?: string;
  categories: CategoryRecord[];
  cards: PromptCard[];
  collections?: CollectionRecord[];
}

export interface LibraryState {
  categories: CategoryRecord[];
  cards: PromptCard[];
  deletedCards: PromptCard[];
  collections: CollectionRecord[];
  lastBackupAt: string | null;
}

export type SideFilter = 'all' | Side;
export type TypeFilter = 'all' | CardType;
export type ViewMode = 'grid' | 'list';
export type ThemeMode = 'light' | 'dark';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type AppRoute =
  | { page: 'login' }
  | { page: 'cards' }
  | { page: 'collections'; collectionId: string | null }
  | { page: 'deleted' }
  | { page: 'updates' };

export interface ActiveCategoryFilter {
  side: Side;
  category: string;
  subCategory?: string;
}

export interface FilterCriteria {
  search: string;
  side: SideFilter;
  type: TypeFilter;
  categoryFilter: ActiveCategoryFilter | null;
}

export type ImportMode = 'merge-skip' | 'merge-update' | 'replace';
export type ImportRowStatus = 'valid' | 'duplicate' | 'invalid';

export interface ImportPreviewRow {
  index: number;
  status: ImportRowStatus;
  error?: string;
  rawLabel: string;
  rawPrompt: string;
  rawSide: string;
  rawType: string;
  rawCategory: string;
  rawSubCategory: string;
  card?: PromptCard;
  duplicateMatchId?: string;
}

export type ExportScope =
  | { kind: 'all' }
  | { kind: 'side'; side: Side }
  | { kind: 'category'; side: Side; category: string }
  | { kind: 'subCategory'; side: Side; category: string; subCategory: string }
  | { kind: 'selected' };

export interface UndoEntry {
  message: string;
  undo: () => Promise<void>;
}

export interface AuthSession {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt?: number;
}

export interface OtpStepResponse {
  ok: boolean;
  error?: string;
  lockedSeconds?: number;
  resendWaitSeconds?: number;
  expiresMinutes?: number;
  session?: {
    access_token: string;
    refresh_token: string;
  };
}

export interface PromptPackRelease {
  id: string;
  version: string;
  title: string;
  releasedAt: string;
  notes: string;
  cardCount: number;
  packUrl: string;
  bundled?: boolean;
}

export interface ReleaseManifest {
  manifestVersion: number;
  updatedAt: string;
  releases: PromptPackRelease[];
}

export interface InstalledReleaseRecord {
  id: string;
  version: string;
  title: string;
  importedAt: string;
  addedCount: number;
  skippedCount: number;
  source: 'bundled' | 'online' | 'file';
}

