# Fabric benchmark measurement contract

## Status

Superseded by ADR 0022 (the measurement contract: one workload, fixed ladder). Still true: Caliper drives the Fabric Gateway directly and the REST API path is not load-tested.


The primary performance evaluation measures direct Fabric traffic with isolated transaction types; API and PostgreSQL/KYC behavior is evaluated in a separate end-to-end demonstration. Offered TPS is submitted transactions divided by the measured window, Achieved TPS is successful completions divided by that same window, and a load is sustainable only when all five repetitions achieve at least 99% success with successful-transaction p95 latency at or below 2.5 seconds. Caliper worker calibration tests 1, 2, 4, and 8 workers and fixes the smallest worker count that sustains the highest passing load. Low-contention and deliberate shared-key contention are reported separately, while cross-border interoperability remains outside the benchmark. The four-organization compliance study (ADR 0008) does not use the five-repetition sustainability gate or the worker calibration: it measures capacity with one worker, a bounded binary search, and three 30-second confirmation rounds per candidate, where a candidate passes only when drain-adjusted verified throughput is at least 0.9 of delivered load (see `benchmark/compliance/README.md`); those two rules describe only the superseded five-organization Caliper study.
