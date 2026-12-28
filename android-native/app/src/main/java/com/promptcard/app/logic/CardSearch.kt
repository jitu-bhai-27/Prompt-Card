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

    private fun tokenize(text: String): List<String> =
        text.lowercase()
            .split(Regex("[^a-z0-9]+"))
            .filter { it.isNotEmpty() }

    /**
     * Strictly matches ONLY label, prompt, and effect (excluding category, subCategory, side, and type).
     */
    private fun matchesQuery(card: PromptCard, query: String): Boolean {
        val qTokens = tokenize(query)
        if (qTokens.isEmpty()) return true
        val haystack = "${card.label} ${card.prompt} ${card.effect}".lowercase()
        val hWords = tokenize(haystack)
        return qTokens.all { qt ->
            if (haystack.contains(qt)) return@all true
            val maxDist = maxTypoDistance(qt.length)
            if (maxDist == 0) return@all false
            hWords.any { hw -> boundedDamerauLevenshtein(qt, hw, maxDist) <= maxDist }
        }
    }

    fun filterCards(
        cards: List<PromptCard>,
        search: String,
        sideFilter: SideFilter,
        typeFilter: TypeFilter,
        categoryFilter: ActiveCategoryFilter?
    ): List<PromptCard> {
        val trimmedSearch = search.trim()
        return cards.filter { card ->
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

            if (trimmedSearch.isNotEmpty() && !matchesQuery(card, trimmedSearch)) {
                return@filter false
            }
            true
        }
    }
}
