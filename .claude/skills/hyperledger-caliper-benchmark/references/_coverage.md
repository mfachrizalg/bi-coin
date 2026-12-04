# Coverage and conflicts

> Sources: Caliper tag v0.6.0 (code); S060, the published 0.6.0 docs (20 pages, 312 anchors); Deepwiki via Context7 (8 snapshots). Checked 2026-12-04.

## Source status
- Code: tag v0.6.0, commit `36014fc1a0834977d42db2e9bb250dd5e1d5bd18`. The installed `lib/` trees of `caliper-cli`, `caliper-core`, and `caliper-fabric` in bi-coin match the tag: 117 files, no differences.
- Docs: S060 is the published 0.6.0 site at `https://hyperledger-caliper.github.io/caliper/0.6.0/`. Its source commit is not pinned. Its 8-gram coverage against main-branch docs commits is about 85%, and no single commit is a clear match. Read S060 as served docs.
- Deepwiki: fetched only through Context7 (`/websites/deepwiki_hyperledger-caliper_caliper`). Direct fetch returned HTTP 429. Cites use the page URL that each snapshot prints. Deepwiki describes a later snapshot than the 0.6.0 tag.
- Release notes (`v0.7.0`, `v0.7.1`, `CHANGELOG-main`, fetched with `gh api`): used only in the 0.7.x fence.
- Context7 snapshot 7 (fabric gateway query): lines 38-40 are compression stand-ins, not verbatim text. No deepwiki URL cited in the skill depends on them.

## Excluded pages
- `getting-started/contributing`: contributor process, no runtime behavior.
- `connectors/ethereum-config`: Ethereum connector, not Fabric.
- `connectors/writing-connectors`: guide for authoring new connectors, out of scope for benchmark use.

## Page coverage

| S060 page | Group | Topic file | Sections |
|---|---|---|---|
| `concepts/bench-config` | B | benchmark-config.md | Definition, Best practices, Tutorial, Reference |
| `concepts/benchmark-generators` | B | workload-modules.md | Definition, Best practices, Tutorial, Reference, Others |
| `concepts/caliper-messengers` | C | runtime-logging-messengers.md | overview, messengers, license |
| `concepts/caliper-monitors` | C | monitors-and-reports.md | overview, resource, process-monitor, docker-monitor, prometheus-monitor, configuring-the-prometheus-monitor, basic-auth, transaction, logging, prometheus, prometheus-push-gateway, basic-auth_1, grafana-visualization, resource-charting, process-charting, docker-charting, prometheus-charting, license |
| `concepts/declarative-workload-module` | B | workload-modules.md | Definition, Tutorial, Reference |
| `concepts/logging-control` | C | runtime-logging-messengers.md | overview, customizing-the-logging-style, setting-the-message-structure, applying-formats, timestamp, label, json, padding, align, attribute-format, colorize, configuring-logging-targets, disabling-loggers, overriding-logger-target-settings, creating-your-own-loggers, tips-tricks, the-format-pipeline, assumptions, the-life-of-a-log, use-a-configuration-file, license |
| `concepts/rate-controllers` | B | rate-controllers.md | Definition, Best practices, Tutorial, Reference, Others |
| `concepts/runtime-config` | C | runtime-logging-messengers.md | overview, setting-sources, in-memory-settings, command-line-arguments, environment-variables, configuration-files, project-level, user-level, machine-level, default-configuration, available-settings, basic-settings, binding-settings, reporting-settings, logging-settings, worker-management-settings, benchmark-phase-settings, authentication-settings, fabric-connector-settings, supported-event-strategies, supported-query-strategies, license |
| `concepts/workload-module` | B | workload-modules.md | Definition, Flow, Lifecycle, Best practices, Tutorial, Reference |
| `connectors/fabric-config` | A | fabric-connector.md | Definition, Lifecycle, Best practices, Reference, Others |
| `getting-started/architecture` | C | overview-and-cli.md | architecture, overview, birds-eye-view, benchmark-configuration-file, network-configuration-file, workload-modules, benchmark-artifacts, multi-platform-support, caliper-processes, the-manager-process, the-worker-process, process-distribution-models, modular-message-transport, interprocess-communication, local-message-broker-communication, distributed-message-broker-communication, license |
| `getting-started/faq` | C | overview-and-cli.md | caliper-faq, i-environment-platform-version, ii-configuration-files-of-caliper, iii-testing-a-blockchain-network, iv-other-questions-related-to-caliper, v-other-questions-related-to-the-backend-blockchain-system, q-how-can-i-monitor-remote-docker-containers, license |
| `getting-started/installing-caliper` | C | overview-and-cli.md | installing-caliper, overview, the-caliper-cli, the-bind-command, custom-bindings, the-unbind-command, the-launch-command, the-launch-manager-command, the-launch-worker-command, caliper-test-phase-control, installing-from-npm, versioning-semantics, pre-requisites, local-npm-install, global-npm-install, using-the-docker-image, starting-a-container, using-docker-compose, license |
| `getting-started/license` | C | overview-and-cli.md | (whole page,  no anchors) |
| `index` | C | overview-and-cli.md | caliper, supported-blockchain-solutions, supported-performance-metrics, architecture, installing-caliper, sample-networks, how-to-contribute, license |
| `tutorial` | C | overview-and-cli.md | (whole page,  no anchors) |
| `tutorial/fabric` | A | fabric-connector.md | Flow, Best practices, Tutorial |
| `getting-started/contributing` | - | excluded | Contributor process |
| `connectors/ethereum-config` | - | excluded | Ethereum connector |
| `connectors/writing-connectors` | - | excluded | Connector authoring guide |

## Conflict register

Each entry gives the claim, its sources, and the 0.6.0 code line. The register does not rank sources.

### Group A

#### CA-1: BFT consensus note on the 1.4 and 2.2 binding sections
- S060/connectors/fabric-config/#binding-with-fabric-14-client-sdk: "Do not use this binding if using the BFT Concensus mechanism in Hyperledger Fabric that was introduced in version 3.0.0, use fabric:fabric-gateway instead."
- S060/connectors/fabric-config/#binding-with-fabric-22-client-sdk: "Do not use this binding if using the BFT Concensus mechanism in Hyperledger Fabric that was introduced in version 3.0.0, use fabric:fabric-gateway instead."
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/4.1-fabric-connector, query-08-fabric-keys.md: "Not compatible with Fabric networks using BFT consensus (introduced in 3.0.0)"
- v0.6.0 code: no match for `bft`, `smartbft`, or `consensus` in `packages` (grep, case-insensitive). The connector class is picked only from the installed npm package (v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:41-64), and the alias key `3` points to the gateway packages (v0.6.0:packages/caliper-cli/lib/lib/config.yaml:52).

#### CA-2: Gateway package pin
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md: "packages: ['@hyperledger/fabric-gateway@1.7.1', '@grpc/grpc-js@1.13.1']"
- v0.6.0 code: key `2.4` lists `@hyperledger/fabric-gateway@1.5.0` and `@grpc/grpc-js@1.10.3`; keys `2.5`, `3`, and `fabric-gateway` share that list. (v0.6.0:packages/caliper-cli/lib/lib/config.yaml:49-53)

#### CA-3: SDK key `gateway`
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md: "The `fabric-gateway` and `gateway` aliases map to the same packages as version 2.4."
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md: "gateway: *fabric-gateway"
- v0.6.0 code: the keys under `sut.fabric` are `1.4`, `1.4.20`, `1`, `2.2`, `2.2.20`, `2.4`, `2.5`, `3`, and `fabric-gateway`; no key is named `gateway`. Bind rejects an unlisted key with `Unknown "<sut>" SDK version "<sdk>"`. (v0.6.0:packages/caliper-cli/lib/lib/config.yaml:40-53, v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:85-90)

#### CA-4: Gateway event and query strategy defaults
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-07-fabric-gateway.md: "eventstrategy: msp_any"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-07-fabric-gateway.md: "querystrategy: msp_round_robin"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md: "(default: msp\_any)"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md: "(default: msp\_round\_robin)"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/4.1-fabric-connector, query-08-fabric-keys.md: "'msp\_all'"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/4.1-fabric-connector, query-08-fabric-keys.md: "'msp\_single'"
- v0.6.0 code: `default.yaml` sets `eventstrategy: msp_any` and `querystrategy: msp_round_robin`, and the 1.4 and 2.2 gateway connectors use `'msp_all'` and `'msp_single'` only as fallbacks when the key is absent. PeerGateway reads neither setting, only `invokeorquery`. (v0.6.0:packages/caliper-core/lib/common/config/default.yaml:222-224, v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricGateway.js:94-95, v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:95-96, v0.6.0:packages/caliper-core/lib/common/config/Config.js:271-273, v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:82)

#### CA-5: `transientMap` type
- S060/connectors/fabric-config/#the-submittransaction-function: "transientMap: Map. Optional. The transient map to pass to the contract."
- v0.6.0 code: the connectors read `transientMap` with `Object.keys(...)` and `transientMap[key]`, which treats it as a plain object. The typedef comment says `Map<string, Buffer>`. (v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:296-303, v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:337-343)

#### CA-6: Name of the endorser-error data key
- S060/connectors/fabric-config/#available-data-keys-for-the-fabric-14-sut-when-gateway-is-not-enabled: "endorsement_result_error<P>"
- v0.6.0 code: the key is built as `endorsement_result_error_${targetName}`, with an underscore before the peer name. (v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:363, v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:528)

#### CA-7: Source of the `<P>` and `<O>` node names
- S060/connectors/fabric-config/#gathered-tx-data: "node names taking their values from the top-level peers and orderers sections from the network configuration file"
- v0.6.0 code: `ConnectorConfiguration` reads only the top-level keys `caliper`, `channels`, and `organizations` (grep of `this.connectorConfiguration.<key>`). Peer names come from the connection profile or from `organizations[].peers` entries, stored as `<mspid>_<endpoint>`. (v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:72, v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:148, v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:230)

#### CA-8: File-system wallet under the Gateway binding
- S060/connectors/fabric-config/#network-configuration-file-reference: "Provide the path to a file system wallet."
- v0.6.0 code: the PeerGateway wallet factory ignores any path and returns an empty in-memory wallet, so a `wallet` entry yields zero identities under the Gateway binding. The 2.2 wallet factory takes the path. (v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:98-99, v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:135, v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/WalletFacadeFactory.js:30-32, v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/WalletFacade.js:27-30, v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:226-236, v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/WalletFacadeFactory.js:30-34)

#### CA-9: Tutorial `contractId` value in the round description
- S060/tutorial/fabric/#populate-rounds: "which we will pass the arguments {assets: 10, contractId: asset-transfer-basic}."
- v0.6.0 code: with no `channel` in the request, `contractId` is looked up in the contractID table (default `id`, which the tutorial sets to `basic`), and a miss throws `Could not find details for contract ID <id>`. The tutorial YAML uses `contractId: basic`. (v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:138-142, v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:413-425)

#### CA-10: Tutorial round key `workloads`
- S060/tutorial/fabric/#populate-rounds: "workloads - the workload module to use, with arguments to pass to the module."
- v0.6.0 code: the round orchestrator requires the key `workload` (singular) and `workload.module`. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:97-106)

#### CA-11: Tutorial request key `chaincodeArguments`
- S060/tutorial/fabric/#populate-submittransaction: "chaincodeArguments set as an array that contains the asset to query in this run."
- v0.6.0 code: no match for `chaincodeArguments` in `packages/caliper-fabric/lib` (grep). The connector reads `contractArguments`. (v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:151-153, v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:294)

#### CA-12: Spelling of the gateway-enabled command-line flag
- S060/connectors/fabric-config/#binding-with-fabric-14-client-sdk: "specifying –caliper-Fabric-gateway-enabled as a command line option"
- v0.6.0 code: the setting key is `caliper-fabric-gateway-enabled`. Argument and environment names that start with `caliper-` are lower-cased and have `_` turned into `-`. (v0.6.0:packages/caliper-core/lib/common/config/Config.js:167, v0.6.0:packages/caliper-core/lib/common/config/Config.js:180-188)

### Group B

#### CB-1: default rate controller when none is given
- S060/concepts/rate-controllers/#fixed-rate: "also the default option if no controller is specified"
- v0.6.0 code: the round check throws when `rateControl` is missing, and `loadModuleFunction` has no fallback for an undefined type. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:85-87, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:149-151)

#### CB-2: `logChange` on `composite-rate`
- S060/concepts/rate-controllers/#options-and-use_4: "logChange: a boolean value indicating whether the switches between the specified rate controllers should be logged or not."
- v0.6.0 code: no match for `logChange` in packages (grep, all of `packages` excluding node_modules). The controller logs every switch at debug level with no option. (v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:203, v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:230)

#### CB-3: `logEnd` on `record-rate`
- S060/concepts/rate-controllers/#record-rate: "logEnd: optional. Indicates whether to log that the recordings are written to the file(s). Defaults to false."
- v0.6.0 code: no match for `logEnd` in `packages/caliper-core/lib` (grep). The only hits under `packages` are two test option objects at v0.6.0:packages/caliper-core/test/worker/rate-control/recordRate.js:55 and v0.6.0:packages/caliper-core/test/worker/rate-control/recordRate.js:87. The controller logs the write at debug level with no option. (v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:161)

#### CB-4: `logWarnings` on `replay-rate`
- S060/concepts/rate-controllers/#replay-rate: "logWarnings: optional. Indicates whether to log that there are no more recordings to replay, so the defaultSleepTime is used between consecutive transactions. Defaults to false."
- v0.6.0 code: no match for `logWarnings` in packages (grep, all of `packages` excluding node_modules). The controller logs one warning, once, with no option. (v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:139-142)

#### CB-5: `defaultSleepTime` default on `replay-rate`
- S060/concepts/rate-controllers/#replay-rate: "defaultSleepTime: optional. Determines the sleep time between transactions for the case when the benchmark execution is longer than the specified recording. Defaults to 20 ms."
- v0.6.0 code: `this.defaultSleepTime = Number(this.options.defaultSleepTime || 100);`, so the fallback is 100. (v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:55)

#### CB-6: base of the `<C>` and `<R>` path placeholders
- S060/concepts/rate-controllers/#record-rate: "<C>: placeholder for the 1-based index of the current client that uses this rate controller. - <R>: placeholder for the 1-based index of the current round that uses this rate controller."
- v0.6.0 code: the controller substitutes `this.roundIndex` and `this.workerIndex` unchanged. `getRoundIndex()` is documented as "Gets the zero-based index of the round." and the worker index comes from `indexOf` over the registered workers. (v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:77-78, v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:71-72, v0.6.0:packages/caliper-core/lib/common/messages/testMessage.js:94-99, v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:193)

#### CB-7: root of relative paths
- S060/concepts/rate-controllers/#record-rate: "The path can be either an absolute path or relative to the root Caliper directory."
- S060/concepts/rate-controllers/#adding-custom-controllers: "# relative path from the Caliper directory"
- v0.6.0 code: `resolvePath` returns `path.resolve(root_path || Config.get(Config.keys.Workspace), relOrAbsPath)`, so a relative path resolves against the configured workspace. `record-rate` and `replay-rate` call it without a root. (v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:253, v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:79)

#### CB-8: `includeFailed` on `maximum-rate`
- S060/concepts/rate-controllers/#options-and-use_2: "includeFailed: boolean flag to indicate if the achieved TPS analysis within the controller is to include failed transactions (default true)"
- v0.6.0 code: `this.includeFailed = this.options.includeFailed ? this.options.includeFailed : true;`, so a configured `false` is replaced by `true`. (v0.6.0:packages/caliper-core/lib/worker/rate-control/maxRate.js:49)

#### CB-9: `transactionLoad` of `fixed-feedback-rate` "for each client"
- S060/concepts/rate-controllers/#fixed-feedback-rate: "The fixed feedback rate controller, driving at 100 TPS, 100 unfinished transactions for each client, is specified through the following controller option:"
- v0.6.0 code: the unfinished limit per worker is `transactionLoad / this.numberOfWorkers`, so the configured value is a total across workers. (v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedFeedbackRate.js:52-53)

#### CB-10: custom controller `require` path and class name
- S060/concepts/rate-controllers/#adding-custom-controllers: "const RateInterface = require('path-to-caliper/caliper-core/lib/rate-control/rateInterface.js');"
- S060/concepts/rate-controllers/#adding-custom-controllers: "The object returned by createRateController must implement the /packages/caliper-core/lib/worker/rate-control/rateInterface.js interface"
- v0.6.0 code: the interface file is `packages/caliper-core/lib/worker/rate-control/rateInterface.js`. `packages/caliper-core/lib` holds `common`, `manager` and `worker` (ls and find), with no `rate-control` directory at its top. `packages/caliper-core/index.js` exports no `RateInterface`. (v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:20, v0.6.0:packages/caliper-core/index.js:17-33)

#### CB-11: first argument of the custom controller factory
- S060/concepts/rate-controllers/#adding-custom-controllers: "An TestMessage parameter that is the object representation of the opts attribute set in the configuration file, and contains the custom settings of your rate controller."
- v0.6.0 code: the factory receives the whole `TestMessage`. The `opts` object is reachable as `testMessage.getRateControlSpec().opts`, which `RateInterface` stores as `this.options`. (v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:57, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateInterface.js:32-33)

#### CB-12: `zero-rate` in deepwiki
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md: "| `zero-rate` | Sends a single transaction at the start of the round | `txDuration` |"
- S060/concepts/rate-controllers/#zero-rate: "This controller stops the workload generation for the duration of the round."
- v0.6.0 code: `zero-rate` reads no options, throws for a `txNumber` round, and sleeps for the whole round duration. (v0.6.0:packages/caliper-core/lib/worker/rate-control/noRate.js:37-41, v0.6.0:packages/caliper-core/lib/worker/rate-control/noRate.js:49)

#### CB-13: `outputFile` and `inputFile` in deepwiki
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md: "| `record-rate` | Records transaction submission times for later replay | `outputFile` |"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md: "| `replay-rate` | Replays transaction submissions based on recorded timings | `inputFile` |"
- v0.6.0 code: no match for `outputFile` or `inputFile` in packages (grep, all of `packages` excluding node_modules). `record-rate` reads `pathTemplate`, `rateController`, `outputFormat`. `replay-rate` reads `pathTemplate`, `inputFormat`, `defaultSleepTime`. (v0.6.0:packages/caliper-core/lib/worker/rate-control/recordRate.js:55-75, v0.6.0:packages/caliper-core/lib/worker/rate-control/replayRate.js:50-67)

#### CB-14: `controllers` and `switchAfter` in deepwiki
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.2-rate-controllers, query-05-rate-controllers.md: "| `composite-rate` | Combines multiple rate controllers sequentially | `controllers`, `switchAfter` |"
- v0.6.0 code: `composite-rate` reads `weights` and `rateControllers`. No match for `switchAfter` in packages (grep, all of `packages` excluding node_modules), and none for `options.controllers` in `packages/caliper-core/lib`. (v0.6.0:packages/caliper-core/lib/worker/rate-control/compositeRate.js:76-77)

#### CB-15: `invokeSmartContract` in the workload example
- S060/concepts/workload-module/#example: "return this.sutAdapter.invokeSmartContract('mycontract', 'v1', txArgs, 30);"
- v0.6.0 code: no match for `invokeSmartContract` in packages (grep, all of `packages` excluding node_modules). The connector interface defines `sendRequests(requests)`. (v0.6.0:packages/caliper-core/lib/common/core/connector-interface.js:95-97)

#### CB-16: `module: declarative`
- S060/concepts/declarative-workload-module/#example: "The WorkloadModule used here is declarative."
- v0.6.0 code: the worker loads workload modules with an empty built-in map, so `declarative` falls to the package-name branch. Core exports `DeclarativeWorkloadModuleBase` as a class. A grep for `declarative` in `packages` outside the declarative folder finds only that export and test files. (v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151, v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:154-157, v0.6.0:packages/caliper-core/index.js:33)

#### CB-17: `functionSelection` and `function` in the contracts table
- S060/concepts/declarative-workload-module/#contracts: "functionSelection | string | Type of contract picking logic."
- S060/concepts/declarative-workload-module/#contracts: "function | list | List of function descriptions."
- v0.6.0 code: no match for `functionSelection` in packages (grep, all of `packages` excluding node_modules). The code reads `contract.functions`, and picks the contract and the function uniformly at random. S060's own example uses `functions`. (v0.6.0:packages/caliper-core/lib/worker/workload/declarative/contract.js:29-32, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:65)

#### CB-18: `txIndex` as a workload variable
- S060/concepts/declarative-workload-module/#example_3: "name: txIndex #a Caliper workload parameter"
- v0.6.0 code: the declarative base defines the variables `workerIndex`, `totalWorkers`, `roundIndex`. The variable provider throws when the name is not among them. No match for `txIndex` in `packages/caliper-core/lib` or `packages/caliper-core/index.js` (grep). Under `packages`, `txIndex` appears only in files of `packages/caliper-tests-integration`, as instance variables of user workload code. (v0.6.0:packages/caliper-core/lib/worker/workload/declarative/declarative-workload-module-base.js:46-50, v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/variable-reference-value-provider.js:50-52)

#### CB-19: type of `options` in declarative parameters
- S060/concepts/declarative-workload-module/#parameters: "options | string | Additional information about the parameter definition."
- v0.6.0 code: providers read `options` as an object, for example `this.options.min`. (v0.6.0:packages/caliper-core/lib/worker/workload/declarative/value-providers/uniform-random-value-provider.js:37)

#### CB-20: where the generator writes the workload file
- S060/concepts/benchmark-generators/#using-the-generator: "create myBenchmark/benchmarks/callbacks/changeCarOwner.js"
- v0.6.0 code: the destination is `<workspace>/benchmarks/workloads/<function>.js`. (v0.6.0:packages/generator-caliper/generators/benchmark/index.js:198)

#### CB-21: generator defaults for workers and `txDuration`
- S060/concepts/benchmark-generators/#using-the-generator: "--workers | 5 | A value for the number of workers."
- S060/concepts/benchmark-generators/#using-the-generator: "--txDuration | 50 | The value for transaction duration if “txDuration” was entered for txType."
- v0.6.0 code: `defaultTxDuration = 20` and `defaultWorkerCount = 1`. `defaultTxValue = 50` matches S060's `--txNumber` default. (v0.6.0:packages/generator-caliper/generators/benchmark/index.js:20-22, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:90, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:123)

#### CB-22: generator flag `--version`
- S060/concepts/benchmark-generators/#using-the-generator: "--version | | The version of your smart contract."
- v0.6.0 code: the generator reads the option `contractVersion`. No option named `version` is read. (v0.6.0:packages/generator-caliper/generators/benchmark/index.js:51, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:177)

#### CB-23: generator rate controller choices and starter `opts`
- S060/concepts/benchmark-generators/#configuration-prompts: "The generated configuration file will use default opts for whichever rate controller is chosen."
- v0.6.0 code: the `Fixed Backlog` choice writes `type: fixed-backlog` with `unfinished_per_client: 5`. `fixed-feedback-rate` gets `tps: 100, unfinished_per_client: 100`. The built-in controller names do not include `fixed-backlog`. No match for `unfinished_per_client` in `packages/caliper-core/lib` (grep); it appears only in the generator. (v0.6.0:packages/generator-caliper/generators/benchmark/index.js:104, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:263-272, v0.6.0:packages/caliper-core/lib/worker/rate-control/rateControl.js:21-31)

#### CB-24: generator command name
- S060/concepts/benchmark-generators/#using-the-generator: "yo caliper"
- S060/concepts/benchmark-generators/#using-the-generator: "yo caliper:benchmark"
- v0.6.0 code: the app generator prints `yo @hyperledger/caliper:${subgenerator}`. The package README says `yo @hyperledger/caliper`. (v0.6.0:packages/generator-caliper/generators/app/index.js:45, v0.6.0:packages/generator-caliper/README.md:8)

#### CB-25: custom controller round snippet written as a list
- S060/concepts/rate-controllers/#adding-custom-controllers: "- type: ../maxRateController.js"
- v0.6.0 code: the round check rejects an array value for `rateControl`. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:93-95)

### Group C

#### CC-1: FAQ throughput and send-rate formula
- S060/getting-started/faq/#iv-other-questions-related-to-caliper: "So the send rate and the throughput are calculated by (Succ+Fail) / (last submitting time - first submitting time)."
- v0.6.0 code: Send Rate (TPS) divides (Succ + Fail) by (lastCreateTime - firstCreateTime) in seconds. Throughput (TPS) divides (Succ + Fail) by (lastFinishTime - firstCreateTime) in seconds. The FAQ formula fits Send Rate only, if "submitting time" means create time. The create time is set when the TxStatus object is built, and the finish time when it is marked success or failed. The progress observer computes counts and latencies, not rates. (v0.6.0:packages/caliper-core/lib/manager/report/report.js:164; v0.6.0:packages/caliper-core/lib/manager/report/report.js:168; v0.6.0:packages/caliper-core/lib/common/core/transaction-status.js:29; v0.6.0:packages/caliper-core/lib/manager/test-observers/default-observer.js:150-184)

#### CC-2: default logging template
- S060/concepts/logging-control/#setting-the-message-structure: "template: '%timestamp% %level% [%label%] [%module%] %message% (%metadata%)'"
- v0.6.0 code: the default template has no spaces or brackets: '%timestamp%%level%%label%%module%%message%%metadata%'. Spaces and brackets come from the default `attributeformat` values. The S060 page itself shows the no-space form in its pipeline example. (v0.6.0:packages/caliper-core/lib/common/config/default.yaml:103; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:31-32)

#### CC-3: `%meta%` and `%time%` placeholders in S060 logging examples
- S060/concepts/logging-control/#use-a-configuration-file: "template: '%level% [%module%]: %message% %meta%'"
- S060/concepts/logging-control/#setting-the-message-structure: "--caliper-logging-template="%time%: %message%""
- v0.6.0 code: the template substitution knows only six placeholders: %timestamp%, %level%, %label%, %module%, %message%, %metadata%. `%meta%` and `%time%` have no match, so they stay in the output as written. (v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:34-39; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:46-51)

#### CC-4: logging transaction module behaviour and options
- S060/concepts/caliper-monitors/#logging: "The logging transaction module is used to log aggregated transaction statistics at the completion of a test round, within the worker."
- S060/concepts/caliper-monitors/#logging: "No options are required by the module."
- v0.6.0 code: the logging observer logs every finished transaction result as one JSON string. `txSubmitted` does nothing. It reads two options: `loggerModuleName` (default `txInfo`) and `messageLevel` (default `info`). (v0.6.0:packages/caliper-core/lib/worker/tx-observers/logging-tx-observer.js:34-35; v0.6.0:packages/caliper-core/lib/worker/tx-observers/logging-tx-observer.js:42; v0.6.0:packages/caliper-core/lib/worker/tx-observers/logging-tx-observer.js:50-65)

#### CC-5: key-name normalisation for arguments and environment variables
- S060/concepts/runtime-config/#command-line-arguments: "The arguments will be converted to lower-case letters and every _ character will be replaced with -."
- S060/concepts/runtime-config/#command-line-arguments: "Both ways will result in the setting key mymodule-performance-shoudbefast associated with the boolean value true."
- S060/concepts/runtime-config/#environment-variables: "Caliper performs the same transformation as with command line arguments: the variable names will be converted to lower-case letters and every _ character will be replaced with -."
- v0.6.0 code: the transform lower-cases and replaces `_` but assigns the new key only when it starts with `caliper-`. A key such as `MYMODULE_PERFORMANCE_SHOULDBEFAST` keeps its original name. (v0.6.0:packages/caliper-core/lib/common/config/Config.js:180-188; v0.6.0:packages/caliper-core/lib/common/config/Config.js:239; v0.6.0:packages/caliper-core/lib/common/config/Config.js:242)

#### CC-6: `caliper-workspace` is not required
- S060/getting-started/installing-caliper/#the-launch-manager-command: "However, the command requires the following parameters to be set:"
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2-cli-and-usage, query-01-cli-architecture.md: "Requires workspace, benchconfig, and networkconfig paths."
- v0.6.0 code: `caliper-workspace` defaults to `./`, and the path check carries the comment `default is "./"`. Only the bench config and network config paths have no default and throw when unset. (v0.6.0:packages/caliper-core/lib/common/config/default.yaml:56; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:55; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:59-63; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:72-76)

#### CC-7: `bind --help` usage line
- S060/getting-started/installing-caliper/#the-bind-command: "caliper bind --caliper-bind-sut fabric:fabric-gateway --caliper-bind-cwd ./ --caliper-bind-args="-g""
- v0.6.0 code: the usage string uses `fabric:2.2`: "Usage:\n  caliper bind --caliper-bind-sut fabric:2.2 --caliper-bind-cwd ./ --caliper-bind-args="-g"". (v0.6.0:packages/caliper-cli/lib/bindCommand.js:38)

#### CC-8: `launch worker --help` usage line
- S060/getting-started/installing-caliper/#the-launch-worker-command: "caliper launch manager --caliper-bind-sut fabric:2.2 [other options]"
- v0.6.0 code: the usage string of the worker command reads `caliper launch worker --caliper-bind-sut fabric:2.2 [other options]`. (v0.6.0:packages/caliper-cli/lib/launch/launchWorkerCommand.js:37)

#### CC-9: `CALIPER_BIND_SDK` environment variable
- S060/getting-started/installing-caliper/#using-the-docker-image: "The easiest way to do this is through the CALIPER_BIND_SUT and CALIPER_BIND_SDK environment variables."
- v0.6.0 code: no match for `CALIPER_BIND_SDK` or `caliper-bind-sdk` in packages or scripts (grep, case-insensitive). The bind keys are `caliper-bind-sut`, `-args`, `-cwd`, `-file`. The SDK version is the part after `:` in the `caliper-bind-sut` value. (v0.6.0:packages/caliper-core/lib/common/config/Config.js:34-39; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:43-51)

#### CC-10: process monitor statistics
- S060/concepts/caliper-monitors/#resource: "This monitor will retrieve statistics on: [memory(max), memory(avg), CPU(max), CPU(avg), Network I/O, Disc I/O]"
- v0.6.0 code: the process monitor result columns are Name, Memory(max), Memory(avg), CPU%(max), CPU%(avg). It records only memory and CPU samples. The Docker monitor has the network and disc columns. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:45-50; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:248)

#### CC-11: charting block shape
- S060/concepts/caliper-monitors/#resource-charting: "- metrics: [all | <sting list>]"
- v0.6.0 code: the chart builder reads `chartTypes[chartType].metrics`, so each chart type must map straight to an object with `metrics`. With a list value `.metrics` is undefined, and the code logs that `metrics` is not provided and returns no charts. The S060 process, Docker, and Prometheus examples use the object form. (v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:40-42; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:72-75)

#### CC-12: default to the Prometheus PushGateway
- S060/concepts/caliper-monitors/#resource: "If defined, the provision of a Prometheus server will cause Caliper to default to using the Prometheus PushGateway."
- v0.6.0 code: no match for any switch to the push gateway. The Prometheus resource monitor only builds a query client. Transaction observers load only from the declared `monitors.transaction` list. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:37-62; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-dispatch.js:46-50)

#### CC-13: top-level `observer` block in the benchmark config
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.3-monitoring-and-reporting, query-06-monitors-reports.md: "The `interval` for Docker monitor is in seconds, while the observer interval is in milliseconds."
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.3-monitoring-and-reporting, query-06-monitors-reports.md: "type: prometheus"
- v0.6.0 code: a top-level `observer` key is read only by the benchmark validator. The engine calls it at start. It accepts `type` of `none`, `local`, or `prometheus`, and requires `interval` unless the type is `none`. No other code reads `benchmarkConfig.observer`. Transaction observers come from `monitors.transaction`. The manager progress observer is chosen by `caliper-progress-reporting-enabled`. (v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:90; v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:20; v0.6.0:packages/caliper-core/lib/common/utils/benchmark-validator.js:38-58; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-interface.js:48; v0.6.0:packages/caliper-core/lib/manager/test-observers/test-observer.js:32)

#### CC-14: `$interval` placeholder in Prometheus queries
- deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3.3-monitoring-and-reporting, query-06-monitors-reports.md: "The Prometheus monitor uses `$interval` placeholder in queries and supports `statistic` and `label` options."
- v0.6.0 code: no match for `$interval` in packages/caliper-core/lib (fixed-string grep). The query helper URI-encodes text inside braces and appends `start`, `end`, and `step` to a `query_range` URL. (v0.6.0:packages/caliper-core/lib/common/prometheus/prometheus-query-helper.js:32-43)

#### CC-15: how chart metric names are matched
- S060/concepts/caliper-monitors/#resource-charting: "The provided list is matched against metrics using a string comparison, and so it is only required to provide the initial part of the required match."
- v0.6.0 code: a metric is included when the column name contains the given text anywhere (`metric.includes(include)`), not only at the start. The code comment says to beware of units appended to the metric name, and columns such as `Memory(max)` are renamed with a unit suffix before charting. (v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:97-104; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-utilities.js:86-124)

Digest items left unverified, not published: A 9, B 11, C 13.
