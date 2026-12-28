package com.promptcard.app.ui.theme

import android.app.Activity
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.LocalRippleConfiguration
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

@Immutable
data class PromptCardExtras(
    val surfaceLowest: Color,
    val surfaceLow: Color,
    val surfaceContainer: Color,
    val cardBorder: Color,
    val frontendBg: Color,
    val frontendFg: Color,
    val backendBg: Color,
    val backendFg: Color,
    val successBg: Color,
    val successFg: Color,
    val warningBg: Color,
    val warningFg: Color,
    val mutedText: Color
)

private val LightColorScheme = lightColorScheme(
    primary = Color(0xFF3525CD),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFE2DFFF),
    onPrimaryContainer = Color(0xFF1D00A5),
    secondary = Color(0xFF035388),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFE0F2FE),
    onSecondaryContainer = Color(0xFF035388),
    tertiary = Color(0xFF7E3000),
    onTertiary = Color(0xFFFFFFFF),
    tertiaryContainer = Color(0xFFFFEDE6),
    onTertiaryContainer = Color(0xFF7E3000),
    background = Color(0xFFF8F7FC),
    onBackground = Color(0xFF1B1B24),
    surface = Color(0xFFF8F7FC),
    onSurface = Color(0xFF1B1B24),
    surfaceVariant = Color(0xFFECE9F5),
    onSurfaceVariant = Color(0xFF464555),
    outline = Color(0xFF777587),
    outlineVariant = Color(0xFFC7C4D8),
    error = Color(0xFFBA1A1A),
    onError = Color(0xFFFFFFFF),
    errorContainer = Color(0xFFFFDAD6),
    onErrorContainer = Color(0xFF410002)
)

private val DarkColorScheme = darkColorScheme(
    primary = Color(0xFFC3C0FF),
    onPrimary = Color(0xFF1D00A5),
    primaryContainer = Color(0xFF3323CC),
    onPrimaryContainer = Color(0xFFE2DFFF),
    secondary = Color(0xFF7DD3FC),
    onSecondary = Color(0xFF082F49),
    secondaryContainer = Color(0xFF0C4A6E),
    onSecondaryContainer = Color(0xFFBAE6FD),
    tertiary = Color(0xFFFFB695),
    onTertiary = Color(0xFF4A1800),
    tertiaryContainer = Color(0xFF7B2F00),
    onTertiaryContainer = Color(0xFFFFDBCC),
    background = Color(0xFF13121B),
    onBackground = Color(0xFFE4E1EE),
    surface = Color(0xFF13121B),
    onSurface = Color(0xFFE4E1EE),
    surfaceVariant = Color(0xFF1F1F28),
    onSurfaceVariant = Color(0xFFC7C4D8),
    outline = Color(0xFF908DA1),
    outlineVariant = Color(0xFF464555),
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A),
    onErrorContainer = Color(0xFFFFDAD6)
)

private val LightExtras = PromptCardExtras(
    surfaceLowest = Color(0xFFFFFFFF),
    surfaceLow = Color(0xFFF3F1FA),
    surfaceContainer = Color(0xFFECE9F5),
    cardBorder = Color(0xFFDAD7E8),
    frontendBg = Color(0xFFE0F2FE),
    frontendFg = Color(0xFF035388),
    backendBg = Color(0xFFFFEDE6),
    backendFg = Color(0xFF7E3000),
    successBg = Color(0xFFDCFCE7),
    successFg = Color(0xFF146C2E),
    warningBg = Color(0xFFFEF3C7),
    warningFg = Color(0xFF8A4B00),
    mutedText = Color(0xFF5D5B6D)
)

private val DarkExtras = PromptCardExtras(
    surfaceLowest = Color(0xFF0E0D16),
    surfaceLow = Color(0xFF1B1B24),
    surfaceContainer = Color(0xFF1F1F28),
    cardBorder = Color(0xFF333240),
    frontendBg = Color(0xFF0C4A6E),
    frontendFg = Color(0xFF7DD3FC),
    backendBg = Color(0xFF7B2F00),
    backendFg = Color(0xFFFFB695),
    successBg = Color(0xFF14532D),
    successFg = Color(0xFF86EFAC),
    warningBg = Color(0xFF78350F),
    warningFg = Color(0xFFFCD34D),
    mutedText = Color(0xFFA6A3B7)
)

val LocalPromptCardExtras = staticCompositionLocalOf { LightExtras }

object PromptTheme {
    val extras: PromptCardExtras
        @Composable
        get() = LocalPromptCardExtras.current
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PromptCardTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val extras = if (darkTheme) DarkExtras else LightExtras
    val view = LocalView.current

    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window ?: return@SideEffect
            val controller = WindowCompat.getInsetsController(window, view)
            controller.isAppearanceLightStatusBars = !darkTheme
            controller.isAppearanceLightNavigationBars = !darkTheme
        }
    }

    CompositionLocalProvider(
        LocalPromptCardExtras provides extras,
        LocalRippleConfiguration provides null
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            content = content
        )
    }
}
