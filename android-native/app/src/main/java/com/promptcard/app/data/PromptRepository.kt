package com.promptcard.app.data

import android.content.Context
import androidx.room.withTransaction
import com.promptcard.app.logic.BackupJson
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.Instant
import java.time.temporal.ChronoUnit

class PromptRepository(
    context: Context,
    private val db: PromptCardDatabase,
    private val prefs: Prefs
) {
    val releaseClient = ReleaseClient(context, prefs)
    private val subJson = Json { ignoreUnknownKeys = true }

    val cardsFlow: Flow<List<PromptCard>> = db.cardDao().observeAll().map { rows ->
        rows.map { it.toDomain() }
    }

    val categoriesFlow: Flow<List<CategoryRecord>> = db.categoryDao().observeAll().map { rows ->
        rows.map { it.toDomain() }
    }

    val installedReleasesFlow: Flow<List<InstalledReleaseRecord>> =
        db.releaseDao().observeAll().map { rows ->
            rows.map {
                InstalledReleaseRecord(
                    id = it.id,
                    version = it.version,
                    title = it.title,
                    importedAt = it.importedAt,
                    addedCount = it.addedCount,
                    skippedCount = it.skippedCount,
                    source = it.source
                )
            }
        }

    val collectionsFlow: Flow<List<CollectionRecord>> =
        kotlinx.coroutines.flow.combine(
            db.collectionDao().observeAll(),
            db.collectionDao().observeAllCrossRefs(),
            db.cardDao().observeAll()
        ) { cols, refs, cards ->
            val activeIds = cards.asSequence().filter { it.deletedAt == null }.map { it.id }.toSet()
            val byCol = refs
                .filter { activeIds.contains(it.cardId) }
                .groupBy({ it.collectionId }, { it.cardId })
            cols.map { c ->
                CollectionRecord(
                    id = c.id,
                    title = c.title,
                    description = c.description,
                    cardIds = byCol[c.id]?.distinct().orEmpty(),
                    sortOrder = c.sortOrder
                )
            }
        }

    suspend fun initializeIfNeeded() {
        purgeExpiredTrash()
        if (!prefs.initialized) {
            try {
                val baseJson = releaseClient.readAssetText("packs/base-pack.json")
                val result = mergeJsonPack(baseJson, ImportMode.MERGE_SKIP)
                if (result.error == null) {
                    db.releaseDao().upsert(
                        InstalledReleaseEntity(
                            id = result.packId ?: "base-v1.0.0",
                            version = result.packVersion ?: "1.0.0",
                            title = result.packTitle ?: "Prompt Card Default Library",
                            importedAt = Instant.now().toString(),
                            addedCount = result.added,
                            skippedCount = result.skipped,
                            source = "bundled"
                        )
                    )
                }
            } catch (_: Exception) {
                // App still launches cleanly even if base pack is empty/missing
            }
            prefs.initialized = true
        }
    }

    private suspend fun purgeExpiredTrash() {
        val cutoff = Instant.now().minus(30, ChronoUnit.DAYS)
        val expired = db.cardDao().getAll().filter { entity ->
            val ts = entity.deletedAt ?: return@filter false
            try {
                Instant.parse(ts).isBefore(cutoff)
            } catch (_: Exception) {
                false
            }
        }.map { it.id }
        if (expired.isNotEmpty()) {
            expired.chunked(400).forEach { chunk ->
                db.cardDao().deleteByIds(chunk)
                db.collectionDao().clearRefsForCards(chunk)
            }
        }
    }

    suspend fun saveCard(
        id: String?,
        label: String,
        prompt: String,
        effect: String,
        side: Side,
        type: CardType,
        category: String,
        subCategory: String
    ) {
        val cleanCat = category.trim()
        val cleanSub = subCategory.trim().ifEmpty { "General" }
        db.withTransaction {
            val existingCats = db.categoryDao().getAll().map { it.toDomain() }
            val ensured = ensureCategory(existingCats, side, cleanCat, cleanSub)
            val catMatch = ensured.first { it.side == side && it.name.equals(cleanCat, ignoreCase = true) }
            val subMatch = catMatch.subCategories.firstOrNull { it.equals(cleanSub, ignoreCase = true) } ?: cleanSub
            db.categoryDao().upsertAll(ensured.map { it.toEntity() })

            val allCards = db.cardDao().getAll()
            val existing = id?.let { target -> allCards.firstOrNull { it.id == target } }
            val entity = CardEntity(
                id = existing?.id ?: BackupJson.generateId("card"),
                label = label.trim(),
                prompt = prompt.trim(),
                effect = effect.trim(),
                side = side.value,
                type = type.value,
                category = catMatch.name,
                subCategory = subMatch,
                sortOrder = existing?.sortOrder ?: allCards.size,
                deletedAt = null
            )
            db.cardDao().upsert(entity)
        }
    }

    suspend fun duplicateCard(cardId: String) {
        db.withTransaction {
            val all = db.cardDao().getAll()
            val orig = all.firstOrNull { it.id == cardId } ?: return@withTransaction
            val copy = orig.copy(
                id = BackupJson.generateId("card"),
                label = "${orig.label} (Copy)",
                sortOrder = all.size,
                deletedAt = null
            )
            db.cardDao().upsert(copy)
        }
    }

    suspend fun moveCards(cardIds: List<String>, side: Side, category: String, subCategory: String) {
        if (cardIds.isEmpty()) return
        val cleanCat = category.trim()
        val cleanSub = subCategory.trim().ifEmpty { "General" }
        db.withTransaction {
            val existingCats = db.categoryDao().getAll().map { it.toDomain() }
            val ensured = ensureCategory(existingCats, side, cleanCat, cleanSub)
            val catMatch = ensured.first { it.side == side && it.name.equals(cleanCat, ignoreCase = true) }
            val subMatch = catMatch.subCategories.firstOrNull { it.equals(cleanSub, ignoreCase = true) } ?: cleanSub
            db.categoryDao().upsertAll(ensured.map { it.toEntity() })

            val idSet = cardIds.toSet()
            val updated = db.cardDao().getAll()
                .filter { idSet.contains(it.id) }
                .map {
                    it.copy(
                        side = side.value,
                        category = catMatch.name,
                        subCategory = subMatch
                    )
                }
            db.cardDao().upsertAll(updated)
        }
    }

    suspend fun bulkChangeType(cardIds: List<String>, type: CardType) {
        if (cardIds.isEmpty()) return
        val idSet = cardIds.toSet()
        val updated = db.cardDao().getAll()
            .filter { idSet.contains(it.id) }
            .map { it.copy(type = type.value) }
        db.cardDao().upsertAll(updated)
    }

    suspend fun softDeleteCards(cardIds: List<String>) {
        if (cardIds.isEmpty()) return
        val now = Instant.now().toString()
        db.withTransaction {
            cardIds.chunked(400).forEach { chunk ->
                db.cardDao().softDelete(chunk, now)
                db.collectionDao().clearRefsForCards(chunk)
            }
        }
    }

    suspend fun restoreCards(cardIds: List<String>) {
        if (cardIds.isEmpty()) return
        val idSet = cardIds.toSet()
        db.withTransaction {
            val toRestore = db.cardDao().getAll().filter { idSet.contains(it.id) }
            if (toRestore.isEmpty()) return@withTransaction
            var cats = db.categoryDao().getAll().map { it.toDomain() }
            toRestore.forEach { c ->
                val side = Side.fromString(c.side) ?: Side.FRONTEND
                cats = ensureCategory(cats, side, c.category, c.subCategory)
            }
            db.categoryDao().upsertAll(cats.map { it.toEntity() })
            db.cardDao().upsertAll(toRestore.map { it.copy(deletedAt = null) })
        }
    }

    suspend fun deleteForever(cardId: String) {
        db.withTransaction {
            db.cardDao().deleteByIds(listOf(cardId))
            db.collectionDao().clearRefsForCards(listOf(cardId))
        }
    }

    suspend fun emptyTrash() {
        db.cardDao().emptyTrash()
    }

    suspend fun addCategory(side: Side, name: String, subCategory: String) {
        val cleanName = name.trim()
        if (cleanName.isEmpty()) return
        db.withTransaction {
            val cats = db.categoryDao().getAll().map { it.toDomain() }
            val updated = ensureCategory(cats, side, cleanName, subCategory.trim())
            db.categoryDao().upsertAll(updated.map { it.toEntity() })
        }
    }

    suspend fun renameCategory(side: Side, oldName: String, newName: String) {
        val cleanNew = newName.trim()
        if (cleanNew.isEmpty() || oldName.equals(cleanNew, ignoreCase = false)) return
        db.withTransaction {
            val cats = db.categoryDao().getAll().map { it.toDomain() }.toMutableList()
            val idx = cats.indexOfFirst { it.side == side && it.name.equals(oldName, ignoreCase = true) }
            if (idx == -1) return@withTransaction
            val target = cats[idx]
            db.categoryDao().delete(target.side.value, target.name)
            cats[idx] = target.copy(name = cleanNew)
            db.categoryDao().upsertAll(cats.map { it.toEntity() })

            val affected = db.cardDao().getAll().filter {
                Side.fromString(it.side) == side && it.category.equals(oldName, ignoreCase = true)
            }.map { it.copy(category = cleanNew) }
            db.cardDao().upsertAll(affected)
        }
    }

    suspend fun deleteCategory(side: Side, name: String) {
        db.withTransaction {
            val now = Instant.now().toString()
            val affected = db.cardDao().getAll()
                .filter { it.deletedAt == null && Side.fromString(it.side) == side && it.category.equals(name, ignoreCase = true) }
                .map { it.id }
            if (affected.isNotEmpty()) {
                affected.chunked(400).forEach { chunk ->
                    db.cardDao().softDelete(chunk, now)
                    db.collectionDao().clearRefsForCards(chunk)
                }
            }
            db.categoryDao().delete(side.value, name)
        }
    }

    suspend fun searchCardIdsFts(rawQuery: String): Set<String> {
        val ftsQuery = com.promptcard.app.logic.CardSearch.buildFtsQuery(rawQuery) ?: return emptySet()
        return try {
            db.cardDao().searchIdsFts(ftsQuery).toSet()
        } catch (_: Exception) {
            emptySet()
        }
    }

    suspend fun addSubCategory(side: Side, categoryName: String, subName: String) {
        val cleanSub = subName.trim()
        if (cleanSub.isEmpty()) return
        db.withTransaction {
            val cats = db.categoryDao().getAll().map { it.toDomain() }
            val updated = ensureCategory(cats, side, categoryName, cleanSub)
            db.categoryDao().upsertAll(updated.map { it.toEntity() })
        }
    }

    suspend fun renameSubCategory(side: Side, categoryName: String, oldSub: String, newSub: String) {
        val cleanNew = newSub.trim()
        if (cleanNew.isEmpty() || oldSub == cleanNew) return
        db.withTransaction {
            val cats = db.categoryDao().getAll().map { it.toDomain() }.map { cat ->
                if (cat.side == side && cat.name.equals(categoryName, ignoreCase = true)) {
                    val renamed = cat.subCategories.map { existing ->
                        if (existing.equals(oldSub, ignoreCase = true)) cleanNew else existing
                    }.distinct()
                    cat.copy(subCategories = renamed)
                } else cat
            }
            db.categoryDao().upsertAll(cats.map { it.toEntity() })

            val affected = db.cardDao().getAll().filter {
                Side.fromString(it.side) == side &&
                    it.category.equals(categoryName, ignoreCase = true) &&
                    it.subCategory.equals(oldSub, ignoreCase = true)
            }.map { it.copy(subCategory = cleanNew) }
            if (affected.isNotEmpty()) {
                db.cardDao().upsertAll(affected)
            }
        }
    }

    suspend fun deleteSubCategory(side: Side, categoryName: String, subName: String) {
        db.withTransaction {
            val now = Instant.now().toString()
            val affected = db.cardDao().getAll().filter {
                it.deletedAt == null &&
                    Side.fromString(it.side) == side &&
                    it.category.equals(categoryName, ignoreCase = true) &&
                    it.subCategory.equals(subName, ignoreCase = true)
            }.map { it.id }
            if (affected.isNotEmpty()) {
                affected.chunked(400).forEach { chunk ->
                    db.cardDao().softDelete(chunk, now)
                    db.collectionDao().clearRefsForCards(chunk)
                }
            }
            val cats = db.categoryDao().getAll().map { it.toDomain() }.map { cat ->
                if (cat.side == side && cat.name.equals(categoryName, ignoreCase = true)) {
                    cat.copy(subCategories = cat.subCategories.filterNot { it.equals(subName, ignoreCase = true) })
                } else cat
            }
            db.categoryDao().upsertAll(cats.map { it.toEntity() })
        }
    }

    suspend fun saveCollection(id: String?, title: String, description: String): String {
        val cleanTitle = title.trim()
        val allCols = db.collectionDao().getAll()
        val existing = id?.let { target -> allCols.firstOrNull { it.id == target } }
        val finalId = existing?.id ?: BackupJson.generateId("col")
        db.collectionDao().upsert(
            CollectionEntity(
                id = finalId,
                title = cleanTitle,
                description = description.trim(),
                sortOrder = existing?.sortOrder ?: allCols.size
            )
        )
        return finalId
    }

    suspend fun deleteCollection(collectionId: String, moveCardsToTrash: Boolean) {
        db.withTransaction {
            if (moveCardsToTrash) {
                val cardIds = db.collectionDao().getAllCrossRefs()
                    .filter { it.collectionId == collectionId }
                    .map { it.cardId }
                if (cardIds.isNotEmpty()) {
                    val now = Instant.now().toString()
                    cardIds.chunked(400).forEach { chunk ->
                        db.cardDao().softDelete(chunk, now)
                        db.collectionDao().clearRefsForCards(chunk)
                    }
                }
            }
            db.collectionDao().clearRefsForCollection(collectionId)
            db.collectionDao().deleteById(collectionId)
        }
    }

    suspend fun setCardCollections(cardId: String, collectionIds: List<String>) {
        db.withTransaction {
            db.collectionDao().clearRefsForCard(cardId)
            if (collectionIds.isNotEmpty()) {
                db.collectionDao().insertCrossRefs(
                    collectionIds.distinct().map { CollectionCardCrossRef(it, cardId) }
                )
            }
        }
    }

    suspend fun addCardsToCollections(cardIds: List<String>, collectionIds: List<String>) {
        if (cardIds.isEmpty() || collectionIds.isEmpty()) return
        val refs = collectionIds.distinct().flatMap { colId ->
            cardIds.distinct().map { cardId -> CollectionCardCrossRef(colId, cardId) }
        }
        refs.chunked(400).forEach { db.collectionDao().insertCrossRefs(it) }
    }

    suspend fun removeCardFromCollection(cardId: String, collectionId: String) {
        db.collectionDao().removeRef(collectionId, cardId)
    }

    /**
     * Non-destructive merge for optional JSON releases (never overwrites user edits,
     * never deletes custom cards/collections, never resurrects deleted Trash cards).
     */
    suspend fun mergeJsonPack(rawJson: String, mode: ImportMode): MergeResult {
        val parsed = BackupJson.parsePack(rawJson)
        if (parsed.error != null) {
            return MergeResult(0, 0, 0, 0, 0, error = parsed.error)
        }

        var added = 0
        var updated = 0
        var skipped = 0
        var collectionsImported = 0

        db.withTransaction {
            val allExisting = db.cardDao().getAll()
            val existingById = allExisting.associateBy { it.id }.toMutableMap()
            val existingKeys = allExisting.map { cardSignature(Side.fromString(it.side) ?: Side.FRONTEND, it.label, it.prompt) to it.id }.toMap().toMutableMap()

            var cats = if (mode == ImportMode.REPLACE) {
                db.cardDao().deleteAllActive()
                db.categoryDao().clearAll()
                db.collectionDao().clearAllCrossRefs()
                db.collectionDao().clearCollections()
                existingById.clear()
                existingKeys.clear()
                emptyList()
            } else {
                db.categoryDao().getAll().map { it.toDomain() }
            }

            parsed.categories.forEach { c ->
                cats = ensureCategory(cats, c.side, c.name)
                c.subCategories.forEach { sub ->
                    cats = ensureCategory(cats, c.side, c.name, sub)
                }
            }

            val idRemap = mutableMapOf<String, String>()
            val toInsert = mutableListOf<CardEntity>()
            var nextOrder = if (mode == ImportMode.REPLACE) 0 else allExisting.count { it.deletedAt == null }

            parsed.cards.forEach { card ->
                val sig = cardSignature(card.side, card.label, card.prompt)
                val matchId = existingById[card.id]?.id ?: existingKeys[sig]
                cats = ensureCategory(cats, card.side, card.category, card.subCategory)
                val canonicalCat = cats.first { it.side == card.side && it.name.equals(card.category, ignoreCase = true) }
                val canonicalSub = canonicalCat.subCategories.firstOrNull { it.equals(card.subCategory, ignoreCase = true) } ?: card.subCategory

                if (matchId != null && mode != ImportMode.REPLACE) {
                    idRemap[card.id] = matchId
                    val prev = existingById[matchId]
                    if (mode == ImportMode.MERGE_UPDATE && prev != null && prev.deletedAt == null) {
                        toInsert.add(
                            prev.copy(
                                label = card.label,
                                prompt = card.prompt,
                                effect = card.effect,
                                side = card.side.value,
                                type = card.type.value,
                                category = canonicalCat.name,
                                subCategory = canonicalSub
                            )
                        )
                        updated++
                    } else {
                        skipped++
                    }
                } else {
                    var finalId = card.id
                    while (existingById.containsKey(finalId)) {
                        finalId = BackupJson.generateId("card")
                    }
                    val entity = CardEntity(
                        id = finalId,
                        label = card.label,
                        prompt = card.prompt,
                        effect = card.effect,
                        side = card.side.value,
                        type = card.type.value,
                        category = canonicalCat.name,
                        subCategory = canonicalSub,
                        sortOrder = nextOrder++,
                        deletedAt = null
                    )
                    existingById[finalId] = entity
                    existingKeys[sig] = finalId
                    idRemap[card.id] = finalId
                    toInsert.add(entity)
                    added++
                }
            }

            db.categoryDao().upsertAll(cats.map { it.toEntity() })
            toInsert.chunked(400).forEach { db.cardDao().upsertAll(it) }

            if (parsed.collections.isNotEmpty()) {
                val existingCols = db.collectionDao().getAll().toMutableList()
                val refsToAdd = mutableListOf<CollectionCardCrossRef>()
                parsed.collections.forEach { impCol ->
                    val existing = existingCols.firstOrNull {
                        it.id == impCol.id || it.title.equals(impCol.title, ignoreCase = true)
                    }
                    val colId = existing?.id ?: impCol.id
                    if (existing == null) {
                        val created = CollectionEntity(
                            id = colId,
                            title = impCol.title,
                            description = impCol.description,
                            sortOrder = existingCols.size
                        )
                        existingCols.add(created)
                        db.collectionDao().upsert(created)
                        collectionsImported++
                    }
                    impCol.cardIds.forEach { rawCardId ->
                        val mapped = idRemap[rawCardId] ?: rawCardId
                        if (existingById.containsKey(mapped) && existingById[mapped]?.deletedAt == null) {
                            refsToAdd.add(CollectionCardCrossRef(colId, mapped))
                        }
                    }
                }
                refsToAdd.chunked(400).forEach { db.collectionDao().insertCrossRefs(it) }
            }
        }

        return MergeResult(
            added = added,
            updated = updated,
            skipped = skipped,
            invalid = parsed.invalidCount,
            collectionsImported = collectionsImported,
            packId = parsed.packId,
            packVersion = parsed.packVersion,
            packTitle = parsed.title
        )
    }

    suspend fun recordInstalledRelease(record: InstalledReleaseRecord) {
        db.releaseDao().upsert(
            InstalledReleaseEntity(
                id = record.id,
                version = record.version,
                title = record.title,
                importedAt = record.importedAt,
                addedCount = record.addedCount,
                skippedCount = record.skippedCount,
                source = record.source
            )
        )
    }

    private fun cardSignature(side: Side, label: String, prompt: String): String =
        "${side.value}|${label.trim().lowercase()}|${prompt.trim().lowercase()}"

    private fun ensureCategory(
        current: List<CategoryRecord>,
        side: Side,
        categoryName: String,
        subCategory: String = ""
    ): List<CategoryRecord> {
        val cleanCat = categoryName.trim()
        val cleanSub = subCategory.trim()
        if (cleanCat.isEmpty()) return current
        val list = current.toMutableList()
        val idx = list.indexOfFirst { it.side == side && it.name.equals(cleanCat, ignoreCase = true) }
        if (idx == -1) {
            list.add(
                CategoryRecord(
                    side = side,
                    name = cleanCat,
                    sortOrder = list.count { it.side == side },
                    subCategories = if (cleanSub.isNotEmpty()) listOf(cleanSub) else emptyList()
                )
            )
        } else {
            val existing = list[idx]
            if (cleanSub.isNotEmpty() && existing.subCategories.none { it.equals(cleanSub, ignoreCase = true) }) {
                list[idx] = existing.copy(subCategories = existing.subCategories + cleanSub)
            }
        }
        return list
    }

    private fun CardEntity.toDomain(): PromptCard = PromptCard(
        id = id,
        label = label,
        prompt = prompt,
        effect = effect,
        side = Side.fromString(side) ?: Side.FRONTEND,
        type = CardType.fromString(type) ?: CardType.DEFAULT,
        category = category,
        subCategory = subCategory,
        sortOrder = sortOrder,
        deletedAt = deletedAt
    )

    private fun CategoryEntity.toDomain(): CategoryRecord {
        val subs = try {
            subJson.decodeFromString<List<String>>(subCategoriesJson)
        } catch (_: Exception) {
            emptyList()
        }
        return CategoryRecord(
            side = Side.fromString(side) ?: Side.FRONTEND,
            name = name,
            sortOrder = sortOrder,
            subCategories = subs
        )
    }

    private fun CategoryRecord.toEntity(): CategoryEntity = CategoryEntity(
        side = side.value,
        name = name,
        sortOrder = sortOrder,
        subCategoriesJson = subJson.encodeToString(subCategories)
    )
}
