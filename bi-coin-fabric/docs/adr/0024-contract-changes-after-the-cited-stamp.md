# Contract changes after the cited stamp

## Status

Accepted (2026-11-30). Applies ADR 0013 (rules 2, 5 and 6) to the changes made for the frontend demo. No benchmark is re-run.

## Context

The cited evidence is one stamp, run-20261128-02, produced from commit 47a7ddf. It holds the correctness results (29/29, 222/222, 20/20, 38/38) and the fixed-ladder transfer run (ADR 0022).

The frontend demo work then changed files inside the measured surface of ADR 0013 rule 2 (`backend/`, `scripts/`, `network/`, `benchmark/compliance/`):

1. **Rejections.** The backend maps known chaincode business rejections to HTTP 422 with a fixed text (`backend/services/rejections.go`). Before, every rejection was HTTP 500. An unknown failure is still 500. The payee check stays one opaque "transfer not permitted" (ADR 0019).
2. **Role key.** The application role `retail_bank` is now `distributor`. The on-chain Distributor ID stays `retail-bank`.
3. **Naming.** The word "study" is removed from messages, identifiers, file names and defaults, and `network/.env.study` is now `network/.env.network`. The artifact metadata key is `evaluation`. Readers still accept `study`, so archived stamps stay readable.
4. **Harness.** `benchmark/compliance/http-access-matrix.js` accepts HTTP 500 or 422 as a denial when the ledger state is unchanged.
5. **Application database.** The migration drops three legacy `kyc_profiles` columns that ADR 0020 made unused.
6. **Customer gateway.** Customer identities sign with an EndUser certificate but connect through the Distributor peer, because the EndUser peer holds no private data.
7. **Log text.** A failure that is not mapped now logs the endorser text.

Chaincode, endorsement policies, channel, collection definitions and the Fabric network are unchanged.

## Decision

1. Commit 47a7ddf stays the cited commit. The stamp is write-once (ADR 0013 rule 5). Its source snapshot still equals `git show 47a7ddf:<path>` for every file (rule 6), so the cited numbers remain checkable. The working tree no longer equals the measured source, and the manuscript must not describe it as if it did.
2. No run is repeated for these changes. The performance result comes from chaincode and the Fabric network, which did not change. The correctness result of the HTTP layer (the access matrix) was measured with HTTP 500 as the denial status. The harness now accepts both, so the old stamp and a future stamp are both valid under the same rule.
3. The next stamp must re-pass the whole correctness suite on the new contract before any capacity or ladder number is produced (ADR 0013 rule 3). A pass confirms that the 422 mapping, the renamed role and the new identities did not weaken any denial.
4. The reader fallback for the `study` key stays until no cited stamp predates this commit. It is marked in code with `shortcut: archived stamps keep "study"; drop when no cited stamp predates this commit`.

## Consequences

- A reader who wants the code that produced the numbers checks out 47a7ddf, not the current master.
- The thesis and the paper report the measured commit's behavior. Where Bab IV describes an HTTP 500 denial it describes the measured surface. The current API returns 422 for the same denial.
- The live frontend check (`roles`, `backend`, `cdd-flow`, `demo-path`) is not benchmark evidence. It shows that the demo path works on the kept ledger (`.scratch/frontend-demo/spec.md`).
- The cost of this decision is that the demo shows behavior (HTTP 422) that no stamp has measured. The next stamp closes that gap.
