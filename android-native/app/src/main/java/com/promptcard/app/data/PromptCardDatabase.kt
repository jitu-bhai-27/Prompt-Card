package com.promptcard.app.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        CardEntity::class,
        CategoryEntity::class,
        CollectionEntity::class,
        CollectionCardCrossRef::class,
        InstalledReleaseEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class PromptCardDatabase : RoomDatabase() {
    abstract fun cardDao(): CardDao
    abstract fun categoryDao(): CategoryDao
    abstract fun collectionDao(): CollectionDao
    abstract fun releaseDao(): ReleaseDao

    companion object {
        @Volatile
        private var INSTANCE: PromptCardDatabase? = null

        fun getInstance(context: Context): PromptCardDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    PromptCardDatabase::class.java,
                    "prompt_card_native.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
