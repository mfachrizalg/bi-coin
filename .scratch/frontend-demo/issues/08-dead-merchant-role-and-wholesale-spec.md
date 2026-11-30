# Dead `merchant` role and `wholesale_bank` spec entry
Status: ready-for-agent
Tag: hygiene

`middleware/auth.go` still defines `RoleMerchant`, `handlers/docs.go` serves a Merchant spec, and `backend/docs/api/generate_specs.mjs` lists `wholesale_bank`, which has no role and no spec file. The merchant category is rejected on the ledger (`ledger_cdd_test.go`).

Fix: remove the role, its spec and the generator entries together, and update `routes_test.go`. Do it in one change so the role matrix stays consistent.

## Comments
