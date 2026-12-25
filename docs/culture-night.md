# 17 SDGs Costume Challenge

## Routes

- `/17SDGs-COSTUME-RUNWAY`: Vietnamese registration, live SDG allocation and private narration editor.
- `/en/17SDGs-COSTUME-RUNWAY`: English version using the existing locale provider.
- `/admin/culture-night`: organiser dashboard, using the existing allowlisted Supabase admin session.
- `/api/culture-night`: public allocation GET, private GET with management code, registration POST and narration PATCH.
- `/api/culture-night/live`: public-only SSE allocation updates approximately every two seconds, with 15-second polling fallback in the client.
- `/api/admin/culture-night`: authenticated management API; `/export` downloads Excel.

Entry points are on the homepage, the Culture Night agenda session, and the existing admin sidebar.

The old `/culture-night` and `/en/culture-night` URLs permanently redirect to the new form URLs. Admin and API URLs remain unchanged. Delegates choose a count of 1–3 SDGs, then register and draw in one action. The database randomly assigns that many available goals; there is no preview or delegate reroll. Each chapter may have at most 3 performers on stage.

## Database deployment

Migration `db/migration/V12__culture_night_costume_challenge.sql` adds isolated `culture_*` tables and functions. It does not alter ticketing, payment or game tables. Do not edit previously applied migrations.

V13 enforces the revised 1–3 performer limit for new registrations and participant-count edits at database level, alongside public/admin API validation. Existing entries above 3 are preserved and may still update narration or be cancelled. The COC must review these entries and reduce the count to at most 3 when editing. No existing count is silently changed.

V14 preserves existing allocations and changes new registration to a server-side random draw. The old transactional implementation is renamed `culture_run_internal` and its service-role execution privilege is revoked; only the new wrapper is exposed. It validates `sdg_count`, rejects supplied `sdgs`, locks the settings row, and samples the available pool with `ORDER BY random() LIMIT count` before committing through the existing transaction. Admins can still adjust goals deliberately. Apply V14 before serving the updated frontend.

Before deploying the app against the intended database:

```powershell
pnpm db:info
pnpm db:migrate
pnpm db:validate
```

Check that applied migration checksums match the target database and that V12–V14 are pending as appropriate before migrating. The work session applies migrations only to disposable local test databases, not the real event database. Existing `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_EMAILS` are reused. No new production secret is needed.

New registrations are enabled by default, with no opening, closing or narration deadline. The admin can disable registration or configure UTC+7 opening and closing times. Narration remains editable after the registration window closes. Rehearsal starts unset; scoring remains labelled proposed until the admin confirms it.

## Allocation and data access

Every mutation locks the singleton settings row. Each registration and its 1–3 SDG allocations commit together. Unique constraints enforce one active registration per chapter and one owner per SDG. Concurrent draws use disjoint goals when the pool is sufficient. When too few goals remain, the entire request rolls back with `SDG_UNAVAILABLE` and the user can select a smaller count. Admin reallocations use the same transaction. Cancellation retains the private registration/narration and releases all SDGs; the chapter can register again.

The decorative reel, rotating colour ring, staggered card reveal and confetti never choose goals. Only committed server results appear on the revealed cards. The private management code is saved immediately on success, before the animation finishes, so reloading restores the same entry. The animation supports `prefers-reduced-motion`, announces status without announcing changing reel images, and makes no sound.

Public state contains chapter IDs/names/logos, SDG ownership and public settings only. It never contains contact names, phone numbers, narration or edit-token hashes. All tables have RLS enabled and no anon/authenticated privileges. Only the server's service role can execute the RPC; the Next admin API additionally verifies the existing admin session and same-origin writes. Registration and editing reuse the established rate limiter.

Registration returns a 256-bit random management code. Only its SHA-256 hash is stored in the database. The private code is stored on the delegate's device and can be copied for later use; it is never placed in a URL. The representative may update only the Vietnamese/English narration, not SDGs or contact data. The organiser can edit all allowed registration fields, change SDGs, rotate a lost code, cancel a registration, reorder performances, set logos, and export narration. Admin mutations are audited. A closed private session removes the cached code from that browser.

There is no phone OTP or automatic verification of chapter representation. The COC resolves a lost code or an incorrectly claimed chapter through the authenticated dashboard. Do not share management codes publicly.

## Content needing COC confirmation

- Confirm the proposed 30/30/25/15 scoring and no points for selecting more SDGs. Until confirmed, the public rubric is explicitly labelled proposed.
- Confirm rehearsal time. The proposal is 16:00 on 15 January 2027; this is shown only to the admin as a proposal, not published as a confirmed time.
- Supply approved logos for the 16 chapters other than JCI Thăng Long. Until supplied, cards show the chapter name and a neutral text placeholder. The admin can set `/images/...` paths or approved HTTPS image URLs.
- Review the 17 eligible chapters, taken from the first 17 entries in the existing COC chapter list. Junior and Senator are not selectable.
- Decide opening/closing times if needed. No deadline has been invented.
- With 17 exclusive SDGs and up to 3 per chapter, fewer than 17 chapters may be able to register.

Official UN icons are stored locally under `public/images/sdgs`; source and usage notes are in that folder. No video, soundtrack or costume-image upload is requested or generated.

## Verification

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

Set `CULTURE_PG_BIN` and `CULTURE_TEST_PORT` if needed. The scripts create uniquely named disposable databases and drop only databases they created. The first run requires the local cluster to contain the `anon`, `authenticated`, and `service_role` test roles; the PostgreSQL test script prepares these roles.

The SQL suite checks legacy allocations and migrations, simultaneous random draws, final-pool exhaustion, same-chapter races, 1–3 SDGs, forged goal IDs, performer limits, invalid consent, private-token access, script updates, public privacy, atomic admin conflicts, ordering, code rotation, cancellation/rebooking, registration windows, and denied role access including the internal manual RPC.

The HTTP suite requires a completed production build. It starts an isolated Next server on `localhost:3017` and a local PostgREST/auth fixture on `127.0.0.1:55438`. Actual culture RPCs run in PostgreSQL; existing admin authentication is exercised with an allowlisted test user, while the pre-existing rate RPC is stubbed as allowed. It verifies public VI/EN pages, guest/admin permissions, same-origin protection, concurrent registration, private narration, SSE updates, Excel export, cancellation, and admin-page redirects. `--preview` keeps only this disposable preview running until stdin is received.
