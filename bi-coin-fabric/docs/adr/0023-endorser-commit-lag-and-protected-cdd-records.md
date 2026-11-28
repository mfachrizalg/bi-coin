# Endorser commit lag and protected CDD records

## Status

Accepted (2026-11-28). Explains why the benchmark harness has a commit barrier (ADR 0022, decision 8). The product-side fix is open as an issue.

## Context

`ProtectSubject` sets a key-level (state-based) endorsement policy on each CDD control record (ADR 0018). A key-level policy survives a majority lifecycle change of the chaincode definition. Every later write that touches the record first calls `requireProtected` (`chaincode/controls/controls.go:792-799`). If the endorsing peer has no validation parameter for the key, it returns `effective control record is not protected` and the endorsement fails closed.

The backend submits through the Fabric Gateway. `contract.Submit` (`backend/services/study_ledger.go:161`) returns when the gateway peer has committed the block. The next step may be endorsed by the other org's peer, and that peer can still be one block behind. It then sees the record without its validation parameter, or hashes a private collection value that is not yet there, and the endorsement fails (`private collection hash mismatch`).

The third campaign (run-20261128-01) died this way during transfer fixture preparation. The CentralBank and Distributor peers committed blocks 44813 and 44814 in lockstep, and the failures were endorsement errors, not concurrency-limit errors.

The checks that pass today mask the problem:

- `scripts/smoke-test.js` waits for both peers before it reads, so a fast follow-up never runs.
- The chaincode stub in `chaincode/controls/cdd_sederhana_test.go:48-57` sets the protection flag synchronously, so no unit test sees a lagging peer.

## Decision

1. **Harness.** Test-data preparation passes a commit barrier after every backend write (`benchmark/compliance/peer-heights.js`). It polls `qscc GetChainInfo` on `peer0.centralbank` and `peer0.distributor`, takes the highest height from a fresh poll, and waits until both peers are at or above it. It fails the preparation if a peer does not catch up within 60 s. The fixture record and `capacity.json` keep the number of writes, the number that had to wait, and the total and longest wait.
2. **Product.** Unchanged in this ADR. The proper fix is for the backend to wait for the commit on every endorsing org, or to retry an endorsement that fails on a stale record. It is filed as an issue.
3. **Measured traffic.** The barrier covers setup only. The measured window sends transfers from a prepared pool, and each transfer touches records that were committed long before, so it is not exposed to this race.

## Consequences

- A fast user flow (protect a subject, then act on it within one block interval) can still fail closed on a lagging endorser. This is a product limitation, stated in Bab V.
- The barrier reads the block-store height. A peer's state database can trail its block store by a few milliseconds, so the barrier narrows the race and does not remove it. `retrySetup` still retries a setup write that returns HTTP 500.
- A setup run is slower. The barrier statistics show by how much.

## Verification

- `peer-heights.test.js`: in-sync peers return after one poll, a lagging peer is waited for, and a peer that never catches up fails the barrier.
- `prepare-fixtures.test.js`: every pool setup write calls the barrier, and the fixture record keeps the statistics.
- Evidence run: `capacity.json` has a `commit_barrier` block, and the smoke ladder shows zero `fixture-error`.
