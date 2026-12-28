package com.promptcard.app.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.OpenInNew
import androidx.compose.material.icons.outlined.PrivacyTip
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.promptcard.app.R
import com.promptcard.app.ui.components.CompactBadge
import com.promptcard.app.ui.theme.PromptTheme

private object LegalLinks {
    const val DEVELOPER_NAME = "JKS DEVELOPER"
    const val CONTACT_EMAIL = "contact.jksdeveloper@gmail.com"
    const val SUPPORT_HANDLE = "justathanks.com/jksdeveloper"
    const val SUPPORT_URL = "https://justathanks.com/jksdeveloper"
    const val SITE_BASE_URL = "https://jitu-bhai-27.github.io/Prompt-Card-Legal"
    const val HOME_URL = "$SITE_BASE_URL/index.html"
    const val PRIVACY_URL = "$SITE_BASE_URL/privacy.html"
    const val TERMS_URL = "$SITE_BASE_URL/terms.html"
    const val SUPPORT_WEB_URL = "$SITE_BASE_URL/support.html"
    const val APACHE_URL = "https://www.apache.org/licenses/LICENSE-2.0"
    const val EFFECTIVE_DATE = "December 28, 2026"
}

private enum class LegalDocType { PRIVACY, TERMS }

@Composable
fun AboutSupportScreen(
    onNotify: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val extras = PromptTheme.extras
    var activeDoc by remember { mutableStateOf<LegalDocType?>(null) }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        contentPadding = PaddingValues(bottom = 64.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // App Identity Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Image(
                            painter = painterResource(id = R.drawable.app_logo),
                            contentDescription = "Prompt Card logo",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(54.dp)
                                .clip(RoundedCornerShape(14.dp))
                        )
                        Spacer(Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Prompt Card",
                                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                            )
                            Text(
                                text = "Version 1.0.0 • ${LegalLinks.DEVELOPER_NAME}",
                                style = MaterialTheme.typography.bodySmall,
                                color = extras.mutedText
                            )
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                    CompactBadge(
                        text = "No account · No ads · No tracking",
                        bg = extras.successBg,
                        fg = extras.successFg
                    )
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "Your cards stay on your device. Internet is used only to check for or download optional card packs.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // Voluntary Support Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.FavoriteBorder,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(21.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "Support Prompt Card",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                        )
                    }
                    Text(
                        text = "Built independently with no ads, no accounts, and no tracking. " +
                            "If Prompt Card helps your workflow, you can send a quick thank-you to help fund future updates and new card packs.",
                        style = MaterialTheme.typography.bodySmall.copy(lineHeight = 19.sp),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Button(
                        onClick = { openExternalUrl(context, LegalLinks.SUPPORT_URL, onNotify) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.FavoriteBorder,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "Send a Thanks",
                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                            maxLines = 1
                        )
                    }
                    Text(
                        text = "100% optional · Every feature stays free · ${LegalLinks.SUPPORT_HANDLE}",
                        style = MaterialTheme.typography.labelSmall,
                        color = extras.mutedText
                    )
                }
            }
        }

        // Contact Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.Email,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "Contact",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                        )
                    }
                    Text(
                        text = LegalLinks.CONTACT_EMAIL,
                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Button(
                            onClick = { openMail(context, LegalLinks.CONTACT_EMAIL, onNotify) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                        ) {
                            Icon(Icons.Outlined.Email, contentDescription = null, modifier = Modifier.size(17.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Email us", maxLines = 1)
                        }
                        OutlinedButton(
                            onClick = {
                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                cm.setPrimaryClip(ClipData.newPlainText("Support Email", LegalLinks.CONTACT_EMAIL))
                                onNotify("Support email copied")
                            },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                        ) {
                            Icon(Icons.Outlined.ContentCopy, contentDescription = null, modifier = Modifier.size(17.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Copy", maxLines = 1)
                        }
                    }
                }
            }
        }

        // AI-Assisted Development Disclosure Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "AI-Assisted Development Disclosure",
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(extras.surfaceLow)
                            .padding(12.dp)
                    ) {
                        Text(
                            text = "This app (Prompt Card) was built using AI-assisted coding (\"vibe coding\") with AI development tools, " +
                                "and reviewed, tested, and published by ${LegalLinks.DEVELOPER_NAME}.",
                            style = MaterialTheme.typography.bodySmall.copy(lineHeight = 18.sp),
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                    Text(
                        text = "Prompt Card does not run any AI model or generate AI content inside the app. " +
                            "It is an offline tool to store, organise, and combine your own text prompts.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // Legal Documents Card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(modifier = Modifier.padding(vertical = 8.dp)) {
                    Text(
                        text = "LEGAL",
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 0.8.sp
                        ),
                        color = extras.mutedText,
                        modifier = Modifier.padding(horizontal = 20.dp, vertical = 8.dp)
                    )
                    LegalRow(
                        icon = Icons.Outlined.PrivacyTip,
                        title = "Privacy Policy",
                        subtitle = "Effective ${LegalLinks.EFFECTIVE_DATE}",
                        onClick = { activeDoc = LegalDocType.PRIVACY }
                    )
                    HorizontalDivider(color = extras.cardBorder.copy(alpha = 0.7f))
                    LegalRow(
                        icon = Icons.Outlined.Description,
                        title = "Terms of Use",
                        subtitle = "Effective ${LegalLinks.EFFECTIVE_DATE}",
                        onClick = { activeDoc = LegalDocType.TERMS }
                    )
                    HorizontalDivider(color = extras.cardBorder.copy(alpha = 0.7f))
                    LegalRow(
                        icon = Icons.Outlined.VerifiedUser,
                        title = "Official Website",
                        subtitle = "View online pages & documentation",
                        onClick = { openExternalUrl(context, LegalLinks.HOME_URL, onNotify) }
                    )
                }
            }
        }

        // Open-source licences card
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = extras.surfaceLowest,
                border = BorderStroke(1.dp, extras.cardBorder)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.Code,
                            contentDescription = null,
                            tint = extras.mutedText,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "Open-source licences",
                            style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                        )
                    }
                    Text(
                        text = "This app uses AndroidX (including Jetpack Compose and Room), Kotlin, " +
                            "kotlinx.coroutines, and kotlinx.serialization, licensed under the Apache License 2.0.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    TextButton(
                        onClick = { openExternalUrl(context, LegalLinks.APACHE_URL, onNotify) },
                        contentPadding = PaddingValues(0.dp)
                    ) {
                        Text("View Apache License 2.0")
                        Spacer(Modifier.width(4.dp))
                        Icon(Icons.Outlined.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                    }
                }
            }
        }

        item {
            Text(
                text = "© 2026 ${LegalLinks.DEVELOPER_NAME}. All rights reserved.",
                style = MaterialTheme.typography.labelSmall,
                color = extras.mutedText,
                modifier = Modifier.padding(horizontal = 4.dp, vertical = 4.dp)
            )
        }
    }

    activeDoc?.let { doc ->
        LegalDocumentDialog(
            type = doc,
            onOpenWeb = {
                val url = if (doc == LegalDocType.PRIVACY) LegalLinks.PRIVACY_URL else LegalLinks.TERMS_URL
                openExternalUrl(context, url, onNotify)
            },
            onDismiss = { activeDoc = null }
        )
    }
}

@Composable
private fun LegalRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .padding(horizontal = 20.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.size(21.dp)
        )
        Spacer(Modifier.width(14.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold)
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelSmall,
                color = PromptTheme.extras.mutedText
            )
        }
        Icon(
            imageVector = Icons.Outlined.ChevronRight,
            contentDescription = null,
            tint = PromptTheme.extras.mutedText
        )
    }
}

@Composable
private fun LegalDocumentDialog(
    type: LegalDocType,
    onOpenWeb: () -> Unit,
    onDismiss: () -> Unit
) {
    val isPrivacy = type == LegalDocType.PRIVACY
    val title = if (isPrivacy) "Privacy Policy" else "Terms of Use"
    val sections = if (isPrivacy) privacySections() else termsSections()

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
                            text = title,
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                        )
                        Text(
                            text = "Effective ${LegalLinks.EFFECTIVE_DATE} • ${LegalLinks.DEVELOPER_NAME}",
                            style = MaterialTheme.typography.labelSmall,
                            color = PromptTheme.extras.mutedText
                        )
                    }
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
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    sections.forEach { (heading, body) ->
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                text = heading,
                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = body,
                                style = MaterialTheme.typography.bodySmall.copy(lineHeight = 19.sp),
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                HorizontalDivider(color = PromptTheme.extras.cardBorder)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.End
                ) {
                    OutlinedButton(onClick = onOpenWeb) {
                        Icon(Icons.Outlined.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Open online")
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(onClick = onDismiss) {
                        Text("Close")
                    }
                }
            }
        }
    }
}

private fun privacySections(): List<Pair<String, String>> = listOf(
    "Summary" to "We do not collect, sell, or share your personal data. The app has no accounts, ads, analytics, or tracking.",
    "AI-Assisted Development Disclosure" to "Prompt Card was built using AI-assisted coding (\"vibe coding\") with AI development tools, and reviewed, tested, and published by ${LegalLinks.DEVELOPER_NAME}. The app does not run any embedded AI model or send your cards to any AI server.",
    "Data on your device" to "Cards, categories, collections, and settings you create are stored on your device. We cannot see them. If Android backup is enabled, Android may include app data in your Google account backup, under Google's privacy policy.",
    "Internet use" to "The app connects to the internet only to check for or download card packs that you request. They are hosted on GitHub Pages. Like any web host, GitHub may log technical data such as your IP address and device or browser information under the GitHub Privacy Statement. Your cards are not uploaded.",
    "Permissions" to "The app uses the Internet permission only. Import and export use the Android file picker, so no storage permission is needed.",
    "Import, export, and sharing" to "Files are read or created only when you choose. When you copy or share a prompt to another app, that app's privacy policy applies.",
    "Voluntary support links" to "Our optional Support section links to an external contribution platform (${LegalLinks.SUPPORT_HANDLE}). Any interaction or payment you choose to make there is governed solely by that platform's privacy policy. We do not receive payment card or banking details inside the app.",
    "Support emails" to "If you email us, we receive your email address and message and use them only to reply. You may ask us to delete them.",
    "Keeping and deleting data" to "App data stays until you delete it, clear the app's storage, or uninstall the app. Exported files and system backups must be deleted separately.",
    "Security" to "Downloads use an encrypted HTTPS connection. Keep your device locked and keep your own backups.",
    "Children" to "The app is a productivity tool not directed at children under 13.",
    "Changes" to "We will post changes on our Privacy Policy page and update the effective date.",
    "Contact" to "${LegalLinks.DEVELOPER_NAME}\n${LegalLinks.CONTACT_EMAIL}"
)

private fun termsSections(): List<Pair<String, String>> = listOf(
    "Acceptance" to "By using Prompt Card you agree to these terms. If you do not agree, please do not use the app.",
    "AI-Assisted Development Disclosure" to "In accordance with transparency standards and applicable guidelines (including Indian regulations regarding AI-generated content and software disclosures), Prompt Card was built using AI-assisted coding (\"vibe coding\") via AI development tools, and reviewed, configured, and published by ${LegalLinks.DEVELOPER_NAME}.",
    "Licence" to "You may use the app on your devices for personal or work purposes. You may not sell or redistribute the app itself without permission. Open-source components keep their own licences.",
    "Your content" to "Cards you create remain yours. You are responsible for what you write, import, and share.",
    "Card packs" to "Downloading a pack is optional. Packs are provided for general help and may contain mistakes. Some bundled or downloadable prompt card text may also have been drafted or refined with AI assistance.",
    "AI output" to "The app only stores and combines text. It does not run AI. Check any result from an AI tool before relying on it.",
    "Backups" to "Data is kept on your device. You are responsible for backing it up.",
    "Voluntary support" to "Any financial contribution made through our Support page (${LegalLinks.SUPPORT_HANDLE}) is completely voluntary. Contributions do not unlock additional app features or create a subscription; all core features remain available without payment.",
    "No warranty" to "The app is provided as is, without warranties, to the extent allowed by law.",
    "Liability" to "To the extent allowed by law, the developer is not liable for indirect loss or loss of data. Nothing here limits rights you have under law.",
    "Changes" to "Terms may be updated on our Terms of Use page.",
    "Law" to "These terms are governed by the laws of India, without affecting your mandatory local rights.",
    "Contact" to "${LegalLinks.DEVELOPER_NAME}\n${LegalLinks.CONTACT_EMAIL}"
)

private fun openExternalUrl(context: Context, url: String, onNotify: (String) -> Unit) {
    try {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
        context.startActivity(intent)
    } catch (_: Exception) {
        onNotify("No browser app found to open link.")
    }
}

private fun openMail(context: Context, email: String, onNotify: (String) -> Unit) {
    try {
        val intent = Intent(Intent.ACTION_SENDTO).apply {
            data = Uri.parse("mailto:$email")
            putExtra(Intent.EXTRA_SUBJECT, "Prompt Card v1.0.0 — Support")
        }
        context.startActivity(intent)
    } catch (_: Exception) {
        onNotify("No email app found — copy $email instead.")
    }
}
