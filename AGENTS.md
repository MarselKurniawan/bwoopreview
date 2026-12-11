# Data access
- Fetch complete exports and member history in bounded parallel pages until exhaustion, never using estimated counts or hard row caps; partial results must not be reported as complete.
- Load admin transaction history through server-side pagination with an exact count and stable created_at/id ordering; summary cards must use all-time data independently of the visible page.
- Use role-checked admin RPCs for history and gateway aggregates with matching transaction indexes, so exact counts avoid per-row RLS overhead and dashboard loads do not download all gateway history.
# Referral rewards
- Apply admin balance adjustments and profit claims through authenticated atomic RPCs that lock profiles and write ledger entries together; never advance a claim or replace a stale balance separately from its credit.
- Share commission active-contract checks with the deployed referral function and tests so expiry and eligibility stay consistent.
- Award referral spin tickets from successful purchase transactions with per-invitee locking; redeem them through an authenticated atomic RPC so rewards and ticket consumption cannot diverge.

# Page composition
- Keep Home fund actions independent of balance presentation, and hide the shared header balance on Home, so removing balance copy never removes deposit or withdrawal access.
- Keep the public landing independent from the signed-in Home; welcome-page changes must not replace account dashboard content.
- Use the shared modal-shell and modal-heading styles with semantic colors for all dialogs; consistent surfaces and tab treatments must work in both themes without altering transaction logic.

- Share CompanyStory between the public About page and account dialog so both use one brand presentation without invented office photos.
- Grant admin spin tickets through the role-checked, request-idempotent admin_grant_spin_tickets RPC; do not grant from client inserts.
- Keep withdrawal fields scrollable and validate the explicitly selected tax tier against its amount range using the shared withdrawal helper, so a lower rate cannot be used outside its range.
