# Compliance study evaluation protocol

## Status

Partly superseded. The "distinct senior identity" clause is superseded by ADR 0016 (later ADR 0020). The performance protocol is superseded by ADR 0022.

The new four-organization, three-chaincode study is evaluated first for conformance against an explicit matrix of implemented controls and synthetic cases; the legacy Caliper results from the superseded five-organization network remain separate. API and direct-ledger correctness and performance are reported separately, performance uses one worker, a bounded binary search, and three 30-second confirmation rounds per candidate, where a candidate passes only when drain-adjusted verified throughput is at least 0.9 of delivered load (see `benchmark/compliance/README.md`), and every new restriction requires a new reviewer release request followed by approval from a distinct senior identity. The study covers only selected controls and does not claim institutional compliance, real-world detection effectiveness, or production capacity.
