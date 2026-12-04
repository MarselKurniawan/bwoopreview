# Data access
- Fetch complete exports and member history in bounded parallel pages until exhaustion, never using estimated counts or hard row caps; partial results must not be reported as complete.
- Load admin transaction history through server-side pagination with an exact count and stable created_at/id ordering; summary cards must use all-time data independently of the visible page.
- Use role-checked admin RPCs for history and gateway aggregates with matching transaction indexes, so exact counts avoid per-row RLS overhead and dashboard loads do not download all gateway history.
# Referral rewards
- Apply admin balance adjustments and profit claims through authenticated atomic RPCs that lock profiles and write ledger entries together; never advance a claim or replace a stale balance separately from its credit.
- Share commission active-contract checks with the deployed referral function and tests so expiry and eligibility stay consistent.
- Award referral spin tickets from successful purchase transactions with per-invitee locking; redeem them through an authenticated atomic RPC so rewards and ticket consumption cannot diverge.

# Page composition
- Share the photographic introduction between the public landing and signed-in home through WelcomeHero, while keeping account actions and private data in Home; this keeps the welcome experience consistent without exposing private data.
