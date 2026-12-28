package com.promptcard.app.data

import android.content.Context

class Prefs(context: Context) {
    private val sp = context.getSharedPreferences("prompt_card_prefs", Context.MODE_PRIVATE)

    var initialized: Boolean
        get() = sp.getBoolean(KEY_INIT, false)
        set(value) = sp.edit().putBoolean(KEY_INIT, value).apply()

    var isDarkTheme: Boolean
        get() = sp.getBoolean(KEY_DARK, false)
        set(value) = sp.edit().putBoolean(KEY_DARK, value).apply()

    var viewMode: ViewMode
        get() = if (sp.getString(KEY_VIEW, "grid") == "list") ViewMode.LIST else ViewMode.GRID
        set(value) = sp.edit().putString(KEY_VIEW, if (value == ViewMode.LIST) "list" else "grid").apply()

    var lastBackupAt: String?
        get() = sp.getString(KEY_BACKUP_AT, null)
        set(value) = sp.edit().putString(KEY_BACKUP_AT, value).apply()

    var dismissedReleaseIds: Set<String>
        get() = sp.getStringSet(KEY_DISMISSED, emptySet())?.toSet() ?: emptySet()
        set(value) = sp.edit().putStringSet(KEY_DISMISSED, value.toSet()).apply()

    var cachedRemoteManifest: String?
        get() = sp.getString(KEY_REMOTE_MANIFEST, null)
        set(value) = sp.edit().putString(KEY_REMOTE_MANIFEST, value).apply()

    var lastCheckedReleasesAt: String?
        get() = sp.getString(KEY_LAST_CHECKED, null)
        set(value) = sp.edit().putString(KEY_LAST_CHECKED, value).apply()

    companion object {
        private const val KEY_INIT = "initialized"
        private const val KEY_DARK = "dark_theme"
        private const val KEY_VIEW = "view_mode"
        private const val KEY_BACKUP_AT = "last_backup_at"
        private const val KEY_DISMISSED = "dismissed_releases"
        private const val KEY_REMOTE_MANIFEST = "cached_remote_manifest"
        private const val KEY_LAST_CHECKED = "last_checked_releases_at"
    }
}
