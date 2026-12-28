package com.promptcard.app.data

import androidx.room.Entity
import androidx.room.Fts4
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "cards",
    indices = [
        Index(value = ["side", "category", "subCategory"]),
        Index(value = ["deletedAt"])
    ]
)
data class CardEntity(
    @PrimaryKey val id: String,
    val label: String,
    val prompt: String,
    val effect: String,
    val side: String,
    val type: String,
    val category: String,
    val subCategory: String,
    val sortOrder: Int,
    val deletedAt: String?
)

@Fts4(contentEntity = CardEntity::class)
@Entity(tableName = "cards_fts")
data class CardFtsEntity(
    val label: String,
    val prompt: String,
    val effect: String
)

@Entity(
    tableName = "categories",
    primaryKeys = ["side", "name"]
)
data class CategoryEntity(
    val side: String,
    val name: String,
    val sortOrder: Int,
    val subCategoriesJson: String
)

@Entity(tableName = "collections")
data class CollectionEntity(
    @PrimaryKey val id: String,
    val title: String,
    val description: String,
    val sortOrder: Int
)

@Entity(
    tableName = "collection_cards",
    primaryKeys = ["collectionId", "cardId"],
    indices = [Index(value = ["cardId"])]
)
data class CollectionCardCrossRef(
    val collectionId: String,
    val cardId: String
)

@Entity(tableName = "installed_releases")
data class InstalledReleaseEntity(
    @PrimaryKey val id: String,
    val version: String,
    val title: String,
    val importedAt: String,
    val addedCount: Int,
    val skippedCount: Int,
    val source: String
)
