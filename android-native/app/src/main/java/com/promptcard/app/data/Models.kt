package com.promptcard.app.data

import kotlinx.serialization.Serializable

enum class Side(val value: String, val label: String) {
    FRONTEND("frontend", "Frontend"),
    BACKEND("backend", "Backend");

    companion object {
        fun fromString(raw: String?): Side? = when (raw?.trim()?.lowercase()) {
            "frontend" -> FRONTEND
            "backend" -> BACKEND
            else -> null
        }
    }
}

enum class CardType(val value: String, val label: String) {
    DEFAULT("default", "Default"),
    ON_DEMAND("on-demand", "As needed"),
    OPTIONAL("optional", "Optional");

    companion object {
        fun fromString(raw: String?): CardType? = when (raw?.trim()?.lowercase()) {
            "default" -> DEFAULT
            "on-demand" -> ON_DEMAND
            "optional" -> OPTIONAL
            else -> null
        }
    }
}

enum class SideFilter { ALL, FRONTEND, BACKEND }
enum class TypeFilter { ALL, DEFAULT, ON_DEMAND, OPTIONAL }
enum class ViewMode { GRID, LIST }
enum class AppPage { CARDS, COLLECTIONS, DELETED, UPDATES, ABOUT }
enum class ImportMode { MERGE_SKIP, MERGE_UPDATE, REPLACE }

data class ActiveCategoryFilter(
    val side: Side,
    val category: String,
    val subCategory: String? = null
)

data class PromptCard(
    val id: String,
    val label: String,
    val prompt: String,
    val effect: String,
    val side: Side,
    val type: CardType,
    val category: String,
    val subCategory: String,
    val sortOrder: Int,
    val deletedAt: String? = null
)

data class CategoryRecord(
    val side: Side,
    val name: String,
    val sortOrder: Int,
    val subCategories: List<String>
)

data class CollectionRecord(
    val id: String,
    val title: String,
    val description: String,
    val cardIds: List<String>,
    val sortOrder: Int
)

data class PromptPackRelease(
    val id: String,
    val version: String,
    val title: String,
    val releasedAt: String,
    val notes: String,
    val cardCount: Int,
    val packUrl: String,
    val bundled: Boolean = false
)

data class InstalledReleaseRecord(
    val id: String,
    val version: String,
    val title: String,
    val importedAt: String,
    val addedCount: Int,
    val skippedCount: Int,
    val source: String
)

data class ImportPreviewSummary(
    val validCount: Int,
    val duplicateCount: Int,
    val invalidCount: Int,
    val collectionsCount: Int,
    val categoriesCount: Int,
    val error: String? = null
)

data class MergeResult(
    val added: Int,
    val updated: Int,
    val skipped: Int,
    val invalid: Int,
    val collectionsImported: Int,
    val packId: String? = null,
    val packVersion: String? = null,
    val packTitle: String? = null,
    val error: String? = null
)

@Serializable
data class BackupCategoryDto(
    val side: String = "frontend",
    val name: String = "",
    val order: Int = 0,
    val subCategories: List<String> = emptyList()
)

@Serializable
data class BackupCardDto(
    val id: String = "",
    val label: String = "",
    val prompt: String = "",
    val effect: String = "",
    val side: String = "frontend",
    val type: String = "default",
    val category: String = "",
    val subCategory: String = "",
    val order: Int = 0
)

@Serializable
data class BackupCollectionDto(
    val id: String = "",
    val title: String = "",
    val description: String = "",
    val cardIds: List<String> = emptyList(),
    val order: Int = 0
)

@Serializable
data class BackupFileDto(
    val version: Int = 1,
    val exportedAt: String? = null,
    val packId: String? = null,
    val packVersion: String? = null,
    val title: String? = null,
    val releasedAt: String? = null,
    val categories: List<BackupCategoryDto> = emptyList(),
    val cards: List<BackupCardDto> = emptyList(),
    val collections: List<BackupCollectionDto> = emptyList()
)
