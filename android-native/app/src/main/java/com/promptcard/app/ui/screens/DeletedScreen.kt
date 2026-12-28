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
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.DeleteSweep
import androidx.compose.material.icons.outlined.RestoreFromTrash
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.promptcard.app.data.PromptCard
import com.promptcard.app.ui.components.CompactBadge
import com.promptcard.app.ui.theme.PromptTheme
import java.time.Duration
import java.time.Instant

@Composable
fun DeletedScreen(
    deletedCards: List<PromptCard>,
    onRestore: (String) -> Unit,
    onDeleteForever: (String) -> Unit,
    onEmptyTrash: () -> Unit,
    modifier: Modifier = Modifier
) {
    val extras = PromptTheme.extras

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Deleted",
                    style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold)
                )
                Text(
                    text = "Cards auto-delete permanently after 30 days",
                    style = MaterialTheme.typography.bodySmall,
                    color = extras.mutedText
                )
            }
            if (deletedCards.isNotEmpty()) {
                OutlinedButton(
                    onClick = onEmptyTrash,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error)
                ) {
                    Icon(Icons.Outlined.DeleteSweep, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Empty all")
                }
            }
        }

        Spacer(Modifier.height(14.dp))

        if (deletedCards.isEmpty()) {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(
                    modifier = Modifier.padding(32.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        Icons.Outlined.RestoreFromTrash,
                        contentDescription = null,
                        tint = extras.mutedText,
                        modifier = Modifier.size(40.dp)
                    )
                    Text(
                        "Trash is empty",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold)
                    )
                    Text(
                        "Deleted cards stay here for 30 days so you can restore them anytime.",
                        style = MaterialTheme.typography.bodySmall,
                        color = extras.mutedText
                    )
                }
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(deletedCards, key = { it.id }) { card ->
                    val daysLeft = computeDaysLeft(card.deletedAt)
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                        color = extras.surfaceLowest,
                        border = BorderStroke(1.dp, extras.cardBorder)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = card.label,
                                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f)
                                )
                                CompactBadge(
                                    text = "${daysLeft}d left",
                                    bg = if (daysLeft <= 5) MaterialTheme.colorScheme.errorContainer else extras.warningBg,
                                    fg = if (daysLeft <= 5) MaterialTheme.colorScheme.onErrorContainer else extras.warningFg
                                )
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = "${card.side.label} › ${card.category} › ${card.subCategory}",
                                style = MaterialTheme.typography.labelSmall,
                                color = extras.mutedText
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = card.prompt,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(Modifier.height(8.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.End
                            ) {
                                TextButton(onClick = { onDeleteForever(card.id) }) {
                                    Icon(
                                        Icons.Outlined.DeleteForever,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.error,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text("Delete forever", color = MaterialTheme.colorScheme.error)
                                }
                                Spacer(Modifier.width(6.dp))
                                TextButton(onClick = { onRestore(card.id) }) {
                                    Icon(Icons.Outlined.RestoreFromTrash, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Restore")
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun computeDaysLeft(deletedAt: String?): Int {
    if (deletedAt.isNullOrBlank()) return 30
    return try {
        val elapsed = Duration.between(Instant.parse(deletedAt), Instant.now()).toDays().toInt()
        (30 - elapsed).coerceIn(0, 30)
    } catch (_: Exception) {
        30
    }
}
