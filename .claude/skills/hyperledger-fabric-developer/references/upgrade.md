# Upgrade

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- In Fabric, "upgrade" means changing the version of a component, for example from one binary version to the next. "Update" means a configuration change, such as to a channel configuration or a deployment script. The docs avoid "migration" because Fabric has no data migration. (docs/source/upgrading_your_components.md)
- The docs call the upgrade to the latest release a four step process but list five numbered steps: back up the ledger and MSPs; upgrade the orderer binaries in a rolling fashion; upgrade the peer binaries in a rolling fashion; update the orderer system channel and application channels to the latest capability levels where available; and, optionally, migrate by removing the orderer system channel. (docs/source/upgrade.rst)
- Capability requirements are defined per channel in the channel configuration, in three locations: Channel, Orderer and Application. (docs/source/capability_requirements.rst)
- The capability levels that the docs name are Application V2_0, Channel V2_0 and Orderer V2_0, from release 2.0, and Application V2_5, from release 2.5. (docs/source/upgrade_to_newest_version.md)
- Once a capability is enabled, it becomes part of the permanent record of the channel. The docs say disabling it is neither recommended nor supported. (docs/source/updating_capabilities.md)
- Before a capability is enabled, every peer and orderer on the channel must be upgraded to at least the level of that capability. A binary below that level crashes, which protects against a possible ledger fork. (docs/source/updating_capabilities.md)

## Flow

1. Back up the ledger and MSPs before changing binaries. The docs say a backup is not strictly required for a node in a larger group, because a peer can be rebuilt without a ledger. A backup avoids reprocessing every transaction from the genesis block, which can take hours. (docs/source/upgrading_your_components.md)
2. Upgrade the ordering nodes first, one at a time. A peer that falls behind can catch up. If enough ordering nodes go down, the network can effectively stop. (docs/source/upgrading_your_components.md)
3. For each orderer, stop the node, back up its ledger and MSP, remove its container, and start a new container from the new image tag. (docs/source/upgrading_your_components.md)
4. Upgrade the peers one at a time. For each peer, stop it, back up its ledger and MSP, remove its chaincode containers and images, remove the peer container, and start a new peer container from the new image tag. (docs/source/upgrading_your_components.md)
5. The chaincode container does not need to be relaunched. When a peer receives a request for a chaincode, it uses the running copy if there is one. Otherwise it launches the chaincode, rebuilding the image if required. (docs/source/upgrading_your_components.md)
6. Verify the upgrade with a chaincode invoke, or by querying one of the ledgers on the peer. If you update chaincode during the upgrade, wait until peers from enough organizations exist to satisfy the endorsement policy. Otherwise endorsements can come from peers at different Fabric versions. (docs/source/upgrading_your_components.md)
7. Finish upgrading all binaries before enabling capabilities. Then update each channel's capabilities one group at a time, in the order the docs use: Orderer, Channel, Application. (docs/source/updating_capabilities.md)
8. Each capability change is a configuration update, which the docs describe in three steps for each channel: get the latest channel config, create a modified config, and create a config update transaction. (docs/source/updating_capabilities.md)
9. Each group needs different signatures. A change to the Orderer capability needs a majority of the ordering organization admins. A change to the Channel capability needs a majority of admins in both the Application and Orderer groups. A change to the Application capability needs a majority of the peer organization admins, and ordering service admins have no say in it. (docs/source/updating_capabilities.md)
10. Moving from v1.4.x to v2.x requires rebuilding the peer databases in the v2.x data format. The databases must be dropped before the peer starts. The docs use `peer node upgrade-dbs` for this, and the peer rebuilds the databases the first time it starts. (docs/source/upgrade_to_newest_version.md)
11. During the rebuild, the peer logs a line every 1000th block. The docs give this example: `[lockbasedtxmgr] CommitLostBlock -> INFO 041 Recommitting block [1000] to state database`. (docs/source/upgrade_to_newest_version.md)
12. If the databases are not dropped, the peer start returns an error that its databases are in the old format. The node must then be restarted after `upgrade-dbs` runs. (docs/source/upgrade_to_newest_version.md)
13. After the Application capability is set to V2_0, chaincodes deployed under the v1.x lifecycle keep running with the same endorsement policy. The next update to one of them must use the v2.x lifecycle to package, install, approve and commit. (docs/source/upgrade_to_newest_version.md)
14. Upgrading from a prior v2.x release to v2.5 needs no special steps beyond upgrading the components. On its first start, each v2.5 peer rebuilds some internal indexes for managing private data. (docs/source/upgrade_to_newest_version.md)

## Lifecycle

- Before upgrading peers from v1.4.x: vendor the Go chaincode shim. The v2.x ccenv image no longer vendors it automatically. The docs recommend Go modules, and say chaincode that uses Go modules without vendored dependencies has been supported since v2.0. (docs/source/upgrade_to_newest_version.md)
- Before upgrading peers from v1.4.x: if the shim was not vendored, the old v1.4 chaincode images still work after the peer upgrade, but the docs call this a risky state. Either upgrade the chaincode on all peers and on the channel, or set the peer environment variables to use the v1.4 ccenv image, which the docs say should still work with a v2.x peer. (docs/source/upgrade_to_newest_version.md)
- Before upgrading peers from v1.4.x: `NewLogger()` has been removed from the Go chaincode shim. Chaincode that used it must use its own logging mechanism. (docs/source/upgrade_to_newest_version.md)
- Before upgrading peers from v1.4.x: Node.js chaincode written with the v1.4 libraries must be updated before upgrading to Fabric v2.4 or v2.5, because those libraries cannot run on Node.js 16 or Node.js 18. (docs/source/upgrade_to_newest_version.md)
- Before upgrading peers from v1.4.x: the new chaincode lifecycle has no automatic Init. Mark that initialization is required with the `--init-required` flag, and send `--isInit` on the `peer chaincode invoke` command. The docs recommend embedding initialization logic in the chaincode in most cases. (docs/source/upgrade_to_newest_version.md)
- Upgrade the orderer nodes one at a time, using the stop, back up, remove and relaunch sequence in Flow. (docs/source/upgrading_your_components.md)
- Upgrade the peers one at a time in a rolling fashion, like the orderer nodes. The peer steps also remove the chaincode containers and images. Verify with a chaincode invoke. (docs/source/upgrading_your_components.md)
- If CouchDB is the state database, upgrade CouchDB at the same time as the peer. Stop CouchDB, back up its data directory, install the latest binaries or update the deployment to a new image, and restart it. (docs/source/upgrading_your_components.md)
- Upgrade the Fabric CA server by following the upgrade section of the Fabric CA user guide, which the upgrade docs link to. That guide is not in the assigned docs. (docs/source/upgrading_your_components.md)
- Upgrade the Node SDK clients after Fabric and Fabric CA. Run `npm install fabric-client@latest` and `npm install fabric-ca-client@latest` in the application's root directory. (docs/source/upgrading_your_components.md)
- To upgrade a Node.js chaincode shim, change the level of `fabric-shim` in the chaincode's package.json, repackage the chaincode, install it on all endorsing peers, and then upgrade the chaincode on the channel. (docs/source/upgrading_your_components.md)
- To upgrade a vendored chaincode shim, update the shim with the same tool that vendored it, repackage the chaincode, install it on every peer that already has it under the same name with a newer version, and run a chaincode upgrade on each channel where it is deployed. (docs/source/upgrading_your_components.md)
- Enable capabilities per channel. Set CH_NAME, CORE_PEER_LOCALMSPID, TLS_ROOT_CA, CORE_PEER_MSPCONFIGPATH and ORDERER_CONTAINER. Then add the Orderer, Channel and Application capabilities with the jq commands in Tutorial, one group at a time. (docs/source/updating_capabilities.md)
- Each capability change follows the channel config update steps that updating_capabilities.md links to as Step 1 (pull and translate the config) and Step 3 (re-encode and submit the config). Those steps are in config_update.md, which is not in the assigned docs. (docs/source/updating_capabilities.md)
- After enabling capabilities, verify the channel with a chaincode invoke on every channel. Nodes that do not understand the new capabilities crash until their binaries are upgraded. (docs/source/updating_capabilities.md)
- Recommended: define orderer endpoints per organization. Create a JSON file with an `OrdererOrgEndpoint` stanza, export the variables listed in the Tutorial, merge the stanza with the jq command, and then follow the config update steps. (docs/source/upgrade_to_newest_version.md)
- Changes to organization orderer endpoints need no extra signatures when every ordering organization edits its own endpoints. The docs say the only signature needed to change parameters inside an organization is an admin of that organization. If a different organization proposes the update, the organization being edited must sign. (docs/source/upgrade_to_newest_version.md)
- Optional: to migrate the network away from the orderer system channel, follow the create_channel_participation page that upgrade.rst links. That page is not in the assigned docs. (docs/source/upgrade.rst)

## Best practices

- Back up the ledger and MSP of each node before its upgrade. The docs say the backup makes recovery much faster than bootstrapping from the genesis block. (docs/source/upgrading_your_components.md)
- Upgrade the ordering nodes before the peers. The docs call this a best practice. A lagging peer can catch up, but if enough ordering nodes go down, the network can effectively cease to function. (docs/source/upgrading_your_components.md)
- For native deployments, replace each node's YAML file (orderer.yaml or core.yaml) with the one from the release artifacts, then port your modified variables over. The docs say this is the recommended way, because it reduces errors. (docs/source/upgrading_your_components.md)
- Keep the environment variable file for each node on disk, so that the upgraded node uses the same variables it was created with. (docs/source/upgrading_your_components.md)
- Upgrade all peers on a channel before enabling the Channel and Application capabilities that enable the new lifecycle. The Channel capability is not strictly required at that point, but the docs say it makes sense to update it then. (docs/source/upgrade_to_newest_version.md)
- Before enabling the Application capability, prepare for the new lifecycle. Add the channel's endorsement policy, such as a majority of organizations, to the channel configuration when you enable capabilities, because the new lifecycle defaults to it. The docs point to the steps for enabling the new lifecycle for the edits. (docs/source/upgrade_to_newest_version.md)
- Make capability changes from a JSON file with jq. The docs call this the recommended way to update channels, because it is scriptable and it prevents typos. Their example is setting Application to `V20` when the intent was `V2_0`, which can make a channel unusable and unrecoverable. (docs/source/updating_capabilities.md)
- Test new capabilities in a non-production setting first. The docs call enabling a channel capability a point of no return. (docs/source/updating_capabilities.md)
- Keep binaries and capability levels at the latest versions. The docs call this a best practice. (docs/source/updating_capabilities.md)
- Set the Application capability to V2_5 only if you need the private data purge feature. If you do not need it, the Application capability can remain at V2_0. Upgrade the peer binaries before setting V2_5. (docs/source/upgrade_to_newest_version.md)
- Upgrade the SDK as part of a general network upgrade. The docs say an SDK is always compatible with equivalent and higher Fabric releases, but a newer SDK may be needed to use newer features. Upgrade Fabric and Fabric CA before upgrading Node SDK clients. (docs/source/upgrade_to_newest_version.md; docs/source/upgrading_your_components.md)
- Define orderer endpoints per organization. The docs say this is required when service discovery uses ordering nodes provided by several organizations, so that clients can provide the correct TLS certificates. (docs/source/upgrade_to_newest_version.md)
- Embed chaincode initialization logic in the chaincode, instead of relying on the lifecycle initialization flag. Initialization state can then be checked in later chaincode calls, and you can call your own initialization functions. (docs/source/upgrade_to_newest_version.md)
- Vendor the Go chaincode shim and upgrade the chaincode before upgrading peers from v1.4. The docs say this approach works with both v1.4.x and v2.x peers. (docs/source/upgrade_to_newest_version.md)

## Tutorial

- The docs do not give separate commands for upgrading to the newest release. They say the node and capability steps are the standard process. The steps below are the docs' commands for the node and capability upgrades. (docs/source/upgrade.rst)
- Upgrade one ordering node. Export `ORDERER_CONTAINER` (the node's container name), `LEDGERS_BACKUP` (a local folder for backups, which you create), and `IMAGE_TAG` (the Fabric version, for example 2.0). Repeat for each node. (docs/source/upgrading_your_components.md)

```shell
docker stop $ORDERER_CONTAINER
docker cp $ORDERER_CONTAINER:/var/hyperledger/production/orderer/ ./$LEDGERS_BACKUP/$ORDERER_CONTAINER
docker rm -f $ORDERER_CONTAINER
docker run -d -v /opt/backup/$ORDERER_CONTAINER/:/var/hyperledger/production/orderer/ \
            -v /opt/msp/:/etc/hyperledger/fabric/msp/ \
            --env-file ./env<name of node>.list \
            --name $ORDERER_CONTAINER \
            hyperledger/fabric-orderer:$IMAGE_TAG orderer
```

- Upgrade one peer. Export `PEER_CONTAINER`, `LEDGERS_BACKUP` and `IMAGE_TAG`. The docs define `IMAGE_TAG` as the Fabric version you are upgrading to. (docs/source/upgrading_your_components.md)

```shell
docker stop $PEER_CONTAINER
docker cp $PEER_CONTAINER:/var/hyperledger/production ./$LEDGERS_BACKUP/$PEER_CONTAINER
CC_CONTAINERS=$(docker ps | grep dev-$PEER_CONTAINER | awk '{print $1}')
if [ -n "$CC_CONTAINERS" ] ; then docker rm -f $CC_CONTAINERS ; fi
CC_IMAGES=$(docker images | grep dev-$PEER | awk '{print $1}')
if [ -n "$CC_IMAGES" ] ; then docker rmi -f $CC_IMAGES ; fi
docker rm -f $PEER_CONTAINER
docker run -d -v /opt/backup/$PEER_CONTAINER/:/var/hyperledger/production/ \
            -v /opt/msp/:/etc/hyperledger/fabric/msp/ \
            --env-file ./env<name of node>.list \
            --name $PEER_CONTAINER \
            hyperledger/fabric-peer:$IMAGE_TAG peer node start
```

- The docs' cleanup lines are inconsistent: the `CC_CONTAINERS` line greps `dev-$PEER_CONTAINER`, while the `CC_IMAGES` line greps `dev-$PEER`. The commands are copied as written. (docs/source/upgrading_your_components.md)
- Moving from v1.4.x, drop the peer databases before the new peer starts. The docs run this command in place of the peer start, with the image tag 2.0 in their example. They say to substitute 2.1 when upgrading to that binary version from the 1.4.x LTS. (docs/source/upgrade_to_newest_version.md)

```shell
docker run --rm -v /opt/backup/$PEER_CONTAINER/:/var/hyperledger/production/ \
            -v /opt/msp/:/etc/hyperledger/fabric/msp/ \
            --env-file ./env<name of node>.list \
            --name $PEER_CONTAINER \
            hyperledger/fabric-peer:2.0 peer node upgrade-dbs
```

- The docs then start the peer with the same mounts and the `hyperledger/fabric-peer:2.0 peer node start` image. In v2.0 and v2.1 with CouchDB, drop the CouchDB database yourself by removing its data volume directory. From v2.2, the peer drops it automatically if CouchDB is configured and started before `upgrade-dbs` runs. (docs/source/upgrade_to_newest_version.md)
- Upgrade the Node SDK clients after Fabric and Fabric CA. (docs/source/upgrading_your_components.md)

```shell
npm install fabric-client@latest
npm install fabric-ca-client@latest
```

- Set the environment variables (`CH_NAME`, `CORE_PEER_LOCALMSPID`, `TLS_ROOT_CA`, `CORE_PEER_MSPCONFIGPATH`, `ORDERER_CONTAINER`), then edit each group with the jq commands. The capability levels sit in `capabilities.json`, and the docs' example sets every group to `V2_0`. If you update as part of an upgrade, set the levels for that release. (docs/source/updating_capabilities.md)

```shell
jq -s '.[0] * {"channel_group":{"groups":{"Orderer": {"values": {"Capabilities": .[1].orderer}}}}}' config.json ./capabilities.json > modified_config.json
jq -s '.[0] * {"channel_group":{"values": {"Capabilities": .[1].channel}}}' config.json ./capabilities.json > modified_config.json
jq -s '.[0] * {"channel_group":{"groups":{"Application": {"values": {"Capabilities": .[1].application}}}}}' config.json ./capabilities.json > modified_config.json
```

- Each jq command produces `modified_config.json`, which is then submitted with the config update steps that updating_capabilities.md links to. Run the Orderer command first, then the Channel command, then the Application command, each as a separate update. (docs/source/updating_capabilities.md)
- Define orderer endpoints per organization. Export `CH_NAME`, `CORE_PEER_LOCALMSPID`, `CORE_PEER_MSPCONFIGPATH`, `TLS_ROOT_CA`, `ORDERER_CONTAINER` and `ORGNAME`. Create `orglevelEndpoints.json` with the `OrdererOrgEndpoint` stanza. Then merge it with the command below. (docs/source/upgrade_to_newest_version.md)

```shell
jq -s ".[0] * {\"channel_group\":{\"groups\":{\"Orderer\": {\"groups\": {\"$ORGNAME\": {\"values\": .[1].${ORGNAME}Endpoint}}}}}}" config.json ./orglevelEndpoints.json > modified_config.json
```

- Verify the capability change with a chaincode invoke on every channel. (docs/source/updating_capabilities.md)

## Reference

- Capability paths: Channel is `/Channel/Capabilities` (JSON path `.channel_group.values.Capabilities`). Orderer is `/Channel/Orderer/Capabilities` (JSON path `.channel_group.groups.Orderer.values.Capabilities`). Application is `/Channel/Application/Capabilities` (JSON path `.channel_group.groups.Application.values.Capabilities`). (docs/source/capability_requirements.rst)
- Default modification policies: the Orderer capability needs a MAJORITY of the Admins of the Orderer group. The Channel capability needs a MAJORITY of the Admins in both the Application and Orderer groups. The Application capability needs a MAJORITY of the Admins in the Application group. (docs/source/updating_capabilities.md)
- Capability levels: Application V2_0 enables the new chaincode lifecycle. Channel V2_0 has no changes and is for consistency. Orderer V2_0 controls `UseChannelCreationPolicyAsAdmins`, which changes how channel creation transactions are validated. Application V2_5 enables purging the history of private data, with a hash kept as evidence. (docs/source/upgrade_to_newest_version.md)
- `capabilities.json` structure: three top-level keys, `channel`, `orderer` and `application`. Each has `mod_policy` set to `Admins`, a `value` with `capabilities` (for example `V2_0`), and `version` set to `"0"`. (docs/source/updating_capabilities.md)
- Capability environment variables: `CH_NAME`, `CORE_PEER_LOCALMSPID`, `TLS_ROOT_CA`, `CORE_PEER_MSPCONFIGPATH` and `ORDERER_CONTAINER`. (docs/source/updating_capabilities.md)
- Node upgrade variables: `ORDERER_CONTAINER`, `LEDGERS_BACKUP` and `IMAGE_TAG` for orderers. `PEER_CONTAINER`, `LEDGERS_BACKUP` and `IMAGE_TAG` for peers. `IMAGE_TAG` is the Fabric version you upgrade to, for example 2.0. (docs/source/upgrading_your_components.md)
- Default ledger paths: `/var/hyperledger/production/` for peers and `/var/hyperledger/production/orderer` for ordering nodes. A backup may skip the `stateLeveldb`, `historyLeveldb` and `chains/index` folders under `/var/hyperledger/production/ledgersData`, at the cost of a slower recovery. (docs/source/upgrading_your_components.md)
- CouchDB: the state database data is kept in CouchDB, so a CouchDB backup must always be older than the peer backup. If CouchDB is behind, the peer rebuilds the state database to the current block height. (docs/source/upgrading_your_components.md)
- Peer environment variables named in the docs: CORE_PEER_TLS_ENABLED, CORE_PEER_GOSSIP_USELEADERELECTION, CORE_PEER_GOSSIP_ORGLEADER, CORE_PEER_PROFILE_ENABLED, CORE_PEER_TLS_CERT_FILE, CORE_PEER_TLS_KEY_FILE, CORE_PEER_TLS_ROOTCERT_FILE, CORE_PEER_ID, CORE_PEER_ADDRESS, CORE_PEER_LISTENADDRESS, CORE_PEER_CHAINCODEADDRESS, CORE_PEER_CHAINCODELISTENADDRESS, CORE_PEER_GOSSIP_BOOTSTRAP, CORE_PEER_GOSSIP_EXTERNALENDPOINT and CORE_PEER_LOCALMSPID. (docs/source/upgrading_your_components.md)
- Orderer environment variables named in the docs: ORDERER_GENERAL_LISTENADDRESS, ORDERER_GENERAL_GENESISMETHOD, ORDERER_GENERAL_GENESISFILE, ORDERER_GENERAL_LOCALMSPID, ORDERER_GENERAL_LOCALMSPDIR, ORDERER_GENERAL_TLS_ENABLED, ORDERER_GENERAL_TLS_PRIVATEKEY, ORDERER_GENERAL_TLS_CERTIFICATE, ORDERER_GENERAL_TLS_ROOTCAS, ORDERER_GENERAL_CLUSTER_CLIENTCERTIFICATE, ORDERER_GENERAL_CLUSTER_CLIENTPRIVATEKEY and ORDERER_GENERAL_CLUSTER_ROOTCAS. (docs/source/upgrading_your_components.md)
- Images named in the docs: `hyperledger/fabric-orderer:$IMAGE_TAG` and `hyperledger/fabric-peer:$IMAGE_TAG`. (docs/source/upgrading_your_components.md)
- Node.js runtime for the Fabric chaincode images: the v2.2 fabric-nodeenv image used Node.js 12, v2.4 uses Node.js 16 and v2.5 uses Node.js 18. For the v1.4 libraries, the supported Node.js runtime is v8. The docs say they are not formally supported on later versions but can work on them. (docs/source/upgrade_to_newest_version.md)
- Chaincode lifecycle flags: `--init-required` marks that initialization is required. `--isInit` is passed to `peer chaincode invoke`. (docs/source/upgrade_to_newest_version.md)
- Orderer endpoint stanza: the key is `OrdererOrgEndpoint`. Its `Endpoints` value has `mod_policy` set to `Admins` and a `value` with `addresses`. The docs' example address is `127.0.0.1:30000`. (docs/source/upgrade_to_newest_version.md)
- Recommitting message: `[lockbasedtxmgr] CommitLostBlock -> INFO 041 Recommitting block [1000] to state database`, logged every 1000th block during the database rebuild. (docs/source/upgrade_to_newest_version.md)
- Application capability V2_0 and the lifecycle: chaincodes deployed under the v1.x lifecycle keep the same endorsement policy after V2_0 is set, and the new lifecycle defaults to the channel's endorsement policy. (docs/source/upgrade_to_newest_version.md)

## Others

- Pitfall: once a capability level is enabled, old binaries cannot process the channel. Even after the capability is disabled, the old binaries cannot pass the block that enabled it. (docs/source/updating_capabilities.md)
- Pitfall: ordering nodes do not understand or validate Application capabilities. They accept any level, and the peers then crash. A corrected config cannot fix this, because the faulty config block stays on the ledger and still crashes peers that process it. (docs/source/updating_capabilities.md)
- Crash rule: after enabling the Channel or Application capability, peers below v2.x crash. After enabling the Channel capability, orderers below v2.x crash. The docs say the crash is intentional, because the node cannot safely take part in the channel. (docs/source/upgrade_to_newest_version.md)
- Crash rule: a binary that does not understand a newly enabled capability crashes until it is upgraded. (docs/source/updating_capabilities.md)
- Pitfall: a peer started after a v1.4.x to v2.x upgrade without dropping its databases returns an error. Use `peer node upgrade-dbs` before the start. (docs/source/upgrade_to_newest_version.md)
- Version note: v2.5 added the Application capability V2_5 for purging private data history. Upgrading from v2.x to v2.5 needs no special considerations. (docs/source/upgrade_to_newest_version.md)
- Version note: the docs say you can upgrade directly from the v1.4.x LTS release to the v2.2.x or v2.5.x LTS release. Rolling upgrades from v1.4.x to v2.0 are supported. (docs/source/whatsnew.rst)
- Version note: the fabric-samples repository has no script that upgrades a sample network from the previous release, unlike earlier releases. (docs/source/upgrade.rst)
- Unsupported item: v1.4 Node.js chaincode libraries. Not labeled deprecated in the docs. The docs say these libraries are not supported and will no longer get updates. Migrate to a v2.x Node.js chaincode library. (docs/source/upgrade_to_newest_version.md)
- Legacy item: the system channel process. Not labeled deprecated in the docs. The docs say that since v2.3 using a system channel is the legacy process, and they point to channel participation for the newer process. (docs/source/capability_requirements.rst)
- Removed item: `NewLogger()` in the Go chaincode shim has been removed. It is not labeled deprecated in the docs. (docs/source/upgrade_to_newest_version.md)
- Legacy image: the v1.4 ccenv image can rebuild chaincode images for a v2.x peer, per the docs, but it is a fallback. (docs/source/upgrade_to_newest_version.md)
- Doc defect, copied as written: the peer chaincode container cleanup greps `dev-$PEER_CONTAINER`, while the image cleanup greps `dev-$PEER`. (docs/source/upgrading_your_components.md)
- Doc defect, copied as written: backups are copied to `./$LEDGERS_BACKUP/$CONTAINER`, but the `docker run` commands mount `/opt/backup/$CONTAINER/`. The paths match only if `LEDGERS_BACKUP` is `/opt/backup`. (docs/source/upgrading_your_components.md)
- The database rebuild example uses the image tag 2.0. The docs give no 2.5 example for that step. (docs/source/upgrade_to_newest_version.md)
- The Node SDK commands in the docs install `fabric-client` and `fabric-ca-client` with the `@latest` tag, as written above. (docs/source/upgrading_your_components.md)
- Pointer: the version table for v2.0 to v2.5 is in overview-and-versions.md. (docs/source/whatsnew.rst)
- Pointer: node upgrade steps are in upgrading_your_components.md, and channel capability steps are in updating_capabilities.md. Both link to the config update steps. (docs/source/upgrading_your_components.md; docs/source/updating_capabilities.md)
