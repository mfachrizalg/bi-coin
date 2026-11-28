# Fixed-ladder transfer benchmark

## Status

Accepted (2026-11-28). Supersedes ADR 0015 (capacity and load test protocol), ADR 0021 (CDD-path performance scope), and the measurement contract of ADR 0006. The performance protocol of ADR 0008 is superseded here as well.

## Context

ADR 0015 and ADR 0021 searched for a capacity boundary per workload, confirmed it three times, and then ran a relative load curve, over four workloads and three repeats. Three pilot campaigns showed that this design does not give a citable number:

- **Cost.** One repeat took 3.2 to 5.3 hours. About 76% of the performance phase was fixture preparation: `approve-subject` needed about 40,000 fresh subjects per repeat, and the transfer pool about 91,000 API writes.
- **No reproducibility.** `verify-subject` gave 86.5 ops/s in run-20261127-03 and 30.5 in run-20261127-05, after a single 5.2 s drain spike with zero failed transactions. Every "confirmed" write rate failed when held for 60 s. Three code versions shared one protocol hash.
- **No fixed axis.** The ADR 0021 curve levels were relative to each repeat's own confirmed maximum, so three repeats ran different absolute rates, and a repeat with no confirmed maximum had no curve.
- **Dead run.** The third campaign (run-20261128-01) died during transfer fixture preparation, from endorser commit lag (ADR 0023).

The goal is a citable reference measurement of this system on a fully disclosed configuration. A scalability prediction is out of scope.

## Decision

1. **Purpose.** Report what one retail transfer with all five CDD gates costs on one disclosed single-host configuration, at five fixed offered rates. The result is not a scalability trend and is not compared with other systems (this keeps ADR 0021, decision 3).
2. **Workload.** One: `transfer-retail`. The five CDD gates run on every transfer (ADR 0021 context). `ApproveSubject`, `VerifySubject` and `CanPay` keep their correctness checks and are no longer load-tested.
3. **Load.** A fixed ladder of 10, 25, 50, 75 and 100 ops/s, 60 s per level, in ascending order. Each level is its own Caliper launch. There is no warm-up, no search, and no confirmation round.
4. **Sender pool.** The pool is built once, for the top level (`ceil(100 × 60 × 1.05) + 1` pairs), before level 1, so that every level runs against the same ledger size. A level uses its senders once. This models retail, where many payers each pay rarely.
5. **Replication.** One evidence repeat. The spread between repeats is not measured, and the manuscript says so. Correctness and performance run in the same stamp (ADR 0013).
6. **Reporting.** Raw metrics at every level: achieved TPS, latency minimum, median, p95 and maximum, success %, failure causes, drain, and resources. No standard deviation. Each level gets one label:
   - **no-loss level:** no transaction failed or timed out.
   - **client-bound level:** no loss, but the single client delivered more than 5% below the target. Reported as "≥ X ops/s" with the caliper-client CPU.
   - **loss level:** at least one transaction failed or timed out.

   Drain is reported, never a gate. The headline is the highest no-loss level. A level with an incomplete resource record or Caliper trace is `inconclusive`. A harness failure is `fixture-error` or `configuration-error`. Neither is a result.
7. **Workers.** One Caliper worker, co-located with the network.
8. **Commit barrier.** Test-data preparation waits after every backend write until both endorsing peers (CentralBank and Distributor) report the same ledger height (ADR 0023). Product code is unchanged.
9. **Terms.** A **repeat** is one full run in its own stamp. A **level** is one 60 s window at one offered rate. A **no-loss level**, **client-bound level** and **loss level** are defined in decision 6.
10. **Code.** The search, confirmation, relative-curve, repeat-aggregation and non-transfer fixture code is deleted. run-20261127-03, -04 and -05 stay on disk as uncited pilot data.

## Configuration disclosure

This table is the configuration a reader needs to judge the result. Bab III carries the same table with the host.

| Item | Value |
|---|---|
| Fabric | 2.5.16 (floating `:2.5` image tags, guarded by the layer check of ADR 0012) |
| State database | CouchDB 3.3, one per peer |
| TLS | On, peers and orderers. Fabric CA API runs without TLS |
| Consensus | Raft, three orderers, all `CentralBankMSP` |
| Block cutting | `BatchTimeout` 2 s, `MaxMessageCount` 10, `PreferredMaxBytes` 2 MB (Fabric default), `AbsoluteMaxBytes` 10 MB |
| Endorsement | `rupiah-payments`: `AND('DistributorMSP.peer','CentralBankMSP.peer')`, plus the state-based policy on each subject's control record |
| Private data | One collection (`cddCollection`): `requiredPeerCount` 1, `maxPeerCount` 2, `blockToLive` 0, `memberOnlyRead` false |
| Gateway | `CORE_PEER_LIMITS_CONCURRENCY_GATEWAYSERVICE` 2500 |
| Topology | Four organisations, one peer each, one Caliper worker, one host |
| Workload | `Transfer` of amount 1, unverified senders, distinct sender and receiver pairs, one use per sender per level |
| Fixtures | Pool built through the backend REST API, with the commit barrier |

## Consequences

- The measurement reads as "this system, this configuration, one run". It supports no claim about other topologies, hardware, workload mixes or scale. Bab V names these as limits and recommends more repeats and more variety.
- The cost of CDD cannot be separated from the cost of Fabric. There is no CDD-free baseline.
- Distinct pairs are the best case for MVCC. A hot payer or payee would conflict, and that is not measured.
- The levels run in ascending order against one growing ledger, so ledger state drifts between levels.
- The 100 ops/s level is likely client-bound with one worker. It is labelled, not hidden.
- Runs take about one hour, against 10 to 15 hours for the ADR 0021 campaign.
- The protocol hash changes. Every run under this ADR needs a new stamp.

## Verification

- `case-catalog.test.js`: one performance workload and the five-rate ladder.
- `outcome-analysis.test.js`: the three labels, and drain never changes a no-loss label.
- `capacity-runner.test.js`: ascending order, the pool built once before level 1, resume, and a failed preflight.
- `peer-heights.test.js`: the commit barrier with fake height sources.
- Evidence run: `capacity.json` has five levels, each with a label, `ladder_overridden` is false, and the manifest records commit, dirty flag, image digests and host facts.
