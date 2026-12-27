# Prompt Card

Personal library of AI prompt flash cards backed by **Supabase** (Postgres + Auth Email OTP + Edge Function rate limiting + `pg_cron` 30-day Trash purge) and deployed statically to **GitHub Pages**.

---

## Folder Map

```text
src/
  features/
    auth/          # LoginPage, AuthGate, OTP lockout math
    cards/         # CardsPage, CardItem, VirtualizedCardList, CardModal, MoveCardsModal,
                   # SelectionBar, CombinedPromptPanel, BulkExportModal, BulkImportModal,
                   # cardSearch (fuzzy multi-word), cardLogic
    categories/    # CategoryModal, categoryLogic
    collections/   # CollectionsPage, CollectionModal, SaveToCollectionModal, collectionLogic
    trash/         # DeletedPage, DeletedCardItem, trashLogic (30-day recovery & auto-recreate)
  services/
    supabaseClient.ts   # Reads public VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
    libraryService.ts   # Single data service layer (UI never calls Supabase directly)
    backupLogic.ts      # JSON export/import including collections & weekly backup reminder
    preferences.ts      # Local theme/view prefs + legacy browser-backup export helper
  shared/
    copy.ts             # Central UI copy & labels
    theme.ts            # Central theme token classes
    router.ts           # Hash router (#/login, #/cards, #/collections, #/deleted)
    hooks/              # useBodyScrollLock, useModalBehavior, useDoubleClickLock
    ui/                 # TopBar, Sidebar, PopoverMenu, ConfirmDeleteModal, Toast,
                        # EmptyState, SkeletonGrid, SaveStatusBadge, BackupReminderBanner, ErrorBoundary
    utils/              # clipboard & file download helpers
  types/index.ts        # Shared TypeScript interfaces
supabase/
  migrations/20261227190000_init.sql  # Tables, RLS policies, allow-list, pg_cron 30-day purge job
  functions/auth-otp/index.ts    # Single Edge Function for OTP send + verify & rate limits
  config.toml                    # Edge Function JWT setting
.github/workflows/deploy.yml     # GitHub Pages build & deploy workflow
```

---

## How to Add a Feature

1. Add or update types in `src/types/index.ts`.
2. Put pure logic (no React/DOM) in `src/features/<feature>/<feature>Logic.ts` and add a `node:test` test file.
3. Add database calls ONLY inside `src/services/libraryService.ts` (and a SQL migration in `supabase/migrations/` if schema changes).
4. Create one small React component per file in `src/features/<feature>/`, reusing `useModalBehavior`, `PopoverMenu`, `ConfirmDeleteModal`, and tokens from `src/shared/`.
5. Wire navigation in `src/shared/router.ts`, `src/shared/ui/Sidebar.tsx`, and `src/App.tsx`.

---

## Step-by-Step Setup Guide (Supabase + Brevo + GitHub Pages)

### 1. Back up your existing browser data FIRST
- Before connecting Supabase, open the app where your old browser data lives and click **Export existing browser backup (.json)** (or **Bulk export → Export all**).
- Save the downloaded `.json` file somewhere safe—it includes cards, categories, sub-categories, and collections.

### 2. Create Supabase Project & Run SQL
1. Create a new project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** → paste `supabase/migrations/20261227190000_init.sql` (or push to `main` with Supabase GitHub Integration **Working directory** left empty/`root` to auto-apply it).
3. Add your real allowed emails in **Table Editor → `allowed_emails` → Insert row** (do **not** commit real emails to Git).
4. Run the query. Confirm:
   - Tables created: `allowed_emails`, `auth_rate_limits`, `categories`, `cards`, `collections`, `collection_cards`, `library_meta`.
   - RLS is enabled on every table.
   - `pg_cron` job `purge-deleted-prompt-cards` is scheduled daily.

### 3. Create Users & Disable Public Sign-up
1. Go to **Authentication → Providers → Email**:
   - Enable Email provider.
   - Turn **OFF** "Allow new users to sign up" (public sign-up disabled).
   - Set **Email OTP Expiration** to `600` seconds (10 minutes).
2. Go to **Authentication → Users → Add user → Create new user**:
   - Add each allowed email address manually (matching `public.allowed_emails`).
3. Go to **Authentication → Email Templates → Magic Link / Email OTP**:
   - Ensure the template displays `{{ .Token }}` (the 6-digit login code).

### 4. Configure Brevo Custom SMTP
1. In Brevo, verify your sender email/domain and create an **SMTP key**.
2. In Supabase Dashboard → **Project Settings → Authentication → SMTP Settings**:
   - Enable **Custom SMTP**.
   - Host: `smtp-relay.brevo.com`, Port: `587`, User: your Brevo SMTP login, Password: your Brevo SMTP key.
   - Sender email: your verified Brevo sender address.

### 5. Deploy the `auth-otp` Edge Function & Rate Limits
1. Install Supabase CLI (`npm i -g supabase`) and log in: `supabase login`.
2. Link your project: `supabase link --project-ref <YOUR_PROJECT_REF>`.
3. Set the allowed browser origin secret so CORS stays locked to your GitHub Pages site:
   ```bash
   supabase secrets set ALLOWED_ORIGIN=https://<your-username>.github.io
   ```
4. Deploy the function:
   ```bash
   supabase functions deploy auth-otp --no-verify-jwt
   ```
5. Rate limits enforced automatically by `auth-otp`:
   - Disallowed email returns only `"Wrong email ID"`.
   - 3 failed attempts → 60s lock → 3 more → doubling lock (`60, 120, 240...`), tracked by **IP and email** on the server.
   - 60s resend wait between OTP emails.
   - Counters reset on successful sign-in.

### 6. GitHub Variables & GitHub Pages
1. Push this repo to GitHub on branch `main`.
2. Go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase public anon/publishable key
   *(Never add service role keys, SMTP keys, or email addresses here.)*
3. Go to **Settings → Pages → Source** → select **GitHub Actions**.
4. Push to `main` (or trigger **Actions → Deploy Prompt Card to GitHub Pages** manually).
5. Hash routing (`#/cards`, `#/collections`, `#/deleted`, `#/login`) ensures refreshing any page never returns 404.

### 7. Import Your Backup & Compare Counts
1. Open your deployed site and sign in with your allowed email + 6-digit OTP code.
2. Open **Bulk import** → upload the `.json` backup saved in Step 1 → confirm the card/category/collection counts match → click **Import**.

---

## Common Problems & Fixes

- **Login says "Wrong email ID" for my own email:**
  Verify the exact lowercase email exists in BOTH `public.allowed_emails` AND **Authentication → Users**.
- **OTP email never arrives:**
  Check Brevo SMTP sender verification, Brevo logs, and Supabase Auth rate limits. Ensure the email template includes `{{ .Token }}`.
- **Page loads blank on GitHub Pages:**
  Check **Actions → Build** logs and confirm `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set as Repository Variables (not Secrets, or pass via workflow `vars`).
- **Locked out while testing:**
  Clear your test row in SQL Editor: `DELETE FROM public.auth_rate_limits;`
- **Need to verify tests locally:**
  Run `npm run lint`, `npm run build`, and `npx tsx --test src/lib/tests/*.test.ts`.
