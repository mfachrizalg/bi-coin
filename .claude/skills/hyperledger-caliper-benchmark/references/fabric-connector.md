# Fabric Connector (caliper-fabric): bindings, network configuration, requests, tutorial
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

## Definition
- The Fabric adapter uses the Common Connection Profile (CCP) feature of the Fabric SDK to give one programming model across Fabric versions. S060/connectors/fabric-config/#overview
- S060 lists these highlights: multiple channels and chaincodes, multiple organizations, multiple identities, private data collection support, TLS and limited mutual TLS (identity certificates cannot have restrictions), and a choice of identity per TX or query. S060/connectors/fabric-config/#overview
- S060 supported-version note: "The LTS versions of Hyperledger Fabric as well as the very latest 2.x release of Hyperledger Fabric are supported, all other versions are unsupported". S060/connectors/fabric-config/#overview
- The core maps the connector name `fabric` to the package `@hyperledger/caliper-fabric`, and that package exports `ConnectorFactory`. v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:27-30 v0.6.0:packages/caliper-fabric/index.js:17
- You bind Caliper to one Fabric SDK. Binding picks an SDK that can talk to several Fabric versions, so it does not name one SUT version. S060/connectors/fabric-config/#installing-dependencies
- None of the Fabric bindings support administration actions (no channel create or join, no chaincode deploy). S060 says Caliper therefore only runs operations with `--caliper-flow-only-test`. S060/connectors/fabric-config/#installing-dependencies
- Code agrees: `installSmartContract()` only logs a warning in all four connectors. v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:125-127 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:136-138 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricGateway.js:140-142 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:138-141
- Three binding families exist: Fabric 1.4 SDK, Fabric 2.2 SDK, and Fabric Gateway SDK. S060 calls the Gateway SDK "the preferred SDK". S060/connectors/fabric-config/#binding-with-fabric-gateway-client-sdk
- S060 deprecation statement, quoted: "Fabric 2.2 and earlier are now not in LTS and as such the Fabric 1.4 and 2.2 SDKs are deprecated." S060/connectors/fabric-config/#binding-with-fabric-gateway-client-sdk
- The connector class that runs is decided only by which npm packages are installed, not by a setting that names a Fabric version. v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:41-64 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:66-112
- Deepwiki says the same: "The appropriate connector is selected automatically based on the SDK that has been bound to Caliper using the `caliper bind` command." deepwiki https://deepwiki.com/hyperledger-caliper/caliper/4-blockchain-connectors, query-07-fabric-gateway.md

## Flow
- Step 1, bind. `caliper bind --caliper-bind-sut <SUT type>:<SDK version>` runs `npm install` on the package list that the chosen key has in `config.yaml`. A missing version defaults to `latest`, and the `fabric` list has no `latest` key. v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:43-55 v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:135-154 v0.6.0:packages/caliper-cli/lib/lib/config.yaml:40-53
- An unknown SDK key stops bind with `Unknown "<sut>" SDK version "<sdk>"`. v0.6.0:packages/caliper-cli/lib/lib/bindCommon.js:85-90
- Step 2, launch. `caliper launch manager` reads the settings behind `--caliper-workspace`, `--caliper-networkconfig`, `--caliper-benchconfig`, and `--caliper-flow-only-test`. These are `Config.js` keys, not yargs options of the launch command; the command itself declares only the four `--caliper-bind-*` options. v0.6.0:packages/caliper-cli/lib/launch/launchManagerCommand.js:31-36 v0.6.0:packages/caliper-core/lib/common/config/Config.js:75-80 v0.6.0:packages/caliper-core/lib/common/config/Config.js:143 S060/tutorial/fabric/#run-the-command
- Step 3, factory. `connectorFactory(workerIndex)` reads the network config path, parses it, rejects version `1.0`, and rejects any version that does not satisfy `=2.0`. v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:120-130
- Step 4, SDK detection. `@hyperledger/fabric-gateway` installed gives `fabric-gateway`; `fabric-network` installed gives `fabric-network`; both installed throws the multiple-bindings error; none installed throws `Unable to detect required Fabric binding packages`. v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:45-61
- Step 5, class choice, as listed in the binding table under Reference. v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:66-112
- Step 6, configuration. `ConnectorConfiguration.parseConfiguration()` parses the YAML, builds the IdentityManager, builds the contract map, and builds the default-invoker cache. v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:50-56
- Step 7, connector. `new fabricConnectorClass(connectorConfiguration, workerIndex, 'fabric')`. v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:134-138
- Request flow, gateway binding. `sendRequests` accepts one request or an array; a single request goes to `_sendSingleRequest`; the PeerGateway then resolves channel and contract, picks a contract by identity, calls `newProposal`, then `endorse`, `submit`, and `getStatus` (or `evaluate` for a query). v0.6.0:packages/caliper-core/lib/common/core/connector-base.js:77-99 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:133-159 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:306-326
- Identity pick. With no `invokerIdentity` and no `invokerMspId`, the first identity of the first organization is used. With `invokerMspId` only, the first identity of that organization is used. With `invokerIdentity`, the alias is built from the MSP id and name. v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:291-305 v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:435-448
- Alias rule. The default organization (first in the file) uses the bare identity name. Every other organization uses the alias `_<mspid>_<name>`. v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:53-62 v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:125-127
- Failure paths differ. A validation error (missing `contractId`, `contractFunction`, or a `targetPeers`/`targetOrganizations` key) is thrown inside `_sendSingleRequest`; `sendRequests` marks the TX failed and rethrows. An unknown identity or contract also throws, because the lookup at line 285 sits outside the `try`. An endorse, submit, or evaluate failure is caught inside the connector and returned as a failed `TxStatus`. v0.6.0:packages/caliper-core/lib/common/core/connector-base.js:84-93 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:285 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:356-372 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:329-343

## Lifecycle
- Manager. The engine builds its connector with `adapterFactory(-1)`, calls `init()`, then `installSmartContract()` (a warning only for Fabric). v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:109-112 v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:128-131
- Network-config `caliper.command.start` and `caliper.command.end` run as `cd <workspace>; <command>`. A non-string or empty value raises an error. v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:49-78 S060/connectors/fabric-config/#network-configuration-file-reference
- Worker. Each worker builds its own connector with `connectorFactory(workerIndex)`. v0.6.0:packages/caliper-core/lib/worker/worker-message-handler.js:185
- Prepare phase. The worker calls `getContext`, then `initializeWorkloadModule`, and releases the context in a `finally` block. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:145-169
- Run phase. The worker calls `getContext` again, runs the round, calls `cleanupWorkloadModule`, then `releaseContext`. v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:188 v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:234-247
- PeerGateway `getContext` rejects mutual TLS, then creates the context and one Gateway per identity (first peer of each organization). v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:98-108 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:191-208
- PeerGateway `releaseContext` closes each gateway and each gRPC client, clears the client map, and resets the context. v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:166-180
- `FabricConnectorContext` holds only `clientIndex`; its source comment reads "THIS CLASS AND CONTENTS TO BE DECIDED". S060 says it "doesn’t provide anything of use at this time". v0.6.0:packages/caliper-fabric/lib/FabricConnectorContext.js:19-30 S060/connectors/fabric-config/#the-initializeworkloadmodule-function
- Runtime settings are read when Caliper starts. S060: modifying them during a test has no effect. S060/connectors/fabric-config/#common-settings

## Best practices
- Use the Gateway binding for new setups. S060 calls it the preferred SDK. S060/connectors/fabric-config/#binding-with-fabric-gateway-client-sdk
- Pick one binding and unbind the others. Two bound Fabric packages stop the run. v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:50-53
- Prefer the simpler, smaller dynamic connection profile, or the `peers` list in the network config, over a static profile. S060/connectors/fabric-config/#connection-profiles
- Give each organization a `connectionProfile` or a `peers` list. If both exist, the code uses the `connectionProfile` and ignores `peers`. v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:158-176
- Define one organization unless the workload needs more. S060 says one is the common case, and the first organization is the default. S060/connectors/fabric-config/#network-configuration-file-reference
- Keep every `contractID` unique at file level. A duplicate throws. S060/connectors/fabric-config/#network-configuration-file-reference v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:421-423
- Embed PEM as base64 in a JSON network file; S060 says this single-string form is easier to embed. S060/connectors/fabric-config/#network-configuration-file-reference
- Set runtime settings before Caliper starts, through `caliper.yaml` in the workspace root or a `--caliper-fabric-...` CLI flag. S060/connectors/fabric-config/#common-settings v0.6.0:packages/caliper-core/lib/common/config/Config.js:250-254
- Pin the Fabric samples checkout to a known commit, as the tutorial does, to avoid breaking changes on the main branch. S060/tutorial/fabric/#overview
- In requests, pass `channel` only when you also pass the chaincode ID as `contractId`. Without `channel`, the PeerGateway maps `contractId` through the contractID table. v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:138-145

## Tutorial
- Goal: performance-test the JavaScript `asset-transfer-basic` contract on a two-organization Fabric test network with a solo orderer. S060/tutorial/fabric/#overview
- Prerequisites: Docker engine or Docker Desktop, curl, jq, and "a supported node LTS version". The Fabric bootstrap command pulls Fabric 2.5.7 and Fabric CA 1.5.10, then the tutorial checks out one fabric-samples commit, runs `./network.sh up createChannel`, and runs `./network.sh deployCC -ccn basic ...`. S060/tutorial/fabric/#overview
- Step 1. Create `caliper-workspace` beside `fabric-samples`, with folders `networks`, `benchmarks`, and `workload`. S060/tutorial/fabric/#step-1-create-a-caliper-workspace
- Step 1 install and bind commands are the two lines below; the key `fabric-gateway` exists in the CLI `config.yaml`. S060/tutorial/fabric/#step-1-create-a-caliper-workspace v0.6.0:packages/caliper-cli/lib/lib/config.yaml:53
  ```
  npm install --only=prod @hyperledger/caliper-cli@0.6.0
  npx caliper bind --caliper-bind-sut fabric:fabric-gateway
  ```
- Step 2. Network file `networks/networkConfig.yaml`, with `name`, `version: "2.0.0"`, `caliper.blockchain: fabric`, `channels`, and `organizations`. S060/tutorial/fabric/#create-a-template-network-configuration-file
- Tutorial organization block (one organization, certificate and key by path, dynamic CCP). The `discover: true` line stays commented out for the gateway binding. S060/tutorial/fabric/#organizations
  ```yaml
  organizations:
    - mspid: Org1MSP
      identities:
        certificates:
        - name: 'User1'
          clientPrivateKey:
            path: '../fabric-samples/test-network/organizations/peerOrganizations/org1.example.com/users/User1@org1.example.com/msp/keystore/priv_sk'
          clientSignedCert:
            path: '../fabric-samples/test-network/organizations/peerOrganizations/org1.example.com/users/User1@org1.example.com/msp/signcerts/User1@org1.example.com-cert.pem'
      connectionProfile:
        path: '../fabric-samples/test-network/organizations/peerOrganizations/org1.example.com/connection-org1.yaml'
  ```
- Tutorial channels block: `channelName: mychannel` with `contracts: - id: basic`. S060/tutorial/fabric/#channels
- The first organization is the default organization, so the workload names no invoking organization. S060/tutorial/fabric/#organizations
- Step 3. The workload `workload/readAsset.js` extends `WorkloadModuleBase` and overrides `initializeWorkloadModule`, `submitTransaction`, and `cleanupWorkloadModule`; it exports `createWorkloadModule`. S060/tutorial/fabric/#create-a-template-workload-module v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:151
- `initializeWorkloadModule` creates `roundArguments.assets` assets with `CreateAsset` through `sutAdapter.sendRequests`, with `readOnly: false`. S060/tutorial/fabric/#populate-initializeworkloadmodule
- `submitTransaction` calls `ReadAsset` on a random created asset with `readOnly: true`. S060/tutorial/fabric/#populate-submittransaction
- `cleanupWorkloadModule` calls `DeleteAsset` for each asset so the benchmark can repeat. S060/tutorial/fabric/#populate-cleanupworkloadmodule
- Step 4. Benchmark file `benchmarks/myAssetBenchmark.yaml`. One required stanza, `test`; labels are lower case and the file is case sensitive. S060/tutorial/fabric/#step-4-build-a-benchmark-configuration-file
- Final benchmark file (2 workers, one 30 s round with a fixed-load controller at load 2): S060/tutorial/fabric/#the-complete-benchmark-configuration-file
  ```yaml
  test:
      name: basic-contract-benchmark
      description: test benchmark
      workers:
        number: 2
      rounds:
        - label: readAsset
          description: Read asset benchmark
          txDuration: 30
          rateControl:
            type: fixed-load
            opts:
              transactionLoad: 2
          workload:
            module: workload/readAsset.js
            arguments:
              assets: 10
              contractId: basic
  ```
- Code check for the rounds block: `workload`, `workload.module`, and `workload.arguments` are validated by the round orchestrator, and `fixed-load` reads `transactionLoad` (default 10) and divides it by the worker count. v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:97-115 v0.6.0:packages/caliper-core/lib/worker/rate-control/fixedLoad.js:44-45
- Step 5. Run from `caliper-workspace`: S060/tutorial/fabric/#run-the-command
  ```
  npx caliper launch manager --caliper-workspace ./ --caliper-networkconfig networks/networkConfig.yaml --caliper-benchconfig benchmarks/myAssetBenchmark.yaml --caliper-flow-only-test
  ```
- `--caliper-flow-only-test` is needed because the contract is already installed; Caliper runs the test phase only. v0.6.0:packages/caliper-core/lib/common/config/Config.js:143 S060/tutorial/fabric/#step-5-run-the-caliper-benchmark
- Report columns from code: Name, Succ, Fail, Send Rate (TPS), Max Latency (s), Min Latency (s), Avg Latency (s), Throughput (TPS). The tutorial describes the same items in prose. v0.6.0:packages/caliper-core/lib/manager/report/report.js:137 S060/tutorial/fabric/#benchmark-results
- Tutorial text that disagrees with the YAML or the code is listed in the conflict register in `_coverage.md` (CA-9 to CA-11). Examples: contractId `asset-transfer-basic`, `workloads`, `chaincodeArguments`. S060/tutorial/fabric/#populate-rounds

## Reference
Binding keys (all under `sut.fabric` in the CLI `config.yaml`). The alias keys `2.4`, `2.5`, `3`, and `fabric-gateway` share one package list. v0.6.0:packages/caliper-cli/lib/lib/config.yaml:40-53

| Bind string | Alias keys | npm packages installed | Connector loaded | Cite |
| --- | --- | --- | --- | --- |
| `fabric:1.4` | `1.4.20`, `1` | `fabric-client@1.4.20`, `fabric-network@1.4.20`, `fs-extra@8.1.0` | `v1/FabricNonGateway.js`, or `v1/FabricGateway.js` when `caliper.fabric.gateway.enabled` is true | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:42-45 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:70-86 |
| `fabric:2.2` | `2.2.20` | `fabric-network@2.2.20` | `v2/FabricGateway.js` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:46-48 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:87-90 |
| `fabric:fabric-gateway` | `2.4`, `2.5`, `3` | `@hyperledger/fabric-gateway@1.5.0`, `@grpc/grpc-js@1.10.3` | `peer-gateway/PeerGateway.js` | v0.6.0:packages/caliper-cli/lib/lib/config.yaml:49-53 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:94-102 |

Binding facts as S060 states them.

| Binding | S060 support statement | S060 restrictions | Cite |
| --- | --- | --- | --- |
| 1.4 | "It is confirmed that a 1.4 Fabric SDK is compatible with a Fabric 2.2 and later Fabric 2.x SUTs, therefore this binding can be used with later Fabric SUTs" | `discover: true` is not supported without the gateway option; detailed execution data only without the gateway option | S060/connectors/fabric-config/#binding-with-fabric-14-client-sdk |
| 2.2 | "It is confirmed that a 2.2 Fabric SDK is compatible with 2.2 and later Fabric SUTs, therefore this binding can be used with 2.2 and later Fabric SUTs" | detailed execution data for every transaction is not available | S060/connectors/fabric-config/#binding-with-fabric-22-client-sdk |
| Gateway | "Only Fabric 2.4 and later with the Peer Gateway capability enabled (which is the default setting for a Fabric peer) can be used so for older versions of Hyperledger Fabric you cannot bind with this client SDK." | no detailed per-TX data; no mutual TLS; `targetPeers` and `targetOrganizations` throw | S060/connectors/fabric-config/#binding-with-fabric-gateway-client-sdk |

Gateway binding (PeerGateway), as the code reads it.

| Aspect | Behaviour | Cite |
| --- | --- | --- |
| Loaded when | `@hyperledger/fabric-gateway` is installed and its version satisfies `=1.x`; any other version throws | v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:94-102 |
| Gateways | One `Gateway` per identity alias, each connected through the first peer in that organization's CCP peer list | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:193-205 v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectionProfileDefinition.js:200-221 |
| Peer list rule | The organization's CCP `peers` must exist and be non-empty, else an error is thrown | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectionProfileDefinition.js:200-221 |
| Contract map | Key is `<channel>_<chaincode id>` per identity | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:217-237 |
| Call deadline | `_configDefaultTimeout` returns `Date.now() + caliper-fabric-timeout-invokeorquery * 1000` (default 60 s); the function is passed as `evaluateOptions`, `endorseOptions`, `submitOptions`, and `commitStatusOptions` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:80-84 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:262-270 |
| Settings read | Only `caliper-fabric-timeout-invokeorquery`; no other `ConfigUtil.get` call in the file | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:82 |
| Default gRPC options | `grpc.max_receive_message_length` -1, `grpc.max_send_message_length` -1, `grpc.keepalive_time_ms` 120000, `grpc.http2.min_time_between_pings_ms` 120000, `grpc.keepalive_timeout_ms` 20000, `grpc.http2.max_pings_without_data` 0, `grpc.keepalive_permit_without_calls` 1; the peer's `grpcOptions` are merged over them | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:393-403 |
| TLS | URL scheme `grpcs://` creates a TLS client from `tlsCACerts`; `grpc://` creates an insecure client | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:409-424 |
| TLS name override | `ssl-target-name-override` is renamed to `grpc.ssl_target_name_override` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:411-416 |
| Mutual TLS | `getContext` throws `Mutual tls is not supported with the Peer Gateway Connector` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:99-101 |
| `discover` | Not read by PeerGateway; S060 says it is ignored for this binding | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectionProfileDefinition.js:31 S060/connectors/fabric-config/#network-configuration-file-reference |
| Targeting | `targetPeers` or `targetOrganizations` throws `targetPeers or targetOrganizations options are not supported by the Peer Gateway connector` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:155-157 |
| Proposal options | Only `arguments` and (if given) `transientData` are set; the comment at line 291 names `endorsingOrganizations`, but no code sets it | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:291-303 |
| Success rule | Submit succeeds only when the commit status is `successful`; otherwise `Failed to submit trasaction with status code: <code>` is thrown inside the try and the TX is marked failed | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:311-317 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:329-343 |
| Custom data | Only `request_type` (`transaction` or `query`) | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:309 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:322 |

Keys that only the 1.4 and 2.2 bindings read (compact).

| Key or option | Applies to | Default.yaml value | Cite |
| --- | --- | --- | --- |
| `caliper-fabric-gateway-enabled` | 1.4 only; for 2.2 default.yaml says it is always true | `false` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:217-218 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:72 |
| `caliper-fabric-gateway-localhost` | 1.4 with gateway, 2.2 (S060: applies "only when binding with Fabric 2.2 or Fabric 1.4 (and only if the gateway option is enabled)") | `true` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:219-220 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:94 S060/connectors/fabric-config/#common-settings |
| `caliper-fabric-gateway-eventstrategy` | 1.4 with gateway, 2.2; values `msp_all`, `msp_any`, `network_all`, `network_any` | `msp_any` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:222 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:23-28 |
| `caliper-fabric-gateway-querystrategy` | 1.4 with gateway, 2.2; values `msp_single`, `msp_round_robin` | `msp_round_robin` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:224 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:30-33 |
| `caliper-fabric-verify-proposalresponse` | 1.4 without gateway | `false` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:202 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:79 |
| `caliper-fabric-verify-readwritesets` | 1.4 without gateway | `true` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:204 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:80 |
| `caliper-fabric-latencythreshold` | 1.4 without gateway | `1.0` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:214 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:81 |
| `caliper-fabric-loadbalancing` | 1.4 without gateway | `tx` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:212 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:83 |
| `discover: true` | 1.4 and 2.2 only; the 1.4 non-gateway connector rejects it | `false` when absent | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectionProfileDefinition.js:31 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:210-216 |
| request `timeout` | 1.4 without gateway only | `caliper-fabric-timeout-invokeorquery` | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:166 S060/connectors/fabric-config/#the-submittransaction-function |
| request `orderer` | 1.4 without gateway only | random orderer of the channel | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:566 S060/connectors/fabric-config/#the-submittransaction-function |
| request `targetPeers`, `targetOrganizations` | 1.4 (both modes) and 2.2 accept them; queries only warn | none | v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:346-367 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:378-380 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:425-438 |

Where the 1.4 and 2.2 gateway connectors pass these keys to the SDK: 1.4 uses `commitTimeout`, `requestTimeout`, and the strategies; 2.2 uses `endorseTimeout`, `commitTimeout`, a query `timeout`, and the strategies. v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricGateway.js:264-279 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:268-275

Shared runtime key.

| Setting key | Default | Read by | Cite |
| --- | --- | --- | --- |
| `caliper-fabric-timeout-invokeorquery` | `60` (seconds) | all four connectors | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:208 v0.6.0:packages/caliper-core/lib/common/config/Config.js:160 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:82 |

Effective default versus code fallback. `default.yaml` is always loaded as the last config source, and `get(name, default)` returns the code fallback only when the key is absent. So the `default.yaml` value is the one in effect. v0.6.0:packages/caliper-core/lib/common/config/Config.js:271-273 v0.6.0:packages/caliper-core/lib/common/config/Config.js:283-298

| Key | default.yaml | Code fallback (used only if key absent) | Cite |
| --- | --- | --- | --- |
| `caliper-fabric-gateway-eventstrategy` | `msp_any` (:222) | `'msp_all'` | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricGateway.js:94 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:95 |
| `caliper-fabric-gateway-querystrategy` | `msp_round_robin` (:224) | `'msp_single'` | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricGateway.js:95 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:96 |
| `caliper-fabric-verify-proposalresponse` | `false` (:202) | `true` | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:79 |
| `caliper-fabric-loadbalancing` | `tx` (:212) | `'client'` | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:83 |

Config.js keys with no reader. `Config.js` defines `caliper-fabric-sleepafter-createchannel`, `-joinchannel`, `-instantiatecontract`, `caliper-fabric-timeout-contractinstantiate`, `-contractinstantiateevent`, `caliper-fabric-overwritegopath`, and the prefix `caliper-fabric-skipcreatechannel-`. None is in `default.yaml`, and grep finds no reader in `packages`. v0.6.0:packages/caliper-core/lib/common/config/Config.js:147-172

Setting key naming: a nested key `caliper.fabric.gateway.localhost` becomes `caliper-fabric-gateway-localhost`, and the CLI form is `--caliper-fabric-gateway-localhost false`. S060/connectors/fabric-config/#common-settings v0.6.0:packages/caliper-core/lib/common/config/Config.js:169

Request object (the argument of `sendRequests`; one object or an array).

| Key | Type | Required | Behaviour in code | Cite |
| --- | --- | --- | --- | --- |
| `contractId` | string | yes | Missing throws `No contractId provided in the request`. Without `channel`, it is looked up in the contractID table and replaced by the chaincode `id` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:134-145 S060/connectors/fabric-config/#the-submittransaction-function |
| `contractFunction` | string | yes | Missing throws `No contractFunction provided in the request` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:147-149 |
| `contractArguments` | string[] | no | Defaults to `[]` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:151-153 |
| `readOnly` | boolean | no | Defaults to false (a submit); true gives `evaluate` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:158 |
| `transientMap` | S060: Map | no | Read with `Object.keys(...)` and `[key]`, each value passed to `Buffer.from` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:296-303 |
| `invokerIdentity` | string | no | Absent: first identity of `invokerMspId`, else of the first organization | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:291-305 |
| `invokerMspId` | string | no | Absent: first organization in the file | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:291-305 |
| `channel` | string | no | Absent: channel from the contractID table | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:138-145 |
| `targetPeers` | string[] | no | PeerGateway throws; 1.4 and 2.2 use it, and it wins over `targetOrganizations` | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:155-157 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:346-361 |
| `targetOrganizations` | string[] | no | PeerGateway throws; 1.4 and 2.2 pass it on | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:155-157 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:361-363 |
| `timeout`, `orderer` | number, string | no | 1.4 without gateway only | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:166 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:566 |

Who reads `targetOrganizations` and `endorsingOrganizations` in `packages/caliper-fabric/lib`.

| Name | File and line | What it does | Cite |
| --- | --- | --- | --- |
| `targetOrganizations` | `connector-versions/v2/FabricGateway.js:361-363` | Calls `transaction.setEndorsingOrganizations(...invokeSettings.targetOrganizations)` for submits | v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:361-363 |
| `targetOrganizations` | `connector-versions/v1/FabricGateway.js:361-363` | Same call as the 2.2 connector | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricGateway.js:361-363 |
| `targetOrganizations` | `connector-versions/v1/FabricNonGateway.js:431-434` | Calls `_getEndorsingPeersForOrgs(channel, orgs)`, which keeps the channel peers that `isInOrg(org)` | v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:431-434 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:700-708 |
| `targetOrganizations` | `connector-versions/peer-gateway/PeerGateway.js:155-156` | Throws | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:155-156 |
| `endorsingOrganizations` | `connector-versions/peer-gateway/PeerGateway.js:291` | Comment only; no code assigns a `endorsingOrganizations` property | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:291 |
| `setEndorsingOrganizations` | `connector-versions/v1/FabricGateway.js:363` and `v2/FabricGateway.js:363` | The SDK method that carries the target organizations | v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/FabricGateway.js:363 |

Network configuration file keys (YAML or JSON). Section: S060/connectors/fabric-config/#network-configuration-file-reference

| Key | S060 says | Code reads | Cite |
| --- | --- | --- | --- |
| `name` | Required, non-empty string | no reader found | S060/connectors/fabric-config/#network-configuration-file-reference |
| `version` | Required; only `'2.0.0'` | `1.0` rejected; must satisfy `=2.0` | v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:124-130 |
| `caliper.blockchain` | Required; only `"fabric"` | Must be a string; picks the connector package | v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:85-86 v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:27-30 |
| `caliper.sutOptions.mutualTls` | Optional boolean, default false | Truthy check | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:62-65 |
| `caliper.command.start`, `.end` | Optional strings; run in the workspace | `cd <workspace>; <command>` | v0.6.0:packages/caliper-core/lib/manager/caliper-engine.js:49-78 |
| `info` | Optional key-value pairs copied into the report | Copied to report metadata | v0.6.0:packages/caliper-core/lib/manager/report/report.js:69-72 |
| `organizations[]` | Required; first is the default | At least one organization; first `mspid` required; duplicate `mspid` throws | v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:163-182 |
| `organizations[].mspid` | Required string | as above | v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:167-181 |
| `organizations[].connectionProfile.path` | Required if `peers` absent | Missing path throws; file must exist | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:185-189 v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:387-391 |
| `organizations[].connectionProfile.discover` | Optional boolean; ignored for the Gateway binding; default false | Non-boolean means false | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectionProfileDefinition.js:31 |
| `organizations[].peers[]` | Required if `connectionProfile` absent | Becomes a discover-style profile; peer name `<mspid>_<endpoint>`; scheme `grpcs://` if `tlsCACerts` is set, else `grpc://` | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:204-247 |
| `peers[].endpoint` | Required `host:port`, no scheme | Missing throws | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:224-227 |
| `peers[].tlsCACerts` | Optional; at most one of `path`, `pem` | `pem` is checked before `path`; both must start `-----BEGIN ` | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectionProfileDefinition.js:229-262 |
| `peers[].grpcOptions` | Optional object | Merged over defaults (PeerGateway) | v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:403 |
| `identities.certificates[]` | Optional list; `name`, `clientPrivateKey`, `clientSignedCert`, `admin` | `name`, `clientSignedCert`, `clientPrivateKey` required; `admin` true or `'true'` | v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:247-262 |
| `clientPrivateKey`, `clientSignedCert` | `path` or `pem`; `pem` may be base64 | `path` wins over `pem`; file must start `-----BEGIN ` | v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:276-345 |
| `identities.wallet.path`, `adminNames` | Optional file-system wallet | Path required and must be a directory; only identities with a matching `mspid` are imported | v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:207-237 |
| `channels[]` | Required list; `channelName`, `contracts[]` | Read for channel names and contract maps | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:71-80 v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:118-129 |
| `contracts[].id`, `.contractID` | `id` required; `contractID` defaults to `id`; unique file-wide | Default and duplicate check; table maps `contractID` to `{channel, id}` | v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:413-425 |

Identity rules in code: each organization needs at least one identity, else `Organization <mspid> has been defined without at least 1 identity associated with it`. The same identity name declared twice for one organization throws. v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:435-448 v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:139-155

Gathered TX data: standard accessors `GetID`, `GetStatus`, `GetTimeCreate`, `GetTimeFinal`, `IsVerified`, `GetResult`, `Get(key)`, `GetCustomData()`. Status values are `created`, `success`, `failed`. S060/connectors/fabric-config/#gathered-tx-data v0.6.0:packages/caliper-core/lib/common/core/transaction-status.js:28 v0.6.0:packages/caliper-core/lib/common/core/transaction-status.js:193-210

Custom data keys. All connectors set `request_type`. Only the 1.4 non-gateway connector sets the rest. S060/connectors/fabric-config/#available-data-keys-for-all-fabric-suts S060/connectors/fabric-config/#available-data-keys-for-the-fabric-14-sut-when-gateway-is-not-enabled

| Key | Set at (FabricNonGateway.js) |
| --- | --- |
| `request_type` | 297, 414 (also `v1/FabricGateway.js:373,382`, `v2/FabricGateway.js:373,382`, `PeerGateway.js:309,322`) |
| `time_endorse` | 468, 470 |
| `proposal_error` | 471 |
| `proposal_response_error_<P>` | 496 |
| `endorsement_result_<P>` | 363, 368, 510 |
| `endorsement_verify_error_<P>` | 515 |
| `endorsement_result_error_<P>` | 363, 528 |
| `read_write_set_error` | 544 |
| `time_orderer_ack` | 614 |
| `broadcast_error_<O>` | 607 |
| `broadcast_response_error_<O>` | 617 |
| `unexpected_error` | 382, 664 |
| `commit_timeout_<P>` | 754 |
| `commit_error_<P>` | 774 |
| `commit_success_<P>` | 782 |
| `event_hub_error_<P>` | 796 |

Cite for the table above: v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:363 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:614 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:782

## Others
- BFT statement, full sentence on both the 1.4 and 2.2 binding sections: "Do not use this binding if using the BFT Concensus mechanism in Hyperledger Fabric that was introduced in version 3.0.0, use fabric:fabric-gateway instead." S060/connectors/fabric-config/#binding-with-fabric-14-client-sdk S060/connectors/fabric-config/#binding-with-fabric-22-client-sdk
- Code check: grep for `bft`, `smartbft`, and `consensus` in `packages/caliper-fabric`, `caliper-core/lib`, and `caliper-cli/lib` returns no match. The only Fabric 3 item is the alias key `3` that points at the gateway packages. So no code enforces the statement; see conflict CA-1. Deepwiki repeats the claim for the 2.2 binding only. v0.6.0:packages/caliper-cli/lib/lib/config.yaml:52 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:41-64 deepwiki https://deepwiki.com/hyperledger-caliper/caliper/4.1-fabric-connector, query-08-fabric-keys.md
- Gateway pin. Deepwiki lists `@hyperledger/fabric-gateway@1.7.1` and `@grpc/grpc-js@1.13.1`; the v0.6.0 `config.yaml` lists 1.5.0 and 1.10.3. See conflict CA-2. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md v0.6.0:packages/caliper-cli/lib/lib/config.yaml:49-50
- Alias `gateway`. Deepwiki lists an SDK key `gateway`; the v0.6.0 `config.yaml` has no such key. See conflict CA-3. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-08-fabric-keys.md v0.6.0:packages/caliper-cli/lib/lib/config.yaml:40-53
- Strategy defaults. Deepwiki gives both `msp\_any` and `'msp\_all'` for the event strategy. `default.yaml` gives `msp_any`; the code fallback is `msp_all`; PeerGateway reads neither. See conflict CA-4. deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-07-fabric-gateway.md v0.6.0:packages/caliper-core/lib/common/config/default.yaml:222-224 v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:82
- Inert settings under the Gateway binding: the four `caliper-fabric-gateway-*` settings and the `verify`, `latencythreshold`, and `loadbalancing` settings are read only by the 1.4 and 2.2 connectors. v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:82 v0.6.0:packages/caliper-fabric/lib/FabricConnectorFactory.js:72
- Wallet under the Gateway binding. `WalletFacadeFactory.create()` of the PeerGateway returns an empty in-memory wallet and ignores its path argument, while `IdentityManager` reads a file-system wallet through `create(walletPath)`. So an `identities.wallet` entry validates the path but imports no identity. See conflict CA-8. v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/WalletFacadeFactory.js:30-32 v0.6.0:packages/caliper-fabric/lib/identity-management/IdentityManager.js:207-237 v0.6.0:packages/caliper-fabric/lib/connector-versions/v2/WalletFacadeFactory.js:30-34
- Admin helpers left in the connector layer: `getChannelNamesForCreation`, `getCreationDefinitionForChannelName`, and `getAdminAliasNamesForOrganization` have definitions but no callers in `caliper-fabric/lib`. v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:86-111 v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:264-266
- Typedef comment in PeerGateway marks `invokerIdentity` as Required; S060 marks it Optional, and the code path handles absence. v0.6.0:packages/caliper-fabric/lib/connector-versions/peer-gateway/PeerGateway.js:43 v0.6.0:packages/caliper-fabric/lib/connector-configuration/ConnectorConfiguration.js:291-305
- The 1.4 non-gateway source carries the comment `TODO: Differs from gateway impl and doesn't support the request.timeout option`, yet the same line, just before that comment, reads `(request.timeout || this.configDefaultTimeout) * 1000`. v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:166
- Load-balancing: `default.yaml` documents the values `worker` and `tx`, but the connector tests `=== 'client'`, so neither documented value turns client-based balancing on. v0.6.0:packages/caliper-core/lib/common/config/default.yaml:209-212 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:83 v0.6.0:packages/caliper-fabric/lib/connector-versions/v1/FabricNonGateway.js:728
- Shared (non-Fabric) runtime keys live in other topic files: the worker keys (`caliper-worker-remote`, `caliper-worker-communication-method`, `caliper-worker-communication-address`) are at default.yaml lines 158-167. See runtime-logging-messengers.md. v0.6.0:packages/caliper-core/lib/common/config/default.yaml:158-167 deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-03-runtime-logging-messengers.md
- Engines: `caliper-fabric` declares Node `>=18.19.0`, the same as CLI and core. v0.6.0:packages/caliper-fabric/package.json:21 v0.6.0:packages/caliper-cli/package.json:25 v0.6.0:packages/caliper-core/package.json:21
- Excluded from this file: the Ethereum connector page and the connector-writing page. Not covered in this file. See the main-agent exclusion note.
