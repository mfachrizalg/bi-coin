# Revised compliance benchmark

This benchmark evaluates the four-MSP `bi-coin` channel and its three chaincodes with Hyperledger Caliper's Fabric connector. It measures local observed capacity for the captured host and synthetic workload; it does not establish production capacity or institution-wide compliance.

## Fixed-ladder load test ("uji kapasitas dan beban")

RQ2 uses this test on one Caliper worker and one host (ADR 0022, which supersedes ADR 0015 and ADR 0021). It is a citable reference measurement of one workload on a disclosed configuration. It does not predict scalability.

- **Workload.** `transfer-retail`, the CDD-gated retail transfer: all five CDD gates run on every transfer.
- **Ladder.** Fixed offered rates of 10, 25, 50, 75 and 100 ops/s, 60 s each, in ascending order. Each level is its own Caliper launch. There is no warm-up, search, or confirmation round.
- **Repeats.** One evidence run. The spread between repeats is not measured.
- **Reporting.** Raw metrics at every level: achieved TPS, latency min/median/p95/max, success %, failure causes, drain, and resources. Each level gets one label.

Terms:
- **No-loss level:** no transaction failed or timed out. The headline is the highest no-loss level.
- **Client-bound level:** no loss, but the single client delivered less than 95% of the target. Reported as "≥ X ops/s" with the caliper-client CPU. A lower bound, not a ledger limit.
- **Loss level:** at least one transaction failed or timed out.
- **Drain:** seconds from the window end to the last commit. It is reported, not a gate.
- **Achieved TPS:** verified transactions ÷ (window + drain).
- **Sender pool:** funded sender and receiver pairs, built once for the top level before level 1. A level uses each sender once.
- **Commit barrier:** during test-data preparation, each backend write waits until both endorsing peers (CentralBank and Distributor) hold the same block height (ADR 0023). The product code is unchanged.

## Workloads and correctness

The catalog covers 40 contract methods. One is load-tested, because it runs every CDD gate (ADR 0022): `Transfer`. The other 39 receive correctness checks only. `CanPay`, `ApproveSubject` and `VerifySubject` keep their correctness checks.

The ledger smoke test records an outcome for every `correctness_scenarios` ID. It covers staff role separation, authorization and endorsement boundaries, all restriction reasons, fresh release evidence, end-user read denial, the retail transfer and replay, the CDD Sederhana gates (rejection of a DTTOT-listed or not-low-risk subject, the unverified and verified holdings ceilings, verification, the reset after a data update, terminal closure, and low-risk revocation), transaction limits, conversion and wallet-funding replay and failure atomicity, insufficient reserve and float, holdings limits, redemption replay and supply conservation, receipt and MSP read authorization, and initialization with the nested debit. The monetary, replay, and limit denials compare before/after ledger state. The API checks separately exercise 222 route-role authorization cells, 20 malformed-JSON validation cases, and 38 bodyless action outcomes. They use fresh subject/staff fixtures; an expected denial passes only when a follow-up ledger read confirms that state did not change. Backend validation, authorization, and action checks are excluded from performance measurements.

`correctness.json` lists the observed outcomes. It allows an overall conformance claim only when every catalogued executable correctness scenario passes and every API authorization, validation, and action check is resolved and correct. The method-level `cases` inventory remains a coverage reference and is never counted as executed test evidence.

## Ladder run

`transfer-retail` first runs one Caliper transaction as a readiness check. Caliper round initialization establishes the connection. There is no separate timed warm-up.

The sender pool is sized for the top level, `ceil(100 × 60 × 1.05) + 1` pairs, and built before level 1 so that every level runs against the same ledger size. Pool setup goes through the backend REST API. Every setup write passes the commit barrier. A level uses the first `ceil(rate × 60 × 1.05) + 1` pool entries, so no sender is used twice within a level, and a later level reuses them only after the earlier level has ended.

Each level classifies one window: `no-loss`, `client-bound` (delivered count more than 5% below target, no loss), `loss`, or `inconclusive` (resource or Caliper trace incomplete, or an unresolved result). `fixture-error` and `configuration-error` mark a harness failure and make the run unusable as evidence.

The measured windows total 5 minutes (5 levels × 60 seconds). Pool setup, initialization, and drain come on top, and setup dominates the runtime.

## Evidence and checkpoints

The orchestrator saves a checkpoint after pool batches and after each completed level in `progress.json`, and each level in `capacity.json` as soon as it finishes. A resumed run skips finished levels. The report keeps the readiness check, the ladder and its levels, the Caliper configuration and log, transaction IDs, diagnostics, validation codes, resource samples, the host facts at the start and end, and the commit-barrier statistics.

Per level, results report offered load, achieved TPS, correctness counts, backlog, late completions, drain, and latency minimum/median/p95/maximum/sample count. Component CPU and memory mean/peak values and network/disk I/O deltas are derived from one-second Docker samples. Failure causes are labeled as confirmed only when the Caliper/Gateway/peer diagnostic supports that classification; other causes remain hypotheses.

## Run and resume

Run only inside the disposable Docker-in-Docker environment described in [`../isolated/README.md`](../isolated/README.md). The runner refuses a host Docker daemon and captures the current source before network setup.

```sh
export BENCHMARK_COMPLIANCE_STAMP=run-20261012-01
bash scripts/run-compliance-benchmark.sh new        # correctness + one Caliper readiness round per workload
bash scripts/run-compliance-benchmark.sh performance # fixed ladder
```

Use a new unique stamp for each fresh run. Use the same stamp with `resume` after interruption; resume verifies that the source snapshot and protocol match. `preflight` runs any missing one-transaction readiness checks without starting the capacity search. `all` runs setup, preflight, and the ladder in one command. `BENCHMARK_LADDER_RATES` (comma list) and `BENCHMARK_LADDER_SECONDS` shorten the ladder for a smoke run; the report then marks itself as overridden and is not evidence.

The orchestrator resets only the disposable bi-coin volumes for a new stamp. Stopped-run volumes are retained; never use `docker compose down -v` to clear a benchmark project. The host workload is one worker on one machine with short 60-second windows. Worker comparisons, distributed deployment, production latency, live sanctions feeds, transaction monitoring, and PPATK submission are future work.
