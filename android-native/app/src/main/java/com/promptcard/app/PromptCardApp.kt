package com.promptcard.app

import android.app.Application
import com.promptcard.app.data.Prefs
import com.promptcard.app.data.PromptCardDatabase
import com.promptcard.app.data.PromptRepository

class PromptCardApp : Application() {
    lateinit var database: PromptCardDatabase
        private set

    lateinit var repository: PromptRepository
        private set

    lateinit var prefs: Prefs
        private set

    override fun onCreate() {
        super.onCreate()
        database = PromptCardDatabase.getInstance(this)
        prefs = Prefs(this)
        repository = PromptRepository(this, database, prefs)
    }
}
