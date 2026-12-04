# Chaincode lifecycle and deployment to a channel

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- The Fabric chaincode lifecycle is a process that lets multiple organizations agree on how a chaincode will be operated before it can be used on a channel. It was introduced in the v2.0 release. (docs/source/chaincode_lifecycle.md)
- An endorsement policy says which organizations must execute a chaincode to validate a transaction. Channel members use the lifecycle to agree on that endorsement policy. (docs/source/deploy_chaincode.md)
- The chaincode definition governs a chaincode. Each organization approves it as a vote on the parameters it accepts. The parameters must be consistent across organizations: Name, Version, Sequence, Endorsement Policy, Collection Configuration, ESCC/VSCC plugins, and Initialization. (docs/source/chaincode_lifecycle.md)
- Name is what applications use to invoke the chaincode. Version is an indicator for coordinating logic updates, and the peer does not check it. Sequence counts how many times the chaincode was defined on the channel: 1 for the first approval and commit, then incremented for each upgrade or definition update. (docs/source/chaincode_lifecycle.md)
- The endorsement policy can be a string passed to the CLI or a reference to a policy in the channel config. The default is `Channel/Application/Endorsement`, which defaults to a majority of organizations in the channel. (docs/source/chaincode_lifecycle.md)
- Collection Configuration is the path to a private data collection definition file. ESCC/VSCC Plugins name a custom endorsement or validation plugin. (docs/source/chaincode_lifecycle.md)
- Initialization means that, for chaincode using the low level shim API, an `Init` function must be called before other invokes. With `--init-required` Fabric ensures `Init` is invoked before any other function and only once. (docs/source/chaincode_lifecycle.md)
- The Package Identifier is also part of an organization's approved definition. It does not need to be the same for all organizations, and an organization can approve without a package ID. The definition committed to the channel does not include the package ID. (docs/source/chaincode_lifecycle.md)
- A chaincode package is a `.tar.gz` file with two files and no directory: `metadata.json` and `code.tar.gz` holding the chaincode files. The package label is a succinct human readable description. (docs/source/chaincode_lifecycle.md)
- The package ID returned by install is the package label combined with a hash of the package. Every peer generates the same package ID for the same package. (docs/source/deploy_chaincode.md)
- The `peer lifecycle chaincode` subcommand lets administrators package a chaincode, install it, approve a definition for their organization, and commit it to a channel. The subcommands are package, install, queryinstalled, getinstalledpackage, calculatepackageid, approveformyorg, queryapproved, checkcommitreadiness, commit, and querycommitted. (docs/source/commands/peerlifecycle.md)
- The `peer chaincode` command performs chaincode operations on a peer: install, instantiate, invoke, list, package, query, signpackage, and upgrade. Invoke and query are used in the new lifecycle tutorial. The doc does not label each subcommand, so install, instantiate, upgrade, list, package, and signpackage are treated here as the old lifecycle: know for migration, never for new work. (docs/source/commands/peerchaincode.md)
- The peerlifecycle doc points to the `peer chaincode` reference for readers who want the old lifecycle to install and instantiate a chaincode. (docs/source/commands/peerlifecycle.md)
- The new lifecycle needs the `Channel` and `Application` capabilities of application channels at V2_0. (docs/source/enable_cc_lifecycle.md)

## Flow

- Four steps let channel members agree. Not every organization completes each step: package (one organization or each), install (every organization that will endorse or query), approve (every organization that will use the chaincode), and commit (one organization). (docs/source/chaincode_lifecycle.md)
- Package: use the Fabric peer binaries, the Node Fabric SDK, or a tool such as GNU tar, with a package label. A third party tool must produce the format in the Definition section. The peer binaries and SDKs create that format automatically. (docs/source/chaincode_lifecycle.md)
- Install: a Peer Administrator installs the package on every peer that will execute and endorse transactions. The peer builds the chaincode and returns a build error if there is a problem. Install returns the package identifier, which links an installed package to an approved definition. Save it. (docs/source/chaincode_lifecycle.md)
- Approve: an Organization Administrator submits the approval to the ordering service, which distributes it to all peers. The approved definition is stored in a collection available to all peers of the organization, so one approval per organization is enough. (docs/source/chaincode_lifecycle.md)
- Approve, from the tutorial: the command targets one peer, and the approval reaches the other peers of the organization by gossip. The identity must have an admin role, and a client user cannot approve a definition. (docs/source/deploy_chaincode.md)
- Commit: the commit proposal goes to peers of channel members. They query the definition approved for their organization and endorse it if their organization approved it. The transaction then goes to the ordering service, which commits the definition to the channel. It is submitted as the Organization Administrator. (docs/source/chaincode_lifecycle.md)
- The number of organizations that must approve is set by the `Channel/Application/LifecycleEndorsement` policy, a majority by default. It is separate from the chaincode endorsement policy, so a majority still must approve even if the chaincode policy needs only one or two signatures. (docs/source/chaincode_lifecycle.md)
- `checkcommitreadiness` returns successfully if a later commit is expected to succeed and shows which organizations approved the definition given in the command. (docs/source/commands/peerlifecycle.md)
- In the tutorial, `commit` waits for the peers' validation before returning. The peers validate whether enough organizations approved the definition. (docs/source/deploy_chaincode.md)
- Start: the doc says the chaincode container launches on all peers where the chaincode is installed after the definition is committed, and may take a few minutes. A figure caption says the first invoke on each peer starts the container. (docs/source/chaincode_lifecycle.md)
- If `Init` was requested in the definition, the first invoke must call `Init`, and it is subject to the chaincode endorsement policy. (docs/source/chaincode_lifecycle.md)
- Upgrade uses the same process: repackage, install, approve a new definition with sequence incremented by one, and commit. There is no separate upgrade command. (docs/source/chaincode_lifecycle.md)
- Ledger state is not version specific. State created before an upgrade stays usable, and a definition change is fine if the upgraded chaincode tolerates both the old and new data definitions, for example by adding an optional JSON field. (docs/source/chaincode_lifecycle.md)
- If the new definition changes the version, a new container launches with the upgraded code. If only the definition changed and the version did not, the container stays the same and `Init` is not invoked again. (docs/source/chaincode_lifecycle.md)

## Lifecycle

- Old lifecycle, know for migration, never for new work: "You will not be able to use the old lifecycle to install, instantiate, or update a chaincode on channels with V2_0 capabilities enabled." The doc adds that chaincode installed with the previous lifecycle can still be invoked after V2_0 is enabled. (docs/source/chaincode_lifecycle.md)
- Setup, in order: package, install on each peer, `queryinstalled` to get the package ID, approve for each organization, `checkcommitreadiness`, commit, `querycommitted`, then invoke. (docs/source/deploy_chaincode.md)
- Setup for an upgraded v1.4.x network: the new lifecycle needs channel configuration updates. The doc lists three steps per channel: get the latest channel config, create a modified config, and create a config update transaction. (docs/source/enable_cc_lifecycle.md)
- Enable step 1: raise the `Channel` and `Application` capabilities to V2_0. Then add the `Endorsement` policy to each peer organization, and add the `LifecycleEndorsement` and `Endorsement` policies to the `Application` group. (docs/source/enable_cc_lifecycle.md)
- Enable step 2 (optional): set the lifecycle ACLs. Changes to `Channel/Application` need the policy for modifying it, a `MAJORITY` of the peer organizations by default. (docs/source/enable_cc_lifecycle.md)
- Enable step 3: make sure `_lifecycle: enable` is in the enabled system chaincodes of the peer `core.yaml`. A new packaged `core.yaml` already has it under `chaincode/system`. (docs/source/enable_cc_lifecycle.md)
- Change, upgrade the binaries: repackage, install the new package (a new package ID is created), approve a definition with the new version, new package ID, and sequence plus one, then commit. Until the commit the previous chaincode keeps running. (docs/source/chaincode_lifecycle.md)
- Change, update only the endorsement policy: approve a definition with the new policy and sequence plus one, and commit. No repackage, no reinstall, no `Init`, and no container restart. (docs/source/chaincode_lifecycle.md)
- Change, join a channel: a new organization installs the package and approves the definition already committed. It does not need to be committed again. With the default endorsement policy, the policy updates to include the new organization automatically. (docs/source/chaincode_lifecycle.md)
- Change, correct a mistake: an organization can approve a new definition with any sequence number or version, for example to match what was committed or to fix an approval or packaging error. (docs/source/chaincode_lifecycle.md)
- Removal: the docs in this group describe no command that uninstalls a package, withdraws an approval, or removes a committed definition. Tutorial cleanup stops Logspout and brings the test network down. (docs/source/deploy_chaincode.md)

## Best practices

- Package a chaincode once and install the same package on every peer of an organization. To make sure all organizations run the same code, one organization packages and sends the package to the others out of band. (docs/source/chaincode_lifecycle.md)
- Include the chaincode name and version in the package label. (docs/source/deploy_chaincode.md)
- Have all channel members approve before committing. With default policies only a majority must approve, but an organization that did not approve cannot endorse. (docs/source/deploy_chaincode.md)
- You can run `checkcommitreadiness` before `commit` to see which organizations approved. Use the same flags as the approval but without `--package-id`. (docs/source/deploy_chaincode.md)
- When committing, target peers from enough organizations to satisfy the lifecycle policy with `--peerAddresses`. Because approval is distributed within each organization, any peer of a channel member works. (docs/source/deploy_chaincode.md)
- The default endorsement policy follows channel membership. It requires a majority of channel members present when the transaction is submitted, so adding or removing organizations changes the requirement automatically. (docs/source/deploy_chaincode.md)
- Use `--signature-policy` or `--channel-config-policy` to set a custom endorsement policy. Signature policy example: `"AND ('Org1MSP.peer','Org2MSP.peer')"`. Channel config policy example: `Channel/Application/Admins`. (docs/source/commands/peerlifecycle.md)
- Set `LifecycleEndorsement` to a signature policy when a select group of organizations should govern the channel's business logic, or when many Idemix organizations, which cannot approve definitions, could block a majority. (docs/source/chaincode_lifecycle.md)
- Approve without installing when an organization does not use the chaincode but must help satisfy `LifecycleEndorsement`. It approves the same parameters but leaves out the package ID. (docs/source/chaincode_lifecycle.md)
- Different organizations may approve different package IDs, which lets each install organization specific business logic or integration code over the same endorsement policy and namespace. (docs/source/chaincode_lifecycle.md)
- One package can back several chaincodes on a channel by approving and committing several definitions, each with a different chaincode name and, if wanted, a different endorsement policy. (docs/source/chaincode_lifecycle.md)
- Initialization, `Init` via lifecycle versus in chaincode: the doc says most scenarios should embed initialization logic in the chaincode. Chaincode functions can check initialization state like any other state, and you are not limited to a single initialization function. (docs/source/chaincode_lifecycle.md)
- With the Fabric contract API you need no `Init` method, but you can still use `--init-required` and pass `--isInit` on a call to any function after each version increment. (docs/source/chaincode_lifecycle.md)
- Increase the version only when you upgrade the binaries. Always increment the sequence by one for a new definition, and use `querycommitted` to find the last committed sequence. (docs/source/deploy_chaincode.md)
- Optional troubleshooting aid: run Logspout through `monitordocker.sh` to see logs of short lived chaincode containers in one window. (docs/source/deploy_chaincode.md)
- Edit channel configuration with a JSON file and `jq`. The doc calls it scriptable and the recommended process. (docs/source/enable_cc_lifecycle.md)
- The CLI invoke needs one `--peerAddresses` per endorser, because the CLI does not use the Fabric Gateway peer. (docs/source/deploy_chaincode.md)

## Tutorial

- Start the test network from a known state. (docs/source/deploy_chaincode.md)

```bash
cd fabric-samples/test-network
./network.sh down
./network.sh up createChannel
```

- Optional: stream logs of all containers in a second terminal. (docs/source/deploy_chaincode.md)

```bash
./monitordocker.sh fabric_test
```

- Package the Go chaincode. First vendor dependencies in `asset-transfer-basic/chaincode-go`, then package from `test-network`. Use `--lang node` for JavaScript and TypeScript, with `npm install` instead of vendoring. The binaries need version 2.0.0 or later. (docs/source/deploy_chaincode.md)

```bash
GO111MODULE=on go mod vendor
export PATH=${PWD}/../bin:$PATH
export FABRIC_CFG_PATH=$PWD/../config/
peer version
peer lifecycle chaincode package basic.tar.gz --path ../asset-transfer-basic/chaincode-go/ --lang golang --label basic_1.0
```

- Install on the Org1 peer as the Org1 admin. (docs/source/deploy_chaincode.md)

```bash
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp
export CORE_PEER_ADDRESS=localhost:7051
peer lifecycle chaincode install basic.tar.gz
```

- Install on the Org2 peer as the Org2 admin. The install command returns any build errors. (docs/source/deploy_chaincode.md)

```bash
export CORE_PEER_LOCALMSPID="Org2MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp
export CORE_PEER_ADDRESS=localhost:9051
peer lifecycle chaincode install basic.tar.gz
```

- Find the package ID and save it. The ID differs on every setup, so use the value from your own output. (docs/source/deploy_chaincode.md)

```bash
peer lifecycle chaincode queryinstalled
export CC_PACKAGE_ID=basic_1.0:69de748301770f6ef64b42aa6bb6cb291df20aa39542c3ef94008615704007f3
```

- Approve as Org2 with the current Org2 environment, then switch the variables to Org1 and approve again with the same command. Sequence is 1 because this is the first definition. (docs/source/deploy_chaincode.md)

```bash
peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name basic --version 1.0 --package-id $CC_PACKAGE_ID --sequence 1 --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
```

- Check readiness, then commit as an organization admin, targeting a peer of each organization. (docs/source/deploy_chaincode.md)

```bash
peer lifecycle chaincode checkcommitreadiness --channelID mychannel --name basic --version 1.0 --sequence 1 --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" --output json
peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name basic --version 1.0 --sequence 1 --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" --peerAddresses localhost:7051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" --peerAddresses localhost:9051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"
```

- Readiness output is a JSON map of approvals. Then confirm the commit. (docs/source/deploy_chaincode.md)

```json
{
	"Approvals": {
		"Org1MSP": true,
		"Org2MSP": true
	}
}
```

```bash
peer lifecycle chaincode querycommitted --channelID mychannel --name basic --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
```

- Invoke and query. The invoke must target enough peers to meet the chaincode endorsement policy. (docs/source/deploy_chaincode.md)

```bash
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n basic --peerAddresses localhost:7051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" --peerAddresses localhost:9051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt" -c '{"function":"InitLedger","Args":[]}'
peer chaincode query -C mychannel -n basic -c '{"Args":["GetAllAssets"]}'
```

- Upgrade, condensed: package the JavaScript version with a new label, install it as each admin, find the new package ID with `queryinstalled`, approve as each organization with `--version 2.0`, the new package ID, and `--sequence 2`, check readiness, and commit. A successful commit starts the new chaincode right away. (docs/source/deploy_chaincode.md)

```bash
peer lifecycle chaincode package basic_2.tar.gz --path ../asset-transfer-basic/chaincode-javascript/ --lang node --label basic_2.0
peer lifecycle chaincode install basic_2.tar.gz
export NEW_CC_PACKAGE_ID=basic_2.0:1d559f9fb3dd879601ee17047658c7e0c84eab732dca7c841102f20e42a9e7d4
peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name basic --version 2.0 --package-id $NEW_CC_PACKAGE_ID --sequence 2 --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
```

- Clean up. (docs/source/deploy_chaincode.md)

```bash
docker stop logspout
docker rm logspout
./network.sh down
```

- Enable the new lifecycle on an upgraded network, peer organization edit: add the organization `Endorsement` policy from `enable_lifecycle.json`. The doc supplies `CH_NAME`, `ORGNAME`, `TLS_ROOT_CA`, `CORE_PEER_MSPCONFIGPATH`, `CORE_PEER_LOCALMSPID`, and `ORDERER_CONTAINER`, and then follows the config update steps. (docs/source/enable_cc_lifecycle.md)

```bash
jq -s ".[0] * {\"channel_group\":{\"groups\":{\"Application\": {\"groups\": {\"$ORGNAME\": {\"policies\": .[1].${ORGNAME}Policies}}}}}}" config.json ./enable_lifecycle.json > modified_config.json
```

- Enable the new lifecycle, application channel edit, then the optional ACL edit. (docs/source/enable_cc_lifecycle.md)

```bash
jq -s '.[0] * {"channel_group":{"groups":{"Application": {"policies": .[1].appPolicies}}}}' config.json ./enable_lifecycle.json > modified_config.json
jq -s '.[0] * {"channel_group":{"groups":{"Application": {"values": {"ACLs": {"value": {"acls": .[1].acls}}}}}}}' config.json ./enable_lifecycle.json > modified_config.json
```

## Reference

- Chaincode definition parameters and where the CLI sets them: name `-n/--name`, version `-v/--version`, sequence `--sequence`, endorsement policy `--signature-policy` or `--channel-config-policy`, collections `--collections-config`, plugins `-E/--endorsement-plugin` and `-V/--validation-plugin`, initialization `--init-required`, package `--package-id`. (docs/source/commands/peerlifecycle.md)
- Package contents: `metadata.json` holds JSON with the chaincode language, code path, and package label. Example from the doc: `{"Path":"fabric-samples/asset-transfer-basic/chaincode-go","Type":"golang","Label":"basicv1"}`. (docs/source/chaincode_lifecycle.md)
- Global flags for all `peer lifecycle chaincode` subcommands: `--cafile`, `--certfile`, `--clientauth`, `--connTimeout` (default 3s), `--keyfile`, `-o/--orderer`, `--ordererTLSHostnameOverride`, `--tls`, and `--tlsHandshakeTimeShift`. (docs/source/commands/peerlifecycle.md)
- Flags per `peer lifecycle chaincode` subcommand, each also taking the global flags and `-h`. (docs/source/commands/peerlifecycle.md)

Subcommand flags (docs/source/commands/peerlifecycle.md):

| Subcommand | Flags |
|---|---|
| `package [outputfile]` | `--connectionProfile`, `--label`, `-l/--lang` (default "golang"), `-p/--path`, `--peerAddresses`, `--tlsRootCertFiles` |
| `install` | `--connectionProfile`, `--peerAddresses`, `--targetPeer`, `--tlsRootCertFiles` |
| `queryinstalled` | `--connectionProfile`, `-O/--output`, `--peerAddresses`, `--targetPeer`, `--tlsRootCertFiles` |
| `getinstalledpackage [outputfile]` | `--connectionProfile`, `--output-directory`, `--package-id`, `--peerAddresses`, `--targetPeer`, `--tlsRootCertFiles` |
| `calculatepackageid packageFile` | `--connectionProfile`, `-O/--output`, `--peerAddresses`, `--tlsRootCertFiles` |
| `approveformyorg` | `--channel-config-policy`, `-C/--channelID`, `--collections-config`, `--connectionProfile`, `-E/--endorsement-plugin`, `--init-required`, `-n/--name`, `--package-id`, `--peerAddresses`, `--sequence`, `--signature-policy`, `--tlsRootCertFiles`, `-V/--validation-plugin`, `-v/--version`, `--waitForEvent` (default true), `--waitForEventTimeout` (default 30s) |
| `queryapproved` | `-C/--channelID`, `--connectionProfile`, `-n/--name`, `-O/--output`, `--peerAddresses`, `--sequence`, `--tlsRootCertFiles` |
| `checkcommitreadiness` | same as `approveformyorg` without `--package-id`, `--waitForEvent`, and `--waitForEventTimeout`, and with `-O/--output` |
| `commit` | same as `approveformyorg` without `--package-id` |
| `querycommitted` | `-C/--channelID`, `--connectionProfile`, `-n/--name`, `-O/--output`, `--peerAddresses`, `--tlsRootCertFiles` |

- Meaning of the lifecycle flags: `--init-required` is "Whether the chaincode requires invoking 'init'". `--sequence` is the sequence number of the definition for the channel. `--label` is a human-readable description of the package. `--targetPeer` names the peer to target when using a connection profile. `--output-directory` defaults to the current working directory. (docs/source/commands/peerlifecycle.md)
- `-O/--output`: default is human readable plain text, and `json` is currently the only supported format. `--tlsRootCertFiles` order and number must match `--peerAddresses`. Flags of type stringArray are repeated, not concatenated. (docs/source/commands/peerlifecycle.md)
- `querycommitted` takes an optional chaincode name. With a name it shows one definition and its approvals, and with only a channel it lists all definitions on the channel. (docs/source/commands/peerlifecycle.md)
- `queryapproved` without `--sequence` returns the latest approved definition, which the doc defines as the newer of the currently defined sequence number and the next sequence number. With no package specified the package ID shows empty, and JSON shows `"Unavailable": {}` as the source. (docs/source/commands/peerlifecycle.md)
- JSON output keys of `querycommitted` for one definition: `sequence`, `version`, `endorsement_plugin`, `validation_plugin`, `validation_parameter` (base64 encoded), `collections`, `init_required`, and `approvals`. `queryinstalled` returns `installed_chaincodes` with `package_id`, `label`, and `references`. `calculatepackageid` returns `package_id`. (docs/source/commands/peerlifecycle.md)
- `peer chaincode` global flags the doc lists in prose: `--cafile`, `--certfile`, `--keyfile`, `-o/--orderer` (`<hostname or IP address>:<port>`), `--ordererTLSHostnameOverride`, `--tls`, and `--transient` (transient map in JSON). The per-subcommand help also shows `--clientauth`, `--connTimeout` (default 3s), and `--tlsHandshakeTimeShift`. (docs/source/commands/peerchaincode.md)
- `--ctor` takes a JSON string with key `Args`, or `Function` and `Args`, case insensitive. `{"Args":["GetAllAssets"]}` equals `{"Function":"GetAllAssets", "Args":[]}`. (docs/source/commands/peerchaincode.md)
- Flags per `peer chaincode` subcommand, each also taking the global flags. Old lifecycle rows: know for migration, never for new work. (docs/source/commands/peerchaincode.md)

Subcommand flags (docs/source/commands/peerchaincode.md):

| Subcommand | Flags |
|---|---|
| `invoke` | `-C/--channelID`, `--connectionProfile`, `-c/--ctor` (default "{}"), `-I/--isInit`, `-n/--name`, `--peerAddresses`, `--tlsRootCertFiles`, `--waitForEvent`, `--waitForEventTimeout` (default 30s) |
| `query` | `-C/--channelID`, `--connectionProfile`, `-c/--ctor`, `-x/--hex` (incompatible with `--raw`), `-n/--name`, `--peerAddresses`, `-r/--raw`, `--tlsRootCertFiles` |
| `install` (old lifecycle) | `--connectionProfile`, `-c/--ctor`, `-l/--lang` (default "golang"), `-n/--name`, `-p/--path`, `--peerAddresses`, `--tlsRootCertFiles`, `-v/--version` |
| `instantiate` (old lifecycle) | `-C/--channelID`, `--collections-config`, `--connectionProfile`, `-c/--ctor`, `-E/--escc`, `-l/--lang`, `-n/--name`, `--peerAddresses`, `-P/--policy`, `--tlsRootCertFiles`, `-v/--version`, `-V/--vscc` |
| `upgrade` (old lifecycle) | same as `instantiate` plus `-p/--path` |
| `list` (old lifecycle) | `-C/--channelID`, `--connectionProfile`, `--installed`, `--instantiated`, `--peerAddresses`, `--tlsRootCertFiles` |
| `package [outputfile]` (old lifecycle) | `-s/--cc-package`, `-c/--ctor`, `-i/--instantiate-policy`, `-l/--lang`, `-n/--name`, `-p/--path`, `-S/--sign`, `-v/--version` |
| `signpackage` (old lifecycle) | only `-h`, example `peer chaincode signpackage ccwith1sig.pak ccwith2sig.pak` |

- `peer chaincode invoke -I/--isInit` means "Is this invocation for init (useful for supporting legacy chaincodes in the new lifecycle)". `peer chaincode query` gets the endorsed result and "won't generate transaction". (docs/source/commands/peerchaincode.md)
- To call a function of one contract in a package with several contracts, prefix the function name with the contract name. If you use the contract-api, the name passed to `super("MyContract")` can be that prefix. For example `{ "Args": ["MyContract:methodName", "{}"] }`. (docs/source/commands/peerchaincode.md)
- Policies needed in channel config for the new lifecycle: `LifecycleEndorsement` and `Endorsement`, both ImplicitMeta with rule `MAJORITY Endorsement`. The doc's role value is `'PEER'` if NodeOUs are enabled for the organization and `'MEMBER'` if not. (docs/source/enable_cc_lifecycle.md)
- Lifecycle ACL resources in `enable_lifecycle.json`: `_lifecycle/CheckCommitReadiness`, `_lifecycle/CommitChaincodeDefinition`, `_lifecycle/QueryChaincodeDefinition`, and `_lifecycle/QueryChaincodeDefinitions`. The first two use `/Channel/Application/Writers`. The two query ACLs show Writers in the main file and Readers in the optional ACL section. (docs/source/enable_cc_lifecycle.md)

## Others

- Troubleshooting commit error `chaincode definition not agreed to by this org (Org1MSP)`: run `checkcommitreadiness`. If any organization used a different value for any definition parameter, the commit fails. (docs/source/deploy_chaincode.md)
- Troubleshooting invoke error `chaincode definition for '...' exists, but chaincode is not installed`: the `--package-id` in the approval was probably wrong, so the committed definition is not linked to the installed package. Check `docker ps`, and approve again with the correct package ID. (docs/source/deploy_chaincode.md)
- Troubleshooting `ENDORSEMENT_POLICY_FAILURE` on commit: the commit did not gather enough endorsements for the lifecycle policy. Peers may not have targeted enough organizations, or some organizations may lack the `Endorsement` signature policy that the default `/Channel/Application/Endorsement` policy references in `configtx.yaml`. (docs/source/deploy_chaincode.md)
- Troubleshooting approve error `policy '/Channel/Application/Endorsement' must be defined for channel 'mychannel' before chaincode operations can be attempted`: the channel config lacks the new Fabric 2.0 policies, so add `LifecycleEndorsement` and `Endorsement`. (docs/source/deploy_chaincode.md)
- An organization that did not approve the committed definition, or approved a different one, cannot run the chaincode on its peers. Others can still commit and use it, and transactions are still added to the ledger on that organization's peer. (docs/source/chaincode_lifecycle.md)
- If organizations never agree on one definition, it cannot be committed and nobody can use the chaincode. (docs/source/chaincode_lifecycle.md)
- The doc describes a network without a system channel. It says since v2.3 a system channel is the legacy process, and points to the v2.2 docs for a version that includes it. (docs/source/enable_cc_lifecycle.md)
- The `getinstalledpackage` command retrieves an installed package by its package ID. `calculatepackageid` computes the ID from a packaged file without installing, which helps when several packages share a label or to check whether a package is installed. (docs/source/commands/peerlifecycle.md)
- The `peer lifecycle chaincode install` example text says "you can use the `peer chaincode install` command", and its output shows two different hashes. Treat the command as `peer lifecycle chaincode install`. (docs/source/commands/peerlifecycle.md)
- Version note: the old lifecycle docs for the tutorial are in the v1.4 documentation, which the deploy tutorial links. (docs/source/deploy_chaincode.md)
