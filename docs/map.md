# Codebase map

Where things live, so you can open the right file instead of grepping. Paths are from
`src/`. If you move or rename something listed here, update this file in the same change.

## Pages → files

Player app (`routes/_app.tsx` is the shell: header, glass bottom nav, offline banner).

| URL                        | Route file                                     | Main pieces                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                        | `routes/index.tsx`                             | redirects to `/sessions`                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `/sessions`                | `routes/_app/sessions.tsx`                     | `components/session-card.tsx` (card + quick Join, login prompt; live card opens `RecordMatchDialog`)                                                                                                                                                                                                                                                                                                                                                          |
| `/sessions/:id`            | `routes/_app/sessions_.$id.tsx`                | `features/sessions/rsvp-buttons.tsx` (bottom join/leave/top-up button), `features/sessions/roster-manage.tsx` (host tools), `features/matches/session-matches.tsx`, `features/admin/lock-session-form.tsx` (Finalize), `features/admin/edit-session-toggle.tsx`                                                                                                                                                                                               |
| `/sessions/:id/<junk>`     | `routes/_app/sessions_.$id.$.tsx`              | redirects mangled shared links to the clean URL                                                                                                                                                                                                                                                                                                                                                                                                               |
| `/sessions/new`            | `routes/_app/sessions_.new.tsx`                | `features/admin/session-form.tsx` (hosts create here)                                                                                                                                                                                                                                                                                                                                                                                                         |
| `/leaderboard`             | `routes/_app/leaderboard.tsx`                  | `features/matches/leaderboard.tsx` (tabs: Attendance · Top players · Top teams; `attendance-board.tsx`), `features/badges/badge-chips.tsx` (badge tags under names)                                                                                                                                                                                                                                                                                           |
| `/wallet`                  | `routes/_app/wallet.tsx`                       | `features/topup/topup-dialog.tsx`, `features/withdrawal/withdrawal-dialog.tsx`                                                                                                                                                                                                                                                                                                                                                                                |
| `/topup`                   | `routes/_app/topup.tsx`                        | redirects to `/wallet`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `/profile`                 | `routes/_app/profile.tsx`                      | `features/profile/profile-header.tsx` (tap photo to upload, pencil to rename; `avatar-cropper.tsx` drag/zoom crop screen (react-easy-crop), `avatar.ts` crops to 256px JPEG in the browser), `features/profile/phone-form.tsx` (inline under the name in the header card; everyone's WhatsApp number; admins see it, hosts' is shown to players), `notification-toggle.tsx` (bell icon, top-right of the header card), `features/auth/sign-out-button.tsx`, `features/badges/badge-shelf.tsx` (the Badges medals; tap → `award-screen.tsx` popup) |
| `/faq`                     | `routes/_app/faq.tsx`                          | `features/faq/content.ts` (all questions/answers), `faq-list.tsx` (tap-to-expand), `help-link.tsx` (the small "?" icon; `/faq?q=<id>` opens one answer). "?" links live on Wallet, "Your guests" and the leave dialog; the entry row is on Profile                                                                                                                                                                                                            |
| `/login`, `/auth/callback` | `routes/login.tsx`, `routes/auth/callback.tsx` | `features/auth/login-buttons.tsx` (Google via Supabase)                                                                                                                                                                                                                                                                                                                                                                                                       |

First sign-in: `/welcome` (`routes/welcome.tsx`, no header or nav; `?step=about|install|notify|done`),
built from `features/onboarding/*`. `routes/auth/callback.tsx` sends new accounts there
(`createSessionFn` returns `isNewUser`); `first-run.ts` decides which steps apply on this phone.
The same folder has `get-started-card.tsx` (the checklist on Sessions).

Admin mode (`routes/_console.tsx` is the shell, `components/admin-nav.tsx` has the phone tab
bar, desktop sidebar and "Switch to playing"; ADMIN only). `/admin` redirects to `/admin/today`.
The to-do counts come from `features/admin/todo.ts`, which the Today page also lists from; the
player app's Admin tab uses the same rules in `fetchCurrentUserFn`, so change both together.

| URL | Route file | Main pieces |
| --- | --- | --- |
| `/admin/today` | `routes/_console/admin/today.tsx` | to-do list, today's games, club tools; week table + surplus on desktop |
| `/admin/sessions` | `routes/_console/admin/sessions.tsx` | `features/admin/session-list.tsx` (rows + `SessionActionCard`), `session-status.ts` (what needs action). `?show=action\|upcoming\|past` |
| `/admin/sessions/:id` | `routes/_console/admin/sessions_.$id.tsx` | `add-player-form`, `session-actions-menu` (⋯: copy link, duplicate, delete), `lock-session-form`, `features/sessions/roster-manage.tsx` |
| `/admin/sessions/new` | `routes/_console/admin/sessions_.new.tsx` | `features/admin/session-form.tsx` (same form as hosts) |
| `/admin/money` | `routes/_console/admin/money.tsx` | `features/finance/review-cards.tsx` (approve top-ups, pay withdrawals, approve all), `tables.tsx` (history, expenses). `?show=review\|topups\|payouts\|expenses`. `/admin/topups` redirects here |
| `/admin/finance` | `routes/_console/admin/finance.tsx` | full summary, cash flow, CSV exports (opened from the surplus card on Money) |
| `/admin/members`, `/admin/members/:id` | `routes/_console/admin/members*.tsx` | `features/members/member-sheet.tsx` (phone action sheet), `adjust-balance-dialog.tsx`, `toggle-host-button.tsx` |
| `/admin/courts` | `routes/_console/admin/courts.tsx` | add/remove venues |

API routes (`routes/api/`): `avatar.ts` (profile photo upload → public `avatars` bucket), `upload.ts` (receipt upload, 2 MB photos, to the private
`receipts` bucket), `receipts.$id.ts` (admin "View receipt" → 60 s signed link),
`admin/export.ts` (CSV), `cron/cleanup-receipts.ts` (daily, deletes receipts > 60 days;
see `vercel.json`), `dev-login.ts` (local-only sign-in picker, 404 in production; see
`docs/env.md` → Local dev server). Receipt rules: `features/topup/receipt.ts`.

## Server functions (`features/<area>/server.ts`)

| Area         | Functions                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sessions`   | `fetchSessionsFn`, `fetchSessionDetailFn`, `rsvpFn` (join / waitlist / leave / late-cancel request), `withdrawLateCancelFn`                                                                                                                                                                                                                                                                                         |
| `admin`      | courts (`fetchCourtsFn`, `createCourtFn`, `deleteCourtFn`), sessions (`createAdminSessionFn`, `updateAdminSessionFn`, `deleteSessionFn`, `lockSessionFn` = Finalize, `fetchSessionTemplateFn` = prefill/duplicate), roster (`addPlayerFn`, `removePlayerFn`, `resolveLateCancelFn`, `promoteWaitlistFn`), top-ups (`fetchAdminTopUpsFn`, `confirmTopUpFn`, `rejectTopUpFn`), `fetchMembersFn`, `fetchMemberNamesFn` |
| `matches`    | `fetchSessionMatchesFn`, `fetchLeaderboardFn`, `fetchAttendanceBoardFn`, `createMatchFn`, `submitMatchResultFn`, `respondToMatchFn`, `deleteMatchFn`                                                                                                                                                                                                                                                                |
| `topup`      | `fetchTopUpsFn`, `createTopUpFn`                                                                                                                                                                                                                                                                                                                                                                                    |
| `withdrawal` | `fetchWithdrawalsFn`, `fetchWithdrawableFn`, `fetchSavedPaymentDetailsFn`, `createWithdrawalFn`, `fetchAdminWithdrawalsFn`, `confirmWithdrawalFn`, `rejectWithdrawalFn`                                                                                                                                                                                                                                             |
| `wallet`     | `fetchWalletFn`                                                                                                                                                                                                                                                                                                                                                                                                     |
| `finance`    | expenses CRUD + `markExpensePaidFn` / `markExpenseReimbursedFn`, `createManualAdjustFn`, `fetchFinanceSummaryFn`, `fetchCashFlowFn`                                                                                                                                                                                                                                                                                 |
| `members`    | `fetchMemberDirectoryFn`, `fetchMemberDetailFn`, `setMemberRoleFn` (player ↔ host)                                                                                                                                                                                                                                                                                                                                  |
| `profile`    | `fetchProfileFn`, `savePushSubscriptionFn`, `clearPushSubscriptionFn`, `updatePhoneFn`, `updateNameFn`, `removeAvatarFn`, `fetchPlayedDaysFn`                                                                                                                                                                                                                                                                       |
| `auth`       | `createSessionFn` (sets auth cookies), `signOutFn`, `fetchCurrentUserFn`                                                                                                                                                                                                                                                                                                                                            |
| `badges`     | `fetchMyBadgesFn`, `fetchBadgeChipsFn`                                                                                                                                                                                                                                                                                                                                                                              |

Each has a matching `xxxQueryOptions`. Zod schemas for every mutation are in `lib/validations.ts`.

## Shared logic (no UI)

| File                                 | What                                                                                                                        | Bundle          |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `features/sessions/rules.ts`         | `LATE_CANCEL_WINDOW_MS`, `isLateCancel`, `waitlistOrder`, `canManageSession`                                                | client-safe     |
| `features/sessions/roster.ts`        | `takeDeposit`, `refundDeposit`, `heldDeposit`, `payerOf` (sponsor pays for guests), `promoteFromWaitlist`, `approverTokens` | **server-only** |
| `features/sessions/guests.ts`        | `applyGuestChanges` (bring/remove friends in one transaction)                                                               | **server-only** |
| `features/profile/streak.ts`         | weekly streak maths, month calendar grid (Malaysia days, Mon–Sun weeks)                                                     | client-safe     |
| `features/matches/logic.ts`          | match states, score rules, month helpers, `buildStandings`                                                                  | client-safe     |
| `features/matches/queries.ts`        | match loading, push targets                                                                                                 | **server-only** |
| `features/matches/attendance.ts`     | attendance board sorting + join-time formatting                                                                             | client-safe     |
| `features/badges/logic.ts`           | `computeBadgeNumbers`: every badge number for every member, from raw rows                                                   | client-safe     |
| `features/badges/queries.ts`         | `loadBadgeNumbers` (reads attendances, sessions, matches, users)                                                            | **server-only** |
| `features/admin/session-template.ts` | `templateFromSession` (prefill for new sessions)                                                                            | client-safe     |
| `features/finance/format.ts`         | `computeFinanceSummary`, expense labels                                                                                     | client-safe     |
| `lib/guards.ts`                      | `Result<T>`, `requireAdmin`                                                                                                 | server-only     |
| `lib/wallet.ts`                      | `adjustBalance` (atomic ± balance), `lockSession` (serializes roster changes)                                               | server-only     |
| `lib/push.ts` / `lib/push-client.ts` | every `send…Notification` / browser subscribe                                                                               | server / client |
| `lib/google-sheet.ts`                | append approved top-ups/withdrawals to the Sheet                                                                            | server-only     |
| `lib/supabase.ts`                    | receipt upload / signed link / delete; profile photo upload (`avatars` bucket)                                              | server-only     |
| `lib/utils.ts`                       | `cn`, `CLUB_TIME_ZONE`, `formatCurrency`, `formatSigned`, `formatDate(Time)`, `formatDay`, `formatClock`, `formatWhen`                                                                | client-safe     |
| `lib/phone.ts`                       | `whatsAppLink` (host contact)                                                                                               | client-safe     |
| `middleware/auth.ts`                 | `sessionMiddleware`, `verifyAccessToken` (Supabase JWKS, or the e2e secret)                                                 | both            |

`lib/supabase-server.ts` and `lib/supabase-client.ts` are unused leftovers from the
Next.js version.

## Shared UI

- `components/glass-bar.tsx`: the floating tab bar (player app and admin mode).
- `components/empty-state.tsx`, `status-screens.tsx` (404 + error page), `offline-banner.tsx`,
  `filter-chips.tsx`, `search-field.tsx`. Counts are `CountBadge` in `components/ui/badge.tsx`.
- `features/sessions/no-balance-sheet.tsx`: "Not enough balance" when joining.
- `lib/install.ts`: Add to Home Screen prompt and "is it installed". `lib/last-player-tab.ts`.
- `features/sessions/guests-panel.tsx`: `GuestsSection` ("Your guests" + the Bring a friend sheet).
- `features/sessions/roster-manage.tsx`: `LateCancelRequests`, `WaitlistPanel`,
  `AddWalkInButton`, `RemovePlayerDialog`. Used by both the session page and the console.
- `features/matches/controls.tsx`: `PersonAvatar`, `AvatarStack`, `ScoreStepper`, `Segmented`.
- `components/copy-icon.tsx`: copy → tick icon. `features/sessions/join-celebration.tsx`: join burst.
- `components/ui/*`: shadcn. Toasts are `sonner` (`components/ui/sonner.tsx`).

## Data (`db/schema.ts`)

`users` (role, `balance`, `fcmToken` = push subscription, phone, `isGuest`/`sponsorId` for guests) · `sessions` (`minBalance` =
deposit, `status` OPEN/LOCKED) · `attendances` (YES/NO/WAITLIST + late-cancel fields) ·
`ledger` (every wallet movement, typed) · `top_up_requests`, `withdrawal_requests` ·
`expenses` (real cash out, separate from wallets) · `courts` (saved venues) · `matches`,
`match_players` · `settings`.

Feature rules: `docs/sessions.md` (sessions, deposits, waitlist, late cancels) and
`docs/matches.md` (matches, leaderboard) and `docs/badges.md` (badges).
