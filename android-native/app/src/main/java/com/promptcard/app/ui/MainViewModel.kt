package com.promptcard.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.promptcard.app.PromptCardApp
import com.promptcard.app.data.ActiveCategoryFilter
import com.promptcard.app.data.AppPage
import com.promptcard.app.data.CardType
import com.promptcard.app.data.CategoryRecord
import com.promptcard.app.data.CollectionRecord
import com.promptcard.app.data.ImportMode
import com.promptcard.app.data.InstalledReleaseRecord
import com.promptcard.app.data.MergeResult
import com.promptcard.app.data.PromptCard
import com.promptcard.app.data.PromptPackRelease
import com.promptcard.app.data.Side
import com.promptcard.app.data.SideFilter
import com.promptcard.app.data.TypeFilter
import com.promptcard.app.data.ViewMode
import com.promptcard.app.logic.BackupJson
import com.promptcard.app.logic.CardSearch
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.Duration
import java.time.Instant

sealed class UiEvent {
    data class Message(
        val text: String,
        val actionLabel: String? = null,
        val undoCardIds: List<String>? = null
    ) : UiEvent()
}

data class NavDestination(
    val page: AppPage = AppPage.CARDS,
    val sideFilter: SideFilter = SideFilter.ALL,
    val categoryFilter: ActiveCategoryFilter? = null,
    val collectionId: String? = null
)

sealed class ExportScope {
    data object AllActive : ExportScope()
    data class SelectedCards(val cardIds: Set<String>) : ExportScope()
    data class ByCategory(val side: Side, val category: String) : ExportScope()
    data class BySubCategory(val side: Side, val category: String, val subCategory: String) : ExportScope()
}

data class MainUiState(
    val isReady: Boolean = false,
    val isDarkTheme: Boolean = false,
    val viewMode: ViewMode = ViewMode.GRID,
    val activePage: AppPage = AppPage.CARDS,
    val searchQuery: String = "",
    val ftsMatchedIds: Set<String> = emptySet(),
    val sideFilter: SideFilter = SideFilter.ALL,
    val typeFilter: TypeFilter = TypeFilter.ALL,
    val activeCategoryFilter: ActiveCategoryFilter? = null,
    val activeCollectionId: String? = null,
    val navStack: List<NavDestination> = emptyList(),
    val allCards: List<PromptCard> = emptyList(),
    val activeCards: List<PromptCard> = emptyList(),
    val deletedCards: List<PromptCard> = emptyList(),
    val filteredCards: List<PromptCard> = emptyList(),
    val categories: List<CategoryRecord> = emptyList(),
    val collections: List<CollectionRecord> = emptyList(),
    val selectedCardIds: Set<String> = emptySet(),
    val editedCombinedPrompt: String? = null,
    val lastBackupAt: String? = null,
    val showBackupReminderBanner: Boolean = false,
    val releases: List<PromptPackRelease> = emptyList(),
    val installedReleases: List<InstalledReleaseRecord> = emptyList(),
    val dismissedReleaseIds: Set<String> = emptySet(),
    val showDismissedReleases: Boolean = false,
    val pendingReleasesCount: Int = 0,
    val isCheckingReleases: Boolean = false,
    val installingReleaseId: String? = null,
    val releasesMessage: String? = null,
    val isReleasesOfflineError: Boolean = false,
    val lastCheckedReleasesAt: String? = null,
    // Modals
    val showCardForm: Boolean = false,
    val editingCard: PromptCard? = null,
    val showManageCategories: Boolean = false,
    val showCollectionForm: Boolean = false,
    val editingCollection: CollectionRecord? = null,
    val saveToCollectionCardIds: List<String>? = null,
    val moveTargetIds: List<String>? = null,
    val showCombinedModal: Boolean = false,
    val showExportModal: Boolean = false,
    val showImportModal: Boolean = false,
    val importInitialJson: String = "",
    val importFileName: String? = null,
    val confirmDeleteIds: List<String>? = null,
    val confirmDeleteForeverId: String? = null,
    val confirmEmptyTrash: Boolean = false,
    val confirmDeleteCollection: CollectionRecord? = null
) {
    val activeCollection: CollectionRecord?
        get() = activeCollectionId?.let { id -> collections.firstOrNull { it.id == id } }

    val selectedCardsInOrder: List<PromptCard>
        get() = activeCards.filter { selectedCardIds.contains(it.id) }

    val defaultCombinedPrompt: String
        get() = selectedCardsInOrder.joinToString("\n\n") { card ->
            card.prompt.trim()
        }

    val effectiveCombinedPrompt: String
        get() = editedCombinedPrompt ?: defaultCombinedPrompt
}

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as PromptCardApp
    private val repo = app.repository
    private val prefs = app.prefs

    private val _uiState = MutableStateFlow(
        MainUiState(
            isDarkTheme = prefs.isDarkTheme,
            viewMode = prefs.viewMode,
            lastBackupAt = prefs.lastBackupAt,
            dismissedReleaseIds = prefs.dismissedReleaseIds,
            lastCheckedReleasesAt = prefs.lastCheckedReleasesAt
        )
    )
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    private val _events = MutableSharedFlow<UiEvent>(extraBufferCapacity = 8)
    val events: SharedFlow<UiEvent> = _events.asSharedFlow()

    private var backupReminderDismissedThisSession = false
    private var ftsSearchJob: Job? = null

    init {
        viewModelScope.launch {
            repo.initializeIfNeeded()
            _uiState.update { it.copy(isReady = true) }
            // Load bundled + cached releases immediately; check remote silently in background
            loadReleases(checkRemote = false, silent = true)
            loadReleases(checkRemote = true, silent = true)
        }

        viewModelScope.launch {
            combine(
                repo.cardsFlow,
                repo.categoriesFlow,
                repo.collectionsFlow,
                repo.installedReleasesFlow
            ) { cards, cats, cols, installed ->
                DataSnapshot(cards, cats, cols, installed)
            }.collect { snap ->
                _uiState.update { current ->
                    val active = snap.cards.filter { it.deletedAt == null }
                    val deleted = snap.cards
                        .filter { it.deletedAt != null }
                        .sortedByDescending { it.deletedAt }
                    val activeIdSet = active.map { it.id }.toSet()
                    val cleanedSelection = current.selectedCardIds.intersect(activeIdSet)
                    val stillValidCol = current.activeCollectionId?.takeIf { cid ->
                        snap.cols.any { it.id == cid }
                    }
                    val updated = current.copy(
                        allCards = snap.cards,
                        activeCards = active,
                        deletedCards = deleted,
                        categories = snap.cats,
                        collections = snap.cols,
                        installedReleases = snap.installed,
                        selectedCardIds = cleanedSelection,
                        editedCombinedPrompt = if (cleanedSelection != current.selectedCardIds) null else current.editedCombinedPrompt,
                        activeCollectionId = stillValidCol,
                        showBackupReminderBanner = computeBackupReminder(active.size, current.lastBackupAt)
                    )
                    updated.copy(
                        filteredCards = computeFiltered(updated),
                        pendingReleasesCount = computePendingCount(
                            updated.releases,
                            snap.installed,
                            updated.dismissedReleaseIds
                        )
                    )
                }
            }
        }
    }

    private data class DataSnapshot(
        val cards: List<PromptCard>,
        val cats: List<CategoryRecord>,
        val cols: List<CollectionRecord>,
        val installed: List<InstalledReleaseRecord>
    )

    private fun computeBackupReminder(activeCount: Int, lastBackupAt: String?): Boolean {
        if (backupReminderDismissedThisSession || activeCount < 15) return false
        if (lastBackupAt.isNullOrBlank()) return false
        return try {
            val days = Duration.between(Instant.parse(lastBackupAt), Instant.now()).toDays()
            days >= 7
        } catch (_: Exception) {
            false
        }
    }

    private fun computePendingCount(
        releases: List<PromptPackRelease>,
        installed: List<InstalledReleaseRecord>,
        dismissed: Set<String>
    ): Int {
        val installedIds = installed.map { it.id }.toSet()
        return releases.count { r ->
            !r.bundled && !installedIds.contains(r.id) && !dismissed.contains(r.id)
        }
    }

    private fun computeFiltered(state: MainUiState): List<PromptCard> {
        val pool = if (state.activeCollectionId != null) {
            val col = state.collections.firstOrNull { it.id == state.activeCollectionId }
            val allowedIds = col?.cardIds?.toSet().orEmpty()
            state.activeCards.filter { allowedIds.contains(it.id) }
        } else {
            state.activeCards
        }
        return CardSearch.filterCards(
            cards = pool,
            search = state.searchQuery,
            sideFilter = if (state.activeCollectionId != null || state.activeCategoryFilter != null) {
                SideFilter.ALL
            } else {
                state.sideFilter
            },
            typeFilter = state.typeFilter,
            categoryFilter = if (state.activeCollectionId != null) null else state.activeCategoryFilter,
            ftsMatchedIds = state.ftsMatchedIds
        )
    }

    private fun updateAndRefilter(transform: (MainUiState) -> MainUiState) {
        _uiState.update { current ->
            val next = transform(current)
            next.copy(
                filteredCards = computeFiltered(next),
                pendingReleasesCount = computePendingCount(
                    next.releases,
                    next.installedReleases,
                    next.dismissedReleaseIds
                )
            )
        }
    }

    private fun toast(message: String, actionLabel: String? = null, undoCardIds: List<String>? = null) {
        _events.tryEmit(UiEvent.Message(message, actionLabel, undoCardIds))
    }

    fun toggleTheme() {
        val next = !_uiState.value.isDarkTheme
        prefs.isDarkTheme = next
        _uiState.update { it.copy(isDarkTheme = next) }
    }

    fun setViewMode(mode: ViewMode) {
        prefs.viewMode = mode
        _uiState.update { it.copy(viewMode = mode) }
    }

    private fun currentDestination(state: MainUiState): NavDestination =
        NavDestination(
            page = state.activePage,
            sideFilter = state.sideFilter,
            categoryFilter = state.activeCategoryFilter,
            collectionId = state.activeCollectionId
        )

    private fun navigateWithHistory(nextDest: NavDestination, clearStack: Boolean = false) {
        updateAndRefilter { state ->
            val current = currentDestination(state)
            val newStack = when {
                clearStack -> emptyList()
                current == nextDest -> state.navStack
                else -> (state.navStack + current).takeLast(12)
            }
            state.copy(
                activePage = nextDest.page,
                sideFilter = nextDest.sideFilter,
                activeCategoryFilter = nextDest.categoryFilter,
                activeCollectionId = nextDest.collectionId,
                navStack = newStack,
                selectedCardIds = emptySet(),
                editedCombinedPrompt = null
            )
        }
    }

    fun isAtRoot(): Boolean {
        val s = _uiState.value
        return s.activePage == AppPage.CARDS &&
            s.activeCategoryFilter == null &&
            s.activeCollectionId == null &&
            s.sideFilter == SideFilter.ALL
    }

    fun popNavigationBack(): Boolean {
        val s = _uiState.value
        if (s.navStack.isNotEmpty()) {
            val prev = s.navStack.last()
            val rest = s.navStack.dropLast(1)
            updateAndRefilter {
                it.copy(
                    activePage = prev.page,
                    sideFilter = prev.sideFilter,
                    activeCategoryFilter = prev.categoryFilter,
                    activeCollectionId = prev.collectionId,
                    navStack = rest,
                    selectedCardIds = emptySet(),
                    editedCombinedPrompt = null
                )
            }
            return true
        }
        if (!isAtRoot()) {
            navigateToAllCards()
            return true
        }
        return false
    }

    fun navigateToAllCards() {
        navigateWithHistory(NavDestination(page = AppPage.CARDS), clearStack = true)
    }

    fun navigateToSide(side: Side) {
        navigateWithHistory(
            NavDestination(
                page = AppPage.CARDS,
                sideFilter = if (side == Side.FRONTEND) SideFilter.FRONTEND else SideFilter.BACKEND
            )
        )
    }

    fun navigateToCategory(side: Side, category: String, subCategory: String? = null) {
        navigateWithHistory(
            NavDestination(
                page = AppPage.CARDS,
                categoryFilter = ActiveCategoryFilter(side, category, subCategory)
            )
        )
    }

    fun navigateToCollection(collectionId: String) {
        navigateWithHistory(
            NavDestination(
                page = AppPage.CARDS,
                collectionId = collectionId
            )
        )
    }

    fun navigateToPage(page: AppPage) {
        navigateWithHistory(
            NavDestination(
                page = page,
                collectionId = null
            )
        )
    }

    fun setSearchQuery(query: String) {
        updateAndRefilter {
            it.copy(
                searchQuery = query,
                ftsMatchedIds = if (query.isBlank()) emptySet() else it.ftsMatchedIds
            )
        }
        ftsSearchJob?.cancel()
        if (query.isBlank()) return
        ftsSearchJob = viewModelScope.launch {
            val matchedIds = withContext(Dispatchers.IO) {
                repo.searchCardIdsFts(query)
            }
            updateAndRefilter { it.copy(ftsMatchedIds = matchedIds) }
        }
    }

    fun setSideFilter(filter: SideFilter) {
        updateAndRefilter {
            it.copy(sideFilter = filter, activeCategoryFilter = null)
        }
    }

    fun setTypeFilter(filter: TypeFilter) {
        updateAndRefilter { it.copy(typeFilter = filter) }
    }

    fun clearAllFilters() {
        updateAndRefilter {
            it.copy(
                searchQuery = "",
                sideFilter = SideFilter.ALL,
                typeFilter = TypeFilter.ALL,
                activeCategoryFilter = null
            )
        }
    }

    fun toggleSelectCard(cardId: String) {
        _uiState.update { state ->
            val next = if (state.selectedCardIds.contains(cardId)) {
                state.selectedCardIds - cardId
            } else {
                state.selectedCardIds + cardId
            }
            state.copy(selectedCardIds = next, editedCombinedPrompt = null)
        }
    }

    fun selectAllVisible() {
        _uiState.update { state ->
            val visibleIds = state.filteredCards.map { it.id }.toSet()
            val allSelected = visibleIds.isNotEmpty() && visibleIds.all { state.selectedCardIds.contains(it) }
            val next = if (allSelected) {
                state.selectedCardIds - visibleIds
            } else {
                state.selectedCardIds + visibleIds
            }
            state.copy(selectedCardIds = next, editedCombinedPrompt = null)
        }
    }

    fun clearSelection() {
        _uiState.update { it.copy(selectedCardIds = emptySet(), editedCombinedPrompt = null) }
    }

    fun updateCombinedPrompt(text: String) {
        _uiState.update { it.copy(editedCombinedPrompt = text) }
    }

    fun resetCombinedPrompt() {
        _uiState.update { it.copy(editedCombinedPrompt = null) }
    }

    fun openNewCardForm() {
        _uiState.update { it.copy(showCardForm = true, editingCard = null) }
    }

    fun openEditCardForm(card: PromptCard) {
        _uiState.update { it.copy(showCardForm = true, editingCard = card) }
    }

    fun closeCardForm() {
        _uiState.update { it.copy(showCardForm = false, editingCard = null) }
    }

    fun saveCard(
        id: String?,
        label: String,
        prompt: String,
        effect: String,
        side: Side,
        type: CardType,
        category: String,
        subCategory: String
    ) {
        if (label.isBlank() || prompt.isBlank() || category.isBlank() || subCategory.isBlank()) {
            toast("Title, prompt, category, and sub-category are required.")
            return
        }
        viewModelScope.launch {
            try {
                repo.saveCard(id, label, prompt, effect, side, type, category, subCategory)
                _uiState.update { it.copy(showCardForm = false, editingCard = null) }
                toast(if (id == null) "Card created" else "Card updated")
            } catch (e: Exception) {
                toast("Could not save card: ${e.message ?: "error"}")
            }
        }
    }

    fun duplicateCard(cardId: String) {
        viewModelScope.launch {
            try {
                repo.duplicateCard(cardId)
                toast("Card duplicated")
            } catch (e: Exception) {
                toast("Duplicate failed: ${e.message ?: "error"}")
            }
        }
    }

    fun requestDeleteCards(cardIds: List<String>) {
        if (cardIds.isEmpty()) return
        _uiState.update { it.copy(confirmDeleteIds = cardIds) }
    }

    fun dismissDeleteConfirm() {
        _uiState.update { it.copy(confirmDeleteIds = null) }
    }

    fun confirmSoftDeleteCards() {
        val ids = _uiState.value.confirmDeleteIds ?: return
        _uiState.update { it.copy(confirmDeleteIds = null) }
        viewModelScope.launch {
            try {
                repo.softDeleteCards(ids)
                _uiState.update { it.copy(selectedCardIds = it.selectedCardIds - ids.toSet()) }
                val label = if (ids.size == 1) "Moved card to Deleted" else "Moved ${ids.size} cards to Deleted"
                toast(label, actionLabel = "Undo", undoCardIds = ids)
            } catch (e: Exception) {
                toast("Delete failed: ${e.message ?: "error"}")
            }
        }
    }

    fun restoreCards(cardIds: List<String>) {
        if (cardIds.isEmpty()) return
        viewModelScope.launch {
            try {
                repo.restoreCards(cardIds)
                toast(if (cardIds.size == 1) "Card restored" else "Restored ${cardIds.size} cards")
            } catch (e: Exception) {
                toast("Restore failed: ${e.message ?: "error"}")
            }
        }
    }

    fun requestDeleteForever(cardId: String) {
        _uiState.update { it.copy(confirmDeleteForeverId = cardId) }
    }

    fun dismissDeleteForever() {
        _uiState.update { it.copy(confirmDeleteForeverId = null) }
    }

    fun confirmDeleteForever() {
        val id = _uiState.value.confirmDeleteForeverId ?: return
        _uiState.update { it.copy(confirmDeleteForeverId = null) }
        viewModelScope.launch {
            repo.deleteForever(id)
            toast("Card deleted permanently")
        }
    }

    fun requestEmptyTrash() {
        _uiState.update { it.copy(confirmEmptyTrash = true) }
    }

    fun dismissEmptyTrash() {
        _uiState.update { it.copy(confirmEmptyTrash = false) }
    }

    fun confirmEmptyTrash() {
        _uiState.update { it.copy(confirmEmptyTrash = false) }
        viewModelScope.launch {
            repo.emptyTrash()
            toast("Deleted folder emptied")
        }
    }

    fun bulkChangeSelectedType(type: CardType) {
        val ids = _uiState.value.selectedCardIds.toList()
        if (ids.isEmpty()) return
        viewModelScope.launch {
            repo.bulkChangeType(ids, type)
            toast("Updated ${ids.size} card(s) to ${type.label}")
        }
    }

    fun openMoveModal(cardIds: List<String>) {
        if (cardIds.isEmpty()) return
        _uiState.update { it.copy(moveTargetIds = cardIds) }
    }

    fun closeMoveModal() {
        _uiState.update { it.copy(moveTargetIds = null) }
    }

    fun moveCards(side: Side, category: String, subCategory: String) {
        if (category.isBlank() || subCategory.isBlank()) {
            toast("Both category and sub-category are required.")
            return
        }
        val ids = _uiState.value.moveTargetIds ?: return
        _uiState.update { it.copy(moveTargetIds = null) }
        viewModelScope.launch {
            repo.moveCards(ids, side, category, subCategory)
            toast("Moved ${ids.size} card(s)")
        }
    }

    fun openManageCategories() {
        _uiState.update { it.copy(showManageCategories = true) }
    }

    fun closeManageCategories() {
        _uiState.update { it.copy(showManageCategories = false) }
    }

    fun addCategory(side: Side, name: String, subCategory: String) {
        viewModelScope.launch {
            repo.addCategory(side, name, subCategory)
            toast("Category saved")
        }
    }

    fun renameCategory(side: Side, oldName: String, newName: String) {
        viewModelScope.launch {
            repo.renameCategory(side, oldName, newName)
            toast("Category renamed")
        }
    }

    fun deleteCategory(side: Side, name: String) {
        viewModelScope.launch {
            repo.deleteCategory(side, name)
            toast("Category removed (cards moved to Deleted)")
        }
    }

    fun addSubCategory(side: Side, categoryName: String, subName: String) {
        viewModelScope.launch {
            repo.addSubCategory(side, categoryName, subName)
            toast("Sub-category added")
        }
    }

    fun renameSubCategory(side: Side, categoryName: String, oldSub: String, newSub: String) {
        viewModelScope.launch {
            repo.renameSubCategory(side, categoryName, oldSub, newSub)
            toast("Sub-category renamed")
        }
    }

    fun deleteSubCategory(side: Side, categoryName: String, subName: String) {
        viewModelScope.launch {
            repo.deleteSubCategory(side, categoryName, subName)
            toast("Sub-category removed (cards moved to Deleted)")
        }
    }

    fun openCollectionForm(collection: CollectionRecord? = null) {
        _uiState.update { it.copy(showCollectionForm = true, editingCollection = collection) }
    }

    fun closeCollectionForm() {
        _uiState.update { it.copy(showCollectionForm = false, editingCollection = null) }
    }

    fun saveCollection(id: String?, title: String, description: String) {
        if (title.isBlank()) {
            toast("Collection title is required.")
            return
        }
        viewModelScope.launch {
            repo.saveCollection(id, title, description)
            _uiState.update { it.copy(showCollectionForm = false, editingCollection = null) }
            toast(if (id == null) "Collection created" else "Collection updated")
        }
    }

    fun requestDeleteCollection(collection: CollectionRecord) {
        _uiState.update { it.copy(confirmDeleteCollection = collection) }
    }

    fun dismissDeleteCollection() {
        _uiState.update { it.copy(confirmDeleteCollection = null) }
    }

    fun confirmDeleteCollection(moveCardsToTrash: Boolean) {
        val col = _uiState.value.confirmDeleteCollection ?: return
        _uiState.update { it.copy(confirmDeleteCollection = null) }
        viewModelScope.launch {
            repo.deleteCollection(col.id, moveCardsToTrash)
            toast(
                if (moveCardsToTrash) "Collection deleted and cards moved to Deleted"
                else "Collection deleted (cards kept in library)"
            )
        }
    }

    fun openSaveToCollection(cardIds: List<String>) {
        if (cardIds.isEmpty()) return
        _uiState.update { it.copy(saveToCollectionCardIds = cardIds) }
    }

    fun closeSaveToCollection() {
        _uiState.update { it.copy(saveToCollectionCardIds = null) }
    }

    fun applySaveToCollections(cardIds: List<String>, selectedCollectionIds: List<String>, isSingleReplace: Boolean) {
        _uiState.update { it.copy(saveToCollectionCardIds = null) }
        viewModelScope.launch {
            if (isSingleReplace && cardIds.size == 1) {
                repo.setCardCollections(cardIds.first(), selectedCollectionIds)
                toast("Updated collections")
            } else {
                repo.addCardsToCollections(cardIds, selectedCollectionIds)
                toast("Added ${cardIds.size} card(s) to ${selectedCollectionIds.size} collection(s)")
            }
        }
    }

    fun removeCardFromActiveCollection(cardId: String) {
        val colId = _uiState.value.activeCollectionId ?: return
        viewModelScope.launch {
            repo.removeCardFromCollection(cardId, colId)
            toast("Removed from collection")
        }
    }

    fun openCombinedModal() {
        if (_uiState.value.selectedCardIds.isEmpty()) return
        _uiState.update { it.copy(showCombinedModal = true) }
    }

    fun closeCombinedModal() {
        _uiState.update { it.copy(showCombinedModal = false) }
    }

    fun openExportModal() {
        _uiState.update { it.copy(showExportModal = true) }
    }

    fun closeExportModal() {
        _uiState.update { it.copy(showExportModal = false) }
    }

    fun cardsForExportScope(scope: ExportScope): List<PromptCard> {
        val s = _uiState.value
        return when (scope) {
            is ExportScope.AllActive -> s.activeCards
            is ExportScope.SelectedCards -> s.activeCards.filter { scope.cardIds.contains(it.id) }
            is ExportScope.ByCategory -> s.activeCards.filter {
                it.side == scope.side && it.category.equals(scope.category, ignoreCase = true)
            }
            is ExportScope.BySubCategory -> s.activeCards.filter {
                it.side == scope.side &&
                    it.category.equals(scope.category, ignoreCase = true) &&
                    it.subCategory.equals(scope.subCategory, ignoreCase = true)
            }
        }
    }

    fun buildExportJson(scope: ExportScope): String {
        val s = _uiState.value
        val cardsToExport = cardsForExportScope(scope)
        val exportedIds = cardsToExport.map { it.id }.toSet()
        val categoriesToExport = if (scope is ExportScope.AllActive) {
            s.categories
        } else {
            s.categories.mapNotNull { cat ->
                val matchingCards = cardsToExport.filter {
                    it.side == cat.side && it.category.equals(cat.name, ignoreCase = true)
                }
                if (matchingCards.isEmpty()) null
                else {
                    val usedSubs = matchingCards.map { it.subCategory.lowercase() }.toSet()
                    cat.copy(subCategories = cat.subCategories.filter { usedSubs.contains(it.lowercase()) })
                }
            }
        }
        val collectionsToExport = if (scope is ExportScope.AllActive) {
            s.collections
        } else {
            s.collections.mapNotNull { col ->
                val filteredIds = col.cardIds.filter { exportedIds.contains(it) }
                if (filteredIds.isEmpty()) null else col.copy(cardIds = filteredIds)
            }
        }
        return BackupJson.exportToJson(categoriesToExport, cardsToExport, collectionsToExport)
    }

    fun markBackupCompleted() {
        val now = Instant.now().toString()
        prefs.lastBackupAt = now
        backupReminderDismissedThisSession = true
        _uiState.update {
            it.copy(lastBackupAt = now, showBackupReminderBanner = false, showExportModal = false)
        }
        toast("Backup saved successfully")
    }

    fun dismissBackupReminderBanner() {
        backupReminderDismissedThisSession = true
        _uiState.update { it.copy(showBackupReminderBanner = false) }
    }

    fun openImportModal(initialJson: String = "", fileName: String? = null) {
        _uiState.update {
            it.copy(
                showImportModal = true,
                importInitialJson = initialJson,
                importFileName = fileName
            )
        }
    }

    fun closeImportModal() {
        _uiState.update {
            it.copy(showImportModal = false, importInitialJson = "", importFileName = null)
        }
    }

    fun runBulkImport(rawJson: String, mode: ImportMode, sourceLabel: String = "file") {
        viewModelScope.launch {
            val result: MergeResult = withContext(Dispatchers.IO) {
                repo.mergeJsonPack(rawJson, mode)
            }
            if (result.error != null) {
                toast(result.error)
                return@launch
            }
            if (result.packId != null && mode != ImportMode.REPLACE) {
                repo.recordInstalledRelease(
                    InstalledReleaseRecord(
                        id = result.packId,
                        version = result.packVersion ?: "1.0.0",
                        title = result.packTitle ?: sourceLabel,
                        importedAt = Instant.now().toString(),
                        addedCount = result.added,
                        skippedCount = result.skipped,
                        source = sourceLabel
                    )
                )
            }
            _uiState.update {
                it.copy(showImportModal = false, importInitialJson = "", importFileName = null)
            }
            toast(
                "Added ${result.added} card(s)" +
                    (if (result.updated > 0) ", updated ${result.updated}" else "") +
                    (if (result.skipped > 0) ", skipped ${result.skipped}" else "")
            )
        }
    }

    fun loadReleases(checkRemote: Boolean, silent: Boolean = false) {
        if (!silent) {
            _uiState.update { it.copy(isCheckingReleases = true, releasesMessage = null) }
        }
        viewModelScope.launch {
            try {
                val (list, offline, msg) = repo.releaseClient.loadReleases(checkRemote)
                updateAndRefilter {
                    it.copy(
                        releases = list,
                        isCheckingReleases = false,
                        isReleasesOfflineError = offline,
                        releasesMessage = if (silent && offline) null else msg,
                        lastCheckedReleasesAt = prefs.lastCheckedReleasesAt
                    )
                }
                if (!silent && !offline) {
                    toast("Release list updated")
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        isCheckingReleases = false,
                        isReleasesOfflineError = true,
                        releasesMessage = if (silent) null else "Could not check updates right now."
                    )
                }
            }
        }
    }

    fun installRelease(release: PromptPackRelease) {
        _uiState.update { it.copy(installingReleaseId = release.id) }
        viewModelScope.launch {
            try {
                val rawJson = repo.releaseClient.fetchPackJson(release)
                val result = withContext(Dispatchers.IO) {
                    repo.mergeJsonPack(rawJson, ImportMode.MERGE_SKIP)
                }
                if (result.error != null) {
                    toast("Pack error: ${result.error}")
                } else {
                    repo.recordInstalledRelease(
                        InstalledReleaseRecord(
                            id = release.id,
                            version = release.version,
                            title = release.title,
                            importedAt = Instant.now().toString(),
                            addedCount = result.added,
                            skippedCount = result.skipped,
                            source = if (release.bundled) "bundled" else "remote"
                        )
                    )
                    // Un-dismiss if user installed a previously skipped release
                    if (_uiState.value.dismissedReleaseIds.contains(release.id)) {
                        val next = _uiState.value.dismissedReleaseIds - release.id
                        prefs.dismissedReleaseIds = next
                        updateAndRefilter { it.copy(dismissedReleaseIds = next) }
                    }
                    toast("Added ${result.added} new card(s)" + if (result.skipped > 0) " (${result.skipped} already present)" else "")
                }
            } catch (e: Exception) {
                toast("Download failed: ${e.message ?: "check internet"}")
            } finally {
                _uiState.update { it.copy(installingReleaseId = null) }
            }
        }
    }

    fun dismissRelease(releaseId: String) {
        val next = _uiState.value.dismissedReleaseIds + releaseId
        prefs.dismissedReleaseIds = next
        updateAndRefilter { it.copy(dismissedReleaseIds = next) }
        toast("Release skipped")
    }

    fun restoreDismissedRelease(releaseId: String) {
        val next = _uiState.value.dismissedReleaseIds - releaseId
        prefs.dismissedReleaseIds = next
        updateAndRefilter { it.copy(dismissedReleaseIds = next) }
    }

    fun toggleShowDismissedReleases() {
        _uiState.update { it.copy(showDismissedReleases = !it.showDismissedReleases) }
    }

    fun notifyMessage(msg: String) {
        toast(msg)
    }
}
