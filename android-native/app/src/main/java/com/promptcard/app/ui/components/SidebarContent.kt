package com.promptcard.app.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.FolderCopy
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.NewReleases
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.promptcard.app.R
import com.promptcard.app.data.AppPage
import com.promptcard.app.data.Side
import com.promptcard.app.ui.MainUiState
import com.promptcard.app.ui.theme.PromptTheme

@Composable
fun SidebarContent(
    state: MainUiState,
    onSelectAllCards: () -> Unit,
    onSelectSide: (Side) -> Unit,
    onSelectCategory: (Side, String, String?) -> Unit,
    onSelectCollection: (String) -> Unit,
    onSelectPage: (AppPage) -> Unit,
    onManageCategories: () -> Unit,
    onExportBackup: () -> Unit,
    onImportJson: () -> Unit,
    onToggleTheme: () -> Unit,
    modifier: Modifier = Modifier
) {
    val extras = PromptTheme.extras
    var frontendExpanded by remember { mutableStateOf(true) }
    var backendExpanded by remember { mutableStateOf(true) }

    val frontendCats = remember(state.categories) {
        state.categories.filter { it.side == Side.FRONTEND }.sortedBy { it.sortOrder }
    }
    val backendCats = remember(state.categories) {
        state.categories.filter { it.side == Side.BACKEND }.sortedBy { it.sortOrder }
    }

    Column(
        modifier = modifier
            .fillMaxHeight()
            .width(292.dp)
            .background(extras.surfaceLowest)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        // Brand Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 18.dp, vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Image(
                painter = painterResource(id = R.drawable.app_logo),
                contentDescription = "Prompt Card logo",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(38.dp)
                    .clip(RoundedCornerShape(10.dp))
            )
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Prompt Card",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.onSurface
                )
                Text(
                    text = "Offline Library",
                    style = MaterialTheme.typography.labelSmall,
                    color = extras.mutedText
                )
            }
            IconButton(onClick = onToggleTheme, modifier = Modifier.size(36.dp)) {
                Icon(
                    imageVector = if (state.isDarkTheme) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                    contentDescription = "Toggle theme",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp)
                )
            }
        }

        HorizontalDivider(color = extras.cardBorder.copy(alpha = 0.7f))

        // Scrollable nav tree
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 10.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            NavItemRow(
                label = "All cards",
                icon = Icons.Outlined.GridView,
                selected = state.activePage == AppPage.CARDS &&
                    state.activeCategoryFilter == null &&
                    state.activeCollectionId == null,
                count = state.activeCards.size,
                onClick = onSelectAllCards
            )

            NavItemRow(
                label = "Collections",
                icon = Icons.Outlined.FolderCopy,
                selected = state.activePage == AppPage.COLLECTIONS,
                count = state.collections.size,
                onClick = { onSelectPage(AppPage.COLLECTIONS) }
            )

            // Optional New Releases
            NavItemRow(
                label = "New releases",
                icon = Icons.Outlined.NewReleases,
                selected = state.activePage == AppPage.UPDATES,
                count = state.pendingReleasesCount.takeIf { it > 0 },
                badgeColor = MaterialTheme.colorScheme.primary,
                badgeTextColor = MaterialTheme.colorScheme.onPrimary,
                onClick = { onSelectPage(AppPage.UPDATES) }
            )

            NavItemRow(
                label = "Deleted",
                icon = Icons.Outlined.DeleteOutline,
                selected = state.activePage == AppPage.DELETED,
                count = state.deletedCards.size.takeIf { it > 0 },
                onClick = { onSelectPage(AppPage.DELETED) }
            )

            Spacer(modifier = Modifier.height(10.dp))

            // Categories header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 10.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "CATEGORIES",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 0.8.sp
                    ),
                    color = extras.mutedText,
                    modifier = Modifier.weight(1f)
                )
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .clickable { onManageCategories() }
                        .padding(horizontal = 6.dp, vertical = 3.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Settings,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(13.dp)
                    )
                    Spacer(modifier = Modifier.width(3.dp))
                    Text(
                        text = "Manage",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }

            // Frontend section
            SideSectionHeader(
                label = "Frontend",
                count = state.activeCards.count { it.side == Side.FRONTEND },
                accent = extras.frontendFg,
                expanded = frontendExpanded,
                onToggleExpand = { frontendExpanded = !frontendExpanded },
                onSelectSide = { onSelectSide(Side.FRONTEND) }
            )
            AnimatedVisibility(visible = frontendExpanded) {
                Column(modifier = Modifier.padding(start = 10.dp)) {
                    frontendCats.forEach { cat ->
                        val catCount = state.activeCards.count {
                            it.side == Side.FRONTEND && it.category.equals(cat.name, ignoreCase = true)
                        }
                        val isCatActive = state.activePage == AppPage.CARDS &&
                            state.activeCategoryFilter?.side == Side.FRONTEND &&
                            state.activeCategoryFilter.category.equals(cat.name, ignoreCase = true) &&
                            state.activeCategoryFilter.subCategory == null
                        CategoryTreeRow(
                            label = cat.name,
                            count = catCount,
                            selected = isCatActive,
                            onClick = { onSelectCategory(Side.FRONTEND, cat.name, null) }
                        )
                        cat.subCategories.forEach { sub ->
                            val subCount = state.activeCards.count {
                                it.side == Side.FRONTEND &&
                                    it.category.equals(cat.name, ignoreCase = true) &&
                                    it.subCategory.equals(sub, ignoreCase = true)
                            }
                            val isSubActive = state.activePage == AppPage.CARDS &&
                                state.activeCategoryFilter?.side == Side.FRONTEND &&
                                state.activeCategoryFilter.category.equals(cat.name, ignoreCase = true) &&
                                state.activeCategoryFilter.subCategory.equals(sub, ignoreCase = true)
                            CategoryTreeRow(
                                label = sub,
                                count = subCount,
                                selected = isSubActive,
                                isSub = true,
                                onClick = { onSelectCategory(Side.FRONTEND, cat.name, sub) }
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            // Backend section
            SideSectionHeader(
                label = "Backend",
                count = state.activeCards.count { it.side == Side.BACKEND },
                accent = extras.backendFg,
                expanded = backendExpanded,
                onToggleExpand = { backendExpanded = !backendExpanded },
                onSelectSide = { onSelectSide(Side.BACKEND) }
            )
            AnimatedVisibility(visible = backendExpanded) {
                Column(modifier = Modifier.padding(start = 10.dp)) {
                    backendCats.forEach { cat ->
                        val catCount = state.activeCards.count {
                            it.side == Side.BACKEND && it.category.equals(cat.name, ignoreCase = true)
                        }
                        val isCatActive = state.activePage == AppPage.CARDS &&
                            state.activeCategoryFilter?.side == Side.BACKEND &&
                            state.activeCategoryFilter.category.equals(cat.name, ignoreCase = true) &&
                            state.activeCategoryFilter.subCategory == null
                        CategoryTreeRow(
                            label = cat.name,
                            count = catCount,
                            selected = isCatActive,
                            onClick = { onSelectCategory(Side.BACKEND, cat.name, null) }
                        )
                        cat.subCategories.forEach { sub ->
                            val subCount = state.activeCards.count {
                                it.side == Side.BACKEND &&
                                    it.category.equals(cat.name, ignoreCase = true) &&
                                    it.subCategory.equals(sub, ignoreCase = true)
                            }
                            val isSubActive = state.activePage == AppPage.CARDS &&
                                state.activeCategoryFilter?.side == Side.BACKEND &&
                                state.activeCategoryFilter.category.equals(cat.name, ignoreCase = true) &&
                                state.activeCategoryFilter.subCategory.equals(sub, ignoreCase = true)
                            CategoryTreeRow(
                                label = sub,
                                count = subCount,
                                selected = isSubActive,
                                isSub = true,
                                onClick = { onSelectCategory(Side.BACKEND, cat.name, sub) }
                            )
                        }
                    }
                }
            }

            if (state.collections.isNotEmpty()) {
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "COLLECTIONS",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 0.8.sp
                    ),
                    color = extras.mutedText,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                )
                state.collections.forEach { col ->
                    val isColSelected = state.activePage == AppPage.CARDS &&
                        state.activeCollectionId == col.id
                    CategoryTreeRow(
                        label = col.title,
                        count = col.cardIds.size,
                        selected = isColSelected,
                        onClick = { onSelectCollection(col.id) }
                    )
                }
            }
        }

        HorizontalDivider(color = extras.cardBorder.copy(alpha = 0.7f))

        // Quick backup/import/about tools
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 10.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            NavItemRow(
                label = "Export / Backup",
                icon = Icons.Outlined.Download,
                selected = false,
                onClick = onExportBackup
            )
            NavItemRow(
                label = "Import JSON",
                icon = Icons.Outlined.UploadFile,
                selected = false,
                onClick = onImportJson
            )
            NavItemRow(
                label = "About & Support",
                icon = Icons.Outlined.Info,
                selected = state.activePage == AppPage.ABOUT,
                onClick = { onSelectPage(AppPage.ABOUT) }
            )
        }

        // Offline footer (zero sign-in)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(extras.surfaceLow)
                .padding(horizontal = 16.dp, vertical = 10.dp)
        ) {
            Text(
                text = "Offline library • Saved on device",
                style = MaterialTheme.typography.labelSmall,
                color = extras.mutedText
            )
        }
    }
}

@Composable
private fun NavItemRow(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    count: Int? = null,
    badgeColor: Color? = null,
    badgeTextColor: Color? = null,
    onClick: () -> Unit
) {
    val bg = if (selected) MaterialTheme.colorScheme.primaryContainer else Color.Transparent
    val fg = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface
    val iconColor = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(bg)
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = iconColor,
            modifier = Modifier.size(19.dp)
        )
        Spacer(modifier = Modifier.width(12.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
            ),
            color = fg,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f)
        )
        if (count != null) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(badgeColor ?: PromptTheme.extras.surfaceContainer)
                    .padding(horizontal = 7.dp, vertical = 2.dp)
            ) {
                Text(
                    text = count.toString(),
                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
                    color = badgeTextColor ?: MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun SideSectionHeader(
    label: String,
    count: Int,
    accent: Color,
    expanded: Boolean,
    onToggleExpand: () -> Unit,
    onSelectSide: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .clickable { onSelectSide() }
            .padding(start = 10.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(accent)
        )
        Spacer(modifier = Modifier.width(8.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.weight(1f)
        )
        Text(
            text = count.toString(),
            style = MaterialTheme.typography.labelSmall,
            color = PromptTheme.extras.mutedText
        )
        IconButton(onClick = onToggleExpand, modifier = Modifier.size(28.dp)) {
            Icon(
                imageVector = if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                contentDescription = if (expanded) "Collapse" else "Expand",
                tint = PromptTheme.extras.mutedText,
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun CategoryTreeRow(
    label: String,
    count: Int,
    selected: Boolean,
    isSub: Boolean = false,
    onClick: () -> Unit
) {
    val bg = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.85f) else Color.Transparent
    val fg = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else {
        if (isSub) PromptTheme.extras.mutedText else MaterialTheme.colorScheme.onSurface
    }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .background(bg)
            .clickable { onClick() }
            .padding(
                start = if (isSub) 22.dp else 10.dp,
                end = 10.dp,
                top = 7.dp,
                bottom = 7.dp
            ),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall.copy(
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                fontSize = if (isSub) 12.sp else 13.sp
            ),
            color = fg,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f)
        )
        Text(
            text = count.toString(),
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
            color = if (selected) fg else PromptTheme.extras.mutedText
        )
    }
}
