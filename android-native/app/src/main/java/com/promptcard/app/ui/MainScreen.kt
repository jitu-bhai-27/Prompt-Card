package com.promptcard.app.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.BookmarkAdd
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.DriveFileMove
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.NewReleases
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.SelectAll
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.ViewList
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.PermanentDrawerSheet
import androidx.compose.material3.PermanentNavigationDrawer
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.promptcard.app.R
import com.promptcard.app.data.AppPage
import com.promptcard.app.data.CardType
import com.promptcard.app.data.Side
import com.promptcard.app.data.SideFilter
import com.promptcard.app.data.TypeFilter
import com.promptcard.app.data.ViewMode
import com.promptcard.app.ui.components.BulkExportDialog
import com.promptcard.app.ui.components.BulkImportDialog
import com.promptcard.app.ui.components.CardFormDialog
import com.promptcard.app.ui.components.CardItemView
import com.promptcard.app.ui.components.CollectionFormDialog
import com.promptcard.app.ui.components.CombinedPromptDialog
import com.promptcard.app.ui.components.ConfirmDialog
import com.promptcard.app.ui.components.DeleteCollectionDialog
import com.promptcard.app.ui.components.ManageCategoriesDialog
import com.promptcard.app.ui.components.MoveCardsDialog
import com.promptcard.app.ui.components.SaveToCollectionDialog
import com.promptcard.app.ui.components.SidebarContent
import com.promptcard.app.ui.screens.AboutSupportScreen
import com.promptcard.app.ui.screens.CollectionsScreen
import com.promptcard.app.ui.screens.DeletedScreen
import com.promptcard.app.ui.screens.UpdatesScreen
import com.promptcard.app.ui.theme.PromptTheme
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen(
    state: MainUiState,
    events: SharedFlow<UiEvent>,
    viewModel: MainViewModel,
    onRequestPickImportFile: () -> Unit,
    onRequestSaveExportFile: (scope: ExportScope) -> Unit,
    onExitApp: () -> Unit
) {
    val context = LocalContext.current
    val focusManager = LocalFocusManager.current
    val configuration = LocalConfiguration.current
    val isTablet = configuration.screenWidthDp >= 720
    val gridColumns = when {
        configuration.screenWidthDp >= 1080 -> 3
        configuration.screenWidthDp >= 720 -> 2
        else -> 1
    }

    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    var lastBackPressMs by remember { mutableLongStateOf(0L) }

    LaunchedEffect(events) {
        events.collect { event ->
            when (event) {
                is UiEvent.Message -> {
                    val result = snackbarHostState.showSnackbar(
                        message = event.text,
                        actionLabel = event.actionLabel,
                        duration = if (event.actionLabel != null) SnackbarDuration.Long else SnackbarDuration.Short
                    )
                    if (result == SnackbarResult.ActionPerformed && !event.undoCardIds.isNullOrEmpty()) {
                        viewModel.restoreCards(event.undoCardIds)
                    }
                }
            }
        }
    }

    // Proper back navigation + double-back-to-exit at root
    BackHandler(enabled = true) {
        focusManager.clearFocus()
        when {
            !isTablet && drawerState.isOpen -> scope.launch { drawerState.close() }
            state.selectedCardIds.isNotEmpty() -> viewModel.clearSelection()
            viewModel.popNavigationBack() -> Unit
            else -> {
                val now = System.currentTimeMillis()
                if (now - lastBackPressMs < 2000L) {
                    onExitApp()
                } else {
                    lastBackPressMs = now
                    viewModel.notifyMessage("Press back again to exit")
                }
            }
        }
    }

    val copyText: (String, String) -> Unit = { text, toast ->
        copyToClipboard(context, text)
        viewModel.notifyMessage(toast)
    }

    val closeDrawerIfPhone: () -> Unit = {
        if (!isTablet) {
            scope.launch { drawerState.close() }
        }
    }

    val drawerBody: @Composable () -> Unit = {
        SidebarContent(
            state = state,
            onSelectAllCards = {
                viewModel.navigateToAllCards()
                closeDrawerIfPhone()
            },
            onSelectSide = { side ->
                viewModel.navigateToSide(side)
                closeDrawerIfPhone()
            },
            onSelectCategory = { side, cat, sub ->
                viewModel.navigateToCategory(side, cat, sub)
                closeDrawerIfPhone()
            },
            onSelectCollection = { colId ->
                viewModel.navigateToCollection(colId)
                closeDrawerIfPhone()
            },
            onSelectPage = { page ->
                viewModel.navigateToPage(page)
                closeDrawerIfPhone()
            },
            onManageCategories = {
                viewModel.openManageCategories()
                closeDrawerIfPhone()
            },
            onExportBackup = {
                viewModel.openExportModal()
                closeDrawerIfPhone()
            },
            onImportJson = {
                viewModel.openImportModal()
                closeDrawerIfPhone()
            },
            onToggleTheme = { viewModel.toggleTheme() }
        )
    }

    val mainContent: @Composable () -> Unit = {
        Scaffold(
            containerColor = MaterialTheme.colorScheme.background,
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            topBar = {
                val titleText = when (state.activePage) {
                    AppPage.COLLECTIONS -> "Collections"
                    AppPage.DELETED -> "Deleted"
                    AppPage.UPDATES -> "New Releases"
                    AppPage.ABOUT -> "About & Support"
                    AppPage.CARDS -> when {
                        state.activeCollection != null -> state.activeCollection!!.title
                        state.activeCategoryFilter != null -> {
                            val cf = state.activeCategoryFilter
                            if (!cf.subCategory.isNullOrBlank()) "${cf.category} › ${cf.subCategory}" else cf.category
                        }
                        state.sideFilter == SideFilter.FRONTEND -> "Frontend"
                        state.sideFilter == SideFilter.BACKEND -> "Backend"
                        else -> "Prompt Card"
                    }
                }
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = PromptTheme.extras.surfaceLowest
                    ),
                    navigationIcon = {
                        if (!isTablet) {
                            IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                Icon(Icons.Outlined.Menu, contentDescription = "Open menu")
                            }
                        } else {
                            Spacer(Modifier.width(8.dp))
                        }
                    },
                    title = {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            if (!isTablet && state.activePage == AppPage.CARDS &&
                                state.activeCollection == null && state.activeCategoryFilter == null
                            ) {
                                Image(
                                    painter = painterResource(id = R.drawable.app_logo),
                                    contentDescription = null,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .size(26.dp)
                                        .clip(RoundedCornerShape(6.dp))
                                )
                                Spacer(Modifier.width(8.dp))
                            }
                            Text(
                                text = titleText,
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    },
                    actions = {
                        if (state.pendingReleasesCount > 0 && state.activePage != AppPage.UPDATES) {
                            IconButton(onClick = { viewModel.navigateToPage(AppPage.UPDATES) }) {
                                Box {
                                    Icon(
                                        Icons.Outlined.NewReleases,
                                        contentDescription = "New releases available",
                                        tint = MaterialTheme.colorScheme.primary
                                    )
                                }
                            }
                        }
                        if (state.activePage == AppPage.CARDS) {
                            IconButton(
                                onClick = {
                                    viewModel.setViewMode(
                                        if (state.viewMode == ViewMode.GRID) ViewMode.LIST else ViewMode.GRID
                                    )
                                }
                            ) {
                                Icon(
                                    imageVector = if (state.viewMode == ViewMode.GRID) {
                                        Icons.Outlined.ViewList
                                    } else {
                                        Icons.Outlined.GridView
                                    },
                                    contentDescription = "Switch view mode"
                                )
                            }
                        }
                    }
                )
            },
            floatingActionButton = {
                if (state.activePage == AppPage.CARDS && state.activeCollectionId == null) {
                    FloatingActionButton(
                        onClick = { viewModel.openNewCardForm() },
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary,
                        modifier = Modifier.padding(bottom = if (state.selectedCardIds.isNotEmpty()) 68.dp else 0.dp)
                    ) {
                        Icon(Icons.Outlined.Add, contentDescription = "New card")
                    }
                }
            }
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .pointerInput(focusManager) {
                        detectTapGestures(onTap = { focusManager.clearFocus() })
                    }
            ) {
                if (!state.isReady) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                } else {
                    when (state.activePage) {
                        AppPage.COLLECTIONS -> CollectionsScreen(
                            collections = state.collections,
                            isWide = isTablet,
                            onCreateCollection = { viewModel.openCollectionForm(null) },
                            onOpenCollection = { viewModel.navigateToCollection(it) },
                            onEditCollection = { viewModel.openCollectionForm(it) },
                            onDeleteCollection = { viewModel.requestDeleteCollection(it) }
                        )

                        AppPage.DELETED -> DeletedScreen(
                            deletedCards = state.deletedCards,
                            onRestore = { viewModel.restoreCards(listOf(it)) },
                            onDeleteForever = { viewModel.requestDeleteForever(it) },
                            onEmptyTrash = { viewModel.requestEmptyTrash() }
                        )

                        AppPage.UPDATES -> UpdatesScreen(
                            releases = state.releases,
                            installedReleases = state.installedReleases,
                            dismissedIds = state.dismissedReleaseIds,
                            showDismissed = state.showDismissedReleases,
                            isChecking = state.isCheckingReleases,
                            installingReleaseId = state.installingReleaseId,
                            statusMessage = state.releasesMessage,
                            isOfflineError = state.isReleasesOfflineError,
                            onCheckUpdates = { viewModel.loadReleases(checkRemote = true, silent = false) },
                            onInstallRelease = { viewModel.installRelease(it) },
                            onSkipRelease = { viewModel.dismissRelease(it) },
                            onRestoreSkipped = { viewModel.restoreDismissedRelease(it) },
                            onToggleShowDismissed = { viewModel.toggleShowDismissedReleases() }
                        )

                        AppPage.ABOUT -> AboutSupportScreen(
                            onNotify = viewModel::notifyMessage
                        )

                        AppPage.CARDS -> CardsWorkspace(
                            state = state,
                            gridColumns = gridColumns,
                            onSearchChange = viewModel::setSearchQuery,
                            onTypeFilterChange = viewModel::setTypeFilter,
                            onClearFilters = viewModel::clearAllFilters,
                            onSelectAllVisible = viewModel::selectAllVisible,
                            onToggleSelectCard = viewModel::toggleSelectCard,
                            onCopyCard = { card -> copyText(card.prompt, "Prompt copied") },
                            onEditCard = viewModel::openEditCardForm,
                            onSaveToCollection = { id -> viewModel.openSaveToCollection(listOf(id)) },
                            onDuplicateCard = viewModel::duplicateCard,
                            onMoveCard = { id -> viewModel.openMoveModal(listOf(id)) },
                            onDeleteCard = { id -> viewModel.requestDeleteCards(listOf(id)) },
                            onRemoveFromCollection = viewModel::removeCardFromActiveCollection,
                            onOpenUpdates = { viewModel.navigateToPage(AppPage.UPDATES) },
                            onOpenExport = { viewModel.openExportModal() },
                            onDismissBackupBanner = { viewModel.dismissBackupReminderBanner() }
                        )
                    }
                }

                // Floating selection action bar
                AnimatedVisibility(
                    visible = state.activePage == AppPage.CARDS && state.selectedCardIds.isNotEmpty(),
                    enter = slideInVertically { it },
                    exit = slideOutVertically { it },
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .navigationBarsPadding()
                        .padding(horizontal = 12.dp, vertical = 10.dp)
                ) {
                    SelectionActionBar(
                        count = state.selectedCardIds.size,
                        inCollectionMode = state.activeCollectionId != null,
                        onOpenCombined = viewModel::openCombinedModal,
                        onCopyCombined = {
                            copyText(state.effectiveCombinedPrompt, "Copied ${state.selectedCardIds.size} prompt(s)")
                        },
                        onSaveToCollection = {
                            viewModel.openSaveToCollection(state.selectedCardIds.toList())
                        },
                        onBulkChangeType = viewModel::bulkChangeSelectedType,
                        onMoveSelected = {
                            viewModel.openMoveModal(state.selectedCardIds.toList())
                        },
                        onDeleteSelected = {
                            viewModel.requestDeleteCards(state.selectedCardIds.toList())
                        },
                        onClear = viewModel::clearSelection
                    )
                }
            }
        }
    }

    if (isTablet) {
        PermanentNavigationDrawer(
            drawerContent = {
                PermanentDrawerSheet(
                    drawerContainerColor = PromptTheme.extras.surfaceLowest,
                    modifier = Modifier.width(292.dp)
                ) {
                    drawerBody()
                }
            },
            content = mainContent
        )
    } else {
        ModalNavigationDrawer(
            drawerState = drawerState,
            gesturesEnabled = false,
            drawerContent = {
                ModalDrawerSheet(
                    drawerContainerColor = PromptTheme.extras.surfaceLowest,
                    modifier = Modifier.width(292.dp)
                ) {
                    drawerBody()
                }
            },
            content = mainContent
        )
    }

    // --- Modals ---
    if (state.showCardForm) {
        CardFormDialog(
            initialCard = state.editingCard,
            categories = state.categories,
            defaultSide = state.activeCategoryFilter?.side ?: if (state.sideFilter == SideFilter.BACKEND) Side.BACKEND else Side.FRONTEND,
            defaultCategory = state.activeCategoryFilter?.category.orEmpty(),
            defaultSubCategory = state.activeCategoryFilter?.subCategory.orEmpty(),
            onOpenManageCategories = {
                viewModel.closeCardForm()
                viewModel.openManageCategories()
            },
            onDismiss = viewModel::closeCardForm,
            onSave = viewModel::saveCard
        )
    }

    if (state.showManageCategories) {
        ManageCategoriesDialog(
            categories = state.categories,
            activeCards = state.activeCards,
            onAddCategory = viewModel::addCategory,
            onRenameCategory = viewModel::renameCategory,
            onDeleteCategory = viewModel::deleteCategory,
            onAddSubCategory = viewModel::addSubCategory,
            onRenameSubCategory = viewModel::renameSubCategory,
            onDeleteSubCategory = viewModel::deleteSubCategory,
            onDismiss = viewModel::closeManageCategories
        )
    }

    if (state.showCollectionForm) {
        CollectionFormDialog(
            initial = state.editingCollection,
            onDismiss = viewModel::closeCollectionForm,
            onSave = viewModel::saveCollection
        )
    }

    state.saveToCollectionCardIds?.let { ids ->
        SaveToCollectionDialog(
            cardIds = ids,
            collections = state.collections,
            onCreateCollection = { viewModel.openCollectionForm(null) },
            onApply = viewModel::applySaveToCollections,
            onDismiss = viewModel::closeSaveToCollection
        )
    }

    state.moveTargetIds?.let { ids ->
        MoveCardsDialog(
            count = ids.size,
            categories = state.categories,
            onMove = viewModel::moveCards,
            onDismiss = viewModel::closeMoveModal
        )
    }

    if (state.showCombinedModal) {
        CombinedPromptDialog(
            selectedCount = state.selectedCardIds.size,
            text = state.effectiveCombinedPrompt,
            isEdited = state.editedCombinedPrompt != null,
            onTextChange = viewModel::updateCombinedPrompt,
            onReset = viewModel::resetCombinedPrompt,
            onCopy = { copyText(state.effectiveCombinedPrompt, "Combined prompt copied") },
            onShare = { sharePlainText(context, state.effectiveCombinedPrompt) },
            onDismiss = viewModel::closeCombinedModal
        )
    }

    if (state.showExportModal) {
        BulkExportDialog(
            activeCards = state.activeCards,
            categories = state.categories,
            preselectedCardIds = state.selectedCardIds,
            onSaveFile = onRequestSaveExportFile,
            onCopyJson = { scope ->
                val json = viewModel.buildExportJson(scope)
                copyText(json, "JSON backup copied to clipboard")
                viewModel.markBackupCompleted()
            },
            onDismiss = viewModel::closeExportModal
        )
    }

    if (state.showImportModal) {
        BulkImportDialog(
            initialJson = state.importInitialJson,
            initialFileName = state.importFileName,
            onPickFile = onRequestPickImportFile,
            onImport = viewModel::runBulkImport,
            onDismiss = viewModel::closeImportModal
        )
    }

    state.confirmDeleteIds?.let { ids ->
        ConfirmDialog(
            title = if (ids.size == 1) "Move card to Deleted?" else "Move ${ids.size} cards to Deleted?",
            message = "Deleted cards stay recoverable for 30 days before permanent removal.",
            confirmText = "Move to Deleted",
            onConfirm = viewModel::confirmSoftDeleteCards,
            onDismiss = viewModel::dismissDeleteConfirm
        )
    }

    state.confirmDeleteForeverId?.let {
        ConfirmDialog(
            title = "Delete permanently?",
            message = "This card will be removed forever and cannot be undone.",
            confirmText = "Delete forever",
            onConfirm = viewModel::confirmDeleteForever,
            onDismiss = viewModel::dismissDeleteForever
        )
    }

    if (state.confirmEmptyTrash) {
        ConfirmDialog(
            title = "Empty Deleted folder?",
            message = "All ${state.deletedCards.size} card(s) in Deleted will be permanently removed.",
            confirmText = "Empty all",
            onConfirm = viewModel::confirmEmptyTrash,
            onDismiss = viewModel::dismissEmptyTrash
        )
    }

    state.confirmDeleteCollection?.let { col ->
        DeleteCollectionDialog(
            collection = col,
            onKeepCards = { viewModel.confirmDeleteCollection(moveCardsToTrash = false) },
            onMoveCardsToTrash = { viewModel.confirmDeleteCollection(moveCardsToTrash = true) },
            onDismiss = viewModel::dismissDeleteCollection
        )
    }
}

@Composable
private fun CardsWorkspace(
    state: MainUiState,
    gridColumns: Int,
    onSearchChange: (String) -> Unit,
    onTypeFilterChange: (TypeFilter) -> Unit,
    onClearFilters: () -> Unit,
    onSelectAllVisible: () -> Unit,
    onToggleSelectCard: (String) -> Unit,
    onCopyCard: (com.promptcard.app.data.PromptCard) -> Unit,
    onEditCard: (com.promptcard.app.data.PromptCard) -> Unit,
    onSaveToCollection: (String) -> Unit,
    onDuplicateCard: (String) -> Unit,
    onMoveCard: (String) -> Unit,
    onDeleteCard: (String) -> Unit,
    onRemoveFromCollection: (String) -> Unit,
    onOpenUpdates: () -> Unit,
    onOpenExport: () -> Unit,
    onDismissBackupBanner: () -> Unit
) {
    val extras = PromptTheme.extras
    val inCollectionMode = state.activeCollectionId != null

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 14.dp)
    ) {
        Spacer(Modifier.height(10.dp))

        // Optional non-forced new release banner
        if (state.pendingReleasesCount > 0 && state.searchQuery.isBlank() && !inCollectionMode) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 8.dp)
                    .clickable { onOpenUpdates() },
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.65f),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.25f))
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        Icons.Outlined.NewReleases,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = "${state.pendingReleasesCount} new optional prompt pack(s) available",
                        style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                        modifier = Modifier.weight(1f)
                    )
                    Text(
                        text = "View",
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        // 7-day backup reminder banner
        if (state.showBackupReminderBanner && !inCollectionMode) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 8.dp),
                shape = RoundedCornerShape(12.dp),
                color = extras.warningBg
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        Icons.Outlined.Download,
                        contentDescription = null,
                        tint = extras.warningFg,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = "It's been 7+ days since your last backup.",
                        style = MaterialTheme.typography.bodySmall,
                        color = extras.warningFg,
                        modifier = Modifier.weight(1f)
                    )
                    TextButton(onClick = onOpenExport) {
                        Text("Backup", color = extras.warningFg)
                    }
                    IconButton(onClick = onDismissBackupBanner, modifier = Modifier.size(28.dp)) {
                        Icon(
                            Icons.Outlined.Close,
                            contentDescription = "Dismiss",
                            tint = extras.warningFg,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }
            }
        }

        // Search bar (strictly searches label, prompt, effect via CardSearch)
        OutlinedTextField(
            value = state.searchQuery,
            onValueChange = onSearchChange,
            placeholder = { Text("Search title, prompt, or effect...") },
            leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
            trailingIcon = {
                if (state.searchQuery.isNotEmpty()) {
                    IconButton(onClick = { onSearchChange("") }) {
                        Icon(Icons.Outlined.Close, contentDescription = "Clear search")
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(12.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedContainerColor = extras.surfaceLowest,
                unfocusedContainerColor = extras.surfaceLowest
            ),
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(Modifier.height(8.dp))

        // Type filter row (Frontend/Backend filter removed from main screen; use hamburger menu)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            FilterChip(
                selected = state.typeFilter == TypeFilter.DEFAULT,
                onClick = {
                    onTypeFilterChange(if (state.typeFilter == TypeFilter.DEFAULT) TypeFilter.ALL else TypeFilter.DEFAULT)
                },
                label = { Text("Default") }
            )
            FilterChip(
                selected = state.typeFilter == TypeFilter.ON_DEMAND,
                onClick = {
                    onTypeFilterChange(if (state.typeFilter == TypeFilter.ON_DEMAND) TypeFilter.ALL else TypeFilter.ON_DEMAND)
                },
                label = { Text("As needed") }
            )
            FilterChip(
                selected = state.typeFilter == TypeFilter.OPTIONAL,
                onClick = {
                    onTypeFilterChange(if (state.typeFilter == TypeFilter.OPTIONAL) TypeFilter.ALL else TypeFilter.OPTIONAL)
                },
                label = { Text("Optional") }
            )
        }

        // Count + Select all row
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "${state.filteredCards.size} card(s)",
                style = MaterialTheme.typography.labelMedium,
                color = extras.mutedText,
                modifier = Modifier.weight(1f)
            )
            if (state.filteredCards.isNotEmpty()) {
                val allVisibleSelected = state.filteredCards.all { state.selectedCardIds.contains(it.id) }
                TextButton(onClick = onSelectAllVisible) {
                    Icon(Icons.Outlined.SelectAll, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(if (allVisibleSelected) "Unselect all" else "Select all")
                }
            }
        }

        if (state.filteredCards.isEmpty()) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(
                    modifier = Modifier.padding(28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = if (inCollectionMode) "No cards in this collection" else "No matching cards",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold)
                    )
                    Text(
                        text = if (state.searchQuery.isNotBlank() || state.typeFilter != TypeFilter.ALL) {
                            "Try clearing your search or filters."
                        } else {
                            "Tap + to add your first prompt card, or import a JSON pack from New releases."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = extras.mutedText
                    )
                    if (state.searchQuery.isNotBlank() || state.typeFilter != TypeFilter.ALL || state.activeCategoryFilter != null) {
                        OutlinedButton(onClick = onClearFilters) {
                            Text("Clear filters")
                        }
                    }
                }
            }
        } else if (state.viewMode == ViewMode.LIST || gridColumns == 1) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(bottom = if (state.selectedCardIds.isNotEmpty()) 140.dp else 90.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(state.filteredCards, key = { it.id }) { card ->
                    CardItemView(
                        card = card,
                        isSelected = state.selectedCardIds.contains(card.id),
                        viewMode = state.viewMode,
                        inCollectionMode = inCollectionMode,
                        onToggleSelect = { onToggleSelectCard(card.id) },
                        onCopy = { onCopyCard(card) },
                        onEdit = { onEditCard(card) },
                        onSaveToCollection = { onSaveToCollection(card.id) },
                        onDuplicate = { onDuplicateCard(card.id) },
                        onMove = { onMoveCard(card.id) },
                        onDelete = { onDeleteCard(card.id) },
                        onRemoveFromCollection = { onRemoveFromCollection(card.id) }
                    )
                }
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(gridColumns),
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(bottom = if (state.selectedCardIds.isNotEmpty()) 140.dp else 90.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(state.filteredCards, key = { it.id }) { card ->
                    CardItemView(
                        card = card,
                        isSelected = state.selectedCardIds.contains(card.id),
                        viewMode = state.viewMode,
                        inCollectionMode = inCollectionMode,
                        onToggleSelect = { onToggleSelectCard(card.id) },
                        onCopy = { onCopyCard(card) },
                        onEdit = { onEditCard(card) },
                        onSaveToCollection = { onSaveToCollection(card.id) },
                        onDuplicate = { onDuplicateCard(card.id) },
                        onMove = { onMoveCard(card.id) },
                        onDelete = { onDeleteCard(card.id) },
                        onRemoveFromCollection = { onRemoveFromCollection(card.id) }
                    )
                }
            }
        }
    }
}

@Composable
private fun SelectionActionBar(
    count: Int,
    inCollectionMode: Boolean,
    onOpenCombined: () -> Unit,
    onCopyCombined: () -> Unit,
    onSaveToCollection: () -> Unit,
    onBulkChangeType: (CardType) -> Unit,
    onMoveSelected: () -> Unit,
    onDeleteSelected: () -> Unit,
    onClear: () -> Unit
) {
    var typeMenuExpanded by remember { mutableStateOf(false) }

    Surface(
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.onSurface,
        contentColor = MaterialTheme.colorScheme.surface,
        shadowElevation = 6.dp
    ) {
        Row(
            modifier = Modifier
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = "$count selected",
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                modifier = Modifier.padding(horizontal = 8.dp)
            )
            IconButton(onClick = onOpenCombined) {
                Icon(Icons.Outlined.AutoAwesome, contentDescription = "View combined prompt")
            }
            IconButton(onClick = onCopyCombined) {
                Icon(Icons.Outlined.ContentCopy, contentDescription = "Copy combined prompt")
            }
            if (!inCollectionMode) {
                IconButton(onClick = onSaveToCollection) {
                    Icon(Icons.Outlined.BookmarkAdd, contentDescription = "Add to collection")
                }
                Box {
                    IconButton(onClick = { typeMenuExpanded = true }) {
                        Icon(Icons.Outlined.Tune, contentDescription = "Change type")
                    }
                    DropdownMenu(
                        expanded = typeMenuExpanded,
                        onDismissRequest = { typeMenuExpanded = false }
                    ) {
                        CardType.entries.forEach { t ->
                            DropdownMenuItem(
                                text = { Text("Set as ${t.label}") },
                                onClick = {
                                    typeMenuExpanded = false
                                    onBulkChangeType(t)
                                }
                            )
                        }
                    }
                }
                IconButton(onClick = onMoveSelected) {
                    Icon(Icons.Outlined.DriveFileMove, contentDescription = "Move selected")
                }
                IconButton(onClick = onDeleteSelected) {
                    Icon(
                        Icons.Outlined.DeleteOutline,
                        contentDescription = "Delete selected",
                        tint = MaterialTheme.colorScheme.errorContainer
                    )
                }
            }
            IconButton(onClick = onClear) {
                Icon(Icons.Outlined.Close, contentDescription = "Clear selection")
            }
        }
    }
}

private fun copyToClipboard(context: Context, text: String) {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    cm.setPrimaryClip(ClipData.newPlainText("Prompt Card", text))
}

private fun sharePlainText(context: Context, text: String) {
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, text)
    }
    context.startActivity(Intent.createChooser(intent, "Share prompt"))
}
