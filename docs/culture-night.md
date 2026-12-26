# 17 SDGs Costume Challenge

## Routes

- `/17SDGs-COSTUME-RUNWAY`: Vietnamese registration, live SDG allocation and private narration editor.
- `/en/17SDGs-COSTUME-RUNWAY`: English version using the existing locale provider.
- `/admin/culture-night`: organiser dashboard, using the existing allowlisted Supabase admin session.
- `/api/culture-night`: public allocation GET, private GET with management code, registration POST and narration PATCH.
- `/api/culture-night/live`: public-only SSE allocation updates approximately every two seconds, with 15-second polling fallback in the client.
- `/api/admin/culture-night`: authenticated management API; `/export` downloads Excel.

Entry points are on the homepage, the Culture Night agenda session, and the existing admin sidebar.

The old `/culture-night` and `/en/culture-night` URLs permanently redirect to the new form URLs. Admin and API URLs remain unchanged. Delegates manually select 2–3 distinct SDGs from all 17. Different chapters may choose the same goals; no goal is disabled because another chapter selected it. Each chapter may have at most 3 performers on stage.

The complete performance, including narration, must last no more than **2 minutes (120 seconds)**. V18 enforces the revised minimum of 2 SDGs for new registrations and admin edits. Existing entries with one SDG are retained and can still save narration, be cancelled or have a code rotated; the COC should review them against the revised rules. V18 does not assign an extra goal automatically.

## Database deployment

Migration `db/migration/V12__culture_night_costume_challenge.sql` adds isolated `culture_*` tables and functions. It does not alter ticketing, payment or game tables. Do not edit previously applied migrations.

V13 enforces the revised 1–3 performer limit for new registrations and participant-count edits at database level, alongside public/admin API validation. Existing entries above 3 are preserved and may still update narration or be cancelled. The COC must review these entries and reduce the count to at most 3 when editing. No existing count is silently changed.

V14 originally preserved existing allocations and changed new registration to a server-side random draw. The old transactional implementation is renamed `culture_run_internal` and its service-role execution privilege is revoked; only the new wrapper is exposed. It validates `sdg_count`, rejects supplied `sdgs`, locks the settings row, and samples the available pool with `ORDER BY random() LIMIT count` before committing through the existing transaction. Admins can still adjust goals deliberately. V15 below replaces its exclusive-pool behaviour.

Before deploying the app against the intended database:

```powershell
pnpm db:info
pnpm db:migrate
pnpm db:validate
```

Check that applied migration checksums match the target database and apply pending migrations through V18 before deploying the updated form. V17 changes new registrations from random draws to explicit `sdgs` arrays; old `sdg_count` requests are rejected. V18 changes the goal range to 2–3. Existing registrations and the V16 Sheets queue are preserved. This work session applies migrations only to disposable local test databases, not the real event database. Existing `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_EMAILS` are reused. No new production secret is needed.

New registrations are enabled by default, with no opening, closing or narration deadline. The admin can disable registration or configure UTC+7 opening and closing times. Narration remains editable after the registration window closes. Rehearsal starts unset; scoring remains labelled proposed until the admin confirms it.

## Allocation and data access

Every mutation locks the singleton settings row. Each registration and its 2–3 distinct SDGs commit together. Unique constraints enforce one active registration per chapter and one copy of each SDG per registration. Every chapter independently chooses from all 17 goals; different chapters may share them. Admin edits also permit shared goals. Cancellation retains private narration and removes only that registration’s allocations; other chapters remain unaffected and the cancelled chapter may register again.

The form displays all 17 selectable goal cards, a 0–3 counter and removable selected-goal chips. At the limit, unselected cards are disabled until a selection is removed; another chapter's choices never disable a card. Registration stores the exact selected IDs without random assignment or a reveal animation. The success screen appears immediately after saving. The guide groups the rules into key limits, three participation steps, shared-goal guidance, scoring, awards and rehearsal/contact information in both languages.

Public state contains chapter IDs/names/logos, SDG-to-chapter associations and public settings only. It never contains contact names, phone numbers, narration or edit-token hashes. All tables have RLS enabled and no anon/authenticated privileges. Only the server's service role can execute the RPC; the Next admin API additionally verifies the existing admin session and same-origin writes. Registration and editing reuse the established rate limiter.

Registration returns a 256-bit random management code. Only its SHA-256 hash is stored in the database. The private code is stored on the delegate's device and can be copied for later use; it is never placed in a URL. The representative may update only the Vietnamese/English narration, not SDGs or contact data. The organiser can edit all allowed registration fields, change SDGs, rotate a lost code, cancel a registration, reorder performances, set logos, and export narration. Admin mutations are audited. A closed private session removes the cached code from that browser.

There is no phone OTP or automatic verification of chapter representation. The COC resolves a lost code or an incorrectly claimed chapter through the authenticated dashboard. Do not share management codes publicly.

V15 (`db/migration/V15__culture_night_shared_sdgs.sql`) superseded exclusive ownership with composite primary key `(registration_id, sdg_id)`. V17 (`db/migration/V17__culture_night_manual_sdgs.sql`) now removes random assignment from the public wrapper while keeping shared-goal and admin behaviour. Each registration must select 1–3 different integer IDs from 1–17; other chapters may select the identical set. Saved entries remain unchanged. Run `pnpm db:migrate` before deploying the updated app.

## Content needing COC confirmation

- Confirm the proposed 30/30/25/15 scoring and no points for selecting more SDGs. Until confirmed, the public rubric is explicitly labelled proposed.
- Confirm rehearsal time. The proposal is 16:00 on 15 January 2027; this is shown only to the admin as a proposal, not published as a confirmed time.
- Supply approved logos for the 16 chapters other than JCI Thăng Long. Until supplied, cards show the chapter name and a neutral text placeholder. The admin can set `/images/...` paths or approved HTTPS image URLs.
- Review the 17 eligible chapters, taken from the first 17 entries in the existing COC chapter list. Junior and Senator are not selectable.
- Decide opening/closing times if needed. No deadline has been invented.
- All 17 chapters can register up to 3 SDGs independently; sharing goals does not affect eligibility.

Official UN icons are stored locally under `public/images/sdgs`; source and usage notes are in that folder. No video, soundtrack or costume-image upload is requested or generated.

## Automatic Google Sheets sync

Apply **V16__culture_night_sheets_sync.sql** using `pnpm db:migrate`. Existing Culture Night registrations are automatically queued; new registrations, narration saves, SDG/admin edits, performance reordering and cancellations update the same queue transactionally.

Reuse `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` from the event integration. Culture Night writes to a separate tab, `CultureNight` by default. Optional `GOOGLE_SHEETS_CULTURE_TAB` changes that name; it must differ from `GOOGLE_SHEETS_TAB`. The tab is created automatically. No manual Excel export/import is involved.

Public/admin writes schedule a background sync with Next `after()` so Google errors never fail a saved registration. The existing authenticated `POST /api/sheets-dispatch` job now retries both event and Culture Night queues independently; keep that job scheduled to recover from provider outages and drain the initial backfill even when no new registration arrives. It uses the existing `SHEETS_SYNC_SECRET`; there is no new secret. The response keeps the event fields and adds a `culture` result.

Rows are upserted by registration UUID, with chapter, contact, phone, performer count, SDGs, order, both narration fields, submission status and cancellation status. Writes use `RAW` so guest text is never executed as a formula. Private management codes and token hashes are never included. A worker lease plus versioned acknowledgements prevents stale writes from dropping newer updates; failures remain pending for retry.

Success notifications for copying a management code and saving narration are bilingual, dismissible toasts with a five-second timeout. Repeating the same action shows a fresh toast. Copy failures continue to offer manual copying; failed saves never show success.

## Verification commands

```powershell
pnpm test
pnpm typecheck
pnpm build
```

Real PostgreSQL integration tests use a separate local PostgreSQL 17 cluster on `127.0.0.1:55437`, user `culture_test`, never production `.env` credentials:

```powershell
node scripts/test-culture-postgres.mjs
node scripts/test-culture-http.mjs
```

Set `CULTURE_PG_BIN` and `CULTURE_TEST_PORT` if needed; `CULTURE_HTTP_BACKEND_PORT` overrides the HTTP fixture's default port 55438. For example, use 60437 and 60438 if Windows reserves the default ports. The scripts create uniquely named disposable databases and drop only databases they created. The first run requires the local cluster to contain the `anon`, `authenticated`, and `service_role` test roles; the PostgreSQL test script prepares these roles.

The SQL suite checks historical migrations, legacy-data preservation, same-chapter races, performer limits, private access, narration, ordering, cancellation and Sheets retries. After applying V17 it verifies rejection of invalid/duplicate goal IDs and old random-count requests, then registers all 17 chapters concurrently with the exact same 3 manual goals (51 associations), checks Sheets enqueueing and confirms admin edits/cancellation preserve other chapters.

The HTTP suite requires a completed production build. It starts an isolated Next server on `localhost:3017` and a local PostgREST/auth fixture on `127.0.0.1:55438`. Actual culture RPCs run in PostgreSQL; existing admin authentication is exercised with an allowlisted test user, while the pre-existing rate RPC is stubbed as allowed. It verifies public VI/EN pages, guest/admin permissions, same-origin protection, concurrent registration, private narration, SSE updates, Excel export, cancellation, and admin-page redirects. `--preview` keeps only this disposable preview running until stdin is received.
