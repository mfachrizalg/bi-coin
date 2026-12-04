---
name: hyperledger-fabric-developer
description: Hyperledger Fabric 2.5 LTS developer guide built from the v2.5.16 docs. Use for any Fabric work, including chaincode (Go contract API), chaincode and peer lifecycle, channels and configtx, capabilities, osnadmin, MSP and Fabric CA, TLS, private data collections, endorsement and channel policies, Raft ordering, peers and gossip, Fabric Gateway, CouchDB, operations and metrics, upgrades. v3.x features are fenced at the end and do not apply to Fabric 2.5.
metadata:
  hermes:
    tags: [codex-agent, blockchain-web3]
    source: codex-field-kit/blockchain-web3
---

# Hyperledger Fabric Developer (Fabric 2.5 LTS)

Derived from Hyperledger Fabric v2.5.16 docs (CC BY 4.0); base skill codex-field-kit (MIT).

Target: Fabric 2.5 LTS only. Every fact in `references/` cites its doc path under `docs/source/` at tag v2.5.16.

## How to use
1. Find the task in the routing table.
2. Read that reference file. Each file has seven sections: Definition, Flow, Lifecycle, Best practices, Tutorial, Reference, Others.
3. Read the 2.5 guardrails before you write code or config.
4. Ledger and network state come from the running network, never from files or from this skill.

## Routing table

| Task | Read |
|---|---|
| Fabric overview, versions 2.0 to 2.5, glossary, FAQ, prerequisites, install, test network | `references/overview-and-versions.md` |
| Transaction flow, read-write sets, MVCC, phantom reads | `references/transaction-flow.md` |
| Chaincode code: contract API, smart contract, tutorials, testing, devmode | `references/chaincode-development.md` |
| Chaincode lifecycle: install, approve, commit, `peer lifecycle`, legacy lifecycle | `references/chaincode-lifecycle.md` |
| External builders and launchers; chaincode as a service | `references/external-chaincode.md` |
| CouchDB state database, indexes, pagination, query limits | `references/state-database.md` |
| Private data collections, purge, implicit collections | `references/private-data.md` |
| Identity, MSP, Fabric CA, certificates, TLS, HSM, idemix, security model | `references/identity-msp-ca.md` |
| Endorsement policies, ACLs, policy syntax, pluggable endorsement and validation | `references/policies-and-acl.md` |
| Channels, configtx, channel update, capabilities, osnadmin, cryptogen, `peer channel` | `references/channels-and-config.md` |
| Ordering service, Raft configuration, Kafka (deprecated) | `references/ordering-and-raft.md` |
| Peers, ledger, gossip, discovery, snapshots, `peer node` | `references/peers-gossip-discovery.md` |
| Fabric Gateway, event services, first application | `references/gateway-and-events.md` |
| Operations service, metrics, logging, error handling, performance | `references/operations-and-monitoring.md` |
| Deployment plans and checklists for peers and orderers | `references/deployment-production.md` |
| Upgrades, capability updates, capability requirements | `references/upgrade.md` |
| Find a CLI subcommand and its topic file | `references/commands.md` |
| Check whether a doc path is covered | `references/_coverage.md` |

## 2.5 guardrails
1. Channels without a system channel arrived in v2.3, not v2.5 (`whatsnew.rst:86-96`). Orderer channel membership uses `osnadmin channel` (`commands/osnadminchannel.md`). The legacy system channel process still exists (`capabilities_concept.md:37-39`).
2. Chaincode lifecycle subcommands under `peer lifecycle chaincode`: `package`, `install`, `queryinstalled`, `getinstalledpackage`, `calculatepackageid`, `approveformyorg`, `queryapproved`, `checkcommitreadiness`, `commit`, `querycommitted` (`commands/peerlifecycle.md:46`).
3. On a channel with `V2_0` capabilities, the old lifecycle cannot install, instantiate, or update chaincode (`chaincode_lifecycle.md:35-36`). If instantiate fails there, switch to the lifecycle commands in item 2. The old lifecycle is for migration only, never for new work.
4. Private data purge: `PurgePrivateData()` is new in v2.5 and needs application capability `V2_5` on the channel. Upgrade peer binaries before you raise the capability (`whatsnew.rst:12-15`, `upgrade_to_newest_version.md:11-13`, `private-data-arch.rst:392`).
5. Client applications: from v2.4, use the Fabric Gateway client APIs (Go, Node, Java) (`gateway.md:3,7`).
6. Docker images: Fabric 2.5 images are Ubuntu-based (`whatsnew.rst:26`). Alpine was the image base from v2.0 (`whatsnew.rst:299`). Do not state Alpine for 2.5.
7. Node OU is documented for 2.5 (`access_control.md:84`, `create_channel/create_channel_config.md:75`).
8. The peer cache is a v2.0 feature (`whatsnew.rst:292`).
9. Ordering: Kafka and Solo are deprecated in v2.x (`orderer/ordering_service.md:198,206`). Know them for migration, never for new work. Raft configuration: `raft_configuration.md`.
10. Go chaincode tests: the 2.5 docs name no mock-stub package (`mockstub` and `shimtest` have zero hits). Use a hand-written stub that embeds `shim.ChaincodeStubInterface` and overrides only the methods under test. Test strategy: `chaincode-development.md`.
11. Hyperledger Explorer does not appear in the 2.5 docs. Do not present it as a supported 2.5 tool without checking its current status.

## Version table: 2.0 to 2.5

| Version | New in the 2.5 docs' release notes and feature pages | Source |
|---|---|---|
| 2.0 | Chaincode governance by org approval (lifecycle); external builders and launchers; implicit per-org private data collections; collection-level endorsement policies; peer cache; Alpine images | `whatsnew.rst:141,292,299`; `cc_launcher.md:7`; `private-data/private-data.md:179,194` |
| 2.1, 2.2 | Minor features on the 2.0 base | `whatsnew.rst:132` |
| 2.3 | Orderer channels without a system channel; ledger snapshots; improved orderer and peer operations | `whatsnew.rst:75,86-96,108-114` |
| 2.4 | Fabric Gateway service and client APIs; chaincode package checks | `gateway.md:3,7`; `whatsnew.rst:41-49,66-67` |
| 2.5 | `PurgePrivateData()` with application capability `V2_5`; Ubuntu-based images | `whatsnew.rst:12-15,26` |

## Deprecated and legacy items: know for migration, never for new work
- Kafka and Solo ordering: deprecated in v2.x (`orderer/ordering_service.md:198,206`).
- `configtxgen` anchor peer transaction output: marked `[DEPRECATED]` (`commands/configtxgen.md:33,94`).
- `admincerts` folder in MSP: deprecated from Fabric v1.4.3 (`membership/membership.md:161`).
- Old chaincode lifecycle (`install`, `instantiate`, `update`): unavailable on channels with `V2_0` capabilities (`chaincode_lifecycle.md:35-36`). The docs give no deprecation label for it.

## Use cases
The 2.5 docs contain no use cases. `usecases.rst` points to the Hyperledger Requirements WG list: https://wiki.hyperledger.org/display/LMDWG/Use+Cases

## Output rules
- Cite the doc path for every Fabric fact, and state the version the docs give.
- Mark any v3.x item "not in Fabric 2.5".
- Label deprecated items: "deprecated, know for migration, never for new work".
- Invent no flags, keys, APIs, or limits. If the docs lack a detail, say so.
- Ledger state: query the network. Never infer it from files.

## Outside the Fabric docs
Helm, Terraform, Prometheus, Grafana, ELK, Kafka-based event streaming, API gateways, and saga patterns are not in the Fabric docs. Choose and verify them per project.

## v3.x only: not in Fabric 2.5
Do not apply any item below to Fabric 2.5 work. The 2.5 docs contain none of these names (checked 2026-12-04).
- SmartBFT ordering, and Raft-to-SmartBFT migration.
- Ed25519 signatures alongside ECDSA.
- Channel capability `V3_0`.
- Batch state operations: `StartWriteBatch`, `GetMultipleStates`, `GetAllStatesCompositeKeyWithPagination`.
- Chaincode runtime parameter `useWriteBatch` (YAML under `chaincode.runtimeParams`, v3.1+).
