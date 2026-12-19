# Using Sprachraum across devices

## First sign-in

1. If you have saved work, start in the **browser profile and address that already show it**. The laptop launcher normally uses [127.0.0.1:4173](http://127.0.0.1:4173/#settings). If that browser still shows the older edition, close the study tabs after loading the update and reopen it. A private [JSON backup](#recovery) is useful before moving a long history. For a new start, use [Sprachraum on GitHub Pages](https://elrayeshanteera.github.io/sprachraum/#settings).
2. Choose **Settings → Device sync**. Request a link for the email on your Supabase team account. Open that link in the browser profile that requested it. If your mail app opens an embedded browser, copy the link privately into the original browser. Never forward a login link. Wait for **Synced**.
3. Open [the hosted study room](https://elrayeshanteera.github.io/sprachraum/) on each other device, sign in the same way and allow the first online load to finish. Open **Continue** for the last unfinished activity. The self-hosted laptop can be turned off once its changes are synced. You can also use the hosted address on that same laptop.

These are separate browser storage locations. Browsers [isolate IndexedDB by origin](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy). If the original copy lives on a plain HTTP LAN address, export it there and import it into the secure site once before signing in. The app does not depend on file transfers for routine sync.

## Everyday use

- Saves go to IndexedDB before sync. Your tasks, notes, vocabulary attempts, ratings, FSRS values, corrections, accepted reports, personal words, assessments, history, preferences and last activity follow the account. Unsubmitted report text, files, transient UI selections and external AI chats stay outside sync.
- **Offline** means you can keep studying in this browser after the initial load. The service worker caches the interface, local exercises, dictionary and fonts. External media, AI services and some speech voices need their own connectivity. Use a locally installed German voice when possible.
- Sync runs after saves, on startup, reconnection, focus and returning to a tab. An open visible tab checks for changes every 30 seconds. Temporary failures retry with a growing delay. A closed or suspended browser resumes on the next open. For an immediate handoff, let the source say **Synced**. An offline device cannot send work until it reconnects.
- **Two copies need review** means there are incompatible changes, such as two different grades for the same attempt. Review both in Settings. Each has a backup button. Confirm the copy to use across devices. The other is retained locally under **Export previous copy** until another replacement. Keep regular backups if you want more versions.
- **Sign in again** means the local study book is still available, but its account session needs renewing. Signing out hides that account and keeps its pending data in this browser. Work done while signed out is separate from an existing account book. Use a trusted browser profile. Clearing private browsing or site data can erase unsynced edits.

## Recovery

**Settings → Export backup** downloads the v1 study JSON, including personal notes. Keep it private. Sign-in credentials, project keys, sync journals and server versions are excluded. **Import backup** validates the file, previews its session and rating count and asks before replacing your record. A signed-in restore propagates to the other devices. If an offline device also edited the older copy, those changes trigger a review. If you lose access to a device, restore the most recent backup on a trusted device. A new browser can also fetch the last synced copy directly after signing in.

## Hosting and service limits

The site is public. A signed-in account and [PostgreSQL row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) protect the cloud records. The browser stores an offline copy and an authentication session. Browser storage is shared by sites on the same origin. Keep control of the GitHub account and other projects served from the same hostname. No analytics, service-role key or application server is required.

- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) allow a public repository on GitHub Free, a published site up to 1 GB and 100 GB of monthly bandwidth as a soft limit. This build is roughly 3.2 MB before HTTP compression. Deployments have a 10-minute limit.
- [Supabase Free](https://supabase.com/pricing) allows two active free projects across eligible organizations. The [included allowances](https://supabase.com/docs/guides/platform/billing-on-supabase) cover 500 MB of database space per project, 5 GB of egress and 50,000 monthly active users. A free project may pause after a week of inactivity. If that happens, restore it from the [Supabase dashboard](https://supabase.com/dashboard/projects). The browser copy remains usable while the service is unavailable.
- The [built-in mail service](https://supabase.com/docs/guides/auth/auth-smtp) is restricted to team addresses and currently allows only two messages per hour per project. One link per new browser profile is normally enough. If you hit the limit, wait before requesting another. The app uses [passwordless login](https://supabase.com/docs/guides/auth/auth-email-passwordless) with [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) and automatic session refresh. Public signups are disabled.

## Maintainer setup

The live instance uses one dedicated Free project. For a separate installation, create an empty Free project, verify the plan first, and follow these steps.

1. Run the migration under `supabase/migrations` in the SQL editor or push it with the Supabase CLI. Leave `sprachraum_private` outside the exposed Data API schemas. The only app endpoints are `public.sprachraum_pull` and `public.sprachraum_push`.
2. Set the actual site URL and exact [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) as in `supabase/config.toml`. Keep the email provider enabled, turn off public registration and create a confirmed Auth user for the project team email. A dashboard login and an Auth user are separate identities.
3. Set the GitHub Actions repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the HTTPS project URL and its [publishable key](https://supabase.com/docs/guides/getting-started/api-keys). For local builds use the same names in ignored `.env.local`. Only an `sb_publishable_` key belongs in a client build. Keep database passwords, management tokens and secret keys outside Git and GitHub Pages. A build with both variables empty supports local-only study and manual project configuration in Settings.
4. Select GitHub Actions as the Pages source. Run **Publish study room** on main. The [workflow](../.github/workflows/pages.yml) tests and builds from a clean checkout, then publishes only `dist/`. Rebuild after changing variables. The app uses relative assets to support a repository subpath.

## How saves converge

The book format still uses its local revision to guard tab writes. Every account has a separate journal in the same IndexedDB store. It records the last acknowledged server revision, a common ancestor, the restore generation and any in-flight write. The first login moves the browser’s original local book into its account. A fresh device takes the server’s task IDs. Two unrelated established histories require review.

The client splits lists into pages and memory into stable buckets. It uploads only changed sections and pulls changes since the acknowledged revision. A PostgreSQL transaction locks the account head, checks the expected revision and records the operation ID. Retrying a lost acknowledgement cannot reapply that write. A racing writer pulls again and merges independent changes. Conflicting answers retain both versions for review. Device clocks never decide which copy wins.

Sync does not run the scheduler, allocate points or grade answers. Time changes FSRS eligibility. Only the existing completion and finish actions advance checkpoints and sessions. See the [learning plan](learning.md).

Run `npm test` for the study room, scheduler, offline retries, conflict handling, recovery, account isolation and connection events. Run `npm run test:db` with local PostgreSQL tools on PATH and a non-root account. The database test creates and removes a disposable cluster under `.tmp/` without accessing a hosted project.
