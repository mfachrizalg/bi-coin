# Tables the backend never writes
Status: ready-for-agent
Tag: hygiene

`operation_journal` and `payment_contacts` are created in `postgres_store.go` and never written (see `benchmark-ladder/01` for the journal). The kept database also holds `kyc_provider_checks`, `qris_intents` and `retail_customers` from older versions, which no code creates. They are harmless.

Fix: drop the two unused `CREATE TABLE` blocks, and add a `DROP TABLE IF EXISTS` for the three legacy tables after the user agrees, because the kept volume holds them.

## Comments
