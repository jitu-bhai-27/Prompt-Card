package com.promptcard.app.logic

import com.promptcard.app.data.BackupCardDto
import com.promptcard.app.data.BackupCategoryDto
import com.promptcard.app.data.BackupCollectionDto
import com.promptcard.app.data.BackupFileDto
import com.promptcard.app.data.CardType
import com.promptcard.app.data.CategoryRecord
import com.promptcard.app.data.CollectionRecord
import com.promptcard.app.data.PromptCard
import com.promptcard.app.data.Side
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.time.Instant
import java.util.UUID

data class ParsedBackupPack(
    val packId: String? = null,
    val packVersion: String? = null,
    val title: String? = null,
    val categories: List<CategoryRecord> = emptyList(),
    val cards: List<PromptCard> = emptyList(),
    val collections: List<CollectionRecord> = emptyList(),
    val invalidCount: Int = 0,
    val error: String? = null
)

object BackupJson {
    val json = Json {
        ignoreUnknownKeys = true
        prettyPrint = true
        encodeDefaults = true
        isLenient = true
    }

    fun generateId(prefix: String): String =
        "${prefix}-${UUID.randomUUID().toString().take(8)}-${System.currentTimeMillis()}"

    fun parsePack(rawText: String): ParsedBackupPack {
        val trimmed = rawText.trim()
        if (trimmed.isEmpty()) {
            return ParsedBackupPack(error = "JSON input is empty.")
        }

        val root: JsonElement = try {
            json.parseToJsonElement(trimmed)
        } catch (e: Exception) {
            return ParsedBackupPack(error = "Invalid JSON: ${e.message ?: "syntax error"}")
        }

        var packId: String? = null
        var packVersion: String? = null
        var title: String? = null
        val categories = mutableListOf<CategoryRecord>()
        val collections = mutableListOf<CollectionRecord>()
        val rawCards: JsonArray

        when (root) {
            is JsonArray -> {
                rawCards = root
            }
            is JsonObject -> {
                val cardsEl = root["cards"]
                if (cardsEl !is JsonArray) {
                    return ParsedBackupPack(
                        error = "Expected a JSON object with a \"cards\" array, or a plain JSON array of cards."
                    )
                }
                rawCards = cardsEl
                packId = root["packId"]?.jsonPrimitive?.contentOrNull?.trim()?.takeIf { it.isNotEmpty() }
                packVersion = root["packVersion"]?.jsonPrimitive?.contentOrNull?.trim()?.takeIf { it.isNotEmpty() }
                title = root["title"]?.jsonPrimitive?.contentOrNull?.trim()?.takeIf { it.isNotEmpty() }

                (root["categories"] as? JsonArray)?.forEachIndexed { idx, el ->
                    val obj = el as? JsonObject ?: return@forEachIndexed
                    val side = Side.fromString(obj["side"]?.jsonPrimitive?.contentOrNull) ?: return@forEachIndexed
                    val name = obj["name"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                    if (name.isEmpty()) return@forEachIndexed
                    val order = obj["order"]?.jsonPrimitive?.intOrNull ?: idx
                    val subs = (obj["subCategories"] as? JsonArray)
                        ?.mapNotNull { it.jsonPrimitive.contentOrNull?.trim()?.takeIf { s -> s.isNotEmpty() } }
                        ?.distinct()
                        ?: emptyList()
                    categories.add(CategoryRecord(side, name, order, subs))
                }

                (root["collections"] as? JsonArray)?.forEachIndexed { idx, el ->
                    val obj = el as? JsonObject ?: return@forEachIndexed
                    val colTitle = obj["title"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                    if (colTitle.isEmpty()) return@forEachIndexed
                    val colId = obj["id"]?.jsonPrimitive?.contentOrNull?.trim()?.takeIf { it.isNotEmpty() }
                        ?: generateId("col")
                    val desc = obj["description"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                    val order = obj["order"]?.jsonPrimitive?.intOrNull ?: idx
                    val cardIds = (obj["cardIds"] as? JsonArray)
                        ?.mapNotNull { it.jsonPrimitive.contentOrNull?.trim()?.takeIf { s -> s.isNotEmpty() } }
                        ?.distinct()
                        ?: emptyList()
                    collections.add(CollectionRecord(colId, colTitle, desc, cardIds, order))
                }
            }
            else -> {
                return ParsedBackupPack(error = "Expected a JSON array or backup object.")
            }
        }

        val cards = mutableListOf<PromptCard>()
        var invalidCount = 0

        rawCards.forEachIndexed { idx, el ->
            val obj = el as? JsonObject
            if (obj == null) {
                invalidCount++
                return@forEachIndexed
            }
            val label = obj["label"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
            val prompt = obj["prompt"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
            val effect = obj["effect"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
            val side = Side.fromString(obj["side"]?.jsonPrimitive?.contentOrNull)
            val rawType = obj["type"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
            val type = if (rawType.isEmpty()) CardType.DEFAULT else CardType.fromString(rawType)
            val category = obj["category"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
            val subCategory = obj["subCategory"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty().ifEmpty { "General" }
            val id = obj["id"]?.jsonPrimitive?.contentOrNull?.trim()?.takeIf { it.isNotEmpty() }
                ?: generateId("card")
            val order = obj["order"]?.jsonPrimitive?.intOrNull ?: idx

            if (label.isEmpty() || prompt.isEmpty() || side == null || type == null || category.isEmpty()) {
                invalidCount++
                return@forEachIndexed
            }

            cards.add(
                PromptCard(
                    id = id,
                    label = label,
                    prompt = prompt,
                    effect = effect,
                    side = side,
                    type = type,
                    category = category,
                    subCategory = subCategory,
                    sortOrder = order,
                    deletedAt = null
                )
            )
        }

        return ParsedBackupPack(
            packId = packId,
            packVersion = packVersion,
            title = title,
            categories = categories,
            cards = cards,
            collections = collections,
            invalidCount = invalidCount
        )
    }

    fun exportToJson(
        categories: List<CategoryRecord>,
        cards: List<PromptCard>,
        collections: List<CollectionRecord>
    ): String {
        val dto = BackupFileDto(
            version = 1,
            exportedAt = Instant.now().toString(),
            categories = categories.map {
                BackupCategoryDto(it.side.value, it.name, it.sortOrder, it.subCategories)
            },
            cards = cards.mapIndexed { idx, c ->
                BackupCardDto(
                    id = c.id,
                    label = c.label,
                    prompt = c.prompt,
                    effect = c.effect,
                    side = c.side.value,
                    type = c.type.value,
                    category = c.category,
                    subCategory = c.subCategory,
                    order = idx
                )
            },
            collections = collections.mapIndexed { idx, col ->
                BackupCollectionDto(
                    id = col.id,
                    title = col.title,
                    description = col.description,
                    cardIds = col.cardIds,
                    order = idx
                )
            }
        )
        return json.encodeToString(dto)
    }
}
