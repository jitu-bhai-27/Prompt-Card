package com.promptcard.app.data

import android.content.Context
import com.promptcard.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.time.Instant

class ReleaseClient(private val context: Context, private val prefs: Prefs) {
    private val json = Json { ignoreUnknownKeys = true }

    private fun isSafeHttpsOrRelative(url: String): Boolean {
        val t = url.trim()
        if (t.isEmpty()) return false
        if (t.startsWith("./") || t.startsWith("/")) return true
        return try {
            URI(t).scheme?.equals("https", ignoreCase = true) == true
        } catch (_: Exception) {
            false
        }
    }

    private fun resolveUrl(packUrl: String, manifestUrl: String): String? {
        val t = packUrl.trim()
        if (!isSafeHttpsOrRelative(t)) return null
        if (t.startsWith("https://", ignoreCase = true)) return t
        return try {
            val resolved = URI(manifestUrl).resolve(t).toString()
            if (resolved.startsWith("https://", ignoreCase = true)) resolved else null
        } catch (_: Exception) {
            null
        }
    }

    fun parseManifest(rawText: String, bundledFlag: Boolean): List<PromptPackRelease> {
        return try {
            val root = json.parseToJsonElement(rawText) as? JsonObject ?: return emptyList()
            val arr = root["releases"] as? JsonArray ?: return emptyList()
            val seen = mutableSetOf<String>()
            arr.mapNotNull { el ->
                val obj = el as? JsonObject ?: return@mapNotNull null
                val id = obj["id"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                val title = obj["title"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                val packUrl = obj["packUrl"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
                if (id.isEmpty() || title.isEmpty() || packUrl.isEmpty() || !seen.add(id)) {
                    return@mapNotNull null
                }
                if (!isSafeHttpsOrRelative(packUrl)) return@mapNotNull null
                PromptPackRelease(
                    id = id,
                    version = obj["version"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty().ifEmpty { "1.0.0" },
                    title = title,
                    releasedAt = obj["releasedAt"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty(),
                    notes = obj["notes"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty(),
                    cardCount = (obj["cardCount"]?.jsonPrimitive?.intOrNull ?: 0).coerceAtLeast(0),
                    packUrl = packUrl,
                    bundled = bundledFlag || (obj["bundled"]?.jsonPrimitive?.booleanOrNull == true)
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    suspend fun readAssetText(assetPath: String): String = withContext(Dispatchers.IO) {
        context.assets.open(assetPath).bufferedReader(Charsets.UTF_8).use { it.readText() }
    }

    suspend fun fetchHttpsText(urlString: String, timeoutMs: Int = 12000): String =
        withContext(Dispatchers.IO) {
            val parsed = URI(urlString)
            require(parsed.scheme.equals("https", ignoreCase = true)) {
                "Only HTTPS release URLs are allowed."
            }
            val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = timeoutMs
                readTimeout = timeoutMs
                useCaches = false
                instanceFollowRedirects = true
            }
            try {
                val code = conn.responseCode
                if (code !in 200..299) {
                    throw IllegalStateException("Server returned HTTP $code")
                }
                conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
            } finally {
                conn.disconnect()
            }
        }

    suspend fun loadReleases(checkRemote: Boolean): Triple<List<PromptPackRelease>, Boolean, String?> {
        val bundled = try {
            parseManifest(readAssetText("packs/releases.json"), bundledFlag = true)
        } catch (_: Exception) {
            emptyList()
        }

        var remote = prefs.cachedRemoteManifest?.let { parseManifest(it, bundledFlag = false) }
            ?: emptyList()
        var isOfflineError = false
        var message: String? = null

        if (checkRemote) {
            try {
                val text = fetchHttpsText(BuildConfig.RELEASES_MANIFEST_URL)
                val parsed = parseManifest(text, bundledFlag = false)
                remote = parsed
                prefs.cachedRemoteManifest = text
                prefs.lastCheckedReleasesAt = Instant.now().toString()
            } catch (_: Exception) {
                isOfflineError = true
                message = "Offline or release server not reachable yet — showing built-in & cached packs."
            }
        }

        val byId = linkedMapOf<String, PromptPackRelease>()
        bundled.forEach { byId[it.id] = it }
        remote.forEach { r ->
            val existing = byId[r.id]
            if (existing?.bundled == true) {
                byId[r.id] = existing.copy(
                    title = r.title.ifEmpty { existing.title },
                    notes = r.notes.ifEmpty { existing.notes }
                )
            } else {
                byId[r.id] = r
            }
        }

        val merged = byId.values.sortedWith(
            compareByDescending<PromptPackRelease> { it.releasedAt }
                .thenByDescending { it.version }
        )
        return Triple(merged, isOfflineError, message)
    }

    suspend fun fetchPackJson(release: PromptPackRelease): String {
        if (release.bundled) {
            val cleanAsset = release.packUrl.trim().removePrefix("./").removePrefix("/")
            val path = if (cleanAsset.startsWith("packs/")) cleanAsset else "packs/$cleanAsset"
            return readAssetText(path)
        }
        val resolved = resolveUrl(release.packUrl, BuildConfig.RELEASES_MANIFEST_URL)
            ?: throw IllegalArgumentException("Invalid or insecure release URL.")
        return fetchHttpsText(resolved, timeoutMs = 20000)
    }
}
