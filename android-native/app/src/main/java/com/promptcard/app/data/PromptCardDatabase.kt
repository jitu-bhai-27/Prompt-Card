package com.promptcard.app.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        CardEntity::class,
        CardFtsEntity::class,
        CategoryEntity::class,
        CollectionEntity::class,
        CollectionCardCrossRef::class,
        InstalledReleaseEntity::class
    ],
    version = 2,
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

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE VIRTUAL TABLE IF NOT EXISTS `cards_fts` USING FTS4(
                        `label` TEXT NOT NULL,
                        `prompt` TEXT NOT NULL,
                        `effect` TEXT NOT NULL,
                        content=`cards`
                    )
                    """.trimIndent()
                )
                db.execSQL("INSERT INTO `cards_fts`(`cards_fts`) VALUES('rebuild')")
            }
        }

        fun getInstance(context: Context): PromptCardDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    PromptCardDatabase::class.java,
                    "prompt_card_native.db"
                )
                    .addMigrations(MIGRATION_1_2)
                    .fallbackToDestructiveMigration()
                    .build().also { INSTANCE = it }
            }
        }
    }
}
