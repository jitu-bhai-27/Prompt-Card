package com.promptcard.app.logic

import com.promptcard.app.data.ActiveCategoryFilter
import com.promptcard.app.data.CardType
import com.promptcard.app.data.PromptCard
import com.promptcard.app.data.Side
import com.promptcard.app.data.SideFilter
import com.promptcard.app.data.TypeFilter
import kotlin.math.min

object CardSearch {
    private fun maxTypoDistance(tokenLen: Int): Int = when {
        tokenLen <= 3 -> 0
        tokenLen <= 6 -> 1
        else -> 2
    }

    private fun boundedDamerauLevenshtein(a: String, b: String, maxDist: Int): Int {
        val m = a.length
        val n = b.length
        if (kotlin.math.abs(m - n) > maxDist) return maxDist + 1
        val dp = Array(m + 1) { IntArray(n + 1) }
        for (i in 0..m) dp[i][0] = i
        for (j in 0..n) dp[0][j] = j

        for (i in 1..m) {
            var rowMin = Int.MAX_VALUE
            for (j in 1..n) {
                val cost = if (a[i - 1] == b[j - 1]) 0 else 1
                var value = min(
                    min(dp[i - 1][j] + 1, dp[i][j - 1] + 1),
                    dp[i - 1][j - 1] + cost
                )
                if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) {
                    value = min(value, dp[i - 2][j - 2] + 1)
                }
                dp[i][j] = value
                if (value < rowMin) rowMin = value
            }
            if (rowMin > maxDist) return maxDist + 1
        }
        return dp[m][n]
    }

    fun tokenize(text: String): List<String> =
        text.lowercase()
            .split(Regex("[^a-z0-9]+"))
            .filter { it.isNotEmpty() }

    /**
     * Builds a safe SQLite FTS4 prefix query so every word matches fast via inverted index.
     */
    fun buildFtsQuery(rawQuery: String): String? {
        val tokens = tokenize(rawQuery)
        if (tokens.isEmpty()) return null
        return tokens.joinToString(" ") { "$it*" }
    }

    /**
     * Computes relevance score (higher = floats to top), strictly matching ONLY label, prompt, and effect.
     * Returns -1 when the card does not match.
     */
    private fun scoreCard(
        card: PromptCard,
        rawLower: String,
        qTokens: List<String>,
        ftsMatchedIds: Set<String>
    ): Int {
        val labelLower = card.label.lowercase()
        val promptLower = card.prompt.lowercase()
        val effectLower = card.effect.lowercase()
        val haystack = "$labelLower $promptLower $effectLower"

        val inFts = ftsMatchedIds.contains(card.id)
        var fuzzyFallbackUsed = false

        if (!inFts) {
            val hWords by lazy { tokenize(haystack) }
            val matchesAll = qTokens.all { qt ->
                if (haystack.contains(qt)) return@all true
                val maxDist = maxTypoDistance(qt.length)
                if (maxDist == 0) return@all false
                val ok = hWords.any { hw -> boundedDamerauLevenshtein(qt, hw, maxDist) <= maxDist }
                if (ok) fuzzyFallbackUsed = true
                ok
            }
            if (!matchesAll) return -1
        }

        var score = if (inFts) 100 else 40
        if (fuzzyFallbackUsed) score -= 25

        // Exact & prefix title boosts (brings exact matches straight to the top)
        if (labelLower == rawLower) {
            score += 1000
        } else if (labelLower.startsWith(rawLower)) {
            score += 500
        } else if (labelLower.contains(rawLower)) {
            score += 300
        }

        // Token hits weighted by field: label > prompt > effect
        qTokens.forEach { qt ->
            if (labelLower.contains(qt)) score += 60
            if (promptLower.contains(qt)) score += 20
            if (effectLower.contains(qt)) score += 10
        }

        if (promptLower.contains(rawLower)) score += 90
        if (effectLower.contains(rawLower)) score += 45

        return score
    }

    fun filterCards(
        cards: List<PromptCard>,
        search: String,
        sideFilter: SideFilter,
        typeFilter: TypeFilter,
        categoryFilter: ActiveCategoryFilter?,
        ftsMatchedIds: Set<String> = emptySet()
    ): List<PromptCard> {
        val trimmedSearch = search.trim()
        val baseFiltered = cards.filter { card ->
            if (card.deletedAt != null) return@filter false
            if (sideFilter == SideFilter.FRONTEND && card.side != Side.FRONTEND) return@filter false
            if (sideFilter == SideFilter.BACKEND && card.side != Side.BACKEND) return@filter false
            if (typeFilter == TypeFilter.DEFAULT && card.type != CardType.DEFAULT) return@filter false
            if (typeFilter == TypeFilter.ON_DEMAND && card.type != CardType.ON_DEMAND) return@filter false
            if (typeFilter == TypeFilter.OPTIONAL && card.type != CardType.OPTIONAL) return@filter false

            if (categoryFilter != null) {
                if (card.side != categoryFilter.side) return@filter false
                if (!card.category.trim().equals(categoryFilter.category.trim(), ignoreCase = true)) {
                    return@filter false
                }
                if (!categoryFilter.subCategory.isNullOrBlank()) {
                    if (!card.subCategory.trim().equals(categoryFilter.subCategory.trim(), ignoreCase = true)) {
                        return@filter false
                    }
                }
            }
            true
        }

        if (trimmedSearch.isEmpty()) return baseFiltered
        val qTokens = tokenize(trimmedSearch)
        if (qTokens.isEmpty()) return baseFiltered
        val rawLower = trimmedSearch.lowercase()

        return baseFiltered
            .mapNotNull { card ->
                val s = scoreCard(card, rawLower, qTokens, ftsMatchedIds)
                if (s < 0) null else card to s
            }
            .sortedWith(compareByDescending<Pair<PromptCard, Int>> { it.second }.thenBy { it.first.sortOrder })
            .map { it.first }
    }
}
