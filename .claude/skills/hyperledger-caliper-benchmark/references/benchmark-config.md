# Benchmark configuration
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

Conflict ids (CB-n) are in the conflict register in `_coverage.md`. No winner is picked there.

## Definition
- The benchmark configuration file is one of the required configuration files. It covers only the execution of the workload and the collection of results. Runtime configuration, in contrast, tunes Caliper's internal behaviour. S060/concepts/bench-config/#overview
- S060 says the file is "independent of the system under test" in theory, but a workload module may tie it to one SUT type. S060/concepts/bench-config/#overview
- The file is YAML or JSON. Set its path with the `caliper-benchconfig` setting key, for the manager and the worker processes. S060/concepts/bench-config/#overview, v0.6.0:packages/caliper-core/lib/common/config/Config.js:79
- The code loads the file with `CaliperUtils.parseYaml`, which calls `yaml.safeLoad` on the file contents. v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:39, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:261-267
- The key has no default value: `benchconfig:` is empty in the default runtime configuration. v0.6.0:packages/caliper-core/lib/common/config/default.yaml:64
- Workload settings live under the root `test` attribute. It holds general attributes and the `rounds` array. S060/concepts/bench-config/#benchmark-test-settings
- A run is a list of rounds. Each round has a rate controller that schedules transactions and a workload module that builds their content. S060/concepts/bench-config/#benchmark-test-settings
- Monitoring settings live under `monitors`. S060/concepts/bench-config/#monitoring-settings
- Deepwiki describes the same content: "Label and description", "Duration or number of transactions", "Rate control specifications", "Workload module and arguments". deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3-benchmarking-framework, query-04-benchmark-config.md

## Flow
- The manager checks that the path is set and the file exists, then parses it. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:59-61, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:66-67, v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:36-40
- A relative `caliper-benchconfig` path resolves against the configured workspace. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:65, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:244-254
- `CaliperEngine.run()` first runs `BenchValidator.validateObject`, which checks only the top-level `observer` key. See Others. v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:90, v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:30-32
- In the test phase the engine reads `test.workers.number`, with 1 as the fallback, to prepare worker arguments. Then it starts `RoundOrchestrator.run()`. v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:144-153
- `RoundOrchestrator.run()` needs `test.rounds` to exist and be an array. It validates every round before any round starts. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:132, v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:139, v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:146
- Each round becomes a message: `label`, `rateControl`, `trim` (default 0), `workload`, `testRound` (the 0-based index), and either `numb` (from `txNumber`) or `txDuration`. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:149-162
- `test.workers.number` workers are forked by the manager unless workers run remotely. The workers read the same file again for the transaction observer settings. v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:137-142, v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-interface.js:44-48
- For a `txNumber` round the manager gives each worker `Math.floor(txNumber / workers)` transactions, with a minimum of 1. A `trim` value is divided the same way. v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442-452
- `test.name`, `test.description` and `test.rounds.length` go into the report metadata as `Name`, `Description` and `Benchmark Rounds`. Each round's `description` is looked up by its `label`. v0.6.0:packages/caliper-core/lib/manager/report/report.js:51, v0.6.0:packages/caliper-core/lib/manager/report/report.js:57, v0.6.0:packages/caliper-core/lib/manager/report/report.js:63, v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:369-376

## Lifecycle
- The manager parses the file once at launch. Each worker process parses it again. v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:39, v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-interface.js:44-47
- Order inside the manager for each round: prepare the round on all workers, start the observer and monitors, start the test, build the TPS and resource report rows, stop the monitors. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:182-214
- Between rounds the manager waits 5 seconds. It does not wait after the last round. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:216-220
- A failed round is logged, counted, and the run goes on with the next round. The closing log gives total, successful and failed rounds. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:221-225, v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:237
- The worker count is read once, when `WorkerOrchestrator` is built, and stays fixed for all rounds. v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:72-76
- Each round gets fresh rate controller and workload module instances in every worker. See `rate-controllers.md` and `workload-modules.md`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151-152, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:197

## Best practices
- Give each round either `txNumber` or `txDuration`, never both and never neither. The checks use truthiness, so `0` counts as not set. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:63-83
- Choose `txNumber` as a multiple of `test.workers.number`. Each worker gets the floor of the quotient, so a remainder is lost. v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442-452
- Keep round labels unique. A repeated label is added as a further round under the same label entry in the report. v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:173-199
- Set a `description` on each round if you want text next to its label in the report. S060's round table does not list `description`. v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:203, S060/concepts/bench-config/#benchmark-test-settings
- Use the S060 meaning of `txNumber` ("the number of TXs Caliper should submit during the round") as a total, and expect it to be split across workers. S060/concepts/bench-config/#benchmark-test-settings, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442
- Always write `rateControl` as an object with `type` and `opts`. A missing value or an array stops the run at validation. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:85-95
- Write `workload.module` as a path ending in `.js` (relative to the workspace, or absolute), or as an installed package name. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:149-157
- Do not rely on `trim`. The code validates it and passes it on, but no caller of `getTrimLength` was found (grep over `packages`, read not run). v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:118-120, v0.6.0:packages/caliper-core/lib/common/messages/testMessage.js:81-83
- Keep the file free of SUT details when you can. S060 notes that independence "might be limited" by the workload module. S060/concepts/bench-config/#overview

## Tutorial
- Two-round file, rebuilt from the S060 example, with `name`, `description` and an `arguments` object added for illustration. Round 1 sends 500 transactions at 25 TPS. Round 2 runs 60 seconds at 5 TPS. The `monitors` block of the S060 example is left out here. S060/concepts/bench-config/#example
```yaml
test:
  name: example benchmark
  description: init, then query
  workers:
    number: 5
  rounds:
    - label: init
      description: load initial data
      txNumber: 500
      rateControl:
        type: fixed-rate
        opts:
          tps: 25
      workload:
        module: benchmarks/samples/fabric/marbles/init.js
    - label: query
      txDuration: 60
      rateControl:
        type: fixed-rate
        opts:
          tps: 5
      workload:
        module: benchmarks/samples/fabric/marbles/query.js
        arguments:
          assets: 10
```
- With 5 workers, round 1 gives each worker 100 transactions and round 2 runs each worker for 60 seconds at 1 TPS. S060/concepts/bench-config/#example, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:39-41
- S060 describes the example with its `monitors` block in these words: "The manager process will allow a Prometheus server to scrape information on port 3000 with a default scrape url of /metrics". Monitor settings are in `monitors-and-reports.md`. S060/concepts/bench-config/#example
- The workload `arguments` object reaches the module as `roundArguments`. Deepwiki's sample uses `arguments: assets: 10, contractId: basic`. S060/concepts/bench-config/#benchmark-test-settings, deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.1-workload-modules, query-04-benchmark-config.md

## Reference
### Keys read from the benchmark configuration
Defaults are what the code applies. A dash means none.

| Key | Type | Required by code | Default | Notes | Cite |
|---|---|---|---|---|---|
| `test` | object | yes, in practice | - | the manager reads `test.rounds`, and the worker orchestrator reads `test.workers` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:132, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:46 |
| `test.name` | string | no | - | report metadata `Name` | v0.6.0:packages/caliper-core/lib/manager/report/report.js:51 |
| `test.description` | string | no | - | report metadata `Description` | v0.6.0:packages/caliper-core/lib/manager/report/report.js:57 |
| `test.workers` | object | see note | - | the worker orchestrator calls `this.config.hasOwnProperty('number')` on it without a guard (read, not run) | v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:46, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:72 |
| `test.workers.number` | number | no | 1 | number of worker processes | v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:72-76, v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:147-148 |
| `test.workers.type` | - | no | - | S060: "Currently unused". No match for `workers.type` anywhere under `packages` (grep) | S060/concepts/bench-config/#benchmark-test-settings |
| `test.rounds` | array | yes | - | must exist and be an array | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:132-139 |
| `test.rounds[i].label` | string | yes | - | `Missing "label" attribute`; `"label" attribute must be a string` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:55-61 |
| `test.rounds[i].description` | string | no | - | shown in the report. Not in S060's table | v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:369-376 |
| `test.rounds[i].txNumber` | number | one of the two | - | total for the round, divided among workers | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:63-68, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442-452 |
| `test.rounds[i].txDuration` | number (seconds) | one of the two | - | each worker runs for this long | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:70-75, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:121 |
| `test.rounds[i].rateControl` | object | yes | - | not an array. `type` and `opts` inside | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:85-95 |
| `test.rounds[i].workload` | object | yes | - | | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:97-103 |
| `test.rounds[i].workload.module` | string | yes | - | | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:105-111 |
| `test.rounds[i].workload.arguments` | object | no | - | passed as `roundArguments` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:114-116 |
| `test.rounds[i].trim` | number | no | 0 | validated and forwarded. Not in S060's table | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:118-120, v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:153 |

### Validation messages the round check can raise
Each is prefixed with `Round <n> configuration validation error:`, where `<n>` is the 1-based position. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:122

| Condition | Message | Cite |
|---|---|---|
| no label | `Missing "label" attribute` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:56 |
| label not a string | `"label" attribute must be a string` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:60 |
| `txNumber` not a number | `"txNumber" attribute must be a number` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:66 |
| `txDuration` not a number | `"txDuration" attribute must be a number` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:73 |
| both set | `The "txDuration" and "txNumber" attributes are mutually exclusive` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:78 |
| neither set | `either the "txDuration" or the "txNumber" attribute must be specified` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:82 |
| no rate control | `Missing "rateControl" attribute` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:86 |
| rate control not an object | `"rateControl" attribute must be an object` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:90 |
| rate control is an array | `"rateControl" attribute must not be an array` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:94 |
| no workload | `Missing "workload" attribute` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:98 |
| workload not an object | `"workload" attribute must be an object` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:102 |
| no workload module | `Missing "workload.module" attribute` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:106 |
| module not a string | `"workload.module" attribute must be a string` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:110 |
| arguments not an object | `"workload.arguments" attribute must be an object` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:115 |
| `trim` not a number | `"trim" attribute must be a number` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:119 |

### Setting key and related defaults
| Item | Value | Cite |
|---|---|---|
| setting key for the file path | `caliper-benchconfig` | v0.6.0:packages/caliper-core/lib/common/config/Config.js:79 |
| default of that key | empty | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:64 |
| wait between rounds | 5000 ms | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:216-220 |
| worker poll and remote mode | read from the worker runtime settings, not from this file | v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:64-67 |

## Others
- The benchmark validator reads a top-level `observer` key. If present it needs `type` (`none`, `local` or `prometheus`), and `interval` unless the type is `none`. If absent it logs that the observer defaults to `none`. It also reads a singular `monitor.type` to reject `prometheus` with a `local` observer. S060's configuration page does not mention `observer`. Monitors and observers belong to `monitors-and-reports.md`. v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:20, v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:40-58, v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:61-64
- The code reads `monitors.transaction` (transaction observers) and `monitors.resource` (resource monitors). v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-interface.js:48, v0.6.0:packages/caliper-core/lib/manager/orchestrators/monitor-orchestrator.js:42
- The full benchmark configuration is also stored in the report as a JSON string. v0.6.0:packages/caliper-core/lib/manager/report/report.js:74
- Deepwiki's sample benchmark structure (workers, rounds, rate control, workload) uses the same keys as the code, including `description` on a round. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3-benchmarking-framework, query-05-rate-controllers.md
- Rate controller options: `rate-controllers.md`. Workload modules and the generator that writes this file: `workload-modules.md`.
