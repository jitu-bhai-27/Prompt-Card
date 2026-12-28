package com.promptcard.app

import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.promptcard.app.ui.ExportScope
import com.promptcard.app.ui.MainScreen
import com.promptcard.app.ui.MainViewModel
import com.promptcard.app.ui.theme.PromptCardTheme
import java.time.LocalDate

class MainActivity : ComponentActivity() {
    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()
            var pendingExportScope by remember { mutableStateOf<ExportScope>(ExportScope.AllActive) }

            val openJsonLauncher = rememberLauncherForActivityResult(
                contract = ActivityResultContracts.OpenDocument()
            ) { uri: Uri? ->
                if (uri != null) {
                    try {
                        val content = contentResolver.openInputStream(uri)
                            ?.bufferedReader(Charsets.UTF_8)
                            ?.use { it.readText() }
                            .orEmpty()
                        val fileName = resolveFileName(uri) ?: "imported.json"
                        if (content.isNotBlank()) {
                            viewModel.openImportModal(initialJson = content, fileName = fileName)
                        } else {
                            viewModel.notifyMessage("Selected file is empty.")
                        }
                    } catch (e: Exception) {
                        viewModel.notifyMessage("Could not read file: ${e.message ?: "error"}")
                    }
                }
            }

            val saveJsonLauncher = rememberLauncherForActivityResult(
                contract = ActivityResultContracts.CreateDocument("application/json")
            ) { uri: Uri? ->
                if (uri != null) {
                    try {
                        val jsonText = viewModel.buildExportJson(pendingExportScope)
                        contentResolver.openOutputStream(uri)?.use { out ->
                            out.write(jsonText.toByteArray(Charsets.UTF_8))
                        }
                        viewModel.markBackupCompleted()
                    } catch (e: Exception) {
                        viewModel.notifyMessage("Could not save backup: ${e.message ?: "error"}")
                    }
                }
            }

            PromptCardTheme(darkTheme = uiState.isDarkTheme) {
                MainScreen(
                    state = uiState,
                    events = viewModel.events,
                    viewModel = viewModel,
                    onRequestPickImportFile = {
                        openJsonLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
                    },
                    onRequestSaveExportFile = { scope ->
                        pendingExportScope = scope
                        val today = LocalDate.now().toString()
                        val suffix = when (scope) {
                            is ExportScope.AllActive -> "backup"
                            is ExportScope.SelectedCards -> "selected"
                            is ExportScope.ByCategory -> scope.category.lowercase().replace(Regex("[^a-z0-9]+"), "-")
                            is ExportScope.BySubCategory -> "${scope.category}-${scope.subCategory}".lowercase().replace(Regex("[^a-z0-9]+"), "-")
                        }
                        saveJsonLauncher.launch("prompt-card-$suffix-$today.json")
                    },
                    onExitApp = { finish() }
                )
            }
        }
    }

    private fun resolveFileName(uri: Uri): String? {
        return try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) cursor.getString(idx) else null
                } else null
            }
        } catch (_: Exception) {
            null
        }
    }
}
