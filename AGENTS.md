# Data access
- Fetch complete exports and member history in bounded parallel pages until exhaustion, never using estimated counts or hard row caps; partial results must not be reported as complete.
- Load admin transaction history through server-side pagination with an exact count and stable created_at/id ordering; summary cards must use all-time data independently of the visible page.
- Use role-checked admin RPCs for history and gateway aggregates with matching transaction indexes, so exact counts avoid per-row RLS overhead and dashboard loads do not download all gateway history.
# Referral rewards
- Apply admin balance adjustments and profit claims through authenticated atomic RPCs that lock profiles and write ledger entries together; never advance a claim or replace a stale balance separately from its credit.
- Share commission active-contract checks with the deployed referral function and tests so expiry and eligibility stay consistent.
- Grant spin tickets manually only through the role-checked, request-idempotent admin_grant_spin_tickets RPC; automatic referral and purchase grants must stay disabled. Redeem through an authenticated atomic RPC so rewards and ticket consumption cannot diverge.

# Payments
- Confirm MitePay deposits only through the service-role atomic RPC using the original amount and exact provider plus merchant references; member-created gateway rows and direct balance increases are rejected to prevent fabricated credits. Keep draft gateway handlers inert until the owner requests activation.

# Page composition
- Keep Home fund actions independent of balance presentation, and hide the shared header balance on Home, so removing balance copy never removes deposit or withdrawal access.
- Keep the public landing independent from the signed-in Home; welcome-page changes must not replace account dashboard content.
- Use the shared modal-shell and modal-heading styles with semantic colors for all dialogs; consistent surfaces and tab treatments must work in both themes without altering transaction logic.

- Share CompanyStory between the public About page and account dialog so both use one brand presentation without invented office photos.
- Grant admin spin tickets through the role-checked, request-idempotent admin_grant_spin_tickets RPC; do not grant from client inserts.
- Keep withdrawal fields scrollable and compute tax automatically with the shared withdrawal helper; never accept a client-selected tax tier.

- Normalize coupon entry and generation through couponCode.ts so both admin and member paths use letter-only codes.
- Admin product categories must use the same stored identifiers as catalog tabs, preserving legacy category values when editing older products.
- Prize-board animation must end on the reward returned by spin_lucky_wheel; UI artwork must never determine winnings. Admin chooses balance or physical before adding a reward: balance credits immediately, while physical prizes use admin-uploaded photos, carry zero balance value, and stay pending in transaction-backed member/admin claim history until the role-checked admin_claim_physical_prize RPC marks them claimed.
- Membership supports VIP 0 through VIP 10; VIP team counts use distinct A+B+C members with active, unexpired investments of at least Rp120,000 through vip_team_counts and is_vip_product_active. Investment triggers and app-entry sync reconcile levels in both directions against stored team/deposit thresholds, so expired or lower-value products stop qualifying.

- Reuse ProductCard for available, VIP-locked and coming-soon catalog entries; keep red styling conditional on stored promotional fields. Owned products show remaining rental days derived from the investment start and validity.
- Run due daily profit through auto-claim-profits on authenticated app entry and the hourly schedule; never reintroduce manual claim buttons or separate client-side balance/rebate writes.
- Purchase confirmation uses a rich branded header, compact product and profit panels, and duotone icons without changing transaction rules.

# Product data naming
- Use public.rentals for all current member-product reads and writes; public.investments is deprecated synchronized deployment compatibility, so do not add new callers to it. This keeps existing published clients functional during rollout.
# Account security
- Public self-service password-reset and administrator-creation functions are removed; member recovery stays admin-assisted. Admin password resets accept only a valid admin session, never a service-key header. Never grant admin from user-supplied email, phone, or metadata; only existing admins may change roles through the protected user_roles policies.

# Withdrawal security
- Submit and decide withdrawals only through request_withdrawal and admin_decide_withdrawal; trusted withdrawal_reservations lock and record the exact debit/refund once, so transaction metadata can never mint refunds. Legacy withdrawals without debit evidence may only be approved when their stored net equals gross minus tiered tax; rejecting or refunding them stays manual so unverified debits are never returned, and draft payout handlers remain inert.
