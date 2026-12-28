package com.promptcard.app.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.promptcard.app.data.CardType
import com.promptcard.app.data.CategoryRecord
import com.promptcard.app.data.CollectionRecord
import com.promptcard.app.data.ImportMode
import com.promptcard.app.data.PromptCard
import com.promptcard.app.data.Side
import com.promptcard.app.logic.BackupJson
import com.promptcard.app.ui.theme.PromptTheme

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CardFormDialog(
    initialCard: PromptCard?,
    categories: List<CategoryRecord>,
    defaultSide: Side = Side.FRONTEND,
    defaultCategory: String = "",
    defaultSubCategory: String = "",
    onDismiss: () -> Unit,
    onSave: (
        id: String?,
        label: String,
        prompt: String,
        effect: String,
        side: Side,
        type: CardType,
        category: String,
        subCategory: String
    ) -> Unit
) {
    var label by remember(initialCard) { mutableStateOf(initialCard?.label.orEmpty()) }
    var prompt by remember(initialCard) { mutableStateOf(initialCard?.prompt.orEmpty()) }
    var effect by remember(initialCard) { mutableStateOf(initialCard?.effect.orEmpty()) }
    var side by remember(initialCard) { mutableStateOf(initialCard?.side ?: defaultSide) }
    var type by remember(initialCard) { mutableStateOf(initialCard?.type ?: CardType.DEFAULT) }
    var category by remember(initialCard) {
        mutableStateOf(initialCard?.category ?: defaultCategory)
    }
    var subCategory by remember(initialCard) {
        mutableStateOf(initialCard?.subCategory ?: defaultSubCategory)
    }
    var catMenuExpanded by remember { mutableStateOf(false) }
    var subMenuExpanded by remember { mutableStateOf(false) }

    val sideCats = remember(categories, side) {
        categories.filter { it.side == side }.sortedBy { it.sortOrder }
    }
    val subOptions = remember(sideCats, category) {
        sideCats.firstOrNull { it.name.equals(category.trim(), ignoreCase = true) }?.subCategories.orEmpty()
    }

    val isValid = label.isNotBlank() && prompt.isNotBlank() && category.isNotBlank()

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.94f)
                .heightIn(max = 760.dp),
            shape = RoundedCornerShape(18.dp),
            color = PromptTheme.extras.surfaceLowest,
            border = BorderStroke(1.dp, PromptTheme.extras.cardBorder)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (initialCard == null) "New prompt card" else "Edit prompt card",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Outlined.Close, contentDescription = "Close")
                    }
                }
                HorizontalDivider(color = PromptTheme.extras.cardBorder)

                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 20.dp, vertical = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedTextField(
                        value = label,
                        onValueChange = { label = it },
                        label = { Text("Title *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text(
                        text = "Side",
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Side.entries.forEach { s ->
                            FilterChip(
                                selected = side == s,
                                onClick = { side = s },
                                label = { Text(s.label) }
                            )
                        }
                    }

                    // Category input with dropdown suggestions
                    ExposedDropdownMenuBox(
                        expanded = catMenuExpanded && sideCats.isNotEmpty(),
                        onExpandedChange = { catMenuExpanded = it }
                    ) {
                        OutlinedTextField(
                            value = category,
                            onValueChange = { category = it },
                            label = { Text("Category * (pick or type new)") },
                            singleLine = true,
                            trailingIcon = {
                                if (sideCats.isNotEmpty()) {
                                    ExposedDropdownMenuDefaults.TrailingIcon(expanded = catMenuExpanded)
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .menuAnchor(MenuAnchorType.PrimaryEditable)
                        )
                        ExposedDropdownMenu(
                            expanded = catMenuExpanded && sideCats.isNotEmpty(),
                            onDismissRequest = { catMenuExpanded = false }
                        ) {
                            sideCats.forEach { cat ->
                                DropdownMenuItem(
                                    text = { Text(cat.name) },
                                    onClick = {
                                        category = cat.name
                                        catMenuExpanded = false
                                    }
                                )
                            }
                        }
                    }

                    // Sub-category input with dropdown suggestions
                    ExposedDropdownMenuBox(
                        expanded = subMenuExpanded && subOptions.isNotEmpty(),
                        onExpandedChange = { subMenuExpanded = it }
                    ) {
                        OutlinedTextField(
                            value = subCategory,
                            onValueChange = { subCategory = it },
                            label = { Text("Sub-category (default: General)") },
                            singleLine = true,
                            trailingIcon = {
                                if (subOptions.isNotEmpty()) {
                                    ExposedDropdownMenuDefaults.TrailingIcon(expanded = subMenuExpanded)
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .menuAnchor(MenuAnchorType.PrimaryEditable)
                        )
                        ExposedDropdownMenu(
                            expanded = subMenuExpanded && subOptions.isNotEmpty(),
                            onDismissRequest = { subMenuExpanded = false }
                        ) {
                            subOptions.forEach { sub ->
                                DropdownMenuItem(
                                    text = { Text(sub) },
                                    onClick = {
                                        subCategory = sub
                                        subMenuExpanded = false
                                    }
                                )
                            }
                        }
                    }

                    Text(
                        text = "Type",
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CardType.entries.forEach { t ->
                            FilterChip(
                                selected = type == t,
                                onClick = { type = t },
                                label = { Text(t.label) }
                            )
                        }
                    }

                    OutlinedTextField(
                        value = prompt,
                        onValueChange = { prompt = it },
                        label = { Text("Prompt text *") },
                        textStyle = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace),
                        minLines = 4,
                        maxLines = 8,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = effect,
                        onValueChange = { effect = it },
                        label = { Text("Effect / What it does (optional)") },
                        minLines = 2,
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                HorizontalDivider(color = PromptTheme.extras.cardBorder)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) { Text("Cancel") }
                    Spacer(modifier = Modifier.width(8.dp))
                    Button(
                        enabled = isValid,
                        onClick = {
                            onSave(
                                initialCard?.id,
                                label,
                                prompt,
                                effect,
                                side,
                                type,
                                category,
                                subCategory.ifBlank { "General" }
                            )
                        }
                    ) {
                        Text(if (initialCard == null) "Create card" else "Save changes")
                    }
                }
            }
        }
    }
}

@Composable
fun ManageCategoriesDialog(
    categories: List<CategoryRecord>,
    onAddCategory: (Side, String, String) -> Unit,
    onRenameCategory: (Side, String, String) -> Unit,
    onDeleteCategory: (Side, String) -> Unit,
    onAddSubCategory: (Side, String, String) -> Unit,
    onDeleteSubCategory: (Side, String, String) -> Unit,
    onDismiss: () -> Unit
) {
    var selectedSide by remember { mutableStateOf(Side.FRONTEND) }
    var newCatName by remember { mutableStateOf("") }
    var newSubName by remember { mutableStateOf("") }
    var renamingTarget by remember { mutableStateOf<String?>(null) }
    var renameText by remember { mutableStateOf("") }
    var addingSubFor by remember { mutableStateOf<String?>(null) }
    var inlineSubText by remember { mutableStateOf("") }

    val filtered = remember(categories, selectedSide) {
        categories.filter { it.side == selectedSide }.sortedBy { it.sortOrder }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.94f)
                .heightIn(max = 720.dp),
            shape = RoundedCornerShape(18.dp),
            color = PromptTheme.extras.surfaceLowest,
            border = BorderStroke(1.dp, PromptTheme.extras.cardBorder)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Manage categories",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Outlined.Close, contentDescription = "Close")
                    }
                }

                TabRow(selectedTabIndex = if (selectedSide == Side.FRONTEND) 0 else 1) {
                    Tab(
                        selected = selectedSide == Side.FRONTEND,
                        onClick = { selectedSide = Side.FRONTEND },
                        text = { Text("Frontend") }
                    )
                    Tab(
                        selected = selectedSide == Side.BACKEND,
                        onClick = { selectedSide = Side.BACKEND },
                        text = { Text("Backend") }
                    )
                }

                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Add new category row
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = PromptTheme.extras.surfaceLow
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(
                                "Add category to ${selectedSide.label}",
                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold)
                            )
                            OutlinedTextField(
                                value = newCatName,
                                onValueChange = { newCatName = it },
                                label = { Text("Category name") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = newSubName,
                                onValueChange = { newSubName = it },
                                label = { Text("First sub-category (optional)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Button(
                                enabled = newCatName.isNotBlank(),
                                onClick = {
                                    onAddCategory(selectedSide, newCatName, newSubName)
                                    newCatName = ""
                                    newSubName = ""
                                },
                                modifier = Modifier.align(Alignment.End)
                            ) {
                                Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Add")
                            }
                        }
                    }

                    if (filtered.isEmpty()) {
                        Text(
                            "No categories in ${selectedSide.label} yet.",
                            style = MaterialTheme.typography.bodySmall,
                            color = PromptTheme.extras.mutedText
                        )
                    } else {
                        filtered.forEach { cat ->
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = PromptTheme.extras.surfaceLowest,
                                border = BorderStroke(1.dp, PromptTheme.extras.cardBorder)
                            ) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    if (renamingTarget == cat.name) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            OutlinedTextField(
                                                value = renameText,
                                                onValueChange = { renameText = it },
                                                singleLine = true,
                                                modifier = Modifier.weight(1f)
                                            )
                                            Spacer(Modifier.width(6.dp))
                                            TextButton(onClick = {
                                                if (renameText.isNotBlank()) {
                                                    onRenameCategory(selectedSide, cat.name, renameText)
                                                }
                                                renamingTarget = null
                                            }) { Text("Save") }
                                            TextButton(onClick = { renamingTarget = null }) { Text("Cancel") }
                                        }
                                    } else {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Text(
                                                cat.name,
                                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                                                modifier = Modifier.weight(1f)
                                            )
                                            IconButton(
                                                onClick = {
                                                    renamingTarget = cat.name
                                                    renameText = cat.name
                                                },
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(Icons.Outlined.Edit, contentDescription = "Rename", modifier = Modifier.size(18.dp))
                                            }
                                            IconButton(
                                                onClick = { onDeleteCategory(selectedSide, cat.name) },
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(
                                                    Icons.Outlined.DeleteOutline,
                                                    contentDescription = "Delete category",
                                                    tint = MaterialTheme.colorScheme.error,
                                                    modifier = Modifier.size(18.dp)
                                                )
                                            }
                                        }
                                    }

                                    // Sub-categories chips
                                    if (cat.subCategories.isNotEmpty()) {
                                        cat.subCategories.forEach { sub ->
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clip(RoundedCornerShape(8.dp))
                                                    .background(PromptTheme.extras.surfaceLow)
                                                    .padding(horizontal = 10.dp, vertical = 6.dp),
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    sub,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                IconButton(
                                                    onClick = { onDeleteSubCategory(selectedSide, cat.name, sub) },
                                                    modifier = Modifier.size(24.dp)
                                                ) {
                                                    Icon(
                                                        Icons.Outlined.Close,
                                                        contentDescription = "Remove sub-category",
                                                        modifier = Modifier.size(14.dp)
                                                    )
                                                }
                                            }
                                        }
                                    }

                                    if (addingSubFor == cat.name) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            OutlinedTextField(
                                                value = inlineSubText,
                                                onValueChange = { inlineSubText = it },
                                                label = { Text("Sub-category") },
                                                singleLine = true,
                                                modifier = Modifier.weight(1f)
                                            )
                                            TextButton(onClick = {
                                                if (inlineSubText.isNotBlank()) {
                                                    onAddSubCategory(selectedSide, cat.name, inlineSubText)
                                                }
                                                inlineSubText = ""
                                                addingSubFor = null
                                            }) { Text("Add") }
                                        }
                                    } else {
                                        TextButton(onClick = {
                                            addingSubFor = cat.name
                                            inlineSubText = ""
                                        }) {
                                            Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(15.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Add sub-category")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun CollectionFormDialog(
    initial: CollectionRecord?,
    onDismiss: () -> Unit,
    onSave: (id: String?, title: String, description: String) -> Unit
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var description by remember(initial) { mutableStateOf(initial?.description.orEmpty()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (initial == null) "New collection" else "Edit collection") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Collection title *") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Description (optional)") },
                    minLines = 2,
                    maxLines = 4,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                enabled = title.isNotBlank(),
                onClick = { onSave(initial?.id, title, description) }
            ) {
                Text(if (initial == null) "Create" else "Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
fun SaveToCollectionDialog(
    cardIds: List<String>,
    collections: List<CollectionRecord>,
    onCreateCollection: () -> Unit,
    onApply: (cardIds: List<String>, selectedCollectionIds: List<String>, isSingleReplace: Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    val isSingle = cardIds.size == 1
    val singleId = cardIds.firstOrNull()
    val checkedIds = remember(collections, cardIds) {
        mutableStateListOf<String>().apply {
            if (isSingle && singleId != null) {
                collections.filter { it.cardIds.contains(singleId) }.forEach { add(it.id) }
            }
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                if (isSingle) "Save to collection"
                else "Add ${cardIds.size} cards to collection"
            )
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 360.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (collections.isEmpty()) {
                    Text(
                        "No collections yet. Create your first one below.",
                        style = MaterialTheme.typography.bodySmall,
                        color = PromptTheme.extras.mutedText
                    )
                } else {
                    collections.forEach { col ->
                        val isChecked = checkedIds.contains(col.id)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .clickable {
                                    if (isChecked) checkedIds.remove(col.id) else checkedIds.add(col.id)
                                }
                                .padding(vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Checkbox(
                                checked = isChecked,
                                onCheckedChange = {
                                    if (it) {
                                        if (!checkedIds.contains(col.id)) checkedIds.add(col.id)
                                    } else {
                                        checkedIds.remove(col.id)
                                    }
                                }
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(col.title, style = MaterialTheme.typography.bodyMedium)
                                Text(
                                    "${col.cardIds.size} card(s)",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = PromptTheme.extras.mutedText
                                )
                            }
                        }
                    }
                }
                Spacer(Modifier.height(4.dp))
                TextButton(onClick = onCreateCollection) {
                    Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Create new collection")
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onApply(cardIds, checkedIds.toList(), isSingle) },
                enabled = isSingle || checkedIds.isNotEmpty()
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MoveCardsDialog(
    count: Int,
    categories: List<CategoryRecord>,
    onMove: (Side, String, String) -> Unit,
    onDismiss: () -> Unit
) {
    var side by remember { mutableStateOf(Side.FRONTEND) }
    var category by remember { mutableStateOf("") }
    var subCategory by remember { mutableStateOf("") }
    var catExpanded by remember { mutableStateOf(false) }
    var subExpanded by remember { mutableStateOf(false) }

    val sideCats = remember(categories, side) {
        categories.filter { it.side == side }.sortedBy { it.sortOrder }
    }
    val subOptions = remember(sideCats, category) {
        sideCats.firstOrNull { it.name.equals(category.trim(), ignoreCase = true) }?.subCategories.orEmpty()
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Move $count card(s)") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Side.entries.forEach { s ->
                        FilterChip(
                            selected = side == s,
                            onClick = { side = s },
                            label = { Text(s.label) }
                        )
                    }
                }
                ExposedDropdownMenuBox(
                    expanded = catExpanded && sideCats.isNotEmpty(),
                    onExpandedChange = { catExpanded = it }
                ) {
                    OutlinedTextField(
                        value = category,
                        onValueChange = { category = it },
                        label = { Text("Target category *") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryEditable)
                    )
                    ExposedDropdownMenu(
                        expanded = catExpanded && sideCats.isNotEmpty(),
                        onDismissRequest = { catExpanded = false }
                    ) {
                        sideCats.forEach { c ->
                            DropdownMenuItem(
                                text = { Text(c.name) },
                                onClick = {
                                    category = c.name
                                    catExpanded = false
                                }
                            )
                        }
                    }
                }
                ExposedDropdownMenuBox(
                    expanded = subExpanded && subOptions.isNotEmpty(),
                    onExpandedChange = { subExpanded = it }
                ) {
                    OutlinedTextField(
                        value = subCategory,
                        onValueChange = { subCategory = it },
                        label = { Text("Target sub-category") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryEditable)
                    )
                    ExposedDropdownMenu(
                        expanded = subExpanded && subOptions.isNotEmpty(),
                        onDismissRequest = { subExpanded = false }
                    ) {
                        subOptions.forEach { s ->
                            DropdownMenuItem(
                                text = { Text(s) },
                                onClick = {
                                    subCategory = s
                                    subExpanded = false
                                }
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                enabled = category.isNotBlank(),
                onClick = { onMove(side, category, subCategory.ifBlank { "General" }) }
            ) { Text("Move") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
fun CombinedPromptDialog(
    selectedCount: Int,
    text: String,
    isEdited: Boolean,
    onTextChange: (String) -> Unit,
    onReset: () -> Unit,
    onCopy: () -> Unit,
    onShare: () -> Unit,
    onDismiss: () -> Unit
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.94f)
                .heightIn(max = 760.dp),
            shape = RoundedCornerShape(18.dp),
            color = PromptTheme.extras.surfaceLowest,
            border = BorderStroke(1.dp, PromptTheme.extras.cardBorder)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            "Combined prompt",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                        )
                        Text(
                            "$selectedCount card(s) • ${text.length} chars" + if (isEdited) " • Edited" else "",
                            style = MaterialTheme.typography.labelSmall,
                            color = PromptTheme.extras.mutedText
                        )
                    }
                    if (isEdited) {
                        TextButton(onClick = onReset) {
                            Icon(Icons.Outlined.RestartAlt, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Reset")
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Outlined.Close, contentDescription = "Close")
                    }
                }
                HorizontalDivider(color = PromptTheme.extras.cardBorder)

                OutlinedTextField(
                    value = text,
                    onValueChange = onTextChange,
                    textStyle = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = FontFamily.Monospace,
                        lineHeight = 20.sp
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f, fill = false)
                        .heightIn(min = 240.dp, max = 520.dp)
                        .padding(16.dp)
                )

                HorizontalDivider(color = PromptTheme.extras.cardBorder)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End)
                ) {
                    OutlinedButton(onClick = onShare) {
                        Icon(Icons.Outlined.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Share")
                    }
                    Button(onClick = onCopy) {
                        Icon(Icons.Outlined.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Copy")
                    }
                }
            }
        }
    }
}

@Composable
fun BulkExportDialog(
    totalActiveCount: Int,
    selectedCount: Int,
    onSaveFile: (selectedOnly: Boolean) -> Unit,
    onCopyJson: (selectedOnly: Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    var selectedOnly by remember { mutableStateOf(selectedCount > 0) }
    val countToExport = if (selectedOnly && selectedCount > 0) selectedCount else totalActiveCount

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Export / Backup JSON") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    "Save your offline library as a JSON backup file. You can re-import it on any device anytime.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .clickable { selectedOnly = false }
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RadioButton(selected = !selectedOnly, onClick = { selectedOnly = false })
                    Text("All active cards ($totalActiveCount)")
                }
                if (selectedCount > 0) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { selectedOnly = true }
                            .padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        RadioButton(selected = selectedOnly, onClick = { selectedOnly = true })
                        Text("Selected cards only ($selectedCount)")
                    }
                }
                OutlinedButton(
                    onClick = { onCopyJson(selectedOnly && selectedCount > 0) },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Copy JSON ($countToExport cards)")
                }
            }
        },
        confirmButton = {
            Button(onClick = { onSaveFile(selectedOnly && selectedCount > 0) }) {
                Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Save .json file")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Close") }
        }
    )
}

@Composable
fun BulkImportDialog(
    initialJson: String,
    initialFileName: String?,
    onPickFile: () -> Unit,
    onImport: (rawJson: String, mode: ImportMode, sourceLabel: String) -> Unit,
    onDismiss: () -> Unit
) {
    var rawJson by remember(initialJson) { mutableStateOf(initialJson) }
    var mode by remember { mutableStateOf(ImportMode.MERGE_SKIP) }

    val preview = remember(rawJson) {
        if (rawJson.isBlank()) null else BackupJson.parsePack(rawJson)
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.94f)
                .heightIn(max = 760.dp),
            shape = RoundedCornerShape(18.dp),
            color = PromptTheme.extras.surfaceLowest,
            border = BorderStroke(1.dp, PromptTheme.extras.cardBorder)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        "Import JSON pack / backup",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Outlined.Close, contentDescription = "Close")
                    }
                }
                HorizontalDivider(color = PromptTheme.extras.cardBorder)

                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedButton(
                        onClick = onPickFile,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Outlined.UploadFile, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(initialFileName?.let { "Loaded: $it (pick another)" } ?: "Choose .json file from device")
                    }

                    OutlinedTextField(
                        value = rawJson,
                        onValueChange = { rawJson = it },
                        label = { Text("Or paste JSON here") },
                        textStyle = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace),
                        minLines = 4,
                        maxLines = 8,
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (preview != null) {
                        val hasError = preview.error != null
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = if (hasError) MaterialTheme.colorScheme.errorContainer else PromptTheme.extras.successBg
                        ) {
                            Text(
                                text = preview.error ?: buildString {
                                    append("Ready: ${preview.cards.size} valid card(s)")
                                    if (preview.collections.isNotEmpty()) append(", ${preview.collections.size} collection(s)")
                                    if (preview.invalidCount > 0) append(" (${preview.invalidCount} invalid skipped)")
                                },
                                color = if (hasError) MaterialTheme.colorScheme.onErrorContainer else PromptTheme.extras.successFg,
                                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Medium),
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }

                    Text(
                        "Import mode",
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold)
                    )
                    ImportModeOption(
                        selected = mode == ImportMode.MERGE_SKIP,
                        title = "Merge & skip duplicates (recommended)",
                        subtitle = "Adds only new cards. Keeps your edits and custom cards untouched.",
                        onClick = { mode = ImportMode.MERGE_SKIP }
                    )
                    ImportModeOption(
                        selected = mode == ImportMode.MERGE_UPDATE,
                        title = "Merge & update matching cards",
                        subtitle = "Adds new cards and updates existing cards with matching ID/title.",
                        onClick = { mode = ImportMode.MERGE_UPDATE }
                    )
                    ImportModeOption(
                        selected = mode == ImportMode.REPLACE,
                        title = "Replace active library",
                        subtitle = "Replaces active cards, categories, and collections with this file.",
                        onClick = { mode = ImportMode.REPLACE }
                    )
                }

                HorizontalDivider(color = PromptTheme.extras.cardBorder)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) { Text("Cancel") }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        enabled = preview != null && preview.error == null && preview.cards.isNotEmpty(),
                        onClick = {
                            onImport(rawJson, mode, initialFileName ?: "pasted-json")
                        }
                    ) {
                        Text("Import now")
                    }
                }
            }
        }
    }
}

@Composable
private fun ImportModeOption(
    selected: Boolean,
    title: String,
    subtitle: String,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() },
        shape = RoundedCornerShape(10.dp),
        color = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f) else PromptTheme.extras.surfaceLow,
        border = if (selected) BorderStroke(1.dp, MaterialTheme.colorScheme.primary) else null
    ) {
        Row(
            modifier = Modifier.padding(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            RadioButton(selected = selected, onClick = onClick)
            Spacer(Modifier.width(4.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold))
                Text(subtitle, style = MaterialTheme.typography.labelSmall, color = PromptTheme.extras.mutedText)
            }
        }
    }
}

@Composable
fun ConfirmDialog(
    title: String,
    message: String,
    confirmText: String,
    isDestructive: Boolean = true,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = { Text(message) },
        confirmButton = {
            Button(
                onClick = onConfirm,
                colors = if (isDestructive) {
                    ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.error,
                        contentColor = MaterialTheme.colorScheme.onError
                    )
                } else {
                    ButtonDefaults.buttonColors()
                }
            ) {
                Text(confirmText)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
fun DeleteCollectionDialog(
    collection: CollectionRecord,
    onKeepCards: () -> Unit,
    onMoveCardsToTrash: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Delete \"${collection.title}\"?") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    "This collection holds ${collection.cardIds.size} card(s). Choose what should happen to them:"
                )
                OutlinedButton(
                    onClick = onKeepCards,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Delete collection only (keep cards)")
                }
                Button(
                    onClick = onMoveCardsToTrash,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.error,
                        contentColor = MaterialTheme.colorScheme.onError
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Delete collection & move cards to Deleted")
                }
            }
        },
        confirmButton = {},
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}
