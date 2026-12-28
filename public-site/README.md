# Prompt Card — Public Website (Separate GitHub Pages Repo)

This folder is completely separate from your personal `Prompt-Card` web app.
None of these files are deployed to your personal site.

## How to publish on a NEW GitHub Pages site (3 steps)
1. Create a new **public** GitHub repository (for example: `Prompt-Card-Legal`).
2. Upload these 6 files directly to the root of that repo's `main` branch:
   - `index.html`
   - `support.html`
   - `privacy.html`
   - `terms.html`
   - `style.css`
   - `logo.png`
3. Open the new repo's **Settings → Pages → Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **`main`** / **`/ (root)`** → **Save**.

Within ~1 minute your public pages will be live at:
- Home: `https://jitu-bhai-27.github.io/Prompt-Card-Legal/index.html`
- Support: `https://jitu-bhai-27.github.io/Prompt-Card-Legal/support.html`
- Privacy Policy: `https://jitu-bhai-27.github.io/Prompt-Card-Legal/privacy.html`
- Terms of Use: `https://jitu-bhai-27.github.io/Prompt-Card-Legal/terms.html`

> If you pick a different repo name, update `SITE_BASE_URL` in
> `android-native/app/src/main/java/com/promptcard/app/ui/screens/AboutSupportScreen.kt`.
