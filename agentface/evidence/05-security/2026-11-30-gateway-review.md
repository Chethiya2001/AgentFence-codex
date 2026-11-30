# Gateway security review

- Status: manually reviewed
- Confirmed and remediated: approved requests were not executable; repeat execution could call the mock adapter more than once.
- Mitigation: administrator-only, tenant-scoped approval decisions; expiry checks; approval-to-request argument-hash binding; atomic request-state claim before mock execution; audit events for decisions and execution.
- Remaining risk: no rate limiting and no live-database concurrency test are implemented. Production adapters need adapter-specific idempotency and outcome reconciliation.
