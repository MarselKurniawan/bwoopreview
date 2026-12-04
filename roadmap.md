# Admin data completeness
- [x] Make admin balance adjustments atomic and recorded in transaction history, with retry deduplication and checked errors.
- [x] Remove false claim success states and route the legacy claim helper through the protected atomic credit RPC.
- [ ] Verify a successful adjustment and claim end-to-end. Blocker: no designated test member; rollback-only database test lacks protected-function access.
- [ ] Audit the reported Rp20,000 adjustment and missing claim. Blocker: member phone number not supplied.
- [x] Fix the all-history timeout while preserving exact totals and all four filters; authenticated integration tests pass.
- [x] Reduce admin loading work; signed-in panel loads in about 4 seconds and filter changes in about 1.3 seconds in testing.
## Commission and lucky wheel
- [x] Remove upline purchase-price comparison, retaining active-product eligibility; tests pass and function deployed.
- [x] Grant one spin per referred member after their first product purchase, regardless of price; rollback-only database tests pass.
- [x] Replace gift boxes with an animated wheel; signed-in spin displays prize and decrements tickets from 12 to 11.

- [x] Remove row caps and estimated-count truncation from member lists, history and exports.
- [x] Remove admin history type filters and provide all-record server pagination.
- [x] Keep gateway totals independent of the visible transaction page.
- [x] Validate complete pagination with 3,674 members and 150,253 transactions; preview build passes.
- [x] Verify live admin pagination after sign-in, including all four filters and the last of 4,061 pages, without runtime errors.