---
name: hyperledger-caliper-benchmark
description: Hyperledger Caliper 0.6.0 for Fabric. Use before writing Caliper network or benchmark configs, rate controllers, or workload modules, before running bind or launch commands, and before reading Caliper reports. Covers the Fabric gateway binding and the bi-coin harness. Caliper 0.6.0 only; 0.7.x facts sit in a fence at the end.
---

# Hyperledger Caliper 0.6.0 (Fabric)

> Sources: Caliper tag v0.6.0 (code), 0.6.0 docs (S060), Deepwiki via Context7 snapshots. Checked 2026-12-04.

Scope: Caliper 0.6.0 (`@hyperledger/caliper-*` 0.6.0). Fabric 2.5 facts defer to the `hyperledger-fabric-developer` skill.

## How to use
1. Find the task in the routing table.
2. Open that reference file. Each bullet ends with a cite. Check the cite before you rely on the bullet.
3. Command syntax: `references/commands.md`.
4. Sources disagree: `references/_coverage.md` (conflict register).

## Routing table
| Task | Read |
|---|---|
| Fabric binding, network config, connector keys, timeouts | `references/fabric-connector.md` |
| Benchmark config: test, workers, rounds, txNumber, txDuration | `references/benchmark-config.md` |
| Rate controllers and custom controller modules | `references/rate-controllers.md` |
| Workload modules, declarative workloads, benchmark generators | `references/workload-modules.md` |
| bind, unbind, launch, install, FAQ, license | `references/overview-and-cli.md` |
| Monitors, transaction observers, HTML report, report formulas | `references/monitors-and-reports.md` |
| Runtime config, logging, messengers, manager and worker | `references/runtime-logging-messengers.md` |
| Command lookup | `references/commands.md` |
| Coverage, conflicts, excluded pages | `references/_coverage.md` |

## Fabric bindings in 0.6.0
`packages/caliper-cli/lib/lib/config.yaml:40-53` registers these Fabric bindings:

| Keys | Packages | Lines |
|---|---|---|
| `1`, `1.4`, `1.4.20` | `fabric-client@1.4.20`, `fabric-network@1.4.20`, `fs-extra@8.1.0` | 42-45 |
| `2.2`, `2.2.20` | `fabric-network@2.2.20` | 46-48 |
| `2.4`, `2.5`, `3`, `fabric-gateway` | `@hyperledger/fabric-gateway@1.5.0`, `@grpc/grpc-js@1.10.3` | 49-53 |

- 0.6.0 has no `gateway` key. Only `fabric-gateway` names the gateway binding.
- `2.5` is a YAML alias of the gateway entry (`config.yaml:51`). The literal string `fabric:2.5` does not occur in the tree.
- bi-coin pins `@hyperledger/fabric-gateway` at `^1.5.0` (`bi-coin-fabric/package.json:22`), the same 1.5.0 line as this binding.

## 0.6.0 guardrails
- For what 0.6.0 does at run time, cite the code (`v0.6.0:` lines). Docs describe intent and can drift.
- The 0.6.0 tree and S060 never name Fabric 2.5.16 (literal `2.5.16`: 0 hits). No Caliper 0.6.0 claim covers 2.5.16.
- Keep benchmark result numbers out of this skill.

## Cite formats
- Code: `v0.6.0:<path>:<line>`. Tag commit `36014fc1a0834977d42db2e9bb250dd5e1d5bd18`. The installed `caliper-cli`, `caliper-core`, and `caliper-fabric` `lib/` trees in bi-coin match this tag (117 files, no differences).
- Docs: `S060/<page>/#<anchor>`. S060 is the published 0.6.0 docs at `https://hyperledger-caliper.github.io/caliper/0.6.0/` (HTTP 200 on 2026-12-04). Their source commit is not pinned to the tag, so read S060 as served docs, not as code.
- Deepwiki: `https://deepwiki.com/hyperledger-caliper/caliper/<slug>`, cited only from the Context7 snapshots. Deepwiki describes a later snapshot than 0.6.0. Its binding table differs from the 0.6.0 tag (details in `references/_coverage.md`).

Attribution (S060 site footer): "Any documentation developed by the Caliper Project is licensed under the Creative Commons Attribution 4.0 International License."

## Conflicts
When Deepwiki or S060 differ from the 0.6.0 code, `references/_coverage.md` quotes every source that makes the claim. The register does not rank sources. For behavior, use the code line.

## Outside the Caliper docs
- Fabric version: the six scripts in the 0.6.0 tree that call Fabric's `bootstrap.sh` all pass `2.4.3`: `packages/caliper-tests-integration/fabric_tests/run.sh:24`, `generator_tests/fabric/run.sh:24`, `fabric_docker_local_tests/run-with-build.sh:26`, `fabric_docker_local_tests/run-without-build.sh:26`, `fabric_docker_distributed_tests/run-with-build.sh:26`, `fabric_docker_distributed_tests/run-without-build.sh:26`. `packages/caliper-tests-integration/run-tests.sh:28-30` runs `<BENCHMARK>_tests/run.sh`, so `BENCHMARK=fabric` runs the first script.
- Node: seven of eight v0.6.0 packages declare `"node": ">=18.19.0"` (for example `packages/caliper-cli/package.json:25`). `packages/caliper-vscode-extension` declares only `"vscode"`. CI matrix runs Node 18.x and 20.x (`.github/workflows/integration-tests.yml:63`). The 0.6.0 tree and S060 name no Node version above 20.

## bi-coin pointer (this repo only)

Checked 2026-12-04 against the working tree and the v0.6.0 tag. Read each cited line before you rely on it.

### Harness map
- Launch chain: `bi-coin-fabric/package.json:8` (`benchmark:compliance`) → `bi-coin-fabric/scripts/run-compliance-benchmark.sh:28` (`node benchmark/compliance/run.js`) → `benchmark/compliance/run.js:3` (requires `./runner`) → `benchmark/compliance/runner.js:270-279` (`requireProvenanceAndToolchain()`) → `benchmark/compliance/caliper-runner.js:48` (`caliper launch manager` with `--caliper-benchconfig`, `--caliper-networkconfig`, `--caliper-workspace`).
- One Caliper launch per ladder level: `benchmark/compliance/capacity-runner.js:23`.
- Generated configs: `benchmark/compliance/caliper-config.js` writes JSON (`:48`, `:70`, `:72`, `:102`). Generated shape: one local worker (`:81`), `fixed-rate` (`:85`), `observer: { type: 'local', interval: 1 }` (`:92`), and the transaction monitor `./benchmark/observers/jsonl-transaction-observer.js` under `monitors.transaction` (`:93-94`).
- The compliance harness loads one file from `benchmark/workloads/`: `retail-base.js` (`benchmark/compliance/caliper-workload.js:6`).
- No `--caliper-bind-sut` in the harness. The connector comes from installed packages. With `@hyperledger/fabric-gateway` 1.x installed, `v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:96-99` loads `peer-gateway/PeerGateway.js`. Line 52 throws when `fabric-network` is also installed.
- Pins: `bi-coin-fabric/package.json:17-18` (`@hyperledger/caliper-cli` and `@hyperledger/caliper-fabric` at `^0.6.0`) and `:22` (`@hyperledger/fabric-gateway` at `^1.5.0`). The lockfile resolves Caliper 0.6.0. No ADR names a Caliper version.
- Installed `caliper-cli`, `caliper-core`, and `caliper-fabric` `lib/` trees match the v0.6.0 tag: 117 files, no differences.

### Rules (ADRs in `bi-coin-fabric/docs/adr/`)
- ADR 0006 (`0006-fabric-benchmark-measurement-contract.md`): status line says superseded by ADR 0022. Read 0022 before you cite 0006.
- ADR 0013 (`0013-benchmark-integrity-and-change-impact.md`): capacity numbers need a correctness conformance claim (line 3). The measured surface includes `package.json` and the lockfile (line 10). Editing that surface needs a new stamp (line 26). A Caliper version change edits both files.
- ADR 0022 (`0022-fixed-ladder-transfer-benchmark.md`): the fixed-ladder protocol. Its values live in the ADR.
- ADR 0023 (`0023-endorser-commit-lag-and-protected-cdd-records.md`): the commit barrier. `benchmark/compliance/README.md:20` names it.
- ADR 0024 (`0024-contract-changes-after-the-cited-stamp.md`): read it before you change contracts after a cited stamp.

### Identities
- The network config lists identities inline as `certificates` (`benchmark/compliance/caliper-config.js:51-57`). Under the gateway binding, `identities.wallet` is ignored: the wallet path is not read, and zero identities import with no error (`v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:190-237`; `v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/WalletFacadeFactory.js:30-31`). Harness not affected.

### Vocabulary
- Level labels (no-loss, client-bound, loss, drain, achieved TPS, sender pool): `benchmark/compliance/README.md:15-21`.

### Harness behaviors under Caliper 0.6.0 (verify before relying on each)
1. The request timeout does not reach the gateway path. The harness sets `timeoutSeconds: 30` (`caliper-runner.js:29`) and passes it as `timeout` (`caliper-workload.js:43`). `v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:82` sets the deadline from `caliper-fabric-timeout-invokeorquery`, default 60 s (`v0.6.0:packages/caliper-core/lib/common/config/default.yaml:208`). Only the v1 non-gateway connector reads `request.timeout` (`v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:166`). That line's TODO reads: "Differs from gateway impl and doesn't support the request.timeout option".
2. Error text is dropped on the gateway path. `PeerGateway.js:337-340` logs the error, then calls `SetStatusFail()` and `SetResult('')`. Tracked in `.scratch/benchmark-ladder/issues/06-failed-transactions-carry-no-error-text.md`.
3. The `observer` block is validated, not read at run time. `v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:40-63` checks `observer.type` and `observer.interval`. A missing block only logs that it will default to `none` (`:40-43`). A grep of `packages/caliper-core/lib`, `caliper-fabric/lib`, and `caliper-cli/lib` found no other read of the block (grep-based; verify before relying).

## 0.7.x fence (not in Caliper 0.6.0)
Everything in this section is 0.7.x. Do not apply it to Caliper 0.6.0. Sources: GitHub release notes `releases/v0.7.0.md` and `releases/v0.7.1.md` (fetched with `gh api` on 2026-12-04), and `v0.7.1:packages/caliper-cli/lib/lib/config.yaml`.
- 0.7.0 was broken. The v0.7.1 release notes say it "fixes the broken 0.7.0 release".
- 0.7.0 release notes: "Removed Ethereum and Besu support", "Removed Fabric v1.x support".
- 0.7.0 release notes: "Updated published packages to Node.JS v22", "Updated NPM publishing method to trusted publishing", "Added dev-container definition to repo", "Migrated documentation site to LFDT template".
- v0.7.1 `config.yaml` comments name the binding `fabric:gateway` (lines 32, 38). Its keys include `gateway` (line 50).
- These strings appear only in 0.7.x sources (zero hits in the 0.6.0 tree and S060): `fabric:gateway`, `trusted publishing`, `LFDT`, `dev-container`, `Node 22`, `Node.JS v22`. Do not use them outside this fence.
