# Caliper 0.6.0 commands and flags

Syntax as written in the cited source. Cite formats are defined in `SKILL.md`.

## fabric-connector.md

| Command or flag | Purpose | Cite |
|---|---|---|
| `caliper bind --caliper-bind-sut <SUT type>:<SDK version>` | Install the npm packages for one SDK binding | `v0.6.0:packages/caliper-cli/lib/bindCommand.js:33` |
| `--caliper-bind-sut` | Name and version of the platform and SDK to bind to | `v0.6.0:packages/caliper-cli/lib/bindCommand.js:33` |
| `--caliper-bind-cwd` | Working directory for the SDK install | `v0.6.0:packages/caliper-cli/lib/bindCommand.js:34` |
| `--caliper-bind-args` | Extra arguments passed to npm install | `v0.6.0:packages/caliper-cli/lib/bindCommand.js:35` |
| `--caliper-bind-file` | YAML file that overrides the default package versions | `v0.6.0:packages/caliper-cli/lib/bindCommand.js:36` |
| `npx caliper bind --caliper-bind-sut fabric:fabric-gateway` | Bind the Fabric Gateway SDK (tutorial step 1) | `S060/tutorial/fabric/#step-1-create-a-caliper-workspace` |
| `npm install --only=prod @hyperledger/caliper-cli@0.6.0` | Install the Caliper CLI locally (tutorial step 1) | `S060/tutorial/fabric/#step-1-create-a-caliper-workspace` |
| `npx caliper launch manager` | Start the manager process of a benchmark run | `v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:27-28` |
| `--caliper-workspace` | Workspace directory of the run | `v0.6.0:packages/caliper-core/lib/common/config/Config.js:75` |
| `--caliper-networkconfig` | Network configuration file, relative to the workspace | `v0.6.0:packages/caliper-core/lib/common/config/Config.js:80` |
| `--caliper-benchconfig` | Benchmark configuration file, relative to the workspace | `v0.6.0:packages/caliper-core/lib/common/config/Config.js:79` |
| `--caliper-flow-only-test` | Run only the test phase of the flow | `v0.6.0:packages/caliper-core/lib/common/config/Config.js:143` |
| `--caliper-fabric-gateway-localhost <bool>` | Override whether discovered endpoints convert to localhost | `v0.6.0:packages/caliper-core/lib/common/config/Config.js:169` |
| `--caliper-fabric-gateway-enabled` | Turn on the Gateway API for the 1.4 binding | `v0.6.0:packages/caliper-core/lib/common/config/Config.js:167` |
| `curl -sSL <Fabric bootstrap script URL> \| bash -s -- 2.5.7 1.5.10` | Pull Fabric 2.5.7 and Fabric CA 1.5.10 binaries and images (tutorial prerequisite) | `S060/tutorial/fabric/#overview` |
| `./network.sh up createChannel` | Start the Fabric test network and create a channel (tutorial prerequisite) | `S060/tutorial/fabric/#overview` |
| `./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-javascript -ccl javascript` | Deploy the asset-transfer-basic chaincode (tutorial prerequisite) | `S060/tutorial/fabric/#overview` |

## benchmark-config.md

| Command or flag | Purpose | Cite |
|---|---|---|
| `caliper-benchconfig` | setting key (not a flag) that holds the benchmark configuration file path | `S060/concepts/bench-config/#overview, v0.6.0:packages/caliper-core/lib/common/config/Config.js:79` |

## rate-controllers.md

| Command or flag | Purpose | Cite |
|---|---|---|


## workload-modules.md

| Command or flag | Purpose | Cite |
|---|---|---|
| `npm install -g yo` | install Yeoman, required before the generator | `S060/concepts/benchmark-generators/#installation` |
| `npm install -g @hyperledger/generator-caliper` | install the Caliper Yeoman generator | `S060/concepts/benchmark-generators/#installation` |
| `yo caliper` | run the generator interactively and pick a sub-generator (S060 form, see CB-24) | `S060/concepts/benchmark-generators/#using-the-generator` |
| `yo caliper:benchmark` | run the benchmark sub-generator directly (S060 form, see CB-24) | `S060/concepts/benchmark-generators/#using-the-generator` |
| `yo @hyperledger/caliper` | run the generator (package README form) | `v0.6.0:packages/generator-caliper/README.md:8` |
| `yo @hyperledger/caliper:<sub-generator>` | hint the app generator prints for running a sub-generator | `v0.6.0:packages/generator-caliper/generators/app/index.js:45` |
| `yo caliper:benchmark -- --workspace ... --txDuration 50` | run the benchmark generator non-interactively; S060 says all options are required | `S060/concepts/benchmark-generators/#using-the-generator` |
| `--workspace` | generator option: folder for the generated benchmark files | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:37` |
| `--contractId` | generator option: smart contract name | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:46` |
| `--version` | generator option in S060: smart contract version; the code reads contractVersion (CB-22) | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:51` |
| `--contractFunction` | generator option: smart contract function to benchmark | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:56` |
| `--contractArguments` | generator option: function arguments as a JSON array, default [] | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:61` |
| `--benchmarkName` | generator option: benchmark name | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:79` |
| `--benchmarkDescription` | generator option: benchmark description | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:84` |
| `--workers` | generator option: number of workers; S060 default 5, code default 1 (CB-21) | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:91` |
| `--label` | generator option: round label | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:97` |
| `--rateController` | generator option: rate controller type for the round | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:108` |
| `--txType` | generator option: round length by txDuration or txNumber | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:117` |
| `--txDuration` | generator option: round duration; S060 default 50, code default 20 (CB-21) | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:124` |
| `--txNumber` | generator option: round transaction count, default 50 | `S060/concepts/benchmark-generators/#using-the-generator, v0.6.0:packages/generator-caliper/generators/benchmark/index.js:131` |

## overview-and-cli.md

| Command or flag | Purpose | Cite |
|---|---|---|
| `caliper --help (-h)` | Show usage information | `v0.6.0:packages/caliper-cli/caliper.js:28; v0.6.0:packages/caliper-cli/caliper.js:34; v0.6.0:packages/caliper-cli/caliper.js:37` |
| `caliper --version (-v)` | Print the CLI version, v-prefixed (v0.6.0 for this tag) | `v0.6.0:packages/caliper-cli/caliper.js:22; v0.6.0:packages/caliper-cli/caliper.js:33; v0.6.0:packages/caliper-cli/caliper.js:35` |
| `caliper completion` | Generate a shell completion script (yargs completion) | `S060/getting-started/installing-caliper/#the-caliper-cli; v0.6.0:packages/caliper-cli/caliper.js:26` |
| `caliper bind [options]` | Bind Caliper to a SUT and its SDK version by running npm install of the binding packages | `S060/getting-started/installing-caliper/#the-bind-command; v0.6.0:packages/caliper-cli/lib/bindCommand.js:28-29` |
| `caliper unbind [options]` | Remove the packages installed by a previous bind (npm uninstall) | `S060/getting-started/installing-caliper/#the-unbind-command; v0.6.0:packages/caliper-cli/lib/unbindCommand.js:28-29; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:150` |
| `caliper launch <subcommand>` | Parent command. Requires the subcommand manager or worker | `S060/getting-started/installing-caliper/#the-launch-command; v0.6.0:packages/caliper-cli/lib/launchCommand.js:17-21` |
| `caliper launch manager [options]` | Start the manager process that coordinates the benchmark run | `S060/getting-started/installing-caliper/#the-launch-manager-command; v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:27-28` |
| `caliper launch worker [options]` | Start a worker process that generates the workload | `S060/getting-started/installing-caliper/#the-launch-worker-command; v0.6.0:packages/caliper-cli/lib/launch/launchWorkerCommand.js:27-28` |
| `caliper launch --help` | Show help for the launch command (docs example uses npx) | `S060/getting-started/installing-caliper/#the-launch-command` |
| `--caliper-bind-sut` | SUT type and SDK version to bind, in <SUT type>:<SDK version> form (bind, unbind, launch manager, launch worker) | `S060/getting-started/installing-caliper/#the-bind-command; v0.6.0:packages/caliper-cli/lib/bindCommand.js:33; v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:32` |
| `--caliper-bind-cwd` | Working directory for the SDK install or removal | `S060/getting-started/installing-caliper/#the-bind-command; v0.6.0:packages/caliper-cli/lib/bindCommand.js:34` |
| `--caliper-bind-args` | Extra arguments passed to npm install or npm remove, set with the = notation | `S060/getting-started/installing-caliper/#the-bind-command; v0.6.0:packages/caliper-cli/lib/bindCommand.js:35` |
| `--caliper-bind-file` | YAML file that overrides the built-in package versions when binding | `S060/getting-started/installing-caliper/#custom-bindings; v0.6.0:packages/caliper-cli/lib/bindCommand.js:36` |
| `--caliper-flow-skip-start` | Skip the start phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:133; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:171-181` |
| `--caliper-flow-skip-init` | Skip the init phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:134; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:171-181` |
| `--caliper-flow-skip-install` | Skip the install phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:135; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:171-181` |
| `--caliper-flow-skip-test` | Skip the test phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:136; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:171-181` |
| `--caliper-flow-skip-end` | Skip the end phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:137; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:171-181` |
| `--caliper-flow-only-start` | Run only the start phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:140; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:183-193` |
| `--caliper-flow-only-init` | Run only the init phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:141; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:183-193` |
| `--caliper-flow-only-install` | Run only the install phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:142; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:183-193` |
| `--caliper-flow-only-test` | Run only the test phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:143; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:183-193` |
| `--caliper-flow-only-end` | Run only the end phase (default false) | `S060/concepts/runtime-config/#benchmark-phase-settings; S060/getting-started/installing-caliper/#caliper-test-phase-control; v0.6.0:packages/caliper-core/lib/common/config/Config.js:144; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:183-193` |

## monitors-and-reports.md

| Command or flag | Purpose | Cite |
|---|---|---|
| `--caliper-progress-reporting-enabled` | Turn the manager progress display on or off (default true) | `S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:72; v0.6.0:packages/caliper-core/lib/common/config/Config.js:52` |
| `--caliper-progress-reporting-interval` | Progress update interval in ms (default 5000) | `S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:74; v0.6.0:packages/caliper-core/lib/common/config/Config.js:53` |
| `--caliper-report-path` | Report file path (default report.html) | `S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:43; v0.6.0:packages/caliper-core/lib/common/config/Config.js:41` |
| `--caliper-report-options` | Options for fs.writeFile when writing the report (default flag w, mode 0666) | `S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:44-47; v0.6.0:packages/caliper-core/lib/common/config/Config.js:42` |
| `--caliper-report-precision` | Significant digits in the report (default 3) | `S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:49; v0.6.0:packages/caliper-core/lib/common/config/Config.js:43` |
| `--caliper-report-charting-hue / -scheme / -transparency` | Chart colour settings (defaults 21, triade, 0.6) | `S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:51-54; v0.6.0:packages/caliper-core/lib/common/config/Config.js:45-47` |
| `--caliper-auth-prometheus-username / -password` | Basic auth for the Prometheus server | `S060/concepts/runtime-config/#authentication-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:17-29; v0.6.0:packages/caliper-core/lib/common/config/Config.js:30-31` |
| `--caliper-auth-prometheuspush-username / -password` | Basic auth for the Prometheus push gateway | `S060/concepts/runtime-config/#authentication-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:17-29; v0.6.0:packages/caliper-core/lib/common/config/Config.js:26-27` |

## runtime-logging-messengers.md

| Command or flag | Purpose | Cite |
|---|---|---|
| `--caliper-workspace` | Root directory for relative paths (default ./) | `S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:56; v0.6.0:packages/caliper-core/lib/common/config/Config.js:75` |
| `--caliper-benchconfig` | Path to the benchmark configuration file (no default) | `S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:64; v0.6.0:packages/caliper-core/lib/common/config/Config.js:79` |
| `--caliper-networkconfig` | Path to the network configuration file (no default) | `S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:66; v0.6.0:packages/caliper-core/lib/common/config/Config.js:80` |
| `--caliper-projectconfig` | Project-level runtime config file (else caliper.yaml in the workspace) | `S060/concepts/runtime-config/#project-level; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:58; v0.6.0:packages/caliper-core/lib/common/config/Config.js:76` |
| `--caliper-userconfig` | User-level runtime config file | `S060/concepts/runtime-config/#user-level; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:60; v0.6.0:packages/caliper-core/lib/common/config/Config.js:77` |
| `--caliper-machineconfig` | Machine-level runtime config file | `S060/concepts/runtime-config/#machine-level; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:62; v0.6.0:packages/caliper-core/lib/common/config/Config.js:78` |
| `--caliper-worker-remote` | Run workers in distributed mode (default false) | `S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:161; v0.6.0:packages/caliper-core/lib/common/config/Config.js:124` |
| `--caliper-worker-communication-method` | Messenger type, process or mqtt (default process) | `S060/concepts/caliper-messengers/#messengers; S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:165; v0.6.0:packages/caliper-core/lib/common/config/Config.js:127` |
| `--caliper-worker-communication-address` | MQTT broker address (default mqtt://localhost:1883) | `S060/concepts/caliper-messengers/#messengers; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:167; v0.6.0:packages/caliper-core/lib/common/config/Config.js:128` |
| `--caliper-worker-pollinterval` | Interval in ms for polling for new workers (no default in default.yaml) | `S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/Config.js:125; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:64` |
| `--caliper-logging-template` | Log message structure through placeholders | `S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:103; v0.6.0:packages/caliper-core/lib/common/config/Config.js:84` |
| `--caliper-logging-formats-timestamp` | Timestamp format string | `S060/concepts/logging-control/#timestamp; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:108; v0.6.0:packages/caliper-core/lib/common/config/Config.js:87` |
| `--caliper-logging-formats-label` | Label added to every message | `S060/concepts/logging-control/#label; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:110; v0.6.0:packages/caliper-core/lib/common/config/Config.js:88` |
| `--caliper-logging-formats-json` | Serialize logs as JSON, only when the value is an object | `S060/concepts/logging-control/#json; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:112; v0.6.0:packages/caliper-core/lib/common/config/Config.js:89` |
| `--caliper-logging-formats-pad` | Pad level strings to the same length | `S060/concepts/logging-control/#padding; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:114; v0.6.0:packages/caliper-core/lib/common/config/Config.js:93` |
| `--caliper-logging-formats-align` | Tab before the message part | `S060/concepts/logging-control/#align; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:116; v0.6.0:packages/caliper-core/lib/common/config/Config.js:94` |
| `--caliper-logging-formats-attributeformat-<attribute>` | Format string for one log attribute | `S060/concepts/logging-control/#attribute-format; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:118-126; v0.6.0:packages/caliper-core/lib/common/config/Config.js:95-102` |
| `--caliper-logging-formats-colorize-<attribute> / -all` | Colorize one attribute, or all of them | `S060/concepts/logging-control/#colorize; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:128-132; v0.6.0:packages/caliper-core/lib/common/config/Config.js:104-112` |
| `--caliper-logging-formats-colorize-colors-<level>` | Colour style for one log level | `S060/concepts/logging-control/#colorize; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:134-138; v0.6.0:packages/caliper-core/lib/common/config/Config.js:114-117` |
| `--caliper-logging-targets-<target>-enabled` | Turn one logging target on or off | `S060/concepts/logging-control/#disabling-loggers; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:140-157; v0.6.0:packages/caliper-core/lib/common/config/Config.js:121` |
| `--caliper-fabric-timeout-invokeorquery` | Invoke or query timeout in seconds (default 60); full Fabric key set is in fabric-connector.md | `S060/concepts/runtime-config/#fabric-connector-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:206-208; v0.6.0:packages/caliper-core/lib/common/config/Config.js:160` |
