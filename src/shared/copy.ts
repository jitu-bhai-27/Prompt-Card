export const COPY = {
  appName: 'Prompt Card',
  appSubtitle: 'Cloud prompt library',
  wrongEmail: 'Wrong email ID',
  addToCollection: 'Add to collection',
  removeFromCollection: 'Remove from collection',
  logout: 'Logout',
  logoutAllDevices: 'Logout all devices',
  backupReminderTitle: 'Weekly backup recommended',
  searchPlaceholder: 'Search titles, prompts, effects...',
  noBackupYet: 'No backup yet',
  trashRetentionDays: 30,
  otpExpiresMinutes: 10,
  otpResendSeconds: 60,
} as const;

export const CARD_TYPE_LABELS = {
  default: 'Default',
  'on-demand': 'As needed',
  optional: 'Optional',
} as const;

export const SIDE_LABELS = {
  frontend: 'Frontend',
  backend: 'Backend',
} as const;
