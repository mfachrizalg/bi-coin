# Overview and versions

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- Hyperledger Fabric is an open source, enterprise-grade, permissioned distributed ledger technology (DLT) platform with a modular and configurable architecture. (docs/source/whatis.md)
- A blockchain is an append-only ledger that every participant replicates. Consensus keeps the copies in step, and cryptographic techniques guarantee that a transaction, once added, cannot be modified. (docs/source/blockchain.rst)
- Fabric is permissioned: participants are known to each other. Each organization joins the network by adding its Membership Service Provider (MSP). (docs/source/blockchain.rst; docs/source/glossary.rst)
- A channel is a private overlay with its own ledger. Only the organizations on the channel hold a copy of that ledger, so their transactions stay out of view of the rest of the network. (docs/source/blockchain.rst; docs/source/glossary.rst)
- The ledger has two parts. The blockchain is the immutable, hash-linked record of blocks. The world state is the current value of each key. Each channel has one logical ledger, and each peer on the channel keeps a copy of it. (docs/source/glossary.rst; docs/source/fabric_model.rst)
- Smart contracts are called chaincode. Chaincode is installed on peers, then defined and used on one or more channels. It reads and writes the world state through transactions. (docs/source/glossary.rst; docs/source/blockchain.rst)
- Fabric splits transaction processing into three steps: execute and endorse, order, and validate against the endorsement policy before commit. Execution comes before ordering, so each transaction runs only on the peers its endorsement policy requires. (docs/source/whatis.md)
- Private data is confidential data kept in a private database on each authorized peer, separate from the channel ledger. Unauthorized organizations hold only a hash of it on the channel ledger. (docs/source/glossary.rst)
- The ordering service orders transactions into blocks and distributes blocks to connected peers. It is a pluggable component. The out-of-the-box Raft implementation is a crash fault tolerant (CFT) service based on the etcd library. (docs/source/whatis.md; docs/source/glossary.rst)
- Fabric's modular components are a pluggable ordering service, a pluggable MSP, an optional gossip service, chaincode that runs in containers, a ledger that can use several DBMSs, and pluggable endorsement and validation policy enforcement. (docs/source/whatis.md)
- The Fabric application stack has five layers: prerequisite software, Fabric and the samples, contract APIs, application APIs, and the application itself. (docs/source/getting_started.rst)

## Flow

1. A client application sends a transaction proposal, an Invoke, to the peers that must endorse it. (docs/source/glossary.rst)
2. Each endorsing peer executes the chaincode and returns a proposal response. The response holds the chaincode result, the read set and write set, the events, and the peer's signature. (docs/source/glossary.rst)
3. The client gathers enough responses to satisfy the endorsement policy. With several endorsers, it checks that the responses match. (docs/source/Fabric-FAQ.rst; docs/source/glossary.rst)
4. The client submits the results and endorsements to the ordering service. A read-only query is usually not submitted. (docs/source/glossary.rst)
5. The ordering service places the transactions in a block and delivers it to the leading peers. Each leading peer distributes the block to the other peers in its organization. (docs/source/glossary.rst)
6. Committing peers validate each transaction against the endorsement policy and run the concurrency control version check. If data read during execution changed before commit, the transaction is marked invalid and the state is not updated. (docs/source/glossary.rst)
7. Peers append the block to the chain and commit the latest values of each valid transaction to the world state. (docs/source/glossary.rst)
8. The client learns the outcome through an event that the SDK makes available. (docs/source/Fabric-FAQ.rst)
- Gossip manages peer discovery and channel membership, disseminates ledger data across the peers of a channel, and syncs ledger state. (docs/source/glossary.rst)
- An anchor peer lets peers in different organizations find each other. Once one peer from each organization has contacted an anchor peer, the members share a common view of the channel's membership. A channel must define at least one anchor peer, and the docs recommend one per organization for high availability. (docs/source/glossary.rst)
- In a Raft ordering service, each channel has a leader. The leader ingests log entries, replicates them to followers, and decides when an entry is committed. A quorum is a majority of the consenter set. (docs/source/glossary.rst)

## Lifecycle

1. Install the prerequisite software, then run the install script to fetch the samples, Docker images and binaries. (docs/source/prereqs.md; docs/source/install.md)
2. Bring up the test network with `./network.sh up`. It starts two peer nodes and one orderer, and it creates no channel. (docs/source/test_network.md)
3. Create the channel with `./network.sh createChannel`. The script joins peer0.org1.example.com and peer0.org2.example.com to the channel and makes both of them anchor peers. (docs/source/test_network.md)
4. Deploy chaincode with `./network.sh deployCC`. The script installs the chaincode on both peers and then deploys it on the channel. Each member organization approves a chaincode definition. When enough approvals meet the Lifecycle Endorsement policy (a majority of organizations by default), the definition is committed. The first invoke then starts the chaincode, or Init runs if the definition requests it. (docs/source/test_network.md; docs/source/glossary.rst)
5. Upgrade nodes and change channel capabilities as described in upgrade.md. (docs/source/upgrade.rst)
6. Remove the test network with `./network.sh down`. It stops the node and chaincode containers, deletes the organization crypto material, removes chaincode images, channel artifacts and Docker volumes. (docs/source/test_network.md)

## Best practices

- Use a channel to keep transactions private from the wider network. Use a private data collection when only some channel organizations should see some data, because a collection avoids creating a separate channel. (docs/source/fabric_model.rst; docs/source/Fabric-FAQ.rst)
- The FAQ says the key concepts topic explains when to use private data instead of a separate channel. That topic is linked from the FAQ and is not part of this group. (docs/source/Fabric-FAQ.rst)
- Connect a client only to as many peers as the chaincode endorsement policy requires. (docs/source/Fabric-FAQ.rst)
- Orderers validate the submitter's identity and order transactions. They do not open endorsed payloads. If data must stay away from orderers, use private data, or hash or encrypt the data in the client before calling chaincode. (docs/source/Fabric-FAQ.rst)
- If you hash data, provide a way to share the source data. If you encrypt data, provide a way to share the decryption keys. (docs/source/Fabric-FAQ.rst)
- To check a query result, query several peers, compare their block heights and results, and favor the peers at higher block heights. (docs/source/Fabric-FAQ.rst)
- Avoid one organization acting as both an ordering and an application organization. The FAQ calls this highly discouraged. If you do it, restrict the `/Channel/Orderer/BlockValidation` policy to the certificates authorized for ordering. (docs/source/Fabric-FAQ.rst)
- Use cryptogen for development and testing. Bring up the test network with `-ca` to learn how a production network issues identities through Certificate Authorities. (docs/source/test_network.md)
- Treat the test network as a tool for learning and testing only. The docs say it is not a model for setting up a network and should not be used as a template for a production network. (docs/source/test_network.md)
- For many business contracts, build one chaincode that manages the contract lifecycle and let end users create contract instances in it. The FAQ calls this the more efficient approach, compared with coding each contract as its own chaincode. (docs/source/Fabric-FAQ.rst)

## Tutorial

- Run the install script with the docker, samples and binary components. The short form `./install-fabric.sh d s b` does the same. With no component arguments, the script assumes `docker binary samples`. (docs/source/install.md)

```shell
curl -sSLO https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh && chmod +x install-fabric.sh
./install-fabric.sh -h
./install-fabric.sh docker samples binary
```

- To download only the v2.5.16 binaries, run `./install-fabric.sh --fabric-version 2.5.16 binary`. (docs/source/install.md)
- Start the test network from the samples directory. Run `./network.sh down` first to clear any previous run. (docs/source/test_network.md)

```shell
cd fabric-samples/test-network
./network.sh down
./network.sh up
./network.sh createChannel
./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-go -ccl go
```

- `./network.sh up createChannel` brings up the network and creates the channel in one step. (docs/source/test_network.md)
- Set the peer CLI paths and the Org1 variables. The `peer` CLI then acts as Org1. (docs/source/test_network.md)

```shell
export PATH=${PWD}/../bin:$PATH
export FABRIC_CFG_PATH=$PWD/../config/
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp
export CORE_PEER_ADDRESS=localhost:7051
```

- Initialize the ledger with the Go chaincode's `InitLedger` function. The CLI does not access the Fabric Gateway peer, so each endorsing peer must be named. (docs/source/test_network.md)

```shell
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n basic --peerAddresses localhost:7051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" --peerAddresses localhost:9051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt" -c '{"function":"InitLedger","Args":[]}'
peer chaincode query -C mychannel -n basic -c '{"Args":["GetAllAssets"]}'
```

- The TransferAsset invoke in the docs uses the same flags. Only the `-c` argument changes: `-c '{"function":"TransferAsset","Args":["asset6","Christopher"]}'`. (docs/source/test_network.md)
- Set the Org2 variables: `CORE_PEER_LOCALMSPID="Org2MSP"`, `CORE_PEER_TLS_ROOTCERT_FILE` and `CORE_PEER_MSPCONFIGPATH` under `organizations/peerOrganizations/org2.example.com/`, and `CORE_PEER_ADDRESS=localhost:9051`. Then query the chaincode on peer0.org2.example.com. (docs/source/test_network.md)

```shell
peer chaincode query -C mychannel -n basic -c '{"Args":["ReadAsset","asset6"]}'
```

- The docs say the result shows asset6 transferred to Christopher: `{"ID":"asset6","color":"white","size":15,"owner":"Christopher","appraisedValue":800}`. (docs/source/test_network.md)
- To use Certificate Authorities, run `./network.sh down` and then `./network.sh up -ca`. The script brings up one CA per organization. (docs/source/test_network.md)
- Tear the network down with `./network.sh down`. (docs/source/test_network.md)

## Reference

- Version table, as the docs state it. Each row gives the release in which the docs first list the feature. (docs/source/whatsnew.rst)

| Version | Feature or change | Source |
|---|---|---|
| 2.0 | Decentralized chaincode governance: the new chaincode lifecycle, which takes effect only after the channel Application capability is updated to V2_0 | (docs/source/whatsnew.rst) |
| 2.0 | Patterns for organizations to agree on data before commit, inside chaincode | (docs/source/whatsnew.rst) |
| 2.0 | Private data enhancements: `GetPrivateDataHash()`, collection-level endorsement policies, and implicit per-organization collections | (docs/source/whatsnew.rst) |
| 2.0 | External chaincode launcher: external builders and launchers, and chaincode that runs as an external service | (docs/source/whatsnew.rst) |
| 2.0 | State database cache for CouchDB, sized with the core.yaml property `cacheSize` | (docs/source/whatsnew.rst) |
| 2.0 | Alpine Linux based Docker images. Superseded in v2.5 by Ubuntu based images | (docs/source/whatsnew.rst) |
| 2.0 | Sample test network, deployable with Certificate Authorities or cryptogen | (docs/source/whatsnew.rst) |
| 2.0 | Rolling upgrade from v1.4.x to v2.0 is supported. Direct upgrade from the v1.4.x LTS release to the v2.2.x or v2.5.x LTS release is possible | (docs/source/whatsnew.rst) |
| 2.1 | Minor features, improvements and bug fixes on v2.0. The docs list no features for v2.1 separately | (docs/source/whatsnew.rst) |
| 2.2 | First long-term support (LTS) release of Fabric v2.x | (docs/source/whatsnew.rst) |
| 2.3 | Orderer channel management without a system channel. The docs list this under "What's New in Hyperledger Fabric v2.3", not v2.5 | (docs/source/whatsnew.rst) |
| 2.3 | Ledger snapshots: a peer can join a channel from a snapshot of its channel information and state database | (docs/source/whatsnew.rst) |
| 2.4 | Fabric Gateway, a service on peer nodes that manages transaction submission, with Gateway SDKs v1.0.0 for Node, Java and Go | (docs/source/whatsnew.rst) |
| 2.4 | `peer node unjoin` to remove a peer from a channel | (docs/source/whatsnew.rst) |
| 2.4 | `peer lifecycle chaincode calculatepackageid` to compute a package ID without installing | (docs/source/whatsnew.rst) |
| 2.5 | Purging the history of private data with `PurgePrivateData()`. Requires the Application capability V2_5 | (docs/source/whatsnew.rst) |
| 2.5 | Binaries and images for amd64 and arm64. Release binaries are statically linked. Docker images are dynamically linked and Ubuntu based | (docs/source/whatsnew.rst) |
| 2.5 | Current long-term support (LTS) release. The docs say a simple in-place upgrade from the prior LTS (v2.2.x) is possible | (docs/source/whatsnew.rst) |

- `network.sh` modes: `up` brings up the orderer and peer nodes and creates no channel. `up createChannel` brings up the network with one channel. `createChannel` creates and joins a channel after the network exists. `deployCC` deploys a chaincode to a channel and defaults to asset-transfer-basic. `down` brings the network down. (docs/source/test_network.md)
- `network.sh` flags used with `up` and `createChannel`: `-ca` uses Certificate Authorities to generate crypto material. `-c <channel name>` names the channel and defaults to "mychannel". `-s <dbtype>` sets the peer state database, goleveldb (default) or couchdb. `-r <max retry>` sets how many CLI attempts before timeout, default 5. `-d <delay>` sets the CLI delay in seconds, default 3. `-i <imagetag>` sets the Fabric image tag, default "latest". `-cai <ca_imagetag>` sets the Fabric CA image tag, default "latest". `-verbose` turns on verbose mode. (docs/source/test_network.md)
- `network.sh deployCC` flags: `-c <channel name>` names the channel to deploy to. `-ccn <name>` is the chaincode name. `-ccl <language>` is go (default), java, javascript or typescript. `-ccv <version>` is the chaincode version, default 1.0. `-ccs <sequence>` is the definition sequence, an integer, default 1. `-ccp <path>` is the chaincode path. `-ccep <policy>` is an optional endorsement policy in signature policy syntax; by default it requires endorsement from Org1 and Org2. `-cccg <collection-config>` is an optional private data collections file. `-cci <fcn name>` is an optional init function; when given, init is requested and the function is invoked. (docs/source/test_network.md)
- Channel names contain only lower case ASCII alphanumerics, dots and dashes. They are shorter than 250 characters and start with a letter. (docs/source/test_network.md)
- Install script options: `-f, --fabric-version <arg>` has default '2.5.16' in the help output. `-c, --ca-version <arg>` has default '1.5.15'. Components are `docker` (or `d`, also `podman`), `binary` (or `b`) and `samples` (or `s`). With no component, `docker binary samples` is assumed. (docs/source/install.md)
- Binaries that the install script downloads: configtxgen, configtxlator, cryptogen, discover, idemixgen, orderer, osnadmin, peer, fabric-ca-client and fabric-ca-server. (docs/source/install.md)
- Test network layout: two peer organizations, Org1 and Org2, each with one peer (peer0.org1.example.com and peer0.org2.example.com), and one orderer organization. The orderer is a single node Raft service. No TLS CA is deployed. CLI addresses in the docs are localhost:7050 for the orderer, localhost:7051 for Org1, and localhost:9051 for Org2. (docs/source/test_network.md)
- Prerequisites: on macOS, Homebrew is recommended, with Docker Desktop installed as a cask and launched. On Linux, install git, cURL and Docker, start the Docker daemon, and add your user to the docker group. On Windows, use Docker Desktop with WSL2 and enable Docker Desktop WSL integration for your distribution. (docs/source/prereqs.md)
- Optional prerequisites: Go, only for Go chaincode or SDK applications, and jq, only for channel configuration transaction tutorials. (docs/source/prereqs.md)
- Version numbers in the prerequisites, such as Docker 19.03.12 and docker-compose 1.27.2, are sample outputs, not minimums. The docs' only stated version requirement is Docker Desktop 2.5.0.1 for the test network. (docs/source/prereqs.md; docs/source/test_network.md)
- Chaincode APIs named in the docs: `GetHistoryForKey()` returns the history of values for a key. `GetPrivateDataHash()` verifies private data against on-chain hashes. `PurgePrivateData()` purges private data history (v2.5). (docs/source/Fabric-FAQ.rst; docs/source/whatsnew.rst)
- The core.yaml property `cacheSize` sets the CouchDB state database cache size. (docs/source/whatsnew.rst)
- A consensus plugin implements the `Consenter` and `Chain` interfaces in the consensus package. (docs/source/Fabric-FAQ.rst)
- The ledger's world state store defaults to LevelDB. The glossary lists levelDB and couchDB as supported state databases. With CouchDB, chaincode can run rich JSON queries. (docs/source/blockchain.rst; docs/source/glossary.rst; docs/source/fabric_model.rst)
- Glossary terms, as the docs define them. (docs/source/glossary.rst)
- **ACL**: associates a peer resource, such as a system chaincode API or an event service, with the policy that grants access to it. ACLs are part of channel configuration and have defaults in configtx.yaml. (docs/source/glossary.rst)
- **Anchor peer**: lets peers in different organizations learn about each other through gossip. Each channel configuration needs at least one. (docs/source/glossary.rst)
- **Block**: an ordered set of transactions, cryptographically linked to the preceding block. The first block is the genesis block. The ordering service creates blocks, and peers validate and commit them. (docs/source/glossary.rst)
- **Chain**: the ledger's transaction log, structured as hash-linked blocks. (docs/source/glossary.rst)
- **Channel**: a private blockchain overlay for data isolation and confidentiality. Its ledger is shared across its peers, and it is defined by a configuration block. (docs/source/glossary.rst)
- **Commit**: peers validate ordered blocks, append them to their ledger replica, and mark each transaction valid or invalid. (docs/source/glossary.rst)
- **Concurrency Control Version Check**: before commit, peers check whether the state a transaction read has changed since execution. If it has, the transaction is invalid and the state is not updated. (docs/source/glossary.rst)
- **Configuration block**: holds the members and policies for a system channel or a channel. Each configuration change appends a new configuration block. (docs/source/glossary.rst)
- **Consensus**: the whole transaction flow, covering agreement on order and the check that a block's transactions are correct. (docs/source/glossary.rst)
- **Consenter set**: in a Raft ordering service, the ordering nodes that actively take part in consensus on a channel. (docs/source/glossary.rst)
- **Consortium**: a group of non-orderer organizations that form and join channels and own peers. Every organization added at channel creation must belong to a consortium. (docs/source/glossary.rst)
- **Chaincode definition**: the parameters that organizations agree on for a chaincode. Each member approves the definition for its organization. After enough approvals meet the Lifecycle Endorsement policy (a majority of organizations by default), the definition is committed to the channel. (docs/source/glossary.rst)
- **Dynamic membership**: adding or removing members, peers and ordering nodes without compromising network operation. (docs/source/glossary.rst)
- **Endorsement**: a peer executes a chaincode transaction and returns a proposal response. The response holds the chaincode response, the read and write sets, events and a signature. (docs/source/glossary.rst)
- **Endorsement policy**: defines which peers on a channel must execute a chaincode's transactions and which combination of responses is required. A committing peer marks a transaction valid only if it satisfies the policy. (docs/source/glossary.rst)
- **Fabric CA**: the default Certificate Authority. It issues one root certificate (rootCert) to each member and one enrollment certificate (ECert) to each authorized user. (docs/source/glossary.rst)
- **Follower**: in Raft, a node that replicates the leader's log entries and receives heartbeats. If heartbeats stop, the followers elect a new leader. (docs/source/glossary.rst)
- **Genesis block**: the configuration block that initializes the ordering service, or the first block on a chain. (docs/source/glossary.rst)
- **Gossip protocol**: manages peer discovery and channel membership, disseminates ledger data across the channel's peers, and syncs ledger state. (docs/source/glossary.rst)
- **Init**: a chaincode initialization function. It never runs by default. A chaincode definition can request its execution. (docs/source/glossary.rst)
- **Install**: placing a chaincode on a peer's file system. (docs/source/glossary.rst)
- **Instantiate**: old lifecycle step, know for migration, never for new work. The 1.4.x and older chaincode lifecycle used this step to start a chaincode on a channel. The docs point to the chaincode definition for the current procedure. (docs/source/glossary.rst)
- **Invoke**: calls a chaincode function. The client sends a transaction proposal to a peer, gathers endorsements, and may submit the results for ordering. (docs/source/glossary.rst)
- **Leader**: in Raft, the node that ingests log entries, replicates them to followers, and manages when an entry is committed. It is a role that an orderer may hold at times, not a type of orderer. (docs/source/glossary.rst)
- **Leading peer**: one or more peers per organization per channel that communicate with the ordering service for their organization. The ordering service delivers blocks to them. (docs/source/glossary.rst)
- **Ledger**: the blockchain plus the state database, also called the world state. There is one logical ledger per channel, and each peer keeps a copy kept consistent through consensus. (docs/source/glossary.rst)
- **Log entry**: the primary unit of work in a Raft ordering service, distributed from the leader to the followers. (docs/source/glossary.rst)
- **Membership Service Provider (MSP)**: an abstract component that provides credentials to clients and peers so they can take part in a Fabric network. (docs/source/glossary.rst)
- **Ordering service**: the orderer. A defined group of nodes that orders transactions into blocks and distributes blocks to peers. It orders for all channels on the network and holds the identity material of each member. The glossary names Kafka and Raft as the out-of-the-box varieties. (docs/source/glossary.rst)
- **Organization**: a member of the network, joined by adding its MSP. Its transaction endpoint is a peer. (docs/source/glossary.rst)
- **Peer**: a network entity that maintains a ledger and runs chaincode containers to perform reads and writes on it. Members own and maintain peers. (docs/source/glossary.rst)
- **Policy**: an expression over properties of digital identities, for example `OR('Org1.peer', 'Org2.peer')`. Policies control who can read or write a channel and who can call a chaincode API through an ACL. (docs/source/glossary.rst)
- **Private data**: confidential data kept in a private database on each authorized peer, logically separate from the channel ledger. Hashes of it go through the ordering service. (docs/source/glossary.rst)
- **Private data collection**: defines the subset of channel organizations entitled to store a set of private data. (docs/source/glossary.rst)
- **Proposal**: a request for endorsement aimed at specific peers. Each proposal is either an Init or an Invoke. (docs/source/glossary.rst)
- **Query**: a chaincode invocation that reads current state and does not write to the ledger. The client usually does not submit it for ordering. (docs/source/glossary.rst)
- **Quorum**: the minimum number of consenter-set members that must affirm a proposal, a majority of the nodes. In a five-node cluster, three must be available. Without a quorum, the cluster cannot read or write. (docs/source/glossary.rst)
- **Raft**: a crash fault tolerant ordering service based on the etcd library and the Raft protocol. It follows a leader and follower model. It was new in v1.4.1. (docs/source/glossary.rst)
- **SDK**: the Fabric client SDK. The glossary names officially supported SDKs for Node.js, Java and Go. (docs/source/glossary.rst)
- **Smart contract**: code invoked by a client application outside the network. It manages access to and changes of key-value pairs in the world state through transactions. In Fabric it is packaged as chaincode. (docs/source/glossary.rst)
- **State database**: stores the world state for efficient reads and queries. The glossary lists levelDB and couchDB. (docs/source/glossary.rst)
- **System chain**: legacy process, not labeled deprecated in the docs. It is the configuration block that defines the network at system level, and it lives in the ordering service. The docs call the system channel process the legacy process since v2.3. (docs/source/glossary.rst; docs/source/capability_requirements.rst)
- **Transaction**: created when a client invokes chaincode. Proposals go to endorsing peers, the endorsed results go to the ordering service, and peers validate and commit the transaction once it is ordered. (docs/source/glossary.rst)
- **World state**: the latest value of every key on the channel. Chaincode executes against it, and committing peers update it for each valid transaction. (docs/source/glossary.rst)

## Others

- Pointer: index.rst is the landing page for the v2.5.16 docs. It has a toctree of the main sections and asks readers to use the docs that match their software version. (docs/source/index.rst)
- Pointer: key_concepts.rst is the toctree of the key concept topics, from blockchain and the Fabric model through chaincode lifecycle, private data, capabilities and use cases. (docs/source/key_concepts.rst)
- Pointer: tutorials.rst lists the tutorials for application developers and network operators, and it points to the test network as the first step. (docs/source/tutorials.rst)
- Pointer: architecture.rst is the toctree of the architecture reference, including the transaction flow, gateway, discovery, channels, gossip and performance topics. (docs/source/architecture.rst)
- Pointer: command_ref.rst is the toctree of the command reference pages, including peer, configtxgen, configtxlator, cryptogen and ledgerutil. (docs/source/command_ref.rst)
- Pointer: getting_started_run_fabric.rst points to the test network, deploy_chaincode and write_first_app tutorials. (docs/source/getting_started_run_fabric.rst)
- Pointer: videos.rst links the Hyperledger Fabric YouTube channel. The docs say the collection shows developers demonstrating v1 features. (docs/source/videos.rst)
- Pointer: questions.rst names StackOverflow, the fabric mailing list and the Discord channels for help. When reporting a problem, include the operating system and Docker version. (docs/source/questions.rst)
- Pointer: status.rst says Hyperledger Fabric is in the Graduated state. (docs/source/status.rst)
- Pointer: releases.rst says Fabric releases are documented on the Fabric GitHub releases page. It states no LTS status and no support dates. (docs/source/releases.rst)
- Use-case pointer: the Hyperledger Requirements WG documents blockchain use cases and keeps an inventory at https://wiki.hyperledger.org/display/LMDWG/Use+Cases. The file also carries a Creative Commons license comment with the URL https://creativecommons.org/licenses/by/4.0/. (docs/source/usecases.rst)
- Release notes: the whatsnew.rst page links release notes for v2.5.0 through v2.5.16, each at https://github.com/hyperledger/fabric/releases/tag/v2.5.N, where N is the release number. (docs/source/whatsnew.rst)
- LTS status: the v2.5 section says "Fabric v2.5.x is the current long-term support (LTS) release." A v2.3-era note in the same file says v2.2.x "remains the current long-term support release until the next LTS release is announced." The v2.5 statement is the current one. No assigned doc gives an end-of-support date for any release. (docs/source/whatsnew.rst; docs/source/releases.rst)
- Install script: the docs say the original bootstrap.sh script is still present at its old location. The updated script uses an opt-in syntax for components. (docs/source/install.md)
- Pitfall: the test network is verified against the latest stable Fabric Docker images and the setup tools in the release tar file. Images or tools from the main branch may produce errors. (docs/source/test_network.md)
- Pitfall: the docs say the test network "has been successfully verified with Docker Desktop version 2.5.0.1 and is the recommended version at this time. Higher versions may not work." (docs/source/test_network.md)
- Pitfall: on macOS, if chaincode installation fails with a Docker socket error after a newer Docker Desktop, uncheck "Use gRPC FUSE for file sharing" in the Docker Desktop preferences and restart. (docs/source/test_network.md)
- Pitfall: start a fresh network with `./network.sh down`. The docs say old containers, images and volumes cause errors, and `docker network prune` clears leftover networks. (docs/source/test_network.md)
- Pitfall: `FABRIC_CFG_PATH` is set to `$PWD/../config/` in the setup section but to `$PWD/configtx/configtx.yaml` in the troubleshooting section. Both are copied as the docs give them. (docs/source/test_network.md)
- Pitfall: on Windows, a `bad interpreter` error means the script has Windows line endings. Set `core.autocrlf` to false and convert the file to Unix format. (docs/source/test_network.md; docs/source/prereqs.md)
- Pitfall: the FAQ says that switching consensus algorithms on a running ordering service "is explicitly not supported". Changes to ordering settings after start fall under reconfiguring the network, which the FAQ sends to the configtxlator command reference. (docs/source/Fabric-FAQ.rst)
- Pitfall: the FAQ asks when a BFT ordering service will be available and answers "No date has been set." It says the team is working toward a release during the 2.x cycle. The assigned docs do not say whether any BFT ordering service exists in v2.5.16, so do not treat this answer as a capability claim. (docs/source/Fabric-FAQ.rst)
- Version note: v2.0 is the first major release since v1.0. v2.1 and v2.2 add minor features, and v2.2 is the first LTS release of the v2.x line. (docs/source/whatsnew.rst)
- Pointer: upgrade topics, including upgrading nodes, updating capabilities and version-specific upgrade notes, are in upgrade.md. (docs/source/upgrade.rst)
