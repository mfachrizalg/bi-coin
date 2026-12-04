# Workload modules, declarative workloads, and the benchmark generator
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

Conflict ids (CB-n) are in the conflict register in `_coverage.md`. No winner is picked there.

## Definition
- A workload module is the part of a benchmark that "construct[s] and submit[s] TXs". S060 calls it "the brain of an emulated SUT client". S060/concepts/workload-module/#overview
- It is a Node.js module with no restriction beyond the API. It exports one factory function, `createWorkloadModule`, that returns an instance of `WorkloadModuleInterface`. S060/concepts/workload-module/#the-api, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151
- `WorkloadModuleInterface` has three async methods: `initializeWorkloadModule`, `submitTransaction`, `cleanupWorkloadModule`. The base versions throw "must be implemented in derived class". v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleInterface.js:31-33, v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleInterface.js:39-41, v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleInterface.js:47-49
- `WorkloadModuleBase` extends the interface. It stores the init arguments on `this` and makes `cleanupWorkloadModule` a no-op, so a subclass needs only `submitTransaction`. S060/concepts/workload-module/#simple-base-class, v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:80-86, v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:93-95
- Both classes are exported from `@hyperledger/caliper-core`, as is `DeclarativeWorkloadModuleBase`. v0.6.0:packages/caliper-core/index.js:31-33
- A declarative workload extends `DeclarativeWorkloadModuleBase`. You describe contracts, functions and parameters under `arguments.behavior`, and you implement only `submitWithArguments()`. S060/concepts/declarative-workload-module/#overview, S060/concepts/declarative-workload-module/#submitwitharguments
- The benchmark generator is a Yeoman generator that writes a benchmark configuration file and a workload file. S060 says it creates "the configuration and callback files". The package is `@hyperledger/generator-caliper`, version 0.6.0. S060/concepts/benchmark-generators/#overview, v0.6.0:packages/generator-caliper/package.json:2, v0.6.0:packages/generator-caliper/package.json:4

## Flow
- Round setup, per worker: the manager sends a prepare message, and the worker runs `prepareTest`. Later a test message makes the worker run `executeRound`. v0.6.0:packages/caliper-core/lib/worker/worker-message-handler.js:204-216, v0.6.0:packages/caliper-core/lib/worker/worker-message-handler.js:228-241
- `prepareTest` loads the module with an empty built-in map: `loadModuleFunction(new Map(), workload.module, 'createWorkloadModule')`. It calls the factory, gets a connector context, then calls `initializeWorkloadModule(workerIndex, totalWorkers, roundIndex, workload.arguments, connector, context)`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151-161
- Module path rule: a value that starts with `./` or `/`, or ends with `.js`, resolves to an absolute path against the configured workspace. Any other value is treated as a package name that you must install. S060 says the same in words. See CB-16. S060/concepts/workload-module/#configuring-the-workload-module, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:149-157, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:244-254
- Deepwiki agrees: the `module` property "can be absolute or relative to the workspace directory". deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.1-workload-modules, query-04-benchmark-config.md
- `executeRound` runs the loop. For each rate-control release it calls `submitTransaction()` in `setImmediate`, without awaiting it. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:121-131
- S060: "The worker process calls this function every time the rate controller enables the next TX." S060/concepts/workload-module/#submittransaction
- A rejection from `submitTransaction()` is stored and rethrown after the loop stops. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:127-136
- Declarative flow at init: `variables` = `{workerIndex, totalWorkers, roundIndex}`; `parameters` = every round argument except `behavior`; each entry of `behavior.contracts` becomes a `Contract`. v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:46-57, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:59-65
- Declarative flow per transaction: pick a contract uniformly at random, pick one of its functions uniformly at random, generate every parameter value, call `submitWithArguments(values)`. v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:82, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract.js:32-40, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function.js:37-43
- Generator flow: `yo` starts the `app` generator, which asks which sub-generator to run (only `Benchmark` is offered) and composes with it. The `benchmark` generator prompts, then writes one workload file and `config.yaml`. v0.6.0:packages/generator-caliper/generators/app/index.js:24-47, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:253-274

## Lifecycle
- One workload module instance is created per worker per round, in `prepareTest`. The same instance serves `executeRound`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151-152, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:204-207
- `initializeWorkloadModule` runs once per round, before the load phase. S060: it is "called by the worker processes before each round". S060/concepts/workload-module/#initializeworkloadmodule
- `prepareTest` releases the connector context in `finally`. `executeRound` then gets its own context, and does not pass it to the module. The module keeps the context it got at init. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:161, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:166-169, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:188
- `submitTransaction` runs once per transaction slot the rate controller releases. S060/concepts/workload-module/#submittransaction
- `cleanupWorkloadModule` runs in the `finally` of `executeRound`, after the rate controller's `end()`. A failure is logged as a warning. S060/concepts/workload-module/#cleanupworkloadmodule, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:225-239
- The worker waits, in 100 ms steps, until finished equals submitted before the round returns. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:58-64

## Best practices
- Inherit from `WorkloadModuleBase` unless you need to change what the interface does. S060/concepts/workload-module/#simple-base-class
- Validate round arguments, and precompute anything expensive, in `initializeWorkloadModule`. S060/concepts/workload-module/#initializeworkloadmodule
- Keep `submitTransaction` cheap. It is on the hot path, and heavy work "might hurt the scheduling precision of TXs". S060/concepts/workload-module/#tips-tricks
- Install third-party packages yourself, for example with `npm install` in the module directory. S060/concepts/workload-module/#tips-tricks
- Reuse Caliper's logging and runtime configuration instead of writing your own. S060/concepts/workload-module/#tips-tricks
- Let an error that should end the round escape `submitTransaction`. Any rejection stops the loop and fails the round. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:127-136
- Do not use `sutContext` as a live handle during the load phase. The context the module holds was released after `prepareTest` (read, not run). v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:166-169
- With a declarative workload, use one contract and one function per round if your `submitWithArguments` must know which was chosen. The object it receives holds only parameter values keyed by parameter name. v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function.js:37-43, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:82
- Run `variable_reference` only with the three variable names the code defines. See CB-18. v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:46-50
- In `uniform_random`, give numeric `min` and `max`. A reversed pair is swapped. v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/uniform-random-value-provider.js:37-47, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/uniform-random-value-provider.js:61-65
- Before you use the generator output, check its rate-controller starter options. See CB-23. v0.6.0:packages/generator-caliper/generators/benchmark/index.js:258-274
- The generator makes a workload and a config only. You still write the network configuration. S060/concepts/benchmark-generators/#next-steps

## Tutorial
### A workload module on the base class
- The S060 example extends `WorkloadModuleBase`, implements `submitTransaction`, and exports `createWorkloadModule`. S060 sends the request with `this.sutAdapter.invokeSmartContract('mycontract', 'v1', txArgs, 30)`. The 0.6.0 connector interface has `sendRequests(requests)` and no `invokeSmartContract`. See CB-15. S060/concepts/workload-module/#example, v0.6.0:packages/caliper-core/lib/common/core/connector-interface.js:95-97
- The generator's own template uses `sendRequests` with a request object. v0.6.0:packages/generator-caliper/generators/benchmark/templates/workload.js:55-63
```js
'use strict';
const { WorkloadModuleBase } = require('@hyperledger/caliper-core');

class MyWorkload extends WorkloadModuleBase {
    async submitTransaction() {
        const myArgs = {
            contractId: 'mycontract',
            contractFunction: 'myfunction',
            contractArguments: [],
            readOnly: false
        };
        return this.sutAdapter.sendRequests(myArgs);
    }
}

function createWorkloadModule() {
    return new MyWorkload();
}
module.exports.createWorkloadModule = createWorkloadModule;
```
- The request keys `contractId`, `contractFunction`, `contractArguments`, `readOnly` come from the generator template, not from a core schema. Each connector defines its own request keys. v0.6.0:packages/generator-caliper/generators/benchmark/templates/workload.js:56-61
- Reference the module in the round. `module` is a path (absolute, or relative to the workspace) or an installed package name. `arguments` reaches `initializeWorkloadModule` as `roundArguments`. S060/concepts/workload-module/#configuring-the-workload-module, deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.1-workload-modules, query-04-benchmark-config.md
```yaml
workload:
  module: benchmarks/workloads/myfunction.js
  arguments:
    contractId: mycontract
```

### A declarative workload
- S060 example, configuration side. S060/concepts/declarative-workload-module/#example
```yaml
workload:
  module: declarative
  arguments:
    parameterOne: param1
    parameterTwo: 42
    behavior:
      contracts:
        - name: contract1
          functions:
            - name: function1
              parameters:
                - name: randomNumber
                  type: uniform_random
                  options:
                    min: 10
                    max: 100
```
- `module: declarative` is not a built-in name in 0.6.0. The worker loads workload modules with an empty built-in map, so the value is treated as a package name. See CB-16. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:154-157
- Code side: write a module that extends `DeclarativeWorkloadModuleBase`, implements `submitWithArguments(generatedArguments)`, and exports `createWorkloadModule`. S060/concepts/declarative-workload-module/#submitwitharguments, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:73-75
- Read S060's `txIndex` and `function` examples with CB-17 and CB-18 open. S060/concepts/declarative-workload-module/#list-element, S060/concepts/declarative-workload-module/#contracts

### The generator
- Install Yeoman, then the generator. S060/concepts/benchmark-generators/#installation
```
npm install -g yo
npm install -g @hyperledger/generator-caliper
```
- Run it interactively. S060 shows `yo caliper` and `yo caliper:benchmark`. The code prints `yo @hyperledger/caliper:<sub-generator>`, and the package README says `yo @hyperledger/caliper`. See CB-24. S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/app/index.js:45, v0.6.0:packages/generator-caliper/README.md:8
- Prompt order: workspace name; contract name, version, function, arguments; benchmark name, description, worker count; round label, rate controller, round-length type; then `txDuration` or `txNumber`. S060/concepts/benchmark-generators/#callback-prompts, S060/concepts/benchmark-generators/#configuration-prompts, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:33-133
- Run it non-interactively with the options in the Reference table. S060 says all options are required. S060/concepts/benchmark-generators/#configuration-prompts
```
yo caliper:benchmark -- --workspace 'myWorkspace' --contractId 'fabcar' --version '0.0.1' --contractFunction 'changeCarOwner' --contractArguments '["CAR001", "Tom"]' --benchmarkName 'Fabcar benchmark' --benchmarkDescription 'Benchmark for performance testing fabcar contract modules' --workers 5 --label 'Round for changing car owner' --rateController 'fixed-rate' --txType 'txDuration' --txDuration 50
```
- The generated layout. S060 shows `benchmarks/callbacks/<function>.js` and `benchmarks/config.yaml`. The code writes `<workspace>/benchmarks/workloads/<function>.js` and `<workspace>/benchmarks/config.yaml`. See CB-20. S060/concepts/benchmark-generators/#next-steps, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:196-199, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:244-247

## Reference
### Workload module interface
| Method | Arguments | When called | Cite |
|---|---|---|---|
| `initializeWorkloadModule` | `workerIndex` (0-based), `totalWorkers`, `roundIndex` (0-based), `roundArguments`, `sutAdapter`, `sutContext` | once per round, before the load phase | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleInterface.js:21-31, S060/concepts/workload-module/#initializeworkloadmodule |
| `submitTransaction` | none | each time the rate controller releases a slot | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleInterface.js:35-41, S060/concepts/workload-module/#submittransaction |
| `cleanupWorkloadModule` | none | end of the round | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleInterface.js:43-49, S060/concepts/workload-module/#cleanupworkloadmodule |

| `WorkloadModuleBase` field | Initial value | Cite |
|---|---|---|
| `workerIndex` | -1 | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:36 |
| `totalWorkers` | -1 | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:42 |
| `roundIndex` | -1 | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:48 |
| `roundArguments` | undefined | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:54 |
| `sutAdapter` | undefined | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:60 |
| `sutContext` | undefined | v0.6.0:packages/caliper-core/lib/worker/workload/workloadModuleBase.js:66 |

### Round keys that select a workload module
| Key | Meaning | Cite |
|---|---|---|
| `workload.module` | required string. Path or package name | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:105-111 |
| `workload.arguments` | optional object. Passed as `roundArguments` | v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:114-116, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:161 |

### Connector methods a module can reach through `sutAdapter`
| Method | Purpose in the interface | Cite |
|---|---|---|
| `sendRequests(requests)` | send one request object, or an array, to the SUT | v0.6.0:packages/caliper-core/lib/common/core/connector-interface.js:89-97 |
| `getContext(roundIndex, args)` | connector-specific context object for the module | v0.6.0:packages/caliper-core/lib/common/core/connector-interface.js:70-79 |
| `releaseContext()` | release that context | v0.6.0:packages/caliper-core/lib/common/core/connector-interface.js:81-87 |

### Declarative workload keys (under `arguments.behavior`)
| Key | Type | Required by code | Cite |
|---|---|---|---|
| `contracts` | list | yes | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:59-64 |
| `contracts[].name` | string | yes, used as the lookup key | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:63 |
| `contracts[].functions` | list | yes. S060's table says `function`. See CB-17 | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract.js:29-30 |
| `contracts[].functions[].name` | string | yes | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract.js:30 |
| `contracts[].functions[].parameters` | list | yes | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function.js:28-30 |
| `parameters[].name` | string | yes, key in the generated object | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function.js:29 |
| `parameters[].type` | string | yes, else an error | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function-parameter.js:26, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/value-provider-factory.js:44-46 |
| `parameters[].options` | object. S060 types it as string. See CB-19 | depends on the provider | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function-parameter.js:26 |
| `contracts[].functionSelection` | not read | no match in the code. See CB-17 | S060/concepts/declarative-workload-module/#contracts |

### Value providers (`type` values)
| `type` | Options | Checks and output | Cite |
|---|---|---|---|
| `uniform_random` | `min`, `max` (numbers) | both must be numbers. A reversed pair is swapped. Inclusive integer in `[min, max]` | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/uniform-random-value-provider.js:37-47, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/uniform-random-value-provider.js:61-65, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/uniform-random-value-provider.js:71-73 |
| `parameter_reference` | `name` (string) | the name must exist among the round arguments. Returns that value | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/parameter-reference-value-provider.js:50-52, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/parameter-reference-value-provider.js:59 |
| `variable_reference` | `name` (string) | the name must exist among the variables. Returns that value | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/variable-reference-value-provider.js:50-52, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/variable-reference-value-provider.js:59 |
| `list_element` | `list` (non-empty array), `selector` (a value-provider spec) | element at `selector value % list.length` | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/list-element-value-provider.js:41-55, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/list-element-value-provider.js:62 |
| `formatted_string` | `format` (string), `parts` (array of provider specs) | `{1}` to `{n}` placeholders, one per part, each used. Out-of-range or missing placeholder is an error | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/formatted-string-value-provider.js:40-49, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/formatted-string-value-provider.js:56-74, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/formatted-string-value-provider.js:88-96 |
| any other value | | throws `Unknown value provider type: <type>` | v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/value-provider-factory.js:70-71 |

- S060 documents the same five providers with the same option names. S060/concepts/declarative-workload-module/#uniform-random, S060/concepts/declarative-workload-module/#parameters-reference, S060/concepts/declarative-workload-module/#variable-reference, S060/concepts/declarative-workload-module/#list-element, S060/concepts/declarative-workload-module/#formatted-string
- Variables available to `variable_reference`: `workerIndex`, `totalWorkers`, `roundIndex`. S060 says its `name` "should refer to a base-class provided variable". S060/concepts/declarative-workload-module/#attributes_2, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:46-50
- Parameters available to `parameter_reference`: every round argument except `behavior`. S060/concepts/declarative-workload-module/#attributes_1, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:52-57

### Generator options (non-interactive)
| Flag | S060 default | Option the code reads, and its default | Cite |
|---|---|---|---|
| `--workspace` | none | `workspace`, none | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:37 |
| `--contractId` | none | `contractId`, none | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:46 |
| `--version` | none | the code reads `contractVersion`. See CB-22 | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:51 |
| `--contractFunction` | none | `contractFunction`, none | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:56 |
| `--contractArguments` | `[]` | `contractArguments`. Missing or unparsable becomes `[]` | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:61, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:183-193 |
| `--benchmarkName` | none | `benchmarkName`, none | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:79 |
| `--benchmarkDescription` | none | `benchmarkDescription`, none | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:84 |
| `--workers` | 5 | `workers`, default 1. See CB-21 | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:22, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:90-91 |
| `--label` | none | `label`, none | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:97 |
| `--rateController` | none | `rateController`: `fixed-rate`, `fixed-backlog`, `linear-rate`, `fixed-feedback-rate` | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:99-108 |
| `--txType` | none | `txType`: `txDuration` or `txNumber` | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:110-117 |
| `--txDuration` | 50 | `txDuration`, default 20. See CB-21 | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:21, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:123-124 |
| `--txNumber` | 50 | `txNumber`, default 50 | v0.6.0:packages/generator-caliper/generators/benchmark/index.js:20, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:130-131 |

- Bad numbers: a non-numeric `workers`, `txDuration` or `txNumber` falls back to the default. A negative value becomes its absolute value. v0.6.0:packages/generator-caliper/generators/benchmark/index.js:214-242

### Generator output
- Round block written to `config.yaml`: `label`, `contractId`, `<txType>: <value>`, `rateControl.type`, `rateControl.opts`, `workload.module` = `benchmarks/workloads/<function>.js`, `workload.arguments` = `contractId`, `contractVersion`. v0.6.0:packages/generator-caliper/generators/benchmark/templates/config.yaml:16-32
- Starter `opts` by rate controller: `fixed-rate` `tps: 10`; `fixed-backlog` `unfinished_per_client: 5`; `linear-rate` `startingTps: 25, finishingTps: 75`; `fixed-feedback-rate` `tps: 100, unfinished_per_client: 100`. See CB-23. v0.6.0:packages/generator-caliper/generators/benchmark/index.js:259-273
- The workload file name is `<contractFunction>.js`. The class name is the function name in PascalCase plus `Workload`. v0.6.0:packages/generator-caliper/generators/benchmark/index.js:179-180, v0.6.0:packages/generator-caliper/generators/benchmark/templates/workload.js:22

## Others
- S060 says the generator "does not provide invokerIdentity or contractArguments as inputs to your callback file". The generated template does embed a fixed `contractArguments` value in the request. S060/concepts/benchmark-generators/#next-steps, v0.6.0:packages/generator-caliper/generators/benchmark/templates/workload.js:59
- Read, not run: `ContractFunction.generateCallArguments()` assigns to `this.generatedValues` and returns a different local variable, `generatedValues`. The member is never created. This looks like a defect for any function that has at least one parameter. v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract-function.js:37-43
- Deepwiki's workload-module snippet matches the code on `module` and `arguments`: "The `arguments` property provides custom settings that will be passed to the workload module's `initializeWorkloadModule` method as the `roundArguments` parameter." deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.1-workload-modules, query-04-benchmark-config.md, v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:161
- Rate controllers, round keys: see `rate-controllers.md` and `benchmark-config.md`.
