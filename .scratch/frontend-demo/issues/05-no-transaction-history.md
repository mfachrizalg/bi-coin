# The UI has no transaction history
Status: needs-triage
Tag: misleading

Thesis requirement FR-04 names transaction history, and the Fabric MCP exposes `get_transaction_history`. The backend has no route for it and the UI shows none. The demo shows a receipt per action and a balance, nothing older.

Decide: a read-only history route for the Auditor (`GetHistoryForKey` on the subject and wallet keys), or state in Bab IV that the prototype shows receipts only.

## Comments
