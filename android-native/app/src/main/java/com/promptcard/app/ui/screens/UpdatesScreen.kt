package com.promptcard.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.promptcard.app.data.InstalledReleaseRecord
import com.promptcard.app.data.PromptPackRelease
import com.promptcard.app.ui.components.CompactBadge
import com.promptcard.app.ui.theme.PromptTheme

@Composable
fun UpdatesScreen(
    releases: List<PromptPackRelease>,
    installedReleases: List<InstalledReleaseRecord>,
    dismissedIds: Set<String>,
    showDismissed: Boolean,
    isChecking: Boolean,
    installingReleaseId: String?,
    statusMessage: String?,
    isOfflineError: Boolean,
    onCheckUpdates: () -> Unit,
    onImportJsonFile: () -> Unit,
    onInstallRelease: (PromptPackRelease) -> Unit,
    onSkipRelease: (String) -> Unit,
    onRestoreSkipped: (String) -> Unit,
    onToggleShowDismissed: () -> Unit,
    modifier: Modifier = Modifier
) {
    val extras = PromptTheme.extras
    val installedById = installedReleases.associateBy { it.id }

    val visibleReleases = releases.filter { r ->
        val isInstalled = installedById.containsKey(r.id)
        val isDismissed = dismissedIds.contains(r.id)
        if (isDismissed && !isInstalled && !showDismissed) false else true
    }
    val hiddenSkippedCount = releases.count { r ->
        dismissedIds.contains(r.id) && !installedById.containsKey(r.id)
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        contentPadding = PaddingValues(bottom = 88.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "New Releases",
                    style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold)
                )
                Text(
                    text = "Optional prompt packs. Nothing updates automatically — add only the packs you want. Your edits and custom cards are always preserved.",
                    style = MaterialTheme.typography.bodySmall,
                    color = extras.mutedText
                )
                Spacer(Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = onCheckUpdates,
                        enabled = !isChecking
                    ) {
                        if (isChecking) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp,
                                color = MaterialTheme.colorScheme.onPrimary
                            )
                        } else {
                            Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                        }
                        Spacer(Modifier.width(6.dp))
                        Text(if (isChecking) "Checking..." else "Check updates")
                    }
                    OutlinedButton(onClick = onImportJsonFile) {
                        Icon(Icons.Outlined.UploadFile, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Import .json")
                    }
                }
            }
        }

        if (!statusMessage.isNullOrBlank()) {
            item {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (isOfflineError) extras.warningBg else extras.surfaceLow,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = statusMessage,
                        style = MaterialTheme.typography.bodySmall,
                        color = if (isOfflineError) extras.warningFg else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }

        if (hiddenSkippedCount > 0) {
            item {
                TextButton(onClick = onToggleShowDismissed) {
                    Text(
                        if (showDismissed) "Hide skipped ($hiddenSkippedCount)"
                        else "Show skipped ($hiddenSkippedCount)"
                    )
                }
            }
        }

        if (visibleReleases.isEmpty()) {
            item {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = extras.surfaceLowest,
                    border = BorderStroke(1.dp, extras.cardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "No prompt packs available yet. Check updates when online, or import a .json file offline.",
                        style = MaterialTheme.typography.bodySmall,
                        color = extras.mutedText,
                        modifier = Modifier.padding(20.dp)
                    )
                }
            }
        } else {
            items(visibleReleases, key = { it.id }) { release ->
                val installed = installedById[release.id]
                val isDismissed = dismissedIds.contains(release.id)
                val isInstalling = installingReleaseId == release.id

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = extras.surfaceLowest,
                    border = BorderStroke(
                        1.dp,
                        if (installed != null) extras.cardBorder else MaterialTheme.colorScheme.primary.copy(alpha = 0.4f)
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = release.title,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold)
                                )
                                Text(
                                    text = buildString {
                                        append("v${release.version}")
                                        if (release.releasedAt.isNotBlank()) append(" • ${release.releasedAt}")
                                        if (release.cardCount > 0) append(" • ${release.cardCount} cards")
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = extras.mutedText
                                )
                            }
                            when {
                                installed != null -> CompactBadge("Added", extras.successBg, extras.successFg)
                                isDismissed -> CompactBadge("Skipped", extras.surfaceContainer, extras.mutedText)
                                release.bundled -> CompactBadge("Built-in", extras.frontendBg, extras.frontendFg)
                                else -> CompactBadge("New", MaterialTheme.colorScheme.primaryContainer, MaterialTheme.colorScheme.onPrimaryContainer)
                            }
                        }

                        if (release.notes.isNotBlank()) {
                            Text(
                                text = release.notes,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.End,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (installed != null) {
                                TextButton(
                                    enabled = !isInstalling,
                                    onClick = { onInstallRelease(release) }
                                ) {
                                    Text(if (isInstalling) "Checking..." else "Add missing cards")
                                }
                            } else {
                                if (isDismissed) {
                                    TextButton(onClick = { onRestoreSkipped(release.id) }) {
                                        Text("Restore")
                                    }
                                } else {
                                    TextButton(onClick = { onSkipRelease(release.id) }) {
                                        Text("Skip")
                                    }
                                }
                                Spacer(Modifier.width(6.dp))
                                Button(
                                    enabled = !isInstalling,
                                    onClick = { onInstallRelease(release) }
                                ) {
                                    if (isInstalling) {
                                        CircularProgressIndicator(
                                            modifier = Modifier.size(16.dp),
                                            strokeWidth = 2.dp,
                                            color = MaterialTheme.colorScheme.onPrimary
                                        )
                                    } else {
                                        Icon(Icons.Outlined.AddCircleOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                                    }
                                    Spacer(Modifier.width(6.dp))
                                    Text(
                                        if (isInstalling) "Adding..."
                                        else if (release.cardCount > 0) "Add pack (+${release.cardCount})"
                                        else "Add pack"
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        if (installedReleases.isNotEmpty()) {
            item {
                Spacer(Modifier.height(6.dp))
                HorizontalDivider(color = extras.cardBorder)
                Spacer(Modifier.height(10.dp))
                Text(
                    text = "Installed history",
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                )
            }
            items(installedReleases, key = { "hist-${it.id}-${it.importedAt}" }) { rec ->
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = extras.surfaceLow,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            Icons.Outlined.CheckCircle,
                            contentDescription = null,
                            tint = extras.successFg,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "${rec.title} (v${rec.version})",
                                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold)
                            )
                            Text(
                                "+${rec.addedCount} added" +
                                    (if (rec.skippedCount > 0) " • ${rec.skippedCount} already present" else "") +
                                    " • ${rec.source}",
                                style = MaterialTheme.typography.labelSmall,
                                color = extras.mutedText
                            )
                        }
                    }
                }
            }
        }
    }
}
