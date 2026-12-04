# Rate controllers
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

Conflict ids (CB-n) are in the conflict register in `_coverage.md`. No winner is picked there.

## Definition
- A rate controller decides when each worker may submit its next transaction. S060 says the input rate "is a key factor within performance tests" and lets you use a built-in controller or your own. S060/concepts/rate-controllers/
- Each round names one controller in `rateControl: {type, opts}`. The manager rejects a round that has no `rateControl`, a non-object value, or an array. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:85-95
- S060 says fixed-rate is "also the default option if no controller is specified". The code requires `rateControl` and has no fallback type. See CB-1. S060/concepts/rate-controllers/#fixed-rate, v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:85-87
- Nine built-in type names exist: `composite-rate`, `fixed-load`, `fixed-feedback-rate`, `fixed-rate`, `linear-rate`, `maximum-rate`, `zero-rate`, `record-rate`, `replay-rate`. v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:21-31
- `zero-rate` is the type name for the controller S060 calls "Zero rate", and its file is `noRate.js`. v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:28
- Every `tps` style option is a cumulative figure for all workers. Each controller divides it by the number of workers. S060/concepts/rate-controllers/#options-and-use_3, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:39-41
- A controller is a class that extends `RateInterface`. It must provide async `applyRateControl()` and `end()`. The base class throws "not implemented" for both. S060/concepts/rate-controllers/#adding-custom-controllers, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:44, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:52

## Flow
- The manager validates every round, then copies `rateControl` into the round message as-is. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:146-155
- Each worker builds one `RateControl` proxy per round: `new RateControl(testMessage, stats, workerIndex)`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:197
- The proxy resolves `rateControl.type` through `loadModuleFunction(builtInControllers, type, 'createRateController')`, then calls the factory with `(testMessage, stats, workerIndex)`. v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:52, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:57
- Type resolution order: a built-in name; else a value that starts with `./` or `/` or ends with `.js`, resolved to an absolute path; else a package name that you must install first. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:149-157
- A relative path resolves against the configured workspace, unless you pass an absolute path. See CB-7. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:244-254
- The worker loop calls `applyRateControl()` before every `submitTransaction()`. The submit call runs in `setImmediate` and is not awaited. A rejected submit stops the loop and rethrows after the loop. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:121-135
- A duration round loops while `Date.now() - startTime < duration * 1000`. A number round loops while `getTotalSubmittedTx() < number`. Both then wait until finished equals submitted. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:87-108, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:117-139
- The worker picks `runDuration` when `getRoundDuration()` is truthy, otherwise `runFixedNumber`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:202-208
- `txNumber` is split across workers before the round starts: `Math.floor(numb / number)`, raised to at least 1. v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442-452
- Composite flow: the controller builds one sub-controller per non-zero weight. Each gets a cloned round message with a scaled duration or `numb`, and its own statistics sub-collector. v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:126-169
- Deepwiki gives a similar one-line description: "Workers execute the actual benchmarking workload by submitting transactions to the blockchain." deepwiki https://deepwiki.com/hyperledger-caliper/caliper/1.2-architecture, query-02-architecture.md

## Lifecycle
- A new controller instance is created in each worker for each round, inside `executeRound`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:177-197
- `end()` is called once in the `finally` block. A failure there is logged as a warning, not rethrown. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:225-232
- `fixed-rate`, `fixed-feedback-rate`, `fixed-load`, `linear-rate`: `end()` is an empty method. v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:62, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:112, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:97, v0.6.0:packages/caliper-core/lib/worker/rate-control/linearRate.js:87
- `maximum-rate` ramps once per `sampleInterval`. Its `end()` only logs the last worker TPS. v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:98-143, v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:181-183
- `composite-rate` activates the first sub-controller's statistics collector at construction. On each switch it deactivates the old collector, calls the old controller's `end()`, then activates the next. The last controller is never switched away from. v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:172-175, v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:194-201
- `composite-rate` `end()` deactivates the active collector and ends the active sub-controller. v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:248-252
- `record-rate` collects times during the round and writes the file only in `end()`. A write error is logged, not thrown. v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:142-165
- `replay-rate` reads the whole trace file in its constructor. v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:75-87

## Best practices
- Start with `fixed-rate`, the most basic controller. S060 also calls it the default when no controller is given, but the code requires `rateControl` (CB-1). Set `tps` explicitly: the code falls back to 10 if it is absent. `fixed-feedback-rate` and `fixed-load` read finished-transaction counts to throttle. S060/concepts/rate-controllers/#fixed-rate; v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:39; v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:68-72; v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:55-61
- Always give an `opts` object. The base class stores `controller.opts` without a default, and built-in controllers read option fields without a guard (read, not run). v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:32-33, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:39
- Treat the `tps` and load options as totals. With 5 workers, a `linear-rate` from 25 to 75 TPS starts each worker at 5 and ends at 15. S060/concepts/rate-controllers/#options-and-use_3
- For `maximum-rate`, expect a warm-up. S060 says the ramp "may skew averaged results for the round" and suggests Prometheus queries or Grafana. S060/concepts/rate-controllers/#maximum-rate
- Give `maximum-rate` a `sampleInterval` long enough for the TPS to settle. S060/concepts/rate-controllers/#maximum-rate
- Set a `composite-rate` weight to 0 to disable a sub-controller without deleting it. The code skips zero weights. S060/concepts/rate-controllers/#options-and-use_4, v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:126-129
- Keep composite hierarchies flat. S060 says nesting adds execution overhead. S060/concepts/rate-controllers/#options-and-use_4
- Use `zero-rate` only as a sub-controller inside `composite-rate`, and only in duration rounds. The constructor throws for a `txNumber` round. S060/concepts/rate-controllers/#options-and-use_5, v0.6.0:packages/caliper-core/lib/worker/rate-control/noRate.js:37-39
- Do not rely on `includeFailed: false` in `maximum-rate`. See CB-8. v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:49
- Put `<C>` and `<R>` in every `record-rate` path, or all workers and rounds write the same file. S060/concepts/rate-controllers/#record-rate
- Prefer `txNumber` rounds for `replay-rate`. S060 says the number of replayed transactions is then known. In a duration round the trace can run out, and `defaultSleepTime` applies. S060/concepts/rate-controllers/#about-the-recordings, v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:138-143
- Remember that `txNumber` is divided by the worker count. A trace recorded with N workers fits a replay with N workers. S060/concepts/rate-controllers/#about-the-recordings, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:442
- Do not use option names from deepwiki without checking this file. See CB-12, CB-13, CB-14. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md

## Tutorial
- Fixed rate, 10 TPS across all workers. S060/concepts/rate-controllers/#options-and-use
```yaml
rateControl:
  type: fixed-rate
  opts:
    tps: 10
```
- Composite: 100 TPS, then 300 TPS, then 200 TPS in the ratio 2:1:2. In a 5 minute round that is 2, 1 and 2 minutes. S060/concepts/rate-controllers/#options-and-use_4
```yaml
rateControl:
  type: composite-rate
  opts:
    weights: [2, 1, 2]
    rateControllers:
      - type: fixed-rate
        opts: {tps: 100}
      - type: fixed-rate
        opts: {tps: 300}
      - type: fixed-rate
        opts: {tps: 200}
```
- Cool-down inside a duration round: add `zero-rate` with `opts: { }` and a weight. S060 uses weights 30, 10, 10, 30 for an 80 second round. S060/concepts/rate-controllers/#options-and-use_5
- Record, then replay. Record with `record-rate` wrapping another controller. Replay the files with `replay-rate` using the same path pattern. S060/concepts/rate-controllers/#record-rate, S060/concepts/rate-controllers/#replay-rate
```yaml
rateControl:
  type: record-rate
  opts:
    rateController:
      type: fixed-rate
      opts: {tps: 100}
    pathTemplate: ../tx_records_client<C>_round<R>.txt
    outputFormat: TEXT
```
- Custom controller. Point `type` at a `.js` file. The file must export `createRateController(testMessage, stats, workerIndex)` and return an object that extends `RateInterface`. S060/concepts/rate-controllers/#adding-custom-controllers, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:52-57
- S060's sample extends `RateInterface`, implements `applyRateControl` (no sleep) and `end` (no cleanup), and exports the factory. Its `require` path and its `new MyRate(...)` return line do not match the sample's own class name or the code tree. See CB-10. S060/concepts/rate-controllers/#adding-custom-controllers
- The interface file in the code tree is `packages/caliper-core/lib/worker/rate-control/rateInterface.js`. `packages/caliper-core/index.js` does not export `RateInterface`, so `require` it by path. v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:20, v0.6.0:packages/caliper-core/index.js:17-33
- Set the custom controller in the round as an object, not a list. S060's snippet writes `- type: ../maxRateController.js` under `rateControl:`, but the manager rejects an array. See CB-25. S060/concepts/rate-controllers/#adding-custom-controllers, v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:93-95
```yaml
rateControl:
  type: ../maxRateController.js
  opts: {}
```

## Reference
### Built-in controllers and options
Defaults are what the code applies when the key is missing or falsy. A dash means the code sets no default.

| type | key | default in code | notes | Cite |
|---|---|---|---|---|
| `fixed-rate` | `tps` | 10 | cumulative TPS, divided by worker count | v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:39-41 |
| `fixed-feedback-rate` | `tps` | 10 | read with `parseInt` | v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:46-49 |
| `fixed-feedback-rate` | `transactionLoad` | 10 | divided by worker count to get the per-worker unfinished limit. See CB-9 | v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:52-53 |
| `fixed-feedback-rate` | `sleepTime` | 100 | base back-off in ms. S060 does not list this key | v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:50 |
| `fixed-load` | `startTps` | 5 | starting TPS, divided by worker count | v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:41-43 |
| `fixed-load` | `transactionLoad` | 10 | divided by worker count to get the per-worker target backlog | v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:44-45 |
| `maximum-rate` | `tps` | 5 | starting TPS, divided by worker count | v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:52-53 |
| `maximum-rate` | `step` | 5 | divided by worker count. Halved on back-off while the step is above 0.2 | v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:56-57, v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:135 |
| `maximum-rate` | `sampleInterval` | 10 (seconds) | multiplied by 1000 internally | v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:46 |
| `maximum-rate` | `includeFailed` | true | a false value is replaced by true. See CB-8 | v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:49 |
| `linear-rate` | `startingTps` | none | `Number(...)` of the value, divided by worker count | v0.6.0:packages/caliper-core/lib/worker/rate-control/linearRate.js:43 |
| `linear-rate` | `finishingTps` | none | same | v0.6.0:packages/caliper-core/lib/worker/rate-control/linearRate.js:44 |
| `composite-rate` | `weights` | none | array of number-like values, same length as `rateControllers` | v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:76-89 |
| `composite-rate` | `rateControllers` | none | array of controller specs | v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:77, v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:132 |
| `composite-rate` | `logChange` | not read | documented in S060. See CB-2 | S060/concepts/rate-controllers/#options-and-use_4 |
| `zero-rate` | none | not read | no options. Throws for `txNumber` rounds | v0.6.0:packages/caliper-core/lib/worker/rate-control/noRate.js:37-41 |
| `record-rate` | `rateController` | none, required | throws if undefined | v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:59-61 |
| `record-rate` | `pathTemplate` | none, required | throws if undefined | v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:55-57 |
| `record-rate` | `outputFormat` | `TEXT` | `TEXT`, `BIN_BE`, `BIN_LE`, case-insensitive. Other values warn and fall back to `TEXT` | v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:64-73 |
| `record-rate` | `logEnd` | not read | documented in S060. See CB-3 | S060/concepts/rate-controllers/#record-rate |
| `replay-rate` | `pathTemplate` | none, required | throws if undefined, and if the file is missing | v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:50-52, v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:75-77 |
| `replay-rate` | `inputFormat` | `TEXT` | same three values as `outputFormat` | v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:58-67 |
| `replay-rate` | `defaultSleepTime` | 100 (ms) | used when the trace is exhausted. See CB-5 | v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:55 |
| `replay-rate` | `logWarnings` | not read | documented in S060. See CB-4 | S060/concepts/rate-controllers/#replay-rate |

### Behaviour per controller
- `fixed-rate`: sleeps so that submitted count times the per-worker interval matches elapsed time since round start. v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedRate.js:53-55
- `fixed-feedback-rate`: returns at once while submitted is below the per-worker limit, while nothing has finished, or while unfinished is below half the limit. Otherwise it sleeps the catch-up time, or a multiple of `sleepTime` that grows with the backlog. The source carries the comment `// TODO: clarify the implementation logic`. v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:20, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:63-105
- `fixed-load`: sleeps the first interval until something finishes. Then it returns while unfinished is below the target. Otherwise it sleeps `(unfinished - target) * 1000 / tps`, where `tps` comes from completed count over summed latency. v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:55-66, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:77-90
- `maximum-rate`: after each `sampleInterval` it measures completed count over summed latency. A rise adds `step`. Otherwise it subtracts `step` and halves it. v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:116-137, v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:163-167
- `linear-rate`: interpolates the sleep time from the transaction index in `txNumber` rounds, or from elapsed time in duration rounds. It sleeps only when the interpolated time exceeds 5 ms. v0.6.0:packages/caliper-core/lib/worker/rate-control/linearRate.js:49-53, v0.6.0:packages/caliper-core/lib/worker/rate-control/linearRate.js:77-80
- `composite-rate` validation, in order: both values arrays, equal lengths, no non-numeric weight, no negative weight, not all zero. Weights are then divided by their sum. v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:79-117
- `composite-rate` scaling: sub-controller `numb` is `floor(numberOfTxs * weight)`, or its duration is `floor(txDuration * weight)`. The switch point is `floor(numberOfTxs * cumulativeWeight)` or `floor(txDuration * 1000 * cumulativeWeight)`. v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:147-167
- `zero-rate`: sleeps for the whole round duration in one call. v0.6.0:packages/caliper-core/lib/worker/rate-control/noRate.js:41, v0.6.0:packages/caliper-core/lib/worker/rate-control/noRate.js:49
- `record-rate`: calls the wrapped controller, then stores `Date.now() - roundStartTime` at the index of the submitted count. v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:134-135
- `replay-rate`: sleeps until the recorded time for the next index, only when the gap exceeds 5 ms. Past the last record it sleeps `defaultSleepTime`, and logs one warning. v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:132-143

### Record and replay files
- Path placeholders `<R>` and `<C>` are replaced, case-insensitively, by the round index and the worker index. The result is resolved to an absolute path. See CB-6, CB-7. v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:77-79, v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:71-73
- Text format: one time in milliseconds per line. S060 says "The value of i starts at 0, so the first line represents 0 transactions submitted." S060/concepts/rate-controllers/#record-rate, v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:90-93
- Binary format: a UInt32 length, then one UInt32 per record, little endian for `BIN_LE` and big endian for `BIN_BE`. S060/concepts/rate-controllers/#record-rate, v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:98-110, v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:115-127

### Custom controller contract
- `RateInterface` constructor stores `testMessage`, `stats`, `workerIndex`, `controller` (the rate spec), `options` (`controller.opts`), `roundIndex`, `roundLabel`, `numberOfWorkers`. v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:29-36
- The factory is called with a `TestMessage`, a `TransactionStatisticsCollector`, and the 0-based worker index. See CB-11. v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:57, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:44-46
- A module that lacks the factory fails in `loadFunction` with `Function "createRateController" could not be loaded for module "<type>"`. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:128-133
- Statistics methods the built-in controllers call: `getRoundStartTime`, `getTotalSubmittedTx`, `getTotalFinishedTx`, `getTotalSuccessfulTx`, `getTotalFailedTx`, `getTotalLatencyForSuccessful`, `getTotalLatencyForFailed`. v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:148, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:164, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:172, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:180, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:188, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:244, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:268
- `addSubCollector`, `activate` and `deactivate` exist for composite use. v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:359, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:371, v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:424

## Others
- S060 warns that composite sub-controllers run in a "virtualized" round. They are told a different duration, transaction total, start time and next index. Results of recently finished transactions pass through unchanged. S060/concepts/rate-controllers/#options-and-use_4
- Deepwiki lists controller types with option names that differ from the code: `zero-rate` as "Sends a single transaction at the start of the round" with `txDuration`; `record-rate` with `outputFile`; `replay-rate` with `inputFile`; `composite-rate` with `controllers` and `switchAfter`. The code reads none of these names. See CB-12, CB-13, CB-14. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md
- Deepwiki's `fixed-feedback-rate` row ("`tps`, `transactionLoad`") and `maximum-rate` row ("`tps`, `step`, `sampleInterval`") match option names the code reads. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md, v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:46-53
- The benchmark generator offers four controllers and writes starter `opts` for them. Two of those starter values do not match the controllers. See `workload-modules.md` and CB-23. v0.6.0:packages/generator-caliper/generators/benchmark/index.js:258-274
- Round config, `txNumber`, `txDuration`: see `benchmark-config.md`.
