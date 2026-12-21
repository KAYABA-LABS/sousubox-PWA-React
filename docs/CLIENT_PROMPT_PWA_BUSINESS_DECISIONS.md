# Task: update the SousuBoxx user PWA for the new backend business decisions

You are working in the user-facing PWA (Next.js, `src/lib/api.ts` with `apiFetch`, Clerk auth). The SousuBoxx backend has changed to implement a new set of agreed business decisions (2026-10-28 to 2026-11-08). Bring the PWA in line with it. Some flows are broken right now: **joining a group pool fails for everyone** until item 1 is done.

## Source of truth (read-only, do not edit the backend)
The backend lives at `/Users/Yini/Desktop/expo-apps/SousuBoxx/Backend-Server/server`. When this prompt and the backend disagree, the backend wins. Read these first:
- `docs/PLATFORM_BUSINESS_DECISIONS.md` (plain-language rules) and `docs/PLATFORM_BUSINESS_DECISIONS_TECHNICAL.md` (detail)
- `../GROUP_POOLS_FRONTEND_AGENT_PROMPT.md`: group-pool contracts, including `autoChargeConsent` and §3.6 support
- `src/modules/pool/routes/group-pool.routes.ts`, `src/modules/support/routes/support.routes.ts`, `src/modules/notification/routes/notification.routes.ts`: exact routes
- `src/modules/pool/service/group-pool*.service.ts`, `src/modules/pool/service/moderator.service.ts`, `src/modules/support/service/support.service.ts`: response shapes and error codes
- `prisma/schema.prisma`: enums (`SupportTicketCategory`, `SupportTicketStatus`, notification targets)

## Business rules the UI must reflect
- **Pools are never cancelled. They PAUSE.**
  - Payouts are held and contributions continue.
  - **Template pools can now pause too:** when more than 30% of real members default (reason `DEFAULT_THRESHOLD`).
- **Defaults:**
  - A member who defaults moves to the **end of the payout order permanently**.
  - When their payout comes, any debt is deducted first.
  - While a user owes anything, they **cannot join any pool**.
- **Debt repayment:**
  - Any deposit automatically repays platform debt at **owed × 1.125** (12.5% premium) and reinstates the member's pools.
  - Payouts also repay debt first (`pool.payout_completed.debtDeducted`, plus the notification `pool.payout_debt_deducted`).
- **Tier order is Silver < Gold < Platinum.**
  - Max pools: 3 / 5 / 10. Platinum is for approved moderators only.
  - Normal promotion goes up to Gold at most.
- **Template pools:** payout intervals of 1, 4 or 7 days only. Payout order is random or by seniority (bidding is "coming later").
- **Group pools:**
  - **Joining:** the user must choose whether to be auto-charged when their join request is accepted after a delay (`autoChargeConsent`).
  - **Rejoining:** a removed or departed member cannot rejoin the same pool.
  - **Fixed rules:** the late penalty (10%) and lifelines (3 per week) are platform defaults, not moderator choices. Pool rules and economics are fixed at creation.
  - **Editing:** after creation only the name and description can be edited, and only while the pool is FORMING.
  - **Full MANUAL-order pools:** members have 24 hours to accept their slot; after that, holdouts get a random slot.
  - **Reinstated members** have no safety net. They may optionally relock their reserve, up to 3 days' worth, which gets back 1 lifeline per day's worth.
  - **Transparency lists** show member photos, and the consent notice says so.
- **Moderator eligibility** now also requires minimum contribution, reliability, trust and completion scores and total active days. Completed pools count only if the user never defaulted in them.
- **Auth:**
  - When the backend sets `AUTH_ENFORCED=true`, every request needs `Authorization: Bearer <Clerk token>`.
  - Any `:userId` in a URL must be the signed-in user's own id.
  - Errors: 401 `UNAUTHENTICATED`, 403 `FORBIDDEN_USER_MISMATCH`.

## Required changes

### 1. Fix what is broken now (do first)
- **Join requests.**
  - In `src/lib/api.ts`, `CreateJoinRequestBody` gets a required `autoChargeConsent: boolean`.
  - In `src/components/group-pools/JoinRequestDrawer.tsx`, add a required yes/no choice: "If the moderator accepts later, charge my wallet automatically?" Explain both answers: yes charges you and you join; no means the request expires and you are not charged.
  - In `src/app/pools/join/page.tsx`, add `AUTO_CHARGE_CHOICE_REQUIRED` to `DRAWER_INLINE`.
- **Rejoin.** In `src/app/pools/join/page.tsx`, add `POOL_REJOIN_NOT_ALLOWED` (409) to `BLOCKING_INLINE` with clear copy ("You left or were removed from this pool and can't rejoin it"). Keep `ALREADY_MEMBER` for current members.
- **Moderator edit page** (`src/app/moderator/pools/[id]/edit/page.tsx`):
  - Allow only **name and description**, and only while the pool is FORMING. Otherwise show the page read-only with an explanation.
  - Remove the rules and economic fields and the `CONFIG_FROZEN` handling.
  - Handle 409 `FIELD_NOT_EDITABLE`.
  - Narrow the `updateGroupPool` type in `api.ts` to `{ name?, description? }`.
- **Create pool** (`src/app/moderator/create/page.tsx`, `src/lib/groupPoolForm.ts`, `PoolConfigFields.tsx`, `GroupPoolConfigInput` in `api.ts`):
  - Remove `latePenaltyRate` and `contributionLifelines` from the input; the backend now rejects them.
  - Show them read-only as platform rules, using values from the policy or preview response, not hard-coded numbers.
  - Make clear that rules can't change after creation.
  - Keep offering only the intervals the backend policy allows.
- **Withdrawals** (`src/app/withdraw/*`, `api.requestWithdrawal`): the backend endpoint `/requestWithdrawal` **does not exist**; withdrawals (MM-03) are not built yet. Hide the entry points, or show "Withdrawals are coming soon", behind a single flag so it is easy to switch on later. Don't delete the UI.

### 2. Error codes and copy
- **`src/lib/moderatorEligibility.ts` (`ELIGIBILITY_CHECKS`):**
  - Add the 5 new codes, `CONTRIBUTION_SCORE_TOO_LOW`, `RELIABILITY_SCORE_TOO_LOW`, `TRUST_SCORE_TOO_LOW`, `COMPLETION_SCORE_TOO_LOW` and `NOT_ENOUGH_ACTIVE_DAYS`, each showing the user's value against the requirement (the snapshot now includes `stats` and an extended `required`).
  - Update `NOT_ENOUGH_COMPLETED_POOLS` copy: only pools finished without defaulting count.
  - Update the `EligibilityFailure` type in `api.ts`.
- **`src/lib/groupPoolErrors.ts` and `src/lib/copy/groupPools.ts`:**
  - Add `POOL_REJOIN_NOT_ALLOWED`, `AUTO_CHARGE_CHOICE_REQUIRED`, `FIELD_NOT_EDITABLE`, `UNAUTHENTICATED` and `FORBIDDEN_USER_MISMATCH`.
  - Add the relock codes from section 3.
- **Debt-visibility consent text:** render it from the API's notice (it now mentions photos) rather than a hard-coded string.

### 3. Group pool features
- **Relock reserve (new):**
  - In `api.ts`, add `relockReserve(poolId, userId, amount)`, which calls `POST /groupPools/:poolId/reserve/relock/:userId { amount }` and returns `{ securityReserve, contributionLifeline, lifelinesRestored }`.
  - On the group pool page, show it only to a reinstated member, with a slider or input up to 3 × the pool's daily amount and a preview of the lifelines regained.
  - Errors: `NOT_REINSTATED`, `RESERVE_FULL`, `AMOUNT_TOO_HIGH`, `INVALID_AMOUNT`.
- **Payout order acceptance:**
  - In `AcceptOrderBanner.tsx` (or wherever slot acceptance is shown), show the `orderAcceptanceDeadline` countdown and "after this your slot is assigned at random".
  - Handle the notifications `group_pool.order_acceptance_pending` and `group_pool.order_auto_assigned`.
- **Paused pools:**
  - `PausedBanner` in `GroupHealthCard.tsx` should no longer suggest the pool may be "settled" or "closed". The new message: payouts are held, contributions continue, and the pool resumes once the debt is repaid or covered by the platform.
- **Transparency lists:** render `photoUrl` (with an initials fallback) in the contribution, payout and debtor timelines.
- **`GroupPoolPreview.tsx`:** the late fee and lifelines are platform defaults. Keep showing them, labelled "platform rule".

### 4. Template pools
- `PoolStatusChip.tsx`, `src/app/pools/page.tsx` and `src/app/pools/[id]/page.tsx` must handle PAUSED for template pools. Reuse the paused banner, with a `DEFAULT_THRESHOLD` explanation: "too many members missed payments; payouts are on hold until debts are repaid".
- Any interval filter or label: 1, 4 and 7 days only. Remove or label `BIDDING` as "coming soon".
- A defaulted member's own pool view: "Your payout slot has moved to the end of the order".

### 5. Debt
- `src/app/pools/debts/page.tsx`:
  - Show the redeem amount as owed × 1.125, with a breakdown (debt + 12.5%).
  - Explain that any deposit repays debt automatically and reinstates your pools.
  - Explain that payouts repay debt first.
  - Explain that you can't join pools while you owe anything (pool limit 0).
- Payout history and receipt screens: show `debtDeducted` when present ("GHS X went to your debt").
- Join and discovery screens: when the user is in debt, block joining with a link to the debts page, rather than letting the request fail.

### 6. Support tickets (new feature)
- **Add to `api.ts`:**
  - `createSupportTicket(userId, { category, subject, message, poolId? })`: categories come from `SupportTicketCategory`, and `DISPUTE` needs a `poolId`;
  - `listSupportTickets(userId)`;
  - `getSupportTicket(userId, ticketId)`, which returns the ticket and its messages;
  - `replyToSupportTicket(userId, ticketId, { message })`.
- **Pages:**
  - ticket list, showing status OPEN / AWAITING_USER / RESOLVED / CLOSED;
  - new ticket form, with a pool picker shown for DISPUTE (or POOL);
  - thread view with a reply box, disabled when CLOSED (`TICKET_CLOSED`).
- **Entry points:**
  - settings or help;
  - a pool page ("Report a problem with this pool"), which pre-fills DISPUTE and the pool.

### 7. Inbox and notifications
- `src/app/inbox/page.tsx` currently uses local state only. Wire it to the backend:
  - `GET /notifications` (paged) and `GET /notifications/unread-count`, with mark-as-read. Take the exact routes from `notification.routes.ts`.
  - Use the unread count for the nav badge.
- **Tap targets:**
  - `SUPPORT_TICKET` opens the thread via `params.ticketId`;
  - `POOL` and group-pool targets open the pool;
  - order-acceptance notifications open the acceptance screen.

  Unknown targets fall back to the inbox.
- **Notifications that need good copy and icons:** `pool.paused`, `pool.resumed`, `pool.payout_debt_deducted`, `group_pool.join_auto_charged`, `group_pool.debt_written_off`, `group_pool.bond_low` (moderators), `user.tier_changed` (reasons PROMOTION, MODERATOR_APPROVED, MODERATOR_REVOKED), and the support-ticket reply and status notifications.

### 8. Tiers
Search for tier ordering, comparisons, colours, "next tier" and upgrade copy. Fix them to Silver → Gold → Platinum, where Platinum means "for approved moderators", and pool limits are 3 / 5 / 10.

### 9. Auth readiness
- Confirm that `setAuthTokenGetter` attaches the Clerk Bearer token to **every** `apiFetch` call, including the new ones.
- Confirm that every `:userId` used in a URL comes from `resolveUserId` (the signed-in user), never from route params or other users.
- Handle 401 `UNAUTHENTICATED` (re-auth) and 403 `FORBIDDEN_USER_MISMATCH` (generic error) globally.

## How to work
1. Read the backend sources listed above, then this repo's existing patterns (`apiFetch`, error maps, copy files, drawers, banners). Follow them.
2. Do section 1 first and confirm the app builds. Then do sections 2 to 9.
3. Every new call gets types, loading, empty and error states, and readable copy for each backend error code. Keep copy in the existing copy files.
4. Run the type check, lint, tests and build. Fix anything you broke.
5. Finish with a summary: files changed, anything left out (e.g. withdrawals hidden pending MM-03), and any mismatch you found between this prompt and the backend.
