# Channels and channel configuration

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- A channel is a private layer of communication between specific organizations. Each channel has its own ledger, which only channel members can read and write. (docs/source/create_channel/create_channel_overview.rst)
- A channel is defined by its member organizations, an anchor peer per member, the shared ledger, the chaincode, and the ordering service nodes. (docs/source/channels.rst)
- The channel configuration is stored on the ledger. It names the member organizations, the ordering nodes that can add blocks, and the policies that govern channel updates. (docs/source/create_channel/create_channel_config.md)
- `configtx.yaml` holds the channel configuration in an editable form. `configtxgen` reads it and writes the protobuf used for the genesis block or the channel creation transaction. (docs/source/create_channel/create_channel_config.md)
- The channel configuration is a tree of configuration groups. Each group has values and policies, and every element has a `version` and a `mod_policy`. (docs/source/configtx.rst)
- Channel capabilities are levels, grouped as Orderer, Application, and Channel. They make nodes at different binary versions process the channel the same way. (docs/source/capabilities_concept.md)
- Channel creation without a system channel is a feature of Fabric v2.3. (docs/source/create_channel/create_channel_overview.rst)
- A channel without a system channel is created by building a genesis block with `configtxgen` and joining ordering nodes to it with the `osnadmin` CLI, which runs against a REST API on each ordering node. (docs/source/create_channel/create_channel_participation.md)
- An ordering node can join or leave any number of channels through the `osnadmin` REST API. It knows only the channels it has joined. (docs/source/create_channel/create_channel_participation.md)

## Flow

- To create a channel without a system channel, `configtxgen` builds the genesis block from a profile. The first `osnadmin channel join` activates the channel, which becomes fully operational once a quorum of consenters is active. (docs/source/create_channel/create_channel_participation.md)
- An orderer that joins from the genesis block and is in the consenter set shows `status` `active` and `consensusRelation` `consenter`. An orderer that joins from a later config block shows `onboarding` until its ledger reaches that block. (docs/source/create_channel/create_channel_participation.md)
- A joined orderer that is not in the consenter set runs as a `follower`. It replicates blocks but does not take part in consensus. (docs/source/create_channel/create_channel_participation.md)
- Peer organizations fetch the genesis block from the ordering service with `peer channel fetch`. They join their peers with `peer channel join`. (docs/source/create_channel/create_channel_participation.md)
- When the orderer receives a config update, it checks the `channel_id` and `read_set`. It collects the `write_set` elements whose version differs from the `read_set`. Each changed element must advance its version by exactly 1, and the signatures must satisfy that element's `mod_policy`. The orderer then writes a new config block. (docs/source/configtx.rst)
- A peer that receives a config block applies `last_update` to its current config. It checks that the orderer's new config matches the result. (docs/source/configtx.rst)
- An element's `mod_policy` is evaluated in the context of the current config level. If the `mod_policy` names a policy that does not exist, the element cannot be modified. (docs/source/configtx.rst)
- With the default policies, each organization's values reference that organization's `Admins` policy. The organization can therefore change its MSP or set an anchor peer without approval from other members. (docs/source/create_channel/channel_policies.md)
- `ImplicitMeta` policies in the Application section evaluate the organization-level policies. For example, `Channel/Application/Admins` requires a majority of the organizations' `Admins` policies. (docs/source/create_channel/channel_policies.md)
- Access control lists refer to channel policies by path. The ACL for invoking chaincodes on a peer points at `/Channel/Application/Writers`. (docs/source/create_channel/channel_policies.md)
- `Channel/Orderer/BlockValidation` lets peers confirm that a new block came from an ordering node in the channel consenter set. (docs/source/create_channel/channel_policies.md)
- A config update is prepared on the client. The client fetches the config block, decodes it, trims it, edits a copy, re-encodes both versions, computes the delta with `configtxlator compute_update`, wraps the delta in an envelope, collects signatures, and submits. (docs/source/config_update.md)
- The Fabric CLI passes an update from admin to admin for signing by default. The docs recommend sending the update to every admin and combining the signatures for management applications. `peer channel update` includes the sender's signature. (docs/source/config_update.md)
- An orderer pulls blocks for a channel only if its organization is defined in the channel configuration and its signature satisfies `/Channel/Readers`. (docs/source/create_channel/create_channel_participation.md)
- `peer channel fetch config` returns the most recent config block by default. (docs/source/channel_update_tutorial.rst)

## Lifecycle

Set up a channel without a system channel, in order:

- Prepare each orderer. Set the `orderer.yaml` keys listed in Reference, create the orderer organization MSP and node certificates, and start each orderer with `orderer start`. (docs/source/create_channel/create_channel_participation.md)
- Write the `configtx.yaml` sections `Organizations`, `Orderer`, and `Profiles`. The profile must not contain a `Consortium` section. (docs/source/create_channel/create_channel_participation.md)
- Generate the genesis block with `configtxgen`. (docs/source/create_channel/create_channel_participation.md)
- Join the first orderer with `osnadmin channel join`, then join each other consenter the same way. (docs/source/create_channel/create_channel_participation.md)
- Join the peers with the genesis block. (docs/source/create_channel/create_channel_participation.md)

Move an existing ordering service off the system channel, one orderer at a time:

- Upgrade the ordering nodes to Fabric v2.3 or higher. (docs/source/create_channel/create_channel_participation.md)
- Set `General.BootstrapMethod` to `none`, set the other `orderer.yaml` keys in Reference, and restart the node. (docs/source/create_channel/create_channel_participation.md)
- Put the system channel into maintenance mode, using the process from the Kafka to Raft migration. This stops new channel creation transactions. (docs/source/create_channel/create_channel_participation.md)
- Remove the system channel from each orderer with `osnadmin channel remove`. Check the result with `osnadmin channel list`. (docs/source/create_channel/create_channel_participation.md)

Add an ordering node to an existing channel:

- Join it with `osnadmin channel join` without listing it in the consenter set. It joins as a `follower`. (docs/source/create_channel/create_channel_participation.md)
- Once it is `active` and its height is close to the consenters, add it to the consenter set with a channel configuration update. Any orderer organization admin can submit that update. (docs/source/create_channel/create_channel_participation.md)

Remove a channel from an orderer:

- The docs recommend removing the orderer from the channel consenter set with a channel update before you run `osnadmin channel remove` for that channel. (docs/source/create_channel/create_channel_participation.md)

Change a channel configuration:

- Fetch, edit, and submit the config update as shown in Tutorial. (docs/source/config_update.md)
- Add an organization with a config update, then join its peers. The Tutorial shows the steps. (docs/source/channel_update_tutorial.rst)
- Update channel capabilities only after the nodes run the matching binary level. The docs call this a process different from upgrading nodes. (docs/source/capabilities_concept.md)
- The docs link to a separate "Updating channel capabilities" topic for the capability update steps. That topic is not in this group. (docs/source/config_update.md)

## Best practices

- Create channels without a system channel. The docs call this the recommended path and describe the system channel process as legacy. (docs/source/capabilities_concept.md)
- If the legacy system channel process is used, the orderer and channel capabilities of a channel are inherited from the system channel. Peer organizations should therefore inspect the genesis block of the channel before they join their peers. (docs/source/capabilities_concept.md)
- Do not run mixed mode, where some orderers use the system channel and others use channel participation. The docs say it is not supported and highly discouraged. (docs/source/create_channel/create_channel_participation.md)
- Run a multi-node ordering service in production. The docs recommend five ordering nodes so that two can go down and consensus holds. (docs/source/create_channel/create_channel_test_net.md)
- The channel participation tutorial uses three orderers. With three, one can go down for maintenance while a majority of two is kept. A single-node ordering service is possible for learning but is not highly available. (docs/source/create_channel/create_channel_participation.md)
- Join a new orderer as a follower first. The docs say the height reached matters more than the onboarding-to-active transition when deciding to add it as a consenter. (docs/source/create_channel/create_channel_participation.md)
- Do not change Raft consenters unless all consenters are online and healthy. Otherwise quorum can be lost. (docs/source/create_channel/create_channel_participation.md)
- Put certificate directories on volumes outside the container, so ordering nodes can reuse the certificates after a restart. (docs/source/create_channel/create_channel_participation.md)
- Include a `config.yaml` in each MSP folder to enable Node OU support. (docs/source/create_channel/create_channel_participation.md)
- Add peer organizations to the `Profiles` section early, so the channel configuration does not need an update later. (docs/source/create_channel/create_channel_participation.md)
- Update the binaries before updating capabilities. Capability fixes are included in the newer binaries. (docs/source/capabilities_concept.md)
- Do not set a capability level that the binaries do not support. The ordering service does not validate capability names. A peer that reads such a block crashes. (docs/source/capabilities_concept.md)
- Make config changes through a copy. Do not edit `config.json` directly, because it is the baseline for the delta. (docs/source/config_update.md)
- Use `jq` for edits, because its commands can be scripted for several channels. (docs/source/config_update.md)
- Fetch the latest config before each update. Versioning prevents old config changes from being replayed and helps with concurrent changes. (docs/source/channel_update_tutorial.rst)
- Use `ImplicitMeta` policies for rules that span organizations. Adding an organization then does not require a change to the channel policy, but each organization must hold the signature policies it needs. (docs/source/create_channel/channel_policies.md)
- Keep `AbsoluteMaxBytes` at or below 49 MB. The docs base this on the default gRPC maximum message size of 100 MB. (docs/source/create_channel/create_channel_config.md)
- For peers of a newly added organization, use one of two settings so they receive blocks from the ordering service. Static: `CORE_PEER_GOSSIP_USELEADERELECTION=false` and `CORE_PEER_GOSSIP_ORGLEADER=true`. Dynamic: `CORE_PEER_GOSSIP_USELEADERELECTION=true` and `CORE_PEER_GOSSIP_ORGLEADER=false`, which the docs recommend if the organization should eventually use leader election. (docs/source/channel_update_tutorial.rst)
- Select at least one anchor peer per organization after its peers join, and the docs advise several for redundancy. Anchor peers are required for features such as private data and service discovery. (docs/source/create_channel/create_channel_test_net.md)
- Use `cryptogen` for test networks only. The docs say it would normally not be used in production. (docs/source/commands/cryptogen.md)

## Tutorial

Create a channel without a system channel. Run these steps on the admin host.

- Set the config path, then generate the genesis block. The docs' profile name is used as written. (docs/source/create_channel/create_channel_participation.md)

```
export FABRIC_CFG_PATH=../config
configtxgen -profile SampleAppGenesisEtcdRaft -outputBlock genesis_block.pb -channelID channel1
```

- Join each orderer with the admin endpoint. Each orderer needs this command. (docs/source/create_channel/create_channel_participation.md)

```
osnadmin channel join --channelID [CHANNEL_NAME]  --config-block [CHANNEL_CONFIG_BLOCK] -o [ORDERER_ADMIN_LISTENADDRESS] --ca-file $OSN_TLS_CA_ROOT_CERT --client-cert $ADMIN_TLS_SIGN_CERT --client-key $ADMIN_TLS_PRIVATE_KEY
```

- Check the status of the channel on any orderer. (docs/source/create_channel/create_channel_participation.md)

```
osnadmin channel list --channelID [CHANNEL_NAME] -o [ORDERER_ADMIN_LISTENADDRESS] --ca-file $OSN_TLS_CA_ROOT_CERT --client-cert $ADMIN_TLS_SIGN_CERT --client-key $ADMIN_TLS_PRIVATE_KEY
```

- Test network variant. The docs build the genesis block from the single `TwoOrgsApplicationGenesis` profile and join the orderer through its admin endpoint `localhost:7053`. `ORDERER_CA`, `ORDERER_ADMIN_TLS_SIGN_CERT`, and `ORDERER_ADMIN_TLS_PRIVATE_KEY` are exported as in the docs. (docs/source/create_channel/create_channel_test_net.md)

```
export FABRIC_CFG_PATH=${PWD}/configtx
configtxgen -profile TwoOrgsApplicationGenesis -outputBlock ./channel-artifacts/channel1.block -channelID channel1
osnadmin channel join --channelID channel1 --config-block ./channel-artifacts/channel1.block -o localhost:7053 --ca-file "$ORDERER_CA" --client-cert "$ORDERER_ADMIN_TLS_SIGN_CERT" --client-key "$ORDERER_ADMIN_TLS_PRIVATE_KEY"
```

- Join a peer with the genesis block. For the peer CLI the docs set `FABRIC_CFG_PATH=$PWD/../config/` and the `CORE_PEER_*` variables for the acting admin. (docs/source/create_channel/create_channel_test_net.md)

```
peer channel join -b ./channel-artifacts/channel1.block
```

- Set an anchor peer for Org1. Fetch and trim the config as in the update steps below, copy it to `config_copy.json`, run this `jq` edit, then re-encode, compute the update, wrap it, and run `peer channel update`. Only Org1 is affected, so other members do not need to approve. (docs/source/create_channel/create_channel_test_net.md)

```
jq '.channel_group.groups.Application.groups.Org1MSP.values += {"AnchorPeers":{"mod_policy": "Admins","value":{"anchor_peers": [{"host": "peer0.org1.example.com","port": 7051}]},"version": "0"}}' config_copy.json > modified_config.json
```

Remove the system channel from an orderer. Repeat for each orderer. (docs/source/create_channel/create_channel_participation.md)

```
osnadmin channel list -o [ORDERER_ADMIN_LISTENADDRESS] --ca-file $OSN_TLS_CA_ROOT_CERT --client-cert $ADMIN_TLS_SIGN_CERT --client-key $ADMIN_TLS_PRIVATE_KEY
osnadmin channel remove -o [ORDERER_ADMIN_LISTENADDRESS] --channelID syschannel --ca-file $OSN_TLS_CA_ROOT_CERT --client-cert $ADMIN_TLS_SIGN_CERT --client-key $ADMIN_TLS_PRIVATE_KEY
```

- A successful remove returns `Status: 204`. Then run `osnadmin channel list` again to confirm the system channel is gone. (docs/source/create_channel/create_channel_participation.md)

Update a channel configuration. The docs use `$CH_NAME`, `$TLS_ROOT_CA`, and `$ORDERER_CONTAINER` as placeholders. (docs/source/config_update.md)

- Pull the latest config block, decode it, trim it, and copy it. (docs/source/config_update.md)

```
peer channel fetch config config_block.pb -o $ORDERER_CONTAINER -c $CH_NAME --tls --cafile $TLS_ROOT_CA
configtxlator proto_decode --input config_block.pb --type common.Block --output config_block.json
jq ".data.data[0].payload.data.config" config_block.json > config.json
cp config.json modified_config.json
```

- Edit `modified_config.json` with an editor or with `jq`. Do not edit `config.json`. (docs/source/config_update.md)
- Re-encode both files, compute the delta, decode it, and wrap it in an envelope. (docs/source/config_update.md)

```
configtxlator proto_encode --input config.json --type common.Config --output config.pb
configtxlator proto_encode --input modified_config.json --type common.Config --output modified_config.pb
configtxlator compute_update --channel_id $CH_NAME --original config.pb --updated modified_config.pb --output config_update.pb
configtxlator proto_decode --input config_update.pb --type common.ConfigUpdate --output config_update.json
echo '{"payload":{"header":{"channel_header":{"channel_id":"'$CH_NAME'", "type":2}},"data":{"config_update":'$(cat config_update.json)'}}}' | jq . > config_update_in_envelope.json
configtxlator proto_encode --input config_update_in_envelope.json --type common.Envelope --output config_update_in_envelope.pb
```

- Submit the update. The orderer turns it into a full channel config. (docs/source/config_update.md)

```
peer channel update -f config_update_in_envelope.pb -c $CH_NAME -o $ORDERER_CONTAINER --tls --cafile $TLS_ROOT_CA
```

Add an organization (Org3) to the test network channel. The docs use `channel1`. They run `cryptogen` and `configtxgen -printOrg` from `test-network/addOrg3`, the `configtxlator` and `jq` steps from `channel-artifacts`, and the `peer` commands from `test-network`. Fetch and trim the config first, as in the previous update. (docs/source/channel_update_tutorial.rst)

- Generate the Org3 crypto material and print its organization definition. (docs/source/channel_update_tutorial.rst)

```
../../bin/cryptogen generate --config=org3-crypto.yaml --output="../organizations"
export FABRIC_CFG_PATH=$PWD
../../bin/configtxgen -printOrg Org3MSP > ../organizations/peerOrganizations/org3.example.com/org3.json
```

- Append the Org3 definition to the `Application` groups. (docs/source/channel_update_tutorial.rst)

```
jq -s '.[0] * {"channel_group":{"groups":{"Application":{"groups": {"Org3MSP":.[1]}}}}}' config.json ../organizations/peerOrganizations/org3.example.com/org3.json > modified_config.json
```

- Re-encode, compute the delta, and wrap it as in the previous update. The docs use `org3_update` file names. (docs/source/channel_update_tutorial.rst)

```
configtxlator proto_encode --input config.json --type common.Config --output config.pb
configtxlator proto_encode --input modified_config.json --type common.Config --output modified_config.pb
configtxlator compute_update --channel_id channel1 --original config.pb --updated modified_config.pb --output org3_update.pb
configtxlator proto_decode --input org3_update.pb --type common.ConfigUpdate --output org3_update.json
echo '{"payload":{"header":{"channel_header":{"channel_id":"'channel1'", "type":2}},"data":{"config_update":'$(cat org3_update.json)'}}}' | jq . > org3_update_in_envelope.json
configtxlator proto_encode --input org3_update_in_envelope.json --type common.Envelope --output org3_update_in_envelope.pb
```

- Sign as Org1, then switch the CLI to the Org2 admin and submit. Both are needed, because the `Application` `Admins` policy is a majority of the two existing admins. (docs/source/channel_update_tutorial.rst)

```
peer channel signconfigtx -f channel-artifacts/org3_update_in_envelope.pb
peer channel update -f channel-artifacts/org3_update_in_envelope.pb -c channel1 -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
```

- Fetch the genesis block (block 0) with `peer channel fetch 0` and join the Org3 peer with it. A join by block starts from block 0, not from a later block. A peer can also join from a snapshot with `peer channel joinbysnapshot`. (docs/source/channel_update_tutorial.rst)

```
peer channel fetch 0 channel-artifacts/channel1.block -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com -c channel1 --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
peer channel join -b channel-artifacts/channel1.block
```

- Alternatively, join by a snapshot taken on an existing peer after Org3 was added. (docs/source/channel_update_tutorial.rst)

```
peer channel joinbysnapshot --snapshotpath <path to snapshot>
```

## Reference

Sections of `configtx.yaml`, as the docs use them:

| Section | Keys the docs name | Source |
|---|---|---|
| `Organizations` | `Name`, `ID` (MSP ID), `MSPDir`, `Policies`, `OrdererEndpoints` | (docs/source/create_channel/create_channel_config.md) |
| `Organizations` (orderer) | `OrdererEndpoints`, a list of `host:port` values | (docs/source/create_channel/create_channel_participation.md) |
| `Capabilities` | `Application`, `Orderer`, and `Channel` capability groups, for example `V2_0` | (docs/source/create_channel/create_channel_config.md) |
| `Application` | `Organizations`, `Policies`, and an `ACLs` section. Organizations and policies appear in `Application: &ApplicationDefaults`. | (docs/source/policies/policies.md) |
| `Application` (ACLs) | `Application: ACLs` holds entries such as `peer/Propose: /Channel/Application/Writers`. The `Application` section as a whole defines the policies that govern how peer organizations interact with application channels. | (docs/source/access_control.md) |
| `Orderer` | `OrdererType` (`etcdraft`), `EtcdRaft.Consenters` (`Host`, `Port`, `ClientTLSCert`, `ServerTLSCert`), `BatchTimeout`, `BatchSize`, `Policies` | (docs/source/create_channel/create_channel_config.md) |
| `Channel` | `Policies`. For an application channel they govern the hashing algorithm, the data hashing structure, and the channel capability level. | (docs/source/create_channel/create_channel_config.md) |
| `Profiles` | Profile names in the docs: `TwoOrgsOrdererGenesis` (system channel genesis block), `TwoOrgsChannel` (uses `Consortium: SampleConsortium`), `SampleAppChannelEtcdRaft` (no consortium, for `osnadmin`) | (docs/source/create_channel/create_channel_config.md) |
| `Profiles` (test network) | `TwoOrgsApplicationGenesis`, the single profile in the test network `configtx.yaml`, used to generate the channel genesis block | (docs/source/create_channel/create_channel_test_net.md) |

Batch and block settings, as the docs define them:

| Key | Meaning | Source |
|---|---|---|
| `BatchSize.MaxMessageCount` | No block holds more transactions than this. The channel config JSON calls it `max_message_count`. | (docs/source/config_update.md) |
| `BatchSize.AbsoluteMaxBytes` | No block is larger than this (`absolute_max_bytes` in the config JSON). The docs advise not to exceed 49 MB. | (docs/source/create_channel/create_channel_config.md) |
| `BatchSize.PreferredMaxBytes` | A block is cut early if it can be built under this size. A transaction larger than this gets its own block. | (docs/source/config_update.md) |
| `BatchTimeout` | Time to wait after the first transaction before cutting a block, for example `"timeout": "2s"` in the config JSON. A lower value improves latency but can reduce throughput. | (docs/source/config_update.md) |
| `EtcdRaft.Options` | When unset, `configtxgen` sets `tick_interval` 500ms, `election_tick` 10, `heartbeat_tick` 1, `max_inflight_blocks` 5, and `snapshot_interval_size` 16777216, as its sample log shows | (docs/source/create_channel/create_channel_test_net.md) |

Default channel policies in the sample config, and the rule each one uses:

| Group | Policy | Rule | Source |
|---|---|---|---|
| `Channel` | `Admins` | `MAJORITY Admins` | (docs/source/config_update.md) |
| `Channel` | `Readers` | `ANY Readers` | (docs/source/config_update.md) |
| `Channel` | `Writers` | `ANY Writers` | (docs/source/config_update.md) |
| `Application` | `Admins` | `MAJORITY Admins` | (docs/source/create_channel/channel_policies.md) |
| `Application` | `Endorsement` | `MAJORITY Endorsement` | (docs/source/create_channel/channel_policies.md) |
| `Application` | `LifecycleEndorsement` | `MAJORITY Endorsement` | (docs/source/create_channel/channel_policies.md) |
| `Application` | `Readers`, `Writers` | `ANY Readers`, `ANY Writers` | (docs/source/create_channel/channel_policies.md) |
| `Orderer` | `Admins` | Majority of orderer organization admins, to add or remove ordering nodes | (docs/source/create_channel/channel_policies.md) |
| `Orderer` | `BlockValidation` | By default, any orderer organization with a `Writers` signature policy | (docs/source/create_channel/channel_policies.md) |

Who can change each group, by default:

| Group | Change requires | Source |
|---|---|---|
| `Channel/Application` | Majority of application organization admins | (docs/source/config_update.md) |
| Organization values, such as anchor peers and admin certificates | Only an admin of that organization | (docs/source/config_update.md) |
| `Channel/Orderer` | Majority of ordering organization admins | (docs/source/config_update.md) |
| `Channel` | Majority of application organization admins and of orderer organization admins | (docs/source/config_update.md) |

Environment variables and settings for the CLI:

| Name | Use | Source |
|---|---|---|
| `FABRIC_CFG_PATH` | Directory that holds `configtx.yaml` for `configtxgen`, and `core.yaml` or `orderer.yaml` for the binaries | (docs/source/commands/configtxgen.md) |
| `CORE_PEER_TLS_ENABLED`, `CORE_PEER_LOCALMSPID`, `CORE_PEER_TLS_ROOTCERT_FILE`, `CORE_PEER_MSPCONFIGPATH`, `CORE_PEER_ADDRESS` | Select the acting admin and target peer for `peer channel` commands | (docs/source/channel_update_tutorial.rst) |
| `CORE_PEER_GOSSIP_USELEADERELECTION`, `CORE_PEER_GOSSIP_ORGLEADER` | Leader election for peers of a newly added organization | (docs/source/channel_update_tutorial.rst) |
| `ChannelParticipation.Enabled` (`orderer.yaml`) | Set to `true` to enable channel participation | (docs/source/create_channel/create_channel_participation.md) |
| `CH_NAME`, `TLS_ROOT_CA`, `ORDERER_CONTAINER` | Placeholders in the config update commands: channel name, TLS CA root cert of the proposing organization, and the name of any active ordering node | (docs/source/config_update.md) |

`orderer.yaml` keys for channel participation:

| Key | Value the docs give | Source |
|---|---|---|
| `General.BootstrapMethod` | `none` | (docs/source/create_channel/create_channel_participation.md) |
| `Admin.ListenAddress` | Unique `host:port` for the orderer admin server | (docs/source/create_channel/create_channel_participation.md) |
| `Admin.TLS.Enabled` | `true`. The docs say `false` is technically possible but not recommended. | (docs/source/create_channel/create_channel_participation.md) |
| `Admin.TLS.PrivateKey` | Path to the orderer TLS private key | (docs/source/create_channel/create_channel_participation.md) |
| `Admin.TLS.Certificate` | Path to the orderer TLS signed certificate | (docs/source/create_channel/create_channel_participation.md) |
| `Admin.TLS.ClientAuthRequired` | Must be `true` | (docs/source/create_channel/create_channel_participation.md) |
| `Admin.TLS.ClientRootCAs` | Path to the admin client TLS CA root certificate | (docs/source/create_channel/create_channel_participation.md) |
| `ChannelParticipation.Enabled` | `true` | (docs/source/create_channel/create_channel_participation.md) |

`osnadmin channel` (applies to `join`, `list`, and `remove`):

| Flag | Meaning | Source |
|---|---|---|
| `-o`, `--orderer-address` | Admin endpoint of the ordering service node | (docs/source/commands/osnadminchannel.md) |
| `--ca-file`, `--client-cert`, `--client-key` | TLS CA root, admin client certificate, and admin client key for mutual TLS | (docs/source/commands/osnadminchannel.md) |
| `-c`, `--channelID` | Channel ID. With `list`, shows detail for that channel. | (docs/source/commands/osnadminchannel.md) |
| `-b`, `--config-block` | `join` only. Path to the file containing an up-to-date config block for the channel. | (docs/source/commands/osnadminchannel.md) |
| `--no-status` | Removes the HTTP status line from the output | (docs/source/commands/osnadminchannel.md) |

`osnadmin` results: `join` returns `Status: 201`, `list` returns `Status: 200`, and `remove` returns `Status: 204`. The output fields are `name`, `url`, `consensusRelation` (`consenter` or `follower`), `status` (`active` or `onboarding`), and `height`. (docs/source/commands/osnadminchannel.md)

`peer channel` flags and arguments:

| Command | Flags or argument the docs give | Source |
|---|---|---|
| `peer channel create` | `-c`/`--channelID`, `-f`/`--file`, `--outputBlock` (default `./<channelID>.block`), `-t`/`--timeout` (default `10s`) | (docs/source/commands/peerchannel.md) |
| `peer channel fetch` | `<newest\|oldest\|config\|(number)> [outputfile]`, `--bestEffort`, `-c`/`--channelID` | (docs/source/commands/peerchannel.md) |
| `peer channel join` | `-b`/`--blockpath` (genesis block file) | (docs/source/commands/peerchannel.md) |
| `peer channel getinfo` | `-c`/`--channelID`, required. Prints blockchain height and block hashes. | (docs/source/commands/peerchannel.md) |
| `peer channel list` | No command flags. Lists the channels the peer has joined. | (docs/source/commands/peerchannel.md) |
| `peer channel joinbysnapshot` | `--snapshotpath` (path to the snapshot directory). No other `peer channel join` or `joinbysnapshot` can run while one is in progress. | (docs/source/commands/peerchannel.md) |
| `peer channel joinbysnapshotstatus` | No command flags. Reports whether a `joinbysnapshot` is running for any channel. | (docs/source/commands/peerchannel.md) |
| `peer channel signconfigtx` | `-f`/`--file`, signed in place | (docs/source/commands/peerchannel.md) |
| `peer channel update` | `-c`/`--channelID`, `-f`/`--file`, `-o`/`--orderer` | (docs/source/commands/peerchannel.md) |
| All `peer channel` commands | `--cafile`, `--certfile`, `--clientauth`, `--connTimeout` (default `3s`), `--keyfile`, `-o`/`--orderer`, `--ordererTLSHostnameOverride`, `--tls`, `--tlsHandshakeTimeShift` | (docs/source/commands/peerchannel.md) |

Channel name rule: lowercase, fewer than 250 characters, matching `[a-z][a-z0-9.-]*`. (docs/source/commands/peerchannel.md)

`configtxgen` flags:

| Flag | Meaning | Source |
|---|---|---|
| `-profile` | Profile in `configtx.yaml` to use | (docs/source/commands/configtxgen.md) |
| `-outputBlock` | Path to write the genesis block | (docs/source/commands/configtxgen.md) |
| `-outputCreateChannelTx` | Path to write a channel creation configtx | (docs/source/commands/configtxgen.md) |
| `-channelID` | Channel ID to use in the configtx | (docs/source/commands/configtxgen.md) |
| `-channelCreateTxBaseProfile` | Profile that gives the orderer system channel state. Valid only with `-outputCreateChannelTx`. | (docs/source/commands/configtxgen.md) |
| `-asOrg` | Generates the config as one organization, including only the values that organization may set | (docs/source/commands/configtxgen.md) |
| `-configPath` | Path with the configuration to use | (docs/source/commands/configtxgen.md) |
| `-printOrg` | Prints an organization definition as JSON | (docs/source/commands/configtxgen.md) |
| `-inspectBlock`, `-inspectChannelCreateTx` | Print the configuration in a block or in a channel creation transaction | (docs/source/commands/configtxgen.md) |
| `-outputAnchorPeersUpdate` | Marked `[DEPRECATED]` in the docs: deprecated, know for migration, never for new work. Use `configtxlator` to set anchor peers. | (docs/source/commands/configtxgen.md) |
| `-version` | Shows version information | (docs/source/commands/configtxgen.md) |

`configtxlator` subcommands and flags:

| Subcommand | Flags and defaults | Source |
|---|---|---|
| `start` | Starts a REST server. `--hostname` (default `0.0.0.0`), `--port` (default `7059`), `--CORS` (may be repeated) | (docs/source/commands/configtxlator.md) |
| `proto_encode` | `--type` (for example `common.Config`), `--input` (default `/dev/stdin`), `--output` (default `/dev/stdout`) | (docs/source/commands/configtxlator.md) |
| `proto_decode` | `--type`, `--input` (default `/dev/stdin`), `--output` (default `/dev/stdout`) | (docs/source/commands/configtxlator.md) |
| `compute_update` | `--channel_id`, `--original`, `--updated`, `--output` (default `/dev/stdout`) | (docs/source/commands/configtxlator.md) |
| `version` | Shows version information | (docs/source/commands/configtxlator.md) |

`cryptogen` subcommands: `help`, `generate` (`--output` default `crypto-config`, `--config`), `showtemplate`, `extend` (`--input` default `crypto-config`, `--config`), and `version`. (docs/source/commands/cryptogen.md)

Configuration protobuf messages, as the docs define them:

| Message | Fields | Source |
|---|---|---|
| `ConfigEnvelope` | `config`, `last_update` | (docs/source/configtx.rst) |
| `Config` | `sequence`, `channel_group` | (docs/source/configtx.rst) |
| `ConfigGroup` | `version`, `groups`, `values`, `policies`, `mod_policy` | (docs/source/configtx.rst) |
| `ConfigValue` | `version`, `value`, `mod_policy` | (docs/source/configtx.rst) |
| `ConfigPolicy` | `version`, `policy`, `mod_policy` | (docs/source/configtx.rst) |
| `ConfigUpdateEnvelope` | `config_update`, `signatures` | (docs/source/configtx.rst) |
| `ConfigSignature` | `signature_header`, `signature` | (docs/source/configtx.rst) |
| `ConfigUpdate` | `channel_id`, `read_set`, `write_set` | (docs/source/configtx.rst) |

Permitted values in a channel configuration, as the docs list them: under each organization, `MSP` and `AnchorPeers`. Under `Orderer`, `ConsensusType`, `BatchSize`, `BatchTimeout`, and `KafkaBrokers`. Under `Consortiums`, `ChannelCreationPolicy` and the organization `MSP`. At the channel level, `HashingAlgorithm`, `BlockDataHashingStructure`, `Consortium`, and `OrdererAddresses`. (docs/source/configtx.rst)

Capability groups and names, as the docs state them: `Application` covers features used by peers, such as the chaincode lifecycle. `Orderer` covers features used by orderers, such as Raft. `Channel` sets the minimum binary level for both peers and orderers. The docs give `V2_0` as the level used by the test network, and `V1_4_X` as a level that lets Fabric v2.x and v1.4 nodes share a channel. (docs/source/create_channel/create_channel_config.md)

Orderer `status` values after `osnadmin channel join`: `onboarding` means the orderer joined from a config block and its ledger is catching up to that block. It then becomes `active` automatically. A node that joins from the genesis block and is in the consenter set shows `active` and `consenter`. (docs/source/create_channel/create_channel_participation.md)

Channel parameters that appear in the channel config JSON, as the docs describe them:

| Parameter | Meaning | Source |
|---|---|---|
| `OrdererAddresses` | Addresses where clients may call the orderer `Broadcast` and `Deliver` functions. A peer picks among them at random and fails over. | (docs/source/config_update.md) |
| `BlockDataHashingStructure` | Width of the Merkle tree for the block data hash. The docs say it is fixed to `4294967295`, a flat hash. | (docs/source/config_update.md) |
| `HashingAlgorithm` | Algorithm for the block hashes. The docs say `SHA256` is the only valid value and should not be changed. | (docs/source/config_update.md) |
| `ConsensusType` | The docs say it can change to move a Kafka-based ordering service to Raft. | (docs/source/config_update.md) |

## Others

- Version: the docs say Fabric v2.3 introduces channel creation without a system channel. (docs/source/create_channel/create_channel_overview.rst)
- Version: `capabilities_concept.md` also calls creating a channel without a system channel a new feature in v2.3 that needed no new capability. (docs/source/capabilities_concept.md)
- Version: removing the system channel from an existing ordering service requires Fabric v2.3 or higher. (docs/source/create_channel/create_channel_participation.md)
- Version: the legacy system channel tutorial that goes with the system channel process is in the Fabric v2.2 docs. (docs/source/create_channel/create_channel_overview.rst)
- Version: the overview calls the system channel process legacy and says it continues to be supported. The docs do not label it deprecated, so no deprecation label is applied. (docs/source/create_channel/create_channel_overview.rst)
- Version: the default gossip leader settings for peers of a newly added organization apply from Fabric v2.2. (docs/source/channel_update_tutorial.rst)
- Version: the consortium definition that the legacy profile held under the `Orderer:` group is no longer required to create channels without a system channel. If the profile still has it, the feature cannot be used. Peer organizations are listed under `Application:` instead. (docs/source/create_channel/create_channel_participation.md)
- Version: the docs' sample capability level for the test network is `V2_0`, set on every capability group. (docs/source/create_channel/create_channel_config.md)
- The `configtxgen` anchor peer output flag `-outputAnchorPeersUpdate` is deprecated, know for migration, never for new work. The docs say it works only for the default channel creation and only for the first update. (docs/source/commands/configtxgen.md)
- Pitfall: `channel join` is not supported when a system channel exists on that orderer. `channel join` and `channel remove` do not work with Solo or Kafka ordering services. (docs/source/create_channel/create_channel_participation.md)
- Pitfall: `osnadmin` commands other than `channel list` return an error against an orderer that is a member of a system channel. The system channel must be removed before `osnadmin` can create or join channels. (docs/source/create_channel/create_channel_participation.md)
- With a system channel, `osnadmin channel list` (for all channels) and `osnadmin channel remove` (for the system channel) are the only supported operations. (docs/source/commands/osnadminchannel.md)
- Pitfall: a node must be at least at the binary level of the capabilities in the channel config before it joins. A peer that reads a block with an unknown capability crashes. (docs/source/capabilities_concept.md)
- Pitfall: the orderer does not validate capability names, so a capability level that does not exist can be written to a channel. Peers then cannot get past that block. (docs/source/capabilities_concept.md)
- Pitfall: updating binaries and updating capabilities are separate operations. Lower binaries and capabilities still work together, but the docs recommend updating both. (docs/source/capabilities_concept.md)
- Pitfall: the sample profile name in the `configtxgen` command does not match the profile in the same doc. The profile snippet is `SampleAppChannelEtcdRaft`, but the command uses `SampleAppGenesisEtcdRaft`. Check the profile name before running it. (docs/source/create_channel/create_channel_participation.md)
- The test network has a `createChannel` subcommand in `network.sh`. The docs explain the manual steps instead, and the Tutorial follows those steps. (docs/source/create_channel/create_channel_test_net.md)
- Pitfall: adding a fourth orderer to a three-node cluster changes the majority from two to three, so the cluster has reduced fault tolerance while the new ledger catches up. A follower takes no part in consensus, so joining as a follower does not affect channel operations. (docs/source/create_channel/create_channel_participation.md)
- Pitfall: new peers are bootstrapped with the genesis block, which does not contain the new organization. They cannot verify blocks that other peers of their own organization forward until they get the config update that added the organization, so they need one of the leader settings in Best practices. (docs/source/channel_update_tutorial.rst)
- Pitfall: `peer channel fetch config` returns the latest config block, not the genesis block. To join a peer, fetch block 0 with `peer channel fetch 0`. (docs/source/channel_update_tutorial.rst)
- Pitfall: a config update that changes only one organization can be submitted without other members' approval, if the default organization policies apply. Other changes need the majority described in Reference. (docs/source/create_channel/channel_policies.md)
- Not covered in this file: chaincode install, approve, commit, invoke, and query commands, which the test network and channel update tutorials include after channel setup. (docs/source/channel_update_tutorial.rst)
- Not covered in this file: the `Channel/Orderer` Raft tuning parameters, which the docs send to the Raft configuration topic. (docs/source/config_update.md)
