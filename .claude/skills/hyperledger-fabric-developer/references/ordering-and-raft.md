# Ordering Service, Raft, and Kafka

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- The ordering service is the set of ordering nodes that orders endorsed transactions into blocks. Fabric uses deterministic consensus, so a block validated by a peer is final, and ledgers cannot fork. (docs/source/orderer/ordering_service.md)
- Orderers enforce basic channel access control, and they process configuration transactions. They package other transactions into blocks without judging their content. (docs/source/orderer/ordering_service.md)
- Raft is the recommended ordering implementation. It is a crash fault tolerant (CFT) service, new as of v1.4.1, based on the etcd implementation of the Raft protocol. (docs/source/orderer/ordering_service.md)
- Kafka is a CFT implementation that uses a leader and follower model with a ZooKeeper ensemble for management. It is available since Fabric v1.0. Status: deprecated, know for migration, never for new work. The doc labels it "Kafka (deprecated in v2.x)". (docs/source/orderer/ordering_service.md)
- Solo is intended for test only. It consists of a single ordering node. Status: deprecated, know for migration, never for new work. The doc labels it "Solo (deprecated in v2.x)". (docs/source/orderer/ordering_service.md)
- Every channel runs its own separate instance of the Raft protocol, and each instance elects its own leader. The nodes that take part in a channel's consensus form its consenter set. (docs/source/orderer/ordering_service.md)
- A Raft cluster is configured in two places: local configuration in `orderer.yaml`, and channel configuration that defines the consenters and protocol options. (docs/source/raft_configuration.md)
- Under Kafka, each channel maps to a separate single-partition topic in Kafka. (docs/source/kafka.rst)

## Flow

- Phase 1, proposal and endorsement: a client sends a transaction proposal to the Fabric Gateway service through a trusted peer. Endorsing peers run the transaction and return responses, but they do not apply the update to their ledgers yet. (docs/source/orderer/ordering_service.md)
- Phase 2, submission and ordering: the gateway forwards the endorsed transaction to the ordering service. The ordering service orders it with other endorsed transactions and packs them into a block. (docs/source/orderer/ordering_service.md)
- Phase 2, block size: the number of transactions in a block depends on the channel parameters `BatchSize` and `BatchTimeout`. (docs/source/orderer/ordering_service.md)
- Phase 2, sequence: the order of transactions in a block need not match the order in which the ordering service received them. What matters is that the ordering service puts them in a strict order, and peers use that order when they validate and commit. (docs/source/orderer/ordering_service.md)
- Phase 3, distribution: the ordering service sends blocks to channel peers. Peers can also pass blocks to other peers over gossip. (docs/source/orderer/ordering_service.md)
- Phase 3, validation: each peer validates each transaction against the endorsement policy and against recently committed transactions. Invalidated transactions stay in the block, but they do not update the ledger's state. (docs/source/orderer/ordering_service.md)
- Raft routing: the ordering node that receives a transaction sends it to the current leader of that channel. Peers and applications do not need to know who the leader is. (docs/source/orderer/ordering_service.md)
- Raft leader: the leader takes in new log entries, replicates them to followers, and decides when an entry is committed. A leader is a role, not a separate type of orderer. (docs/source/orderer/ordering_service.md)
- Raft followers: followers receive the log from the leader and apply it deterministically. They also receive heartbeats. If heartbeats stop for a configurable time, a follower starts a leader election. (docs/source/orderer/ordering_service.md)
- Raft election: every node starts as a follower. A node that receives no log entries or heartbeats for a set time (the doc's example is five seconds) becomes a candidate and requests votes. A candidate that receives a quorum of votes becomes the leader. (docs/source/orderer/ordering_service.md)
- Raft quorum: a quorum is a majority of the consenter set. With five consenters, three must be available. Without a quorum, the channel cannot be read or written, and no new logs can be committed. (docs/source/orderer/ordering_service.md)
- Raft snapshots: users can set how many bytes of data the Raft log keeps. Only full blocks are stored in a snapshot. In the doc's example, a lagging node gets block 180 from the leader, fetches blocks 101 to 180 with a `Deliver` request, and gets blocks 180 to 196 through normal Raft replication. (docs/source/orderer/ordering_service.md)
- Raft TLS pinning: Raft nodes identify each other by TLS pinning. A node cannot run without a valid TLS configuration. (docs/source/raft_configuration.md)
- Maintenance mode behavior: normal transactions, configuration updates unrelated to migration, and `Deliver` requests from peers are rejected. Ordering node admins can still issue `Deliver` requests, which the migration needs. (docs/source/kafka_raft_migration.md)
- Kafka produce and consume: an OSN checks that the broadcasting client may write to the channel. It then produces the transaction to the channel's Kafka partition. The same OSN consumes the partition, groups transactions into blocks locally, persists them, and serves them to clients through the `Deliver` RPC. (docs/source/kafka.rst)
- Kafka channel start: when a channel is created or reloaded, the orderer creates a Kafka producer for the channel's partition and posts a no-op `CONNECT` message. It then creates a Kafka consumer. The orderer cannot read or write the channel until these steps succeed. (docs/source/kafka.rst)

## Lifecycle

- Kafka status: `deprecated, know for migration, never for new work`. The doc's own wording is "Kafka (deprecated in v2.x)" and "support for Kafka-based ordering service is being deprecated in Fabric v2.x." (docs/source/orderer/ordering_service.md)
- Kafka setup step 1, cluster size: the Kafka cluster should have at least 4 brokers (K). With 4 brokers, one broker can fail while every channel stays readable and writable, and new channels can still be created. (docs/source/kafka.rst)
- Kafka setup step 2, ZooKeeper: use 3, 5, or 7 ZooKeeper servers (Z). The number must be odd, and it must be greater than 1. More than 7 is considered overkill. (docs/source/kafka.rst)
- Kafka setup step 3, orderers encode Kafka settings in the genesis block: in `configtx.yaml`, set `Orderer.OrdererType` to `kafka`. Set `Orderer.Kafka.Brokers` to at least two broker addresses in IP:port form. (docs/source/kafka.rst)
- Kafka setup step 4, block size: set `Orderer.AbsoluteMaxBytes` in `configtx.yaml`. Call this value A. It bounds the bytes per block, excluding headers. (docs/source/kafka.rst)
- Kafka setup step 5, genesis block: create the genesis block with `configtxgen`. The settings from steps 3 and 4 apply to all ordering nodes. (docs/source/kafka.rst)
- Kafka setup step 6, brokers: set `unclean.leader.election.enable = false`, `min.insync.replicas = M`, `default.replication.factor = N`, `message.max.bytes`, `replica.fetch.max.bytes`, and `log.retention.ms = -1` on every broker. The full rules are in the Reference section. (docs/source/kafka.rst)
- Kafka setup step 7, ordering nodes: set `General.BootstrapFile` in `orderer.yaml` to the genesis block from step 5. (docs/source/kafka.rst)
- Kafka setup step 8, optional: adjust the `Kafka.Retry` section of `orderer.yaml` to change how often metadata, producer, and consumer requests run, and the socket timeouts. (docs/source/kafka.rst)
- Kafka setup step 9, optional but recommended: enable SSL between the OSNs and the Kafka cluster. Set the keys under `Kafka.TLS` in `orderer.yaml` on every OSN. (docs/source/kafka.rst)
- Kafka setup step 10, start order: bring up the ZooKeeper ensemble first, then the Kafka cluster, then the ordering service nodes. (docs/source/kafka.rst)
- Raft local setup: in `orderer.yaml`, the cluster section sets the client certificate and key (`ClientCertificate`, `ClientPrivateKey`) and, when the cluster runs on its own gRPC server, the server certificate and key. (docs/source/raft_configuration.md)
- Raft channel setup: each consenter entry lists `Host`, `Port`, `ClientTLSCert`, and `ServerTLSCert`. `configtxgen` replaces the certificate paths with the certificate bytes when it creates the channel configuration block. (docs/source/raft_configuration.md)
- Raft add a new node, step 1: confirm the orderer organization that owns the new node is one of the orderer organizations on the channel. Otherwise the node cannot pull blocks as a follower or join the consenter set. (docs/source/raft_configuration.md)
- Raft add a new node, step 2: start the new ordering node. The doc says the node does not need a configuration block at start, even though the `osnadmin` CLI is used to create and join channels. (docs/source/raft_configuration.md)
- Raft add a new node, step 3: use the `osnadmin` CLI to add the first orderer to the channel. (docs/source/raft_configuration.md)
- Raft add a new node, step 4: wait for the node to replicate blocks. Its status changes from "onboarding" to "active". An active node is still not part of the consenter set. (docs/source/raft_configuration.md)
- Raft add a new node, step 5: add the new node to the consenter set. (docs/source/raft_configuration.md)
- Raft add a node that already runs: add the node's certificate to the channel configuration. The node detects the new channel on its own (default five minutes, or reboot the node to detect it sooner). It pulls the channel blocks and starts a Raft instance. Then update the channel configuration to include the new orderer endpoint. (docs/source/raft_configuration.md)
- Raft remove a node: send a channel configuration update that removes the node's endpoint and certificates. The removed node detects its removal immediately or after `EvictionSuspicion` (10 minutes by default). Then it shuts down its Raft instance on that channel. (docs/source/raft_configuration.md)
- Raft delete a node completely: remove it from all channels before shutting it down. (docs/source/raft_configuration.md)
- Raft TLS rotation, per channel: update the channel configuration with the new certificates, replace the certificates on the node's file system, and restart the node. (docs/source/raft_configuration.md)
- Raft TLS rotation, scope: if the public key of the TLS certificate stays the same, no channel configuration update is needed. (docs/source/raft_configuration.md)
- Raft TLS rotation, timing: once rotation starts, finish it as quickly as possible. If it cannot finish on all channels, the doc advises rotating back and trying later. (docs/source/raft_configuration.md)
- Kafka to Raft migration, phase 1, maintenance mode: in each channel, change only `State` from `STATE_NORMAL` to `STATE_MAINTENANCE`. Leave `Type` as `kafka`. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, phase 2, backup: shut down the ordering nodes first. After the Kafka service flushes its logs (typically about 30 seconds, but it can take longer), shut down the Kafka servers. Back up the file system of these servers, then restart Kafka and then the ordering nodes. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, phase 3, switch to Raft: in each channel, set `Type` to `etcdraft` and fill `Metadata`, while `State` stays `STATE_MAINTENANCE`. This must be the last configuration transaction before the restart. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, phase 4, restart: stop all ordering nodes, Kafka brokers, and ZooKeepers. Restart only the ordering nodes. They form a cluster per channel and elect a leader. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, phase 4, local configuration: the Raft ordering service uses client and server TLS certificates between orderer nodes, so the doc says additional Raft local configuration is required before the nodes start again. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, phase 4, check: confirm each channel has a leader by reading the logs. Exiting maintenance mode must happen after the restart. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, phase 5, exit maintenance: in each channel, change `State` from `STATE_MAINTENANCE` to `STATE_NORMAL`. Start with the system channel. (docs/source/kafka_raft_migration.md)
- Kafka to Raft migration, rollback: before you exit maintenance mode, shut down the ordering nodes and Kafka, roll back the file system to the backup, and restart. The nodes bootstrap to Kafka in maintenance mode. Then either exit maintenance on Kafka, or fix the error and retry with corrected Raft `Metadata`. (docs/source/kafka_raft_migration.md)
- Solo status: `deprecated, know for migration, never for new work`. Existing Solo users should move to a single node Raft network for equivalent function. (docs/source/orderer/ordering_service.md)

## Best practices

- The docs call Raft the go-to ordering service for production networks. (docs/source/orderer/ordering_service.md)
- Raft is easier to set up than Kafka. With Raft, everything is embedded in the ordering node, and there are fewer components to manage. (docs/source/orderer/ordering_service.md)
- Kafka and ZooKeeper are not designed to run across large networks. Practically, one organization must run the Kafka cluster. Ordering nodes run by different organizations do not decentralize the nodes, because all of them send to a Kafka cluster that one organization controls. With Raft, each organization can have its own ordering nodes. (docs/source/orderer/ordering_service.md)
- Raft lets you choose which ordering nodes join which channel. Under Kafka, the orderer admin sets how many nodes a channel uses from a shared broker pool. (docs/source/orderer/ordering_service.md)
- Support for Kafka issues comes from Apache. Support for the Raft implementation comes from the Fabric developer community. (docs/source/orderer/ordering_service.md)
- The doc describes Raft as the first step toward a byzantine fault tolerant (BFT) ordering service. (docs/source/orderer/ordering_service.md)
- Spread Raft nodes across data centers and even locations. The doc says the nodes in other data centers keep operating if one data center or location becomes unavailable. (docs/source/orderer/ordering_service.md)
- Before migrating, deploy at least three ordering nodes. The doc says a consenter set of at least five nodes keeps high availability when one node goes down, while a three-node set loses it once one node is down. (docs/source/kafka_raft_migration.md)
- Use the same Raft `Metadata` on all channels. Different consenter sets per channel can make one channel form a cluster while another fails. (docs/source/kafka_raft_migration.md)
- Make reconfiguration changes during a maintenance cycle, and only when all consenters are online and healthy. (docs/source/raft_configuration.md)
- Do not change the consenters, or rotate a consenter's certificate, unless all consenters are online and healthy. The doc's example: extending a three-node cluster to four nodes while one node is down leaves two of four alive, which is not a quorum. (docs/source/raft_configuration.md)
- Add or remove only one ordering node at a time. (docs/source/raft_configuration.md)
- If a Raft node is in the consenter set of many channels, the doc suggests lengthening the time before an election is triggered, to avoid inadvertent leader elections. (docs/source/raft_configuration.md)
- The doc says to avoid changing the channel options listed under Channel configuration, and it suggests not tuning them for most use cases. Extremely low `TickInterval` and `ElectionTick` values can leave no leader that can be elected. (docs/source/raft_configuration.md)
- Stop peers and clients before entering maintenance mode. Leaving them running is safe, but their logs fill with misleading failures. (docs/source/kafka_raft_migration.md)
- Take the backup at the prescribed point. The doc says a failed migration can be recovered only from that backup. (docs/source/kafka_raft_migration.md)
- The doc suggests bootstrapping a new ordering network with Raft, then copying and modifying its consensus metadata section. (docs/source/kafka_raft_migration.md)
- Migrate single-node Solo networks to a single node Raft network. (docs/source/orderer/ordering_service.md)
- Do not use Kafka for new work. The doc labels the Kafka ordering service "deprecated in v2.x" and says support for it is being deprecated in Fabric v2.x. (docs/source/orderer/ordering_service.md)
- Watch `consensus_etcdraft_is_leader`, which identifies the current leader. If no node has it set, the doc says quorum is lost. (docs/source/raft_configuration.md)
- Watch `consensus_etcdraft_data_persist_duration`. The doc says that if this value begins to climb, the node may not be able to participate in consensus. (docs/source/raft_configuration.md)

## Tutorial

- Kafka bring-up, steps 1 to 10 (condensed from the doc). Choose the Kafka and ZooKeeper sizes, then set the genesis keys with `configtx.yaml` and `configtxgen`. Set the Kafka broker keys, point each OSN's `General.BootstrapFile` at the genesis block, and bring up ZooKeeper, Kafka, then the OSNs. (docs/source/kafka.rst)
- Raft add a node, with the `osnadmin` CLI: start the node, add it to the channel with `osnadmin`, wait for status "active", then add it to the consenter set. (docs/source/raft_configuration.md)
- Raft add a node to a channel with a running node: add its certificate to the channel config, wait for it to start the channel, then add its endpoint to the channel config. (docs/source/raft_configuration.md)
- Migration, entry to maintenance: fetch and translate the config of each channel, starting with the system channel. Change only `/Channel/Orderer/ConsensusType`, which in JSON is `.channel_group.groups.Orderer.values.ConsensusType`. (docs/source/kafka_raft_migration.md)
- Migration, `ConsensusType` values: `Type` is `kafka` or `etcdraft`. `Metadata` is empty for `kafka`. `State` is `STATE_NORMAL` or `STATE_MAINTENANCE`. (docs/source/kafka_raft_migration.md)
- Migration, verify maintenance: fetch the last config block. Each channel should show `Type` `kafka`, empty `Metadata`, and `STATE_MAINTENANCE`. (docs/source/kafka_raft_migration.md)
- Migration, verify leader: the node log shows, for each channel, a line in this form: `Raft leader changed: 0 -> node-number channel=channel-name node=node-number`. (docs/source/kafka_raft_migration.md)
- Migration, verify exit: fetch the last config block of the system channel from an ordering node. The `State` should now be `STATE_NORMAL`. Check each ordering node the same way. (docs/source/kafka_raft_migration.md)

## Reference

| Item | Stated meaning or default | Source |
|---|---|---|
| `Orderer.OrdererType` | Set to `kafka` for the Kafka service. | (docs/source/kafka.rst) |
| `Orderer.Kafka.Brokers` | At least two bootstrap brokers, in IP:port form. The list need not be complete. | (docs/source/kafka.rst) |
| `Orderer.AbsoluteMaxBytes` | Maximum bytes per block, excluding headers. Call it A. | (docs/source/kafka.rst) |
| `Orderer.Batchsize.PreferredMaxBytes` | Preferred block size. The doc says Kafka offers higher throughput with small messages, so aim for no bigger than 1 MiB. | (docs/source/kafka.rst) |
| `unclean.leader.election.enable` | Set to `false` on every broker. | (docs/source/kafka.rst) |
| `min.insync.replicas` (M) | `1 < M < N`. Minimum allowed value 2. | (docs/source/kafka.rst) |
| `default.replication.factor` (N) | `N < K`. Minimum allowed value 3. | (docs/source/kafka.rst) |
| `message.max.bytes`, `replica.fetch.max.bytes` | `Orderer.AbsoluteMaxBytes < replica.fetch.max.bytes <= message.max.bytes`. Doc suggests 1 MiB of headroom. | (docs/source/kafka.rst) |
| `socket.request.max.bytes` | Default 100 MiB. `message.max.bytes` must be strictly smaller. | (docs/source/kafka.rst) |
| `log.retention.ms` | Set to `-1`. Time-based retention is off. | (docs/source/kafka.rst) |
| `General.BootstrapFile` | In `orderer.yaml`. Points each OSN to the genesis block. | (docs/source/kafka.rst) |
| `Kafka.Retry.ShortInterval`, `ShortTotal` | Retry interval and total for the short phase of channel start steps. | (docs/source/kafka.rst) |
| `Kafka.Retry.LongInterval`, `LongTotal` | Retry interval and total for the long phase, which runs until the steps succeed. | (docs/source/kafka.rst) |
| `Kafka.TLS` | SSL keys on each OSN. | (docs/source/kafka.rst) |
| Environment overrides (sample Kafka and ZooKeeper images, and OSN `orderer.yaml` keys) | Replace the dots of a configuration key with underscores. Doc examples: `KAFKA_UNCLEAN_LEADER_ELECTION_ENABLE=false` and `ORDERER_KAFKA_RETRY_SHORTINTERVAL=1s`. | (docs/source/kafka.rst) |
| `Kafka.Version` | Kafka protocol version used with the brokers. | (docs/source/kafka.rst) |
| `Kafka.Verbose` | Set to `true` for Kafka debugging, with `FABRIC_LOGGING_SPEC` set to `DEBUG`. | (docs/source/kafka.rst) |
| Kafka client library | Vendored `sarama` supports Kafka 0.10 to 1.0. Known to work with older versions. | (docs/source/kafka.rst) |
| `ClientCertificate`, `ClientPrivateKey` | Cluster client TLS certificate and key file paths. | (docs/source/raft_configuration.md) |
| `ListenPort` | Must equal the consenter `Port` in channel configuration. Blank means `general.listenPort`. | (docs/source/raft_configuration.md) |
| `ListenAddress` | Address the cluster service listens on. | (docs/source/raft_configuration.md) |
| `ServerCertificate`, `ServerPrivateKey` | Server TLS key pair when the cluster runs on a separate gRPC server. | (docs/source/raft_configuration.md) |
| Cluster key group rule | `ListenPort`, `ListenAddress`, `ServerCertificate`, `ServerPrivateKey` are set together or unset together. Unset values inherit `general.tls.{privateKey, certificate}`. | (docs/source/raft_configuration.md) |
| `general.cluster` hidden keys | `SendBufferSize`, `DialTimeout`, `RPCTimeout`, `ReplicationBufferSize`, `PullTimeout`, `ReplicationRetryTimeout`, `ReplicationBackgroundRefreshInterval`, `TLSHandshakeTimeShift`. | (docs/source/raft_configuration.md) |
| `ReplicationBufferSize` default | 20971520 bytes (20 MB), per channel. | (docs/source/raft_configuration.md) |
| `PullTimeout`, `ReplicationRetryTimeout` defaults | Five seconds each. | (docs/source/raft_configuration.md) |
| `ReplicationBackgroundRefreshInterval` default | Five minutes. | (docs/source/raft_configuration.md) |
| `TLSHandshakeTimeShift` | Shifts TLS handshake time backward when a separate cluster listener is used. Otherwise set it in `General.TLS`. | (docs/source/raft_configuration.md) |
| `WALDir`, `SnapDir` | Write-ahead log and snapshot directories. Each channel gets a subdirectory named after the channel ID. | (docs/source/raft_configuration.md) |
| `EvictionSuspicion` (hidden) | Cumulative eviction suspicion period before a node checks whether it was evicted. Default 10 minutes. | (docs/source/raft_configuration.md) |
| `TickIntervalOverride` (hidden) | Overrides the tick interval in all channels where the node is a consenter. Use with great care. | (docs/source/raft_configuration.md) |
| Channel `Options`: `TickInterval` | Time between two `Node.Tick` invocations. | (docs/source/raft_configuration.md) |
| Channel `Options`: `ElectionTick` | Ticks between elections. Must be greater than `HeartbeatTick`. | (docs/source/raft_configuration.md) |
| Channel `Options`: `HeartbeatTick` | Ticks between heartbeats from the leader. | (docs/source/raft_configuration.md) |
| Channel `Options`: `MaxInflightBlocks` | Maximum in-flight append blocks during optimistic replication. | (docs/source/raft_configuration.md) |
| Channel `Options`: `SnapshotIntervalSize` | Bytes between snapshots. The only option that can change at runtime. | (docs/source/raft_configuration.md) |
| `General.Authentication.NoExpirationChecks` | Ignores identity expiration in `orderer.yaml`. The doc says use this only under extreme circumstances, then switch back. | (docs/source/raft_configuration.md) |
| `consensus_etcdraft_is_leader` | Identifies the leader. No node set means quorum is lost. | (docs/source/raft_configuration.md) |
| `consensus_etcdraft_cluster_size`, `consensus_etcdraft_active_nodes` | Track total and active nodes. Active nodes below a majority stops the channel. | (docs/source/raft_configuration.md) |
| `Type` | Value of `ConsensusType`: `kafka` or `etcdraft` (Raft). Changeable only in maintenance mode. | (docs/source/kafka_raft_migration.md) |
| `Metadata` | Value of `ConsensusType`: empty for `kafka`. Must carry valid Raft metadata for `etcdraft`. | (docs/source/kafka_raft_migration.md) |
| `State` | Value of `ConsensusType`: `STATE_NORMAL` or `STATE_MAINTENANCE`. | (docs/source/kafka_raft_migration.md) |
| Capabilities | Orderer and channel capability `V1_4_2` or above, needed for migration. | (docs/source/kafka_raft_migration.md) |
| Raft consenter entry | `Host`, `Port`, `ClientTLSCert`, `ServerTLSCert`. | (docs/source/raft_configuration.md) |

## Others

- Version note: Raft is new as of v1.4.1. (docs/source/orderer/ordering_service.md)
- Version note: the Kafka service has been available since Fabric v1.0. (docs/source/orderer/ordering_service.md)
- Version note: migration needs ordering and peer nodes at v1.4.2 or higher. (docs/source/kafka_raft_migration.md)
- Version note: Kafka and Solo are both marked "deprecated in v2.x". (docs/source/orderer/ordering_service.md)
- Version note: the raft configuration doc is written for a Raft ordering service with no system channel genesis block. It points to a release-2.2 version of the topic for a system-channel version. (docs/source/raft_configuration.md)
- Version note: the network topic also describes a network without a system channel. (docs/source/network/network.md)
- Version note: the migration doc refers to the system channel and says to start with it. (docs/source/kafka_raft_migration.md)
- Pitfall: a Raft ordering service can lose transactions after it acknowledges receipt to a client. Clients should listen for commit events on peers. (docs/source/orderer/ordering_service.md)
- Pitfall: the Kafka guide assumes the reader can set up Kafka and ZooKeeper and keep them secure. The doc's purpose is to identify the steps for the OSNs to use an existing cluster. (docs/source/kafka.rst)
- Pitfall: when an ordering node's TLS certificates expire and are not replaced in time, nodes cannot communicate, and new transactions cannot be sent. `TLSHandshakeTimeShift` is the documented recovery setting. (docs/source/raft_configuration.md)
- Pitfall: during migration, the `ConsensusType` change must be the last configuration transaction before the restart. Any later configuration transaction can crash the nodes on restart. (docs/source/kafka_raft_migration.md)
- Pitfall: during migration, shutting down the Kafka brokers and the orderers at the same time can leave the orderers' files newer than the brokers'. The network may then fail to start. (docs/source/kafka_raft_migration.md)
- Pitfall: migration is one way. After the ordering service migrates to Raft and commits transactions, it cannot go back to Kafka. (docs/source/kafka_raft_migration.md)
- Pitfall: migration supports only Kafka to Raft. Migrating between other consensus types is not supported. (docs/source/kafka_raft_migration.md)
- Pitfall: all channels must migrate in the same maintenance window. The doc says it is not possible to migrate only some channels. (docs/source/kafka_raft_migration.md)
- Pitfall: adding or removing orderers should happen after migration, not during it. (docs/source/kafka_raft_migration.md)
- Pitfall: when a node is removed from a channel, the other ordering nodes stop communicating with it on that channel, but they might still communicate with it on other channels. The removed node shuts down its Raft instance on the channel it was removed from. (docs/source/raft_configuration.md)
- Pitfall: the doc lists three states that may indicate a failed migration: some nodes crash or shut down, no record of a successful leader election per channel in the logs, and a failed attempt to flip the system channel to `STATE_NORMAL`. (docs/source/kafka_raft_migration.md)
