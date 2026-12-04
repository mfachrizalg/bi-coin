# Caliper 0.6.0 overview, architecture, CLI and install
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

## Definition
- Caliper is "a blockchain performance benchmark framework, which allows users to test different blockchain solutions with predefined use cases, and get a set of performance test results." (S060/index/#caliper)
- The docs list these supported solutions: Hyperledger Besu, Ethereum, Hyperledger Fabric. (S060/index/#supported-blockchain-solutions)
- The docs list these metrics: transaction/read throughput, transaction/read latency (minimum, maximum, average, percentile), and resource consumption (CPU, Memory, Network IO). (S060/index/#supported-performance-metrics)
- The architecture page calls Caliper "a general framework for executing benchmarks against different blockchain platforms", designed with scalability and extensibility in mind. (S060/getting-started/architecture/#architecture; S060/getting-started/architecture/#overview)
- At its simplest, Caliper generates a workload against a system under test (SUT), watches the responses, and builds a report from them. (S060/getting-started/architecture/#birds-eye-view)
- Caliper runs as two kinds of process: one manager and many workers. The manager initializes the SUT (if supported), schedules the rounds, and builds the report. Workers generate the workload independently of each other. (S060/getting-started/architecture/#caliper-processes)
- Every benchmark needs a benchmark configuration file, a network configuration file, workload modules, and benchmark artifacts (crypto material, contract source, runtime config files, third-party packages). (S060/getting-started/architecture/#benchmark-configuration-file; S060/getting-started/architecture/#network-configuration-file; S060/getting-started/architecture/#workload-modules; S060/getting-started/architecture/#benchmark-artifacts)
- A SUT connector hides the differences between SUT types and gives Caliper one interface. (S060/getting-started/architecture/#multi-platform-support)
- Caliper does not deploy the SUT: "Technically, Caliper only connects to an already running SUT, even if it was started through the startup script." (S060/getting-started/architecture/#the-manager-process)
- Caliper is published as the `@hyperledger/caliper-cli` NPM package and the `hyperledger/caliper` Docker image. Both contain the CLI binary. (S060/getting-started/installing-caliper/#installing-caliper; S060/getting-started/installing-caliper/#overview)
- The FAQ is grouped into five parts: environment, platform and version; configuration files; testing a blockchain network; other Caliper questions; and backend blockchain questions. One extra question covers monitoring remote Docker containers. (S060/getting-started/faq/#caliper-faq; S060/getting-started/faq/#q-how-can-i-monitor-remote-docker-containers)
- The CLI package declares one binary, `caliper`, and `--version` prints `v` plus the package version (`v0.6.0` for this tag). (v0.6.0:packages/caliper-cli/package.json:10-12; v0.6.0:packages/caliper-cli/caliper.js:22)
- The code maps the network-config attribute `caliper.blockchain` to a built-in connector package. The built-in map has two entries: `ethereum` and `fabric`. (v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:27-30; v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:42)
- The code has two built-in messengers, `process` and `mqtt`. (v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:32-35)
- Sample benchmarks live in a companion repository. Its tag must match the Caliper version, for example the v0.6.0 tag for Caliper v0.6.0. (S060/index/#sample-networks)
- The index page points readers to the Architecture page for a basic understanding before the examples, to the Install & Usage page for a quick start with the NPM package or a Docker container, and to the Contributing page for contributions. (S060/index/#architecture; S060/index/#installing-caliper; S060/index/#how-to-contribute)
- Caliper is pre-1.0, so "even minor version bumps are allowed to introduce breaking changes". (S060/getting-started/installing-caliper/#versioning-semantics)
- deepwiki describes the same split: "The manager initializes the benchmark environment, coordinates workers, monitors resources, and generates reports." (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/1.2-architecture, query-02-architecture.md)

## Flow
- The manager goes through five stages: run the startup script (if present), initialize the SUT, deploy smart contracts (if the connector supports it), schedule and execute the rounds through workers, then run the cleanup script (if present). (S060/getting-started/architecture/#the-manager-process)
- In code the order is start command, init, install, test, end command. Each phase is skipped by flow options. (v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:88-173)
- The start and end commands come from `caliper.command.start` and `caliper.command.end` in the network config. The engine runs them as `cd <workspace>; <command>`. A missing attribute logs "is not present" and skips the command. (v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:49-80)
- Flow control keys select phases. The docs name the phases start, init, install, test, end and show `--caliper-flow-only-test` for an existing network. (S060/getting-started/installing-caliper/#caliper-test-phase-control)
- In code, `caliper-flow-skip-*` and `caliper-flow-only-*` cannot be mixed, and at most one `only` flag may be set. Either violation throws. (v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:573-579)
- During the test phase the manager reads `test.workers.number` (default 1) and starts a round orchestrator. (v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:147-153; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:72-76)
- For each round the manager does the following in order: prepare the round on workers, start the test observer and the resource monitors, run the test, stop the observer, add throughput results to the report, add resource statistics to the report, stop the monitors, then wait 5 seconds before the next round (not after the last). (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:182-220)
- After all rounds the manager prints the per-round table, writes the report, and stops monitors and workers. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:228-235)
- A worker loops on two steps: wait for the rate controller to enable the next transaction, then hand control to the workload module, which calls the connector. For a fixed 50 TPS rate the controller pauses 20 ms between transactions. (S060/getting-started/architecture/#the-worker-process)
- Workers send progress updates to the manager during the loop. Progress reporting uses `caliper-progress-reporting-enabled` and `caliper-progress-reporting-interval`. (S060/getting-started/architecture/#the-worker-process)
- The worker-to-manager messages are typed: register, connected, assignId, assigned, initialize, ready, prepare, prepared, test, txReset, txUpdate, testResult, exit. (v0.6.0:packages/caliper-core/lib/common/utils/constants.js:19-34)
- Three deployment models exist. The keys `caliper-worker-remote` (default false) and `caliper-worker-communication-method` (`process` default, or `mqtt`) choose between them. See the table in Reference. (S060/getting-started/architecture/#modular-message-transport)
- Model 1, IPC: `caliper launch manager` starts the manager, which spawns the configured number of workers with `caliper launch worker`. Messages use the built-in Node.js parent-child process channel. It needs no extra configuration or third-party messaging, but it is limited to one host, so only vertical scaling is possible. (S060/getting-started/architecture/#interprocess-communication)
- Model 2, local message broker: the manager still spawns the workers, but a separate messaging component replaces IPC. That component can run anywhere its endpoint is reachable. Caliper processes are still limited to one host. The docs call it a stepping stone to the fully distributed setup. (S060/getting-started/architecture/#local-message-broker-communication)
- With `caliper-worker-remote` false, the manager forks each worker by re-running the CLI as `launch worker` plus its own remaining arguments (`process.argv.slice(4)`), with the same environment and working directory. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:137-142; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:541-558)
- The manager polls for workers to register at `caliper-worker-pollinterval`. The code comment says workers may not be spawned by the orchestrator, so the poll runs in every model. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:162-164)
- `launch manager` handler flow: check config file paths, read both YAML files, read `caliper.blockchain`, bind if `caliper-bind-sut` is set, load the connector, run the engine. (v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:31-81)
- `launch worker` handler flow: same path checks and optional bind, then load the connector and the messenger for `caliper-worker-communication-method`, then wait for the manager's exit message. (v0.6.0:packages/caliper-cli/lib/launch/lib/launchWorker.js:30-87)
- A worker that is a locally forked process skips the bind step, because the manager already bound. (v0.6.0:packages/caliper-cli/lib/launch/lib/launchWorker.js:41-44)
- A worker with `process` messaging throws if it has no parent process, or if `caliper-worker-remote` is true. (v0.6.0:packages/caliper-cli/lib/launch/lib/launchWorker.js:59-69)

## Lifecycle
- Three steps get a benchmark running: get the CLI (NPM or Docker), run `bind` to pull SDK packages for the platform, then start the benchmark with the CLI or a container. (S060/getting-started/installing-caliper/#overview)
- The `launch` command exists because Caliper uses worker processes to generate the workload and a manager process to coordinate the rounds. The CLI has one subcommand for each role. (S060/getting-started/installing-caliper/#the-launch-command)
- The NPM package `@hyperledger/caliper-cli` is the single point of install for every supported adapter. (S060/getting-started/installing-caliper/#installing-from-npm)
- `bind` runs an extra `npm install` with the packages of the chosen binding. The docs say the SUT/SDK spec, the working directory, and user arguments are the three parameters. (S060/getting-started/installing-caliper/#the-bind-command)
- Code: the spec is split at `:`. With no SDK part the code warns and uses `latest`. Unknown SUT or SDK keys throw. With no `--caliper-bind-cwd` the current directory is used. (v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:43-55; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:78-97)
- A custom `--caliper-bind-file` replaces the built-in binding table. The docs warn Caliper cannot help with SDK versions it does not officially support. (S060/getting-started/installing-caliper/#custom-bindings; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:61-74)
- `unbind` takes the same arguments as `bind` but removes the packages. It exists because re-binding to another version "might leave behind unwanted packages, resulting in obscure errors". (S060/getting-started/installing-caliper/#the-unbind-command)
- Code: unbind runs `npm uninstall` (bind runs `npm install`) and strips the `@version` suffix from each package name. (v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:150; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:156-165)
- `launch manager` and `launch worker` accept the four bind options, so binding and running can happen in one step. (S060/getting-started/installing-caliper/#the-launch-manager-command; S060/getting-started/installing-caliper/#the-launch-worker-command)
- Manager exit paths: success exits 0. A non-zero engine result throws and the CLI catch handler exits 1. (v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:46; v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:83-90; v0.6.0:packages/caliper-cli/caliper.js:48-55)
- Engine return codes (before the CLI maps failure to exit 1): start command errors 1 to 3, init 4, install 5, test 6, end command errors 7 to 9. (v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:55-70; v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:116; v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:135; v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:161; v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:169)
- Stop: on SIGINT the manager asks the engine to stop workers and exits 0 (exits 1 if stopping fails). A second request exits 2 at once. (v0.6.0:packages/caliper-cli/lib/launch/lib/launchManager.js:62-79)
- Version channels: stable `0.6.0`, unstable `0.6.1-unstable-20240422122901` (one per merged pull request), and the `unstable` tag. (S060/getting-started/installing-caliper/#versioning-semantics)

## Best practices
- Install locally and pin the version, for example `@hyperledger/caliper-cli@0.6.0`. Docs call local install "the highly recommended way". (S060/getting-started/installing-caliper/#local-npm-install)
- Until v1.0.0 use explicit version numbers, not the `latest` tag. The Docker image has no such tag either. (S060/getting-started/installing-caliper/#versioning-semantics; S060/getting-started/installing-caliper/#starting-a-container)
- Use `--only=prod` on the CLI install. Docs say it stops the default latest SDK dependencies from installing, which saves storage and time because you bind explicitly. (S060/getting-started/installing-caliper/#local-npm-install)
- Bind once, then run many benchmarks against the same SUT version. (S060/getting-started/installing-caliper/#the-bind-command)
- Keep SUT version, bound SDK, and artifacts in step: "always make sure that the versions of the SUT, the bound SDK and the used artifacts match". (S060/getting-started/installing-caliper/#local-npm-install)
- For global installs, add `-g` to both the install and `--caliper-bind-args`. Docs call a global install a choice needing "a really good reason". (S060/getting-started/installing-caliper/#global-npm-install)
- When binding or unbinding locally, use `--caliper-bind-args="--save-dev"`, or bind globally, so npm removes packages correctly. (S060/getting-started/installing-caliper/#the-unbind-command)
- Use the caliper-benchmarks tag that matches your Caliper version. (S060/getting-started/installing-caliper/#overview; S060/index/#sample-networks)
- Start with IPC and local workers, move to a message broker with local workers, then to distributed workers. (S060/getting-started/architecture/#process-distribution-models)
- With distributed workers, you must distribute artifacts, set up networking, and size host resources so scheduling stays precise. (S060/getting-started/architecture/#distributed-message-broker-communication)
- In Docker, mount your workspace to `/hyperledger/caliper/workspace`, and remove start and end scripts and local endpoints from a network file that was written for a local run. (S060/getting-started/installing-caliper/#using-the-docker-image; S060/getting-started/installing-caliper/#starting-a-container)
- Check tool, SDK, and module versions first when a run errors. (S060/getting-started/faq/#i-environment-platform-version)

## Tutorial
- Clone the sample repository at the tag that matches your Caliper version. (S060/getting-started/installing-caliper/#overview)
  ```
  git clone https://github.com/hyperledger-caliper/caliper-benchmarks.git
  cd caliper-benchmarks
  git checkout <your Caliper version>
  ```
- Local install, explicit bind, then launch. (S060/getting-started/installing-caliper/#local-npm-install)
  ```
  npm install --only=prod @hyperledger/caliper-cli@0.6.0
  npx caliper bind --caliper-bind-sut fabric:fabric-gateway
  npx caliper launch manager \
      --caliper-workspace . \
      --caliper-benchconfig benchmarks/scenario/simple/config.yaml \
      --caliper-networkconfig networks/fabric/test-network.yaml
  ```
- Bind inside the launch command instead. Add `--caliper-bind-sut fabric:fabric-gateway` to `npx caliper launch manager ...`. (S060/getting-started/installing-caliper/#local-npm-install)
- Global install. Run `npm install -g --only=prod @hyperledger/caliper-cli@0.6.0`, then `caliper bind --caliper-bind-sut fabric:2.2 --caliper-bind-args=-g`, then `caliper launch manager --caliper-workspace ~/caliper-benchmarks ...`. (S060/getting-started/installing-caliper/#global-npm-install)
- Docker run. (S060/getting-started/installing-caliper/#starting-a-container)
  ```
  docker run \
      -v $PWD:/hyperledger/caliper/workspace \
      -e CALIPER_BIND_SUT=fabric:fabric-gateway \
      -e CALIPER_BENCHCONFIG=benchmarks/scenario/simple/config.yaml \
      -e CALIPER_NETWORKCONFIG=networks/fabric/test-network.yaml \
      --name caliper hyperledger/caliper:0.6.0 launch manager
  ```
- Docker Compose form of the same run. (S060/getting-started/installing-caliper/#using-docker-compose)
  ```
  version: '2'
  services:
      caliper:
          container_name: caliper
          image: hyperledger/caliper:0.6.0
          command: launch manager
          environment:
          - CALIPER_BIND_SUT=fabric:fabric-gateway
          - CALIPER_BENCHCONFIG=benchmarks/scenario/simple/config.yaml
          - CALIPER_NETWORKCONFIG=networks/fabric/test-network.yaml
          volumes:
          - ~/caliper-benchmarks:/hyperledger/caliper/workspace
  ```
- Then run `docker-compose up` in the directory with the compose file. (S060/getting-started/installing-caliper/#using-docker-compose)
- The docs tutorial landing page only says tutorials "are specifically aimed at using Caliper to performance test different blockchain networks" and points to the navigation. The Fabric tutorial is covered in fabric-connector.md. (S060/tutorial/)

## Reference
- CLI command names and describe strings below are taken from the code. The `launch` command requires a subcommand: "Command not found! Please check the list of commands given above, or try running "caliper launch --help"." (v0.6.0:packages/caliper-cli/lib/launchCommand.js:21)

| Command | Describe string | Cite |
|---|---|---|
| `caliper bind [options]` | Bind Caliper to a specific SUT and its SDK version | v0.6.0:packages/caliper-cli/lib/bindCommand.js:28-29 |
| `caliper unbind [options]` | Unbind Caliper from a previously bound SUT and its SDK version | v0.6.0:packages/caliper-cli/lib/unbindCommand.js:28-29 |
| `caliper launch <subcommand>` | Launch a Caliper process either in a manager or worker role. | v0.6.0:packages/caliper-cli/lib/launchCommand.js:17-18 |
| `caliper launch manager [options]` | Launch a Caliper manager process to coordinate the benchmark run | v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:27-28 |
| `caliper launch worker [options]` | Launch a Caliper worker process to generate the benchmark workload | v0.6.0:packages/caliper-cli/lib/launch/launchWorkerCommand.js:27-28 |
| `caliper completion` | generate completion script (listed in the docs help output) | S060/getting-started/installing-caliper/#the-caliper-cli; v0.6.0:packages/caliper-cli/caliper.js:26 |

- Global yargs settings: `--help`/`-h`, `--version` (alias `-v`), no command gives "Please specify a command to continue", `recommendCommands()` is on, and `strict(false)` lets unknown options through to the config mechanism. (v0.6.0:packages/caliper-cli/caliper.js:24-39)
- Options declared in yargs are all type string. The table lists them. (v0.6.0:packages/caliper-cli/lib/bindCommand.js:32-37)

| Option | Declared on | Describe string | Cite |
|---|---|---|---|
| `--caliper-bind-sut` | bind | The name and version of the platform and its SDK to bind to | v0.6.0:packages/caliper-cli/lib/bindCommand.js:33 |
| `--caliper-bind-cwd` | bind | The working directory for performing the SDK install | v0.6.0:packages/caliper-cli/lib/bindCommand.js:34 |
| `--caliper-bind-args` | bind | Additional arguments to pass to "npm install". Use the "=" notation when setting this parameter | v0.6.0:packages/caliper-cli/lib/bindCommand.js:35 |
| `--caliper-bind-file` | bind | Yaml file to override default (supported) package versions when binding an SDK | v0.6.0:packages/caliper-cli/lib/bindCommand.js:36 |
| `--caliper-bind-sut` | unbind | The name and version of the platform and its SDK to unbind | v0.6.0:packages/caliper-cli/lib/unbindCommand.js:33 |
| `--caliper-bind-cwd` | unbind | The working directory for performing the SDK removal | v0.6.0:packages/caliper-cli/lib/unbindCommand.js:34 |
| `--caliper-bind-args` | unbind | Additional arguments to pass to "npm remove". Use the "=" notation when setting this parameter | v0.6.0:packages/caliper-cli/lib/unbindCommand.js:35 |
| `--caliper-bind-file` | unbind | Yaml file to override default (supported) package versions when unbinding an SDK | v0.6.0:packages/caliper-cli/lib/unbindCommand.js:36 |
| `--caliper-bind-sut` | launch manager, launch worker | The name and version of the platform to bind to | v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:32; v0.6.0:packages/caliper-cli/lib/launch/launchWorkerCommand.js:32 |
| `--caliper-bind-cwd`, `--caliper-bind-args`, `--caliper-bind-file` | launch manager, launch worker | same text as bind | v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:33-35 |

- bind and unbind call `requiresArg` on `caliper-bind-sut`, `caliper-bind-args`, `caliper-bind-cwd` (not `caliper-bind-file`). The four commands that declare the bind options (bind, unbind, launch manager, launch worker) reject a repeated bind option with "Option [<name>] can only be specified once". (v0.6.0:packages/caliper-cli/lib/bindCommand.js:40; v0.6.0:packages/caliper-cli/lib/unbindCommand.js:40; v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:40; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:199-206)
- The three launch settings the docs call required are not yargs options. They are read through the runtime config: `caliper-workspace` (default `./`), `caliper-benchconfig` and `caliper-networkconfig` (no default). A missing bench or network path throws "Benchmark configuration file path is not set" or "Network configuration file path is not set". (S060/getting-started/installing-caliper/#the-launch-manager-command; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:56; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:64-66; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:53-89)
- The network file must carry a string `caliper.blockchain`. (v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:84-88)
- Relative paths resolve from the workspace. (S060/getting-started/installing-caliper/#the-launch-manager-command; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:244-254)

- The bind table below is the `sut` section of the CLI binding file. No entry sets `settings`, so no Node-version-specific install arguments apply to these entries. (v0.6.0:packages/caliper-cli/lib/lib/config.yaml:29-69; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:107-133)

| SUT | SDK keys | npm packages installed | Cite |
|---|---|---|---|
| fabric | `1.4`, `1.4.20`, `1` | `fabric-client@1.4.20`, `fabric-network@1.4.20`, `fs-extra@8.1.0` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:42-45 |
| fabric | `2.2`, `2.2.20` | `fabric-network@2.2.20` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:46-48 |
| fabric | `2.4`, `2.5`, `3`, `fabric-gateway` | `@hyperledger/fabric-gateway@1.5.0`, `@grpc/grpc-js@1.10.3` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:49-53 |
| ethereum | `1.2.1` | `web3@1.2.2` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:56-57 |
| ethereum | `1.3`, `latest` | `web3@1.3.0` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:58-60 |
| besu | `1.3.2`, `1.3`, `1.4`, `latest` | `web3@1.3.0` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:62-69 |

- The docs list the supported combinations as besu 1.3.2, 1.3, 1.4; ethereum 1.2.1, 1.3; fabric 1.4, 2.2, fabric-gateway. (S060/getting-started/installing-caliper/#the-bind-command)
- The Fabric binding detail belongs to fabric-connector.md. (S060/getting-started/installing-caliper/#the-bind-command)

- Docker image properties come from the docs and the image build file. (S060/getting-started/installing-caliper/#using-the-docker-image; v0.6.0:packages/caliper-publish/caliper.Dockerfile:15-43)

| Property | Value | Cite |
|---|---|---|
| Working directory | `/hyperledger/caliper/workspace` | S060/getting-started/installing-caliper/#using-the-docker-image; v0.6.0:packages/caliper-publish/caliper.Dockerfile:26 |
| User | `node` (created in the base image) | S060/getting-started/installing-caliper/#using-the-docker-image; v0.6.0:packages/caliper-publish/caliper.Dockerfile:25 |
| `CALIPER_WORKSPACE` | `/hyperledger/caliper/workspace` | v0.6.0:packages/caliper-publish/caliper.Dockerfile:39 |
| `CALIPER_BIND_ARGS` | `-g` (global bind) | v0.6.0:packages/caliper-publish/caliper.Dockerfile:40 |
| Entry point | `caliper` | v0.6.0:packages/caliper-publish/caliper.Dockerfile:42 |
| Default command | `--version`, must be overridden | v0.6.0:packages/caliper-publish/caliper.Dockerfile:43 |
| Base image | `node:18.19-alpine` | v0.6.0:packages/caliper-publish/caliper.Dockerfile:15 |
| Image tag | explicit version only, for example `hyperledger/caliper:0.6.0`. `latest` is not supported | S060/getting-started/installing-caliper/#starting-a-container |
| Docker version | "20.10.11 or later is required for use with the Caliper docker image" | S060/getting-started/installing-caliper/#pre-requisites |

- Environment variables the docs name for the container: `CALIPER_BIND_SUT`, `CALIPER_BIND_SDK`, `CALIPER_BENCHCONFIG`, `CALIPER_NETWORKCONFIG`. The code defines no `caliper-bind-sdk` key (CC-9 in `_coverage.md`). (S060/getting-started/installing-caliper/#using-the-docker-image; v0.6.0:packages/caliper-core/lib/common/config/Config.js:34-39)

- Node and tool requirements are stated three ways: the docs, the package engines, and the image base. (S060/getting-started/installing-caliper/#pre-requisites; v0.6.0:packages/caliper-cli/package.json:25-26)

| Source | Statement | Cite |
|---|---|---|
| S060 pre-requisites | "Node.js v18 LTS, v20 LTS or v22 LTS version is required to install the Caliper CLI from NPM" | S060/getting-started/installing-caliper/#pre-requisites |
| S060 pre-requisites | python3, make, g++ and git "may be required" depending on SUT and version (for fetching and compiling some packages during bind) | S060/getting-started/installing-caliper/#pre-requisites |
| `caliper-cli` engines | `"node": ">=18.19.0"`, `"npm": ">=6.14.16"` | v0.6.0:packages/caliper-cli/package.json:25-26 |
| `caliper-core` engines | `"node": ">=18.19.0"`, `"npm": ">=6.14.16"` | v0.6.0:packages/caliper-core/package.json:21-22 |
| Image build file | base `node:18.19-alpine`, installs python3, g++, make, git | v0.6.0:packages/caliper-publish/caliper.Dockerfile:15; v0.6.0:packages/caliper-publish/caliper.Dockerfile:22 |

- Distribution models come from the S060 table. The code enforces the invalid row in the worker handler. (S060/getting-started/architecture/#modular-message-transport; v0.6.0:packages/caliper-cli/lib/launch/lib/launchWorker.js:59-69)

| `caliper-worker-remote` | `caliper-worker-communication-method` | Model | Cite |
|---|---|---|---|
| false | process | 1. IPC with local workers | S060/getting-started/architecture/#modular-message-transport |
| false | mqtt | 2. Remote messaging with local workers | S060/getting-started/architecture/#modular-message-transport |
| true | mqtt | 3. Remote messaging with remote workers | S060/getting-started/architecture/#modular-message-transport |
| true | process | Invalid, "since IPC does not apply to remote communication" | S060/getting-started/architecture/#modular-message-transport; v0.6.0:packages/caliper-cli/lib/launch/lib/launchWorker.js:65-69 |

- Flow keys all default to false. (v0.6.0:packages/caliper-core/lib/common/config/default.yaml:169-193)

| Keys | Meaning | Cite |
|---|---|---|
| `caliper-flow-skip-start`, `-init`, `-install`, `-test`, `-end` | Skip that phase | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:171-181; v0.6.0:packages/caliper-core/lib/common/config/Config.js:131-138 |
| `caliper-flow-only-start`, `-init`, `-install`, `-test`, `-end` | Run only that phase | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:183-193; v0.6.0:packages/caliper-core/lib/common/config/Config.js:139-145 |

- The FAQ says: "So the send rate and the throughput are calculated by (Succ+Fail) / (last submitting time - first submitting time). This means both successful and failed transactions are included in the throughput and send rate calculations." (S060/getting-started/faq/#iv-other-questions-related-to-caliper)
- Code: Send Rate (TPS) = (Succ + Fail) / ((lastCreateTime - firstCreateTime) in seconds). Throughput (TPS) = (Succ + Fail) / ((lastFinishTime - firstCreateTime) in seconds). The two denominators differ. The create time is set when the transaction status object is built. (v0.6.0:packages/caliper-core/lib/manager/report/report.js:164; v0.6.0:packages/caliper-core/lib/manager/report/report.js:168; v0.6.0:packages/caliper-core/lib/common/core/transaction-status.js:29)
- The progress observer (`default-observer.js`) computes submitted, succeeded, failed counts and min, max, average latency of successful transactions. It does not compute a rate. See monitors-and-reports.md and `_coverage.md`. (v0.6.0:packages/caliper-core/lib/manager/test-observers/default-observer.js:150-184)

- deepwiki says `launch manager` "Requires workspace, benchconfig, and networkconfig paths" and shows `--caliper-workspace`, `--caliper-benchconfig`, `--caliper-networkconfig` on `launch worker` too. Code: these are read by config, not declared in yargs, and the workspace has a default. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2-cli-and-usage, query-01-cli-architecture.md; v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:31-36)
- deepwiki says "The --caliper-bind-sut parameter is required" for `bind`. Code: a missing value throws "SUT is not specified. Available SUTs: ..." at run time. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.1-binding-and-launch-commands, query-01-cli-architecture.md; v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:36-41)

## Others
- FAQ: two kinds of config file exist, the benchmark configuration file and the blockchain (network) configuration file. A third file, `./config/default.yaml`, holds runtime settings, which can also come from command line arguments or environment variables. (S060/getting-started/faq/#ii-configuration-files-of-caliper)
- FAQ: to test an unsupported system, write your own blockchain adapter. The Caliper-specific configuration stays the same. (S060/getting-started/faq/#iii-testing-a-blockchain-network)
- FAQ: remote Docker daemon access must be enabled explicitly. "Beware that the default setup provides unencrypted and unauthenticated direct access to the Docker daemon." (S060/getting-started/faq/#q-how-can-i-monitor-remote-docker-containers)
- FAQ: for TLS with Fabric, check the adapter documentation for the Caliper-side credentials. (S060/getting-started/faq/#v-other-questions-related-to-the-backend-blockchain-system)
- Index page licence statement: "The Caliper codebase is released under the Apache 2.0 license. Any documentation developed by the Caliper Project is licensed under the Creative Commons Attribution 4.0 International License." The same License section ends the architecture, install, and FAQ pages. (S060/index/#license; S060/getting-started/architecture/#license; S060/getting-started/installing-caliper/#license; S060/getting-started/faq/#license)
- Licence page, quoted verbatim from the S060 text capture (one bullet per line). (S060/getting-started/license/)
- Apache License (S060/getting-started/license/)
- Version 2.0, January 2004 (S060/getting-started/license/)
- http://www.apache.org/licenses/ (S060/getting-started/license/)
- TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION (S060/getting-started/license/)
- Definitions. (S060/getting-started/license/)
- “License” shall mean the terms and conditions for use, reproduction, and distribution as defined by Sections 1 through 9 of this document. (S060/getting-started/license/)
- “Licensor” shall mean the copyright owner or entity authorized by the copyright owner that is granting the License. (S060/getting-started/license/)
- “Legal Entity” shall mean the union of the acting entity and all other entities that control, are controlled by, or are under common control with that entity. For the purposes of this definition, “control” means (i) the power, direct or indirect, to cause the direction or management of such entity, whether by contract or otherwise, or (ii) ownership of fifty percent (50%) or more of the outstanding shares, or (iii) beneficial ownership of such entity. (S060/getting-started/license/)
- “You” (or “Your”) shall mean an individual or Legal Entity exercising permissions granted by this License. (S060/getting-started/license/)
- “Source” form shall mean the preferred form for making modifications, including but not limited to software source code, documentation source, and configuration files. (S060/getting-started/license/)
- “Object” form shall mean any form resulting from mechanical transformation or translation of a Source form, including but not limited to compiled object code, generated documentation, and conversions to other media types. (S060/getting-started/license/)
- “Work” shall mean the work of authorship, whether in Source or Object form, made available under the License, as indicated by a copyright notice that is included in or attached to the work (an example is provided in the Appendix below). (S060/getting-started/license/)
- “Derivative Works” shall mean any work, whether in Source or Object form, that is based on (or derived from) the Work and for which the editorial revisions, annotations, elaborations, or other modifications represent, as a whole, an original work of authorship. For the purposes of this License, Derivative Works shall not include works that remain separable from, or merely link (or bind by name) to the interfaces of, the Work and Derivative Works thereof. (S060/getting-started/license/)
- “Contribution” shall mean any work of authorship, including the original version of the Work and any modifications or additions to that Work or Derivative Works thereof, that is intentionally submitted to Licensor for inclusion in the Work by the copyright owner or by an individual or Legal Entity authorized to submit on behalf of the copyright owner. For the purposes of this definition, “submitted” means any form of electronic, verbal, or written communication sent to the Licensor or its representatives, including but not limited to communication on electronic mailing lists, source code control systems, and issue tracking systems that are managed by, or on behalf of, the Licensor for the purpose of discussing and improving the Work, but excluding communication that is conspicuously marked or otherwise designated in writing by the copyright owner as “Not a Contribution.” (S060/getting-started/license/)
- “Contributor” shall mean Licensor and any individual or Legal Entity on behalf of whom a Contribution has been received by Licensor and subsequently incorporated within the Work. (S060/getting-started/license/)
- Grant of Copyright License. Subject to the terms and conditions of this License, each Contributor hereby grants to You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and distribute the Work and such Derivative Works in Source or Object form. (S060/getting-started/license/)
- Grant of Patent License. Subject to the terms and conditions of this License, each Contributor hereby grants to You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable (except as stated in this section) patent license to make, have made, use, offer to sell, sell, import, and otherwise transfer the Work, where such license applies only to those patent claims licensable by such Contributor that are necessarily infringed by their Contribution(s) alone or by combination of their Contribution(s) with the Work to which such Contribution(s) was submitted. If You institute patent litigation against any entity (including a cross-claim or counterclaim in a lawsuit) alleging that the Work or a Contribution incorporated within the Work constitutes direct or contributory patent infringement, then any patent licenses granted to You under this License for that Work shall terminate as of the date such litigation is filed. (S060/getting-started/license/)
- Redistribution. You may reproduce and distribute copies of the Work or Derivative Works thereof in any medium, with or without modifications, and in Source or Object form, provided that You meet the following conditions: (S060/getting-started/license/)
- (a) You must give any other recipients of the Work or Derivative Works a copy of this License; and (S060/getting-started/license/)
- (b) You must cause any modified files to carry prominent notices stating that You changed the files; and (S060/getting-started/license/)
- &copy; You must retain, in the Source form of any Derivative Works that You distribute, all copyright, patent, trademark, and attribution notices from the Source form of the Work, excluding those notices that do not pertain to any part of the Derivative Works; and (S060/getting-started/license/)
- (d) If the Work includes a “NOTICE” text file as part of its distribution, then any Derivative Works that You distribute must include a readable copy of the attribution notices contained within such NOTICE file, excluding those notices that do not pertain to any part of the Derivative Works, in at least one of the following places: within a NOTICE text file distributed as part of the Derivative Works; within the Source form or documentation, if provided along with the Derivative Works; or, within a display generated by the Derivative Works, if and wherever such third-party notices normally appear. The contents of the NOTICE file are for informational purposes only and do not modify the License. You may add Your own attribution notices within Derivative Works that You distribute, alongside or as an addendum to the NOTICE text from the Work, provided that such additional attribution notices cannot be construed as modifying the License. (S060/getting-started/license/)
- You may add Your own copyright statement to Your modifications and may provide additional or different license terms and conditions for use, reproduction, or distribution of Your modifications, or for any such Derivative Works as a whole, provided Your use, reproduction, and distribution of the Work otherwise complies with the conditions stated in this License. (S060/getting-started/license/)
- Submission of Contributions. Unless You explicitly state otherwise, any Contribution intentionally submitted for inclusion in the Work by You to the Licensor shall be under the terms and conditions of this License, without any additional terms or conditions. Notwithstanding the above, nothing herein shall supersede or modify the terms of any separate license agreement you may have executed with Licensor regarding such Contributions. (S060/getting-started/license/)
- Trademarks. This License does not grant permission to use the trade names, trademarks, service marks, or product names of the Licensor, except as required for reasonable and customary use in describing the origin of the Work and reproducing the content of the NOTICE file. (S060/getting-started/license/)
- Disclaimer of Warranty. Unless required by applicable law or agreed to in writing, Licensor provides the Work (and each Contributor provides its Contributions) on an “AS IS” BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied, including, without limitation, any warranties or conditions of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A PARTICULAR PURPOSE. You are solely responsible for determining the appropriateness of using or redistributing the Work and assume any risks associated with Your exercise of permissions under this License. (S060/getting-started/license/)
- Limitation of Liability. In no event and under no legal theory, whether in tort (including negligence), contract, or otherwise, unless required by applicable law (such as deliberate and grossly negligent acts) or agreed to in writing, shall any Contributor be liable to You for damages, including any direct, indirect, special, incidental, or consequential damages of any character arising as a result of this License or out of the use or inability to use the Work (including but not limited to damages for loss of goodwill, work stoppage, computer failure or malfunction, or any and all other commercial damages or losses), even if such Contributor has been advised of the possibility of such damages. (S060/getting-started/license/)
- Accepting Warranty or Additional Liability. While redistributing the Work or Derivative Works thereof, You may choose to offer, and charge a fee for, acceptance of support, warranty, indemnity, or other liability obligations and/or rights consistent with this License. However, in accepting such obligations, You may act only on Your own behalf and on Your sole responsibility, not on behalf of any other Contributor, and only if You agree to indemnify, defend, and hold each Contributor harmless for any liability incurred by, or claims asserted against, such Contributor by reason of your accepting any such warranty or additional liability. (S060/getting-started/license/)
- END OF TERMS AND CONDITIONS (S060/getting-started/license/)
- APPENDIX: How to apply the Apache License to your work. (S060/getting-started/license/)
- To apply the Apache License to your work, attach the following (S060/getting-started/license/)
- boilerplate notice, with the fields enclosed by brackets "{}" (S060/getting-started/license/)
- replaced with your own identifying information. (Don't include (S060/getting-started/license/)
- the brackets!) The text should be enclosed in the appropriate (S060/getting-started/license/)
- comment syntax for the file format. We also recommend that a (S060/getting-started/license/)
- file or class name and description of purpose be included on the (S060/getting-started/license/)
- same "printed page" as the copyright notice for easier (S060/getting-started/license/)
- identification within third-party archives. (S060/getting-started/license/)
- Copyright {yyyy} {name of copyright owner} (S060/getting-started/license/)
- Licensed under the Apache License, Version 2.0 (the “License”); you may not use this file except in compliance with the License. You may obtain a copy of the License at (S060/getting-started/license/)
- http://www.apache.org/licenses/LICENSE-2.0 (S060/getting-started/license/)
- Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an “AS IS” BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License. (S060/getting-started/license/)
- Note on the quote: the page renders the list marker "(c)" of the Redistribution section as the HTML entity `&copy;`. It is kept as captured. (S060/getting-started/license/)
