# Peers, Gossip, Service Discovery, Ledger, Snapshots, and Peer Commands

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- Peers are the nodes that manage ledgers and smart contracts. Starting in Fabric v2.4, peers also manage transaction proposals and endorsements by running the Fabric Gateway service. (docs/source/peers/peers.md)
- A peer hosts instances of ledgers and instances of chaincode. One peer can host many ledgers and many chaincodes. The docs call peers flexible and redundant: they can be created, started, stopped, reconfigured, and deleted. (docs/source/peers/peers.md)
- A peer is owned by a single organization and is associated with a single MSP. Its identity comes from a digital certificate issued by a certificate authority. (docs/source/peers/peers.md)
- A channel is a logical structure formed by a collection of physical peers. Peers provide the control point for access to, and management of, channels. (docs/source/peers/peers.md)
- The network topic uses "network" and "channel" as effectively synonymous terms. A channel logically exists once its configuration block exists, even with no component joined. (docs/source/network/network.md)
- A ledger has two parts: a world state and a blockchain. The world state holds current values as key-value pairs by default. The blockchain is an immutable log of the transactions that produced the world state. (docs/source/ledger/ledger.md)
- The blockchain is always implemented as a file. The world state is implemented as a database, and the world state database is pluggable. Options are LevelDB (the default) and CouchDB. (docs/source/ledger/ledger.md)
- Each chaincode has its own world state namespace. The blockchain is not namespaced. Each channel has a completely separate ledger. (docs/source/ledger/ledger.md)
- The world state can be regenerated from the blockchain at any time. It is generated automatically when a peer is created, and regenerated on restart if a peer fails abnormally, before transactions are accepted. (docs/source/ledger/ledger.md)
- The first block is the genesis block. It holds no user transactions and instead holds a configuration transaction with the initial state of the channel. (docs/source/ledger/ledger.md)
- The gossip data dissemination protocol lets peers broadcast ledger and channel data in a scalable way. It does three things: peer discovery and channel membership, ledger data dissemination, and state transfer for newly connected peers. (docs/source/gossip.rst)
- Anchor peers are used by gossip so that peers in different organizations know about each other. (docs/source/gossip.rst)
- The discovery service has peers compute connection and endorsement information dynamically and present it to the SDK. Before v1.2 this information was statically encoded. (docs/source/discovery-overview.rst)
- Service discovery answers four query types: configuration, peer membership, endorsement, and local peer membership. (docs/source/discovery-overview.rst)
- A ledger snapshot holds the minimum ledger data as of a block number. A peer can join a channel from a snapshot instead of pulling every block from the genesis block. (docs/source/peer_ledger_snapshot.md)
- `ledgerutil` is a suite of tools for troubleshooting a network where the ledgers of peers on a channel have diverged. Its subcommands are `compare`, `identifytxs`, and `verify`. (docs/source/commands/ledgerutil.md)
- The `peer` command has subcommands for administrators. `peer node` starts a peer, pauses and resumes a channel, rebuilds databases, resets, rolls back, unjoins, and upgrades the database format. (docs/source/commands/peernode.md)

## Flow

- Phase 1, proposal and endorsement: the client application submits a signed proposal to the gateway on a peer. The gateway has a peer in its organization execute the chaincode, repeats this for each organization the endorsement policies require, and returns a transaction envelope for the client to sign. (docs/source/peers/peers.md)
- Phase 2, submission and ordering: the client sends the signed envelope to the gateway, which forwards it to an ordering node. The ordering service orders transactions into blocks and distributes them to channel peers. (docs/source/peers/peers.md)
- Phase 3, validation and commitment: each peer checks the client signature, checks that read-write sets and status responses match, checks the endorsement policies, and marks each transaction valid or invalid. It then commits the block, and the world state changes only for valid transactions. (docs/source/peers/peers.md)
- Failed transactions are not applied to the ledger but are retained for audit. Peer blocks are almost the same as orderer blocks, except for a valid or invalid indicator on each transaction. (docs/source/peers/peers.md)
- Chaincode runs only in phase 1. It needs to be available only on endorsing nodes, which keeps chaincode logic confidential to endorsing organizations. Proposal responses are shared with every peer on the channel. (docs/source/peers/peers.md)
- Each block commit produces an event. Block events carry full block content. Block transaction events carry summary information such as validated or invalidated. Chaincode events can be published too. (docs/source/peers/peers.md)
- Not every peer must connect to an orderer. Peers can cascade blocks to other peers over gossip. (docs/source/peers/peers.md)
- Gossip forwarding: a peer receives a message, then forwards it to a configurable number of randomly selected peers on the channel. Peers can also pull instead of waiting for a message. (docs/source/gossip.rst)
- Gossip block distribution: the leader peer of an organization pulls blocks from the ordering service and starts gossip dissemination to peers in its own organization. (docs/source/gossip.rst)
- Gossip liveness: online peers continually broadcast signed "alive" messages. A peer that no one hears from is eventually purged from channel membership. (docs/source/gossip.rst)
- Gossip state reconciliation: each peer continually pulls blocks from other peers on the channel to repair its own state when it finds discrepancies. (docs/source/gossip.rst)
- Gossip channel isolation: peers on one channel cannot message or share information on another channel. Message routing policies use channel subscriptions to keep blocks from peers outside the channel. (docs/source/gossip.rst)
- Anchor peer exchange: when a configuration block with an anchor peer update is committed, peers contact the anchor peers and learn all peers the anchor peers know. Once one peer from each organization has contacted an anchor peer, the anchor peer knows every peer in the channel. (docs/source/gossip.rst)
- Anchor peer example: organizations A, B, C with one anchor peer `peer0.orgC`. `peer1.orgA` contacts it and is told about `peer0.orgA`. When `peer1.orgB` later contacts it, A and B start exchanging membership directly. (docs/source/gossip.rst)
- Dynamic leader election: the elected leader sends heartbeat messages. Peers that miss heartbeats for a set period elect a new leader. In a network partition more than one leader can be active, and after the partition heals one relinquishes leadership. (docs/source/gossip.rst)
- Discovery step 1: the application is bootstrapped with a group of peers it trusts to answer discovery queries. The docs call a peer in the same organization a good candidate. (docs/source/discovery-overview.rst)
- Discovery step 2: the application issues a configuration query to get the static information it would otherwise need. It can refresh this at any point with another query to a peer's discovery service. (docs/source/discovery-overview.rst)
- Discovery step 3: the service runs on peers. It uses gossip network metadata to learn which peers are online and reads endorsement policies from the peer's state database. (docs/source/discovery-overview.rst)
- Discovery step 4: an endorsement query for a channel and chaincode returns a descriptor with two objects. Layouts list groups of peers and how many peers to pick from each group. A group-to-peer mapping lists the peers in each group. (docs/source/discovery-overview.rst)
- Discovery step 5: the SDK picks a random layout, then picks peers per its own criteria, such as higher ledger height or excluding offline peers. If no peer is preferable, it picks at random among the best. (docs/source/discovery-overview.rst)
- Discovery and the gateway: from v2.4 the Fabric Gateway uses service discovery to find the peers that must endorse and the orderer nodes to send to. Applications that use the gateway SDKs do not interact with service discovery directly. (docs/source/discovery-overview.rst)
- Snapshot flow, step 1: schedule a snapshot at the same ledger height on each peer. The height must be equal to or higher than the current height. A higher height is taken when it is reached. (docs/source/peer_ledger_snapshot.md)
- Snapshot flow, step 2: when the height is reached, the peer writes a directory of snapshot files. (docs/source/peer_ledger_snapshot.md)
- Snapshot flow, step 3: for a new organization, send the snapshot out of band. The files are not compressed. The administrator should compute file hashes and match them with the metadata file, ideally with metadata from more than one organization. (docs/source/peer_ledger_snapshot.md)
- Snapshot flow, step 4: the peer joins the channel from the snapshot. It then pulls private data for its collections and commits blocks above the snapshot height as normal. (docs/source/peer_ledger_snapshot.md)
- Snapshot integrity check: compare `snapshot_hash` across peers' snapshots. If hashes differ, use `ledgerutil compare` to find which keys differ and when a divergence may have started. (docs/source/peer_ledger_snapshot.md)
- Divergence troubleshooting flow: `ledgerutil compare` takes two snapshots and writes difference files. `ledgerutil identifytxs` takes those differences and lists the transactions in a peer's block store that wrote the keys. `ledgerutil verify` checks the hash chain of a block store. (docs/source/commands/ledgerutil.md)
- Reset and rollback flow: stop the peer, run the command, and start the peer. The command records the pre-reset or pre-rollback height. On start the peer fetches the removed blocks from other peers or orderers and commits up to that height. (docs/source/commands/peernode.md)

## Lifecycle

- Network step 1, define the configuration: organizations agree to a channel configuration, held in a configuration block that `configtxgen` typically creates from `configtx.yaml`. (docs/source/network/network.md)
- Network step 2, certificate authorities: each organization's CA creates its organization definition, admin identities, and node certificates. (docs/source/network/network.md)
- Network step 3, join nodes: organizations listed in the channel configuration join peers or ordering nodes. The best practice is to make peers anchor peers to bootstrap communication between organizations. (docs/source/network/network.md)
- Network step 4, chaincode: install it on peers, approve it by the relevant organizations, and commit it on the channel. The docs call this the lifecycle of the chaincode. (docs/source/network/network.md)
- Network step 5, applications: client applications invoke transactions through the Fabric Gateway service. A client application has an identity tied to an organization. (docs/source/network/network.md)
- Add an organization, step 1: decide the new organization's permissions and role before it is added. (docs/source/network/network.md)
- Add an organization, step 2: update the channel configuration, and the relevant chaincodes, to reflect those decisions. (docs/source/network/network.md)
- Add an organization, step 3: the organization joins its peers, and possibly ordering nodes, to the channel and begins participating. (docs/source/network/network.md)
- Add an organization, result: the update creates a new configuration block, and there is no need to re-add existing organizations or peers. (docs/source/network/network.md)
- Join an existing peer to another channel: the peer pulls that channel's ledger. If the chaincode definition was redefined to include the new organization, that organization can install the chaincode and begin transacting. (docs/source/network/network.md)
- Leave a channel: use `peer node unjoin -c <channel>` with the peer shut down. It removes all content from the ledger and transient storage. (docs/source/commands/peernode.md)
- Pause and resume a channel: with the peer offline, run `peer node pause` or `peer node resume`. After a restart, a paused channel is not started and receives no blocks. A resumed channel is started and receives blocks. (docs/source/commands/peernode.md)
- Database maintenance: with the peer offline, `peer node rebuild-dbs` drops all channel databases. They are rebuilt on restart from the blocks stored on the peer. `peer node upgrade-dbs` upgrades the database format or drops databases to be rebuilt in the new format. (docs/source/commands/peernode.md)
- Gossip setup, static leader: set `useLeaderElection: false` and `orgLeader: true` on the chosen peers under `peer.gossip` in `core.yaml`. (docs/source/gossip.rst)
- Gossip setup, dynamic leader: set `useLeaderElection: true` and `orgLeader: false`. Heartbeat frequency is controlled by `leaderAliveThreshold`. (docs/source/gossip.rst)
- Gossip setup, endpoints: set `peer.gossip.bootstrap` for membership inside an organization. Set `peer.gossip.externalendpoint` to make a peer known to other organizations. Cross-organization bootstrap otherwise comes from anchor peers. (docs/source/gossip.rst)
- Discovery setup: a peer is exposed to service discovery only if `peer.gossip.externalEndpoint` is set in `core.yaml`. Otherwise Fabric assumes the peer should not be disclosed. (docs/source/discovery-cli.md)
- Discovery CLI setup: run `discover ... saveConfig` once to write a YAML config file, then run queries with `--configFile`. (docs/source/discovery-cli.md)
- Snapshot setup: optionally set `ledger.snapshots.rootDir` in `core.yaml`. (docs/source/peer_ledger_snapshot.md)
- Snapshot request, in order: check the height with `peer channel getinfo -c <channel>`, submit a request, list pending requests, wait until the height is committed and the request leaves the pending list, then check the peer logs. (docs/source/peer_ledger_snapshot.md)
- Snapshot removal: cancel a pending request with `cancelrequest`. A completed snapshot directory is not used by the peer, so it is safe to compress, transfer, and delete. (docs/source/peer_ledger_snapshot.md)
- Join from a snapshot: run `peer channel joinbysnapshot --snapshotpath <path to snapshot>`. Verify with `peer channel getinfo`, then query an installed chaincode. A new organization must approve the chaincode definitions before chaincodes can be invoked on the peer. (docs/source/peer_ledger_snapshot.md)

## Best practices

- Make peers anchor peers: the docs say the best practice is for each peer organization to make its peers anchor peers, to bootstrap communication between organizations. (docs/source/network/network.md)
- Define at least one anchor peer in the channel configuration, because cross-organization communication depends on gossip. The docs strongly recommend that every organization provides its own anchor peers for high availability. The anchor peer need not be the leader peer. (docs/source/gossip.rst)
- Static vs dynamic leader election: static lets an administrator pick leaders but makes the administrator responsible for leader availability, and too many peers connected to the ordering service waste bandwidth. Dynamic elects one leader per organization automatically. (docs/source/gossip.rst)
- Set both leader keys to `false` to keep a peer in stand-by mode so it never tries to become leader. (docs/source/gossip.rst)
- Application over peer CLI: the docs say driving transactions with the peer CLI is technically possible, but the best practice is an application that invokes transactions on the chaincode. (docs/source/network/network.md)
- Ordering service size: in production an ordering service should contain at least three nodes. The network topic joins one node only for illustration. (docs/source/network/network.md)
- Different organizations often use different CAs. In the docs' example each organization has its own CA, and an MSP maps certificates to member organizations. (docs/source/network/network.md)
- Use the discovery service instead of static configuration. The docs say applications then no longer need to specify which peers they need endorsements from, and a static setup cannot react to peers going offline or to endorsement policy changes. (docs/source/discovery-overview.rst)
- Discovery CLI TLS: always provide `peerTLSCA`. With no `peercacertpath` the CLI connects without TLS, which the docs call highly not recommended because data goes in plaintext. (docs/source/discovery-cli.md)
- Join by genesis block vs snapshot: weigh the time to pull every block, whether the genesis block's orderer endpoints and CA certificates still work, and whether you need the full history. A snapshot also gives the latest channel configuration. (docs/source/peer_ledger_snapshot.md)
- Keep at least one peer with all historical data and target it for historical queries, because a snapshot-joined peer cannot query blocks before the snapshot height. (docs/source/peer_ledger_snapshot.md)
- Schedule snapshots at exactly the same height on each peer, so they can be compared. Do not use height `0` (immediate) when snapshots from several peers will be compared, since heights can differ. (docs/source/peer_ledger_snapshot.md)
- Use a snapshot more recent than the latest channel configuration block, so the peer has the newest orderer endpoints and CA certificates. (docs/source/peer_ledger_snapshot.md)
- Take snapshots only when necessary, because a snapshot-taking peer does not commit blocks on the channel while it generates the snapshot, and may be slow on other channels. (docs/source/peer_ledger_snapshot.md)
- To avoid a snapshotting peer, target peers with the highest block height through service discovery, or use dedicated snapshot peers. A dedicated peer can stay out of discovery by not setting `peer.gossip.externalEndpoint`. (docs/source/peer_ledger_snapshot.md)
- Periodically take snapshots of all your peers and compare them, to confirm that no ledger forks occurred. (docs/source/peer_ledger_snapshot.md)
- If the snapshot is large or will be shared where it is generated, put the snapshot directory on a different volume than the peer's `fileSystemPath`. (docs/source/peer_ledger_snapshot.md)
- Consider holding a peer back from endorsements and queries until it has joined all expected channels and reconciled the private data it is authorized to receive. (docs/source/peer_ledger_snapshot.md)
- Run `ledgerutil verify` against a copy of the block store, not the block store of a running peer, because it uses the block store indices. (docs/source/commands/ledgerutil.md)
- `ledgerutil identifytxs` is most effective when paired with `ledgerutil compare`, taking the compare output JSON of key differences as input. It also accepts any JSON file formatted the same way. (docs/source/commands/ledgerutil.md)
- Stop the peer before `peer node reset` or `rollback`. If the peer is running, the command detects it and returns an error. (docs/source/commands/peernode.md)
- Use `peer node start --peer-chaincodedev` only for chaincode development, where the user builds and starts the chaincode. Normally the peer starts and maintains chaincode containers. (docs/source/commands/peernode.md)

## Tutorial

- Discovery CLI, save a config file. (docs/source/discovery-cli.md)

```
discover --configFile conf.yaml --peerTLSCA tls/ca.crt --userKey msp/keystore/ea4f6a38ac7057b6fa9502c2f5f39f182e320f71f667749100fe7dd94c23ce43_sk --userCert msp/signcerts/User1\@org1.example.com-cert.pem  --MSP Org1MSP saveConfig
```

- Discovery CLI, peer membership query. The output is JSON with `MSPID`, `LedgerHeight`, `Endpoint`, `Identity`, and `Chaincodes` per peer. (docs/source/discovery-cli.md)

```
discover --configFile conf.yaml peers --channel mychannel  --server peer0.org1.example.com:7051
```

- Discovery CLI, configuration query. It returns a mapping from MSP IDs to orderer endpoints and the `FabricMSPConfig`. Certificates are base64 encoded and must be decoded. (docs/source/discovery-cli.md)

```
discover --configFile conf.yaml config --channel mychannel  --server peer0.org1.example.com:7051
```

- Discovery CLI, endorsers query. `--chaincode` is mandatory and is repeated for chaincode-to-chaincode calls. (docs/source/discovery-cli.md)

```
discover --configFile conf.yaml endorsers --channel mychannel  --server peer0.org1.example.com:7051 --chaincode mycc
```

- Discovery CLI, private data in an endorsers query: `--chaincode=cc1 --chaincode=cc2 --collection=cc2:col1`. Add `--noPrivateReads=cc2` if cc2 does not read from `col1`. (docs/source/discovery-cli.md)
- Discovery CLI, no config file: pass all settings as flags, for example a local peer membership query with administrator credentials. This query needs no `--channel`. (docs/source/discovery-cli.md)

```
discover --peerTLSCA tls/ca.crt --userKey msp/keystore/cf31339d09e8311ac9ca5ed4e27a104a7f82f1e5904b3296a170ba4725ffde0d_sk --userCert msp/signcerts/Admin\@org1.example.com-cert.pem --MSP Org1MSP --tlsCert tls/client.crt --tlsKey tls/client.key peers --server peer0.org1.example.com:7051
```

- Snapshot, confirm the height. The doc's sample response shows a height of `970`. (docs/source/peer_ledger_snapshot.md)

```
peer channel getinfo -c <name of channel>
```

- Snapshot, submit a request. A height of `0` takes the snapshot immediately. A success message reads `Snapshot request submitted successfully`. (docs/source/peer_ledger_snapshot.md)

```
peer snapshot submitrequest -c <name of channel> -b <ledger height where snapshot will be taken> --peerAddress <address of peer> --tlsRootCertFile <path to root certificate of the TLS CA>
```

- Snapshot, list and cancel pending requests. (docs/source/peer_ledger_snapshot.md)

```
peer snapshot listpending -c testchannel --peerAddress 127.0.0.1:22509 --tlsRootCertFile tls/cert.pem
peer snapshot cancelrequest -c testchannel -b 1000 --peerAddress 127.0.0.1:22509 --tlsRootCertFile tls/cert.pem
```

- Snapshot, join and verify. (docs/source/peer_ledger_snapshot.md)

```
peer channel joinbysnapshot --snapshotpath <path to snapshot>
peer channel getinfo -c <name of channel joined by snapshot>
```

- Snapshot, try it out: deploy the test network, follow the Add an Org to a Channel tutorial, take the snapshot when you reach the step to join Org3, copy it elsewhere, then run `peer channel joinbysnapshot --snapshotpath <path to snapshot>` in place of `peer channel join -b mychannel.block`. (docs/source/peer_ledger_snapshot.md)
- ledgerutil, compare two snapshots. (docs/source/commands/ledgerutil.md)

```
ledgerutil compare -o ./compare_output -f 10 ./peer0.org1.example.com/snapshots/completed/mychannel/5 ./peer1.org1.example.com/snapshots/completed/mychannel/5
```

- ledgerutil, identify transactions from the compare output, then verify a block store. (docs/source/commands/ledgerutil.md)

```
ledgerutil identifytxs compare_output/mychannel_5_comparison/first_diffs_by_height.json -o identifytxs_output
ledgerutil verify ./peer0.org1.example.com/ledgersData/chains -o ./verify_output
```

- peer node examples, run with the peer offline. (docs/source/commands/peernode.md)

```
peer node pause -c ch1
peer node resume -c ch1
peer node rebuild-dbs
peer node reset
peer node rollback -c ch1 -b 150
peer node unjoin -c mychannel
peer node upgrade-dbs
peer node start --peer-chaincodedev
```

- Static leader election in `core.yaml`, with the matching environment variables. (docs/source/gossip.rst)

```
peer:
    gossip:
        useLeaderElection: false
        orgLeader: true
```

```
export CORE_PEER_GOSSIP_USELEADERELECTION=false
export CORE_PEER_GOSSIP_ORGLEADER=true
```

- Dynamic leader election in `core.yaml`, with the matching environment variables. (docs/source/gossip.rst)

```
peer:
    gossip:
        useLeaderElection: true
        orgLeader: false
```

```
export CORE_PEER_GOSSIP_USELEADERELECTION=true
export CORE_PEER_GOSSIP_ORGLEADER=false
```

- Gossip endpoints through environment variables. (docs/source/gossip.rst)

```
export CORE_PEER_GOSSIP_BOOTSTRAP=<a list of peer endpoints within the peer's org>
export CORE_PEER_GOSSIP_EXTERNALENDPOINT=<the peer endpoint, as known outside the org>
```

## Reference

Peer command tree and flags.

| Command | Flags and stated behavior | Source |
|---|---|---|
| `peer` | Top-level flag `--help`. Docs list subcommands `chaincode`, `channel`, `node`, `version`. | (docs/source/commands/peercommand.md) |
| `peer version` | Takes no arguments. Prints version, Commit SHA, Go version, OS/Arch, and chaincode information (Base Docker Label, Docker Namespace). | (docs/source/commands/peerversion.md) |
| `peer node pause` | `-c, --channelID string`. Peer must be offline. | (docs/source/commands/peernode.md) |
| `peer node resume` | `-c, --channelID string`. Peer must be offline. | (docs/source/commands/peernode.md) |
| `peer node rebuild-dbs` | No flags besides `-h`. Peer must be offline. Not supported if any channel was bootstrapped from a snapshot. | (docs/source/commands/peernode.md) |
| `peer node reset` | No flags besides `-h`. Resets all channels to the genesis block. Peer must be offline. Not supported with snapshot-bootstrapped channels. | (docs/source/commands/peernode.md) |
| `peer node rollback` | `-b, --blockNumber uint`, `-c, --channelID string`. Peer must be offline. Not supported with snapshot-bootstrapped channels. | (docs/source/commands/peernode.md) |
| `peer node start` | `--peer-chaincodedev` starts the peer in chaincode development mode. | (docs/source/commands/peernode.md) |
| `peer node unjoin` | `-c, --channelID string`. Peer must be offline. | (docs/source/commands/peernode.md) |
| `peer node upgrade-dbs` | No flags besides `-h`. Peer must be offline. Returns an error if the data format is already up to date. | (docs/source/commands/peernode.md) |
| `peer snapshot submitrequest` | `-b, --blockNumber uint` (0 or omitted means the last committed block), `-c, --channelID string`, `--peerAddress string`, `--tlsRootCertFile string`. | (docs/source/commands/peersnapshot.md) |
| `peer snapshot cancelrequest` | `-b, --blockNumber uint`, `-c, --channelID string`, `--peerAddress string`, `--tlsRootCertFile string`. Errors if no pending request exists for that block. | (docs/source/commands/peersnapshot.md) |
| `peer snapshot listpending` | `-c, --channelID string`, `--peerAddress string`, `--tlsRootCertFile string`. | (docs/source/commands/peersnapshot.md) |
| `--tlsRootCertFile` | Path to the TLS root cert file of the peer, required if TLS is enabled and ignored if TLS is disabled. | (docs/source/commands/peersnapshot.md) |
| `peer channel join` global flags | `--cafile`, `--certfile`, `--clientauth`, `--connTimeout duration` (default 3s), `--keyfile`, `-o, --orderer`, `--ordererTLSHostnameOverride`, `--tls`. Local flag `-b, --blockpath string`. | (docs/source/commands/peercommand.md) |

Ledger utility.

| Command | Flags, arguments, and exit status | Source |
|---|---|---|
| `ledgerutil compare [<flags>] <snapshotPath1> <snapshotPath2>` | `-o, --outputDir` (default current directory). `-f, --firstDiffs` (default 10, 0 skips `first_diffs_by_height.json`). Exit 0 identical, 2 not identical, 1 error. | (docs/source/commands/ledgerutil.md) |
| `ledgerutil identifytxs [<flags>] <snapshotDiffsPath> [<blockStorePath>]` | `-o, --outputDir`. `blockStorePath` defaults to `/var/hyperledger/production`. Exit 0 searched, 1 error or invalid block range. | (docs/source/commands/ledgerutil.md) |
| `ledgerutil verify [<flags>] [<blockStorePath>]` | `-o, --outputDir`. `blockStorePath` defaults to `/var/hyperledger/production`. Exit 0 all checks pass, 1 error. | (docs/source/commands/ledgerutil.md) |
| `compare` outputs | Public and private key/value difference files sorted by key, and `first_diffs_by_height.json`. An example input uses `ledgerid` and `diffRecords`. | (docs/source/commands/ledgerutil.md) |
| `identifytxs` outputs | One file per input key (`txlist1.json`, `txlist2.json`), with `txs` and `blockStoreHeightSufficient`. | (docs/source/commands/ledgerutil.md) |
| `verify` outputs | One result file per channel. An empty array means success. Errors show `blockNum`, `valid`, and `errors` such as `DataHash mismatch` or `PreviousHash mismatch`. | (docs/source/commands/ledgerutil.md) |

Discovery CLI.

| Item | Stated meaning | Source |
|---|---|---|
| `discover` subcommands | `saveConfig`, `peers`, `config`, `endorsers`, and `help`. | (docs/source/discovery-cli.md) |
| `discover` global flags | `--help`, `--configFile`, `--peerTLSCA`, `--tlsCert` (optional), `--tlsKey` (optional), `--userKey`, `--userCert`, `--MSP`. | (docs/source/discovery-cli.md) |
| Query flags | `--server` selects the peer. `--channel` is required except for the local membership query. `--chaincode`, `--collection`, `--noPrivateReads` apply to endorsers. | (docs/source/discovery-cli.md) |
| `--collection` syntax | `collection=CC:Collection1,Collection2,...`. | (docs/source/discovery-cli.md) |
| Config file keys | `version`, `tlsconfig` (`certpath`, `keypath`, `peercacertpath`, `timeout`), `signerconfig` (`mspid`, `identitypath`, `keypath`). | (docs/source/discovery-cli.md) |
| Local membership query | Needs no channel. By default only administrators of the peer can use it. | (docs/source/discovery-cli.md) |
| TLS behavior | With TLS enabled the discovery service requires mutual TLS even if `tls.clientAuthRequired` is `false`. The CLI makes a self-signed TLS certificate when `peercacertpath` is set but `certpath` and `keypath` are not. | (docs/source/discovery-cli.md) |
| Environment override | `CORE_PEER_GOSSIP_EXTERNALENDPOINT=peer1.org1.example.com:8051`. | (docs/source/discovery-cli.md) |
| Special requirement | With TLS on the peer, the client must give a TLS certificate. It can be self-signed if the peer does not verify client certificates (`clientAuthRequired` false). | (docs/source/discovery-overview.rst) |
| Local peer membership query default | The client must be an administrator of the peer. | (docs/source/discovery-overview.rst) |

Gossip keys.

| Key or variable | Stated meaning | Source |
|---|---|---|
| `peer.gossip.useLeaderElection`, `CORE_PEER_GOSSIP_USELEADERELECTION` | `false` for static, `true` for dynamic leader election. | (docs/source/gossip.rst) |
| `peer.gossip.orgLeader`, `CORE_PEER_GOSSIP_ORGLEADER` | `true` makes the peer a static leader. Both set to `true` is ambiguous and leads to an error. | (docs/source/gossip.rst) |
| `peer.gossip.election.leaderAliveThreshold` | Controls heartbeat frequency. The doc example is `10s`. | (docs/source/gossip.rst) |
| `peer.gossip.bootstrap`, `CORE_PEER_GOSSIP_BOOTSTRAP` | Bootstraps gossip within an organization. Takes a space-separated list of peers. | (docs/source/gossip.rst) |
| `peer.gossip.externalendpoint`, `CORE_PEER_GOSSIP_EXTERNALENDPOINT` | Makes a peer known to other organizations. If unset, its endpoint is not broadcast to other organizations. | (docs/source/gossip.rst) |
| `CORE_PEER_GOSSIP_ENDPOINT`, `core.peer.address` | Internal endpoint, usually auto-computed. Use the variable to overwrite it. | (docs/source/gossip.rst) |

Snapshots and ledger structure.

| Item | Stated meaning | Source |
|---|---|---|
| `ledger.snapshots.rootDir` | Snapshot root directory in `core.yaml`. Default is `{peer.fileSystemPath}/snapshots`. | (docs/source/peer_ledger_snapshot.md) |
| Completed snapshot path | `{ledger.snapshots.rootDir}/completed/{channelName}/{lastBlockNumberInSnapshot}`. | (docs/source/peer_ledger_snapshot.md) |
| Snapshot data files | Public state, private data hashes, transaction IDs, and collection config history. The last may be absent if the channel has no collections. | (docs/source/peer_ledger_snapshot.md) |
| `_snapshot_signable_metadata.json` | Fields `channel_name`, `last_block_number`, `last_block_hash`, `previous_block_hash`, `state_db_type` (CouchDB or SimpleKeyValueDB, also known as LevelDB), `snapshot_files_raw_hashes`. | (docs/source/peer_ledger_snapshot.md) |
| Second metadata file | Fields `snapshot_hash` (hash of the signable metadata file) and `last_block_commit_hash` (present if the peer can compute block commit hashes). | (docs/source/peer_ledger_snapshot.md) |
| Block header | Block number (starts at 0, the genesis block), current block hash (hash of the block's transactions), previous block header hash. | (docs/source/ledger/ledger.md) |
| Block data | Ordered list of transactions, written when the ordering service creates the block. | (docs/source/ledger/ledger.md) |
| Block metadata | Block creator certificate and signature, the committer's valid/invalid bitmap, and a hash of cumulative state updates to detect a state fork. Not an input to the block hash. | (docs/source/ledger/ledger.md) |
| Transaction fields | Header, signature, proposal, response (read-write set), endorsements. | (docs/source/ledger/ledger.md) |
| Discovery descriptor | `Layouts` with `QuantitiesByGroup`, and `EndorsersByGroups`. | (docs/source/discovery-overview.rst) |

## Others

- Version note: the Fabric Gateway service is installed and enabled on each peer by default from v2.4. Gateway SDKs are v1.0.0 for Go, Node, and Java. Applications built with v2.3 or earlier SDKs still run on v2.4. (docs/source/peers/peers.md)
- Version note: the doc says that prior to v1.2 the information an SDK needs about peers, orderers, and endorsement policies was statically encoded. The discovery service computes it dynamically. (docs/source/discovery-overview.rst)
- Version note: the network topic describes a network with no system channel. A system-channel version is in the release-2.2 docs. (docs/source/network/network.md)
- Pitfall: the discovery service exposes only peers that have `peer.gossip.externalEndpoint` set. Otherwise Fabric assumes the peer should not be disclosed. (docs/source/discovery-cli.md)
- Pitfall: with TLS enabled, a discovery client that passes no TLS certificate can connect but is rejected in the discovery layer. The CLI supplies a certificate on its own when it can. (docs/source/discovery-cli.md)
- Pitfall: both leader keys `true` is an error, and static leader election leaves leader availability to the organization administrator. (docs/source/gossip.rst)
- Pitfall: a peer that joined from a snapshot cannot query blocks or key history before the snapshot height. (docs/source/peer_ledger_snapshot.md)
- Pitfall: a peer generating a snapshot does not commit blocks on that channel meanwhile. (docs/source/peer_ledger_snapshot.md)
- Pitfall: a snapshot excludes private data (only hashes are included) and peer configuration such as MSPs. It is not a full backup and does not prune the ledgers of existing peers. (docs/source/peer_ledger_snapshot.md)
- Pitfall: snapshot requests cannot recur. Each must be scheduled on its own, and there is no limit on the number of future snapshots. A request below the current height returns an error. (docs/source/peer_ledger_snapshot.md)
- Pitfall: for `peer snapshot submitrequest`, the block number must be at or above the last block number on the channel, otherwise the command returns an error. (docs/source/commands/peersnapshot.md)
- Pitfall: `reset`, `rollback`, and `rebuild-dbs` cannot be used on a peer that joined from a snapshot. Rebuild such a peer from the same or a newer snapshot instead. (docs/source/peer_ledger_snapshot.md)
- Pitfall: after `peer node reset`, the peer will not endorse any transactions until all channels reach their pre-reset height. After `peer node rollback`, it will not endorse transactions for any channel until the rolled-back channel reaches its pre-rollback height. (docs/source/commands/peernode.md)
- Pitfall: `ledgerutil identifytxs` on a snapshot-bootstrapped peer may give a non-exhaustive list when the earliest available block is greater than block 1. (docs/source/commands/ledgerutil.md)
- Pitfall: `ledgerutil identifytxs` throws an error when the block range is invalid, meaning the earliest block is not lower than the highest input key height. (docs/source/commands/ledgerutil.md)
- Pitfall: snapshots from the same height should be identical across peers. Different state hashes mean at least one peer's state database may be corrupted. (docs/source/commands/ledgerutil.md)
- File names: the snapshot topic says compare `snapshot_hash` in `_snapshot_additional_metadata.json` across peers. `snapshot_hash` is the hash of `_snapshot_signable_metadata.json`, and the `ledgerutil` topic says to look at that signable file for state hashes. (docs/source/peer_ledger_snapshot.md)
- Doc inconsistency: the `peer` command topic says there are five subcommands but lists four (`chaincode`, `channel`, `node`, `version`). (docs/source/commands/peercommand.md)
- Example caveat: the `peer version` sample output shows `Version: 2.1.0`. It is an example, not the 2.5 version string. (docs/source/commands/peerversion.md)
- Not covered in this file: chaincode lifecycle commands, `peer channel` subcommands other than those named in the snapshot topic, and the ordering service. See chaincode-lifecycle.md, channels-and-config.md, and ordering-and-raft.md. (docs/source/commands/peercommand.md)
