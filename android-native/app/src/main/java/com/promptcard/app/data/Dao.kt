package com.promptcard.app.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface CardDao {
    @Query("SELECT * FROM cards ORDER BY sortOrder ASC, id ASC")
    fun observeAll(): Flow<List<CardEntity>>

    @Query("SELECT * FROM cards ORDER BY sortOrder ASC, id ASC")
    suspend fun getAll(): List<CardEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(card: CardEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(cards: List<CardEntity>)

    @Query("UPDATE cards SET deletedAt = :deletedAt WHERE id IN (:ids)")
    suspend fun softDelete(ids: List<String>, deletedAt: String)

    @Query("DELETE FROM cards WHERE id IN (:ids)")
    suspend fun deleteByIds(ids: List<String>)

    @Query("DELETE FROM cards WHERE deletedAt IS NOT NULL")
    suspend fun emptyTrash()

    @Query("DELETE FROM cards WHERE deletedAt IS NULL")
    suspend fun deleteAllActive()

    @Query("SELECT COUNT(*) FROM cards")
    suspend fun countAll(): Int

    @Query(
        """
        SELECT cards.id FROM cards
        JOIN cards_fts ON cards.rowid = cards_fts.rowid
        WHERE cards_fts MATCH :ftsQuery AND cards.deletedAt IS NULL
        """
    )
    suspend fun searchIdsFts(ftsQuery: String): List<String>
}

@Dao
interface CategoryDao {
    @Query("SELECT * FROM categories ORDER BY sortOrder ASC, side ASC, name ASC")
    fun observeAll(): Flow<List<CategoryEntity>>

    @Query("SELECT * FROM categories ORDER BY sortOrder ASC, side ASC, name ASC")
    suspend fun getAll(): List<CategoryEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(categories: List<CategoryEntity>)

    @Query("DELETE FROM categories WHERE side = :side AND name = :name")
    suspend fun delete(side: String, name: String)

    @Query("DELETE FROM categories")
    suspend fun clearAll()
}

@Dao
interface CollectionDao {
    @Query("SELECT * FROM collections ORDER BY sortOrder ASC, id ASC")
    fun observeAll(): Flow<List<CollectionEntity>>

    @Query("SELECT * FROM collections ORDER BY sortOrder ASC, id ASC")
    suspend fun getAll(): List<CollectionEntity>

    @Query("SELECT * FROM collection_cards ORDER BY collectionId ASC, cardId ASC")
    fun observeAllCrossRefs(): Flow<List<CollectionCardCrossRef>>

    @Query("SELECT * FROM collection_cards")
    suspend fun getAllCrossRefs(): List<CollectionCardCrossRef>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(collection: CollectionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(collections: List<CollectionEntity>)

    @Query("DELETE FROM collections WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("DELETE FROM collections")
    suspend fun clearCollections()

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertCrossRefs(refs: List<CollectionCardCrossRef>)

    @Query("DELETE FROM collection_cards WHERE cardId = :cardId")
    suspend fun clearRefsForCard(cardId: String)

    @Query("DELETE FROM collection_cards WHERE cardId IN (:cardIds)")
    suspend fun clearRefsForCards(cardIds: List<String>)

    @Query("DELETE FROM collection_cards WHERE collectionId = :collectionId")
    suspend fun clearRefsForCollection(collectionId: String)

    @Query("DELETE FROM collection_cards WHERE collectionId = :collectionId AND cardId = :cardId")
    suspend fun removeRef(collectionId: String, cardId: String)

    @Query("DELETE FROM collection_cards")
    suspend fun clearAllCrossRefs()
}

@Dao
interface ReleaseDao {
    @Query("SELECT * FROM installed_releases ORDER BY importedAt DESC")
    fun observeAll(): Flow<List<InstalledReleaseEntity>>

    @Query("SELECT * FROM installed_releases")
    suspend fun getAll(): List<InstalledReleaseEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(record: InstalledReleaseEntity)
}
