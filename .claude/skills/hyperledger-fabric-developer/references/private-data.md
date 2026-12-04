# Private data collections (PDC)

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- A private data collection (PDC) lets a defined subset of organizations on a channel endorse, commit, or query private data without creating a separate channel. (docs/source/private-data/private-data.md)
- A collection combines two elements: the private data itself, sent peer-to-peer by gossip only to authorized organizations and stored in a private state database on their peers, and a hash of that data, which is endorsed, ordered, and written to the ledger of every peer on the channel. (docs/source/private-data/private-data.md)
- The ordering service does not see the private data. Only the private data hashes go through ordering. (docs/source/private_data_tutorial.rst)
- Collections are defined explicitly in the chaincode definition. Every chaincode also has an implicit private data namespace reserved for each organization, so an organization can store its own private data without a definition. (docs/source/private-data/private-data.md)
- Implicit organization collections suit data that belongs to one organization, such as asset details it owns or its approval of a step in a multi-party process. (docs/source/private-data/private-data.md)
- The secured asset transfer tutorial shows the pattern: the asset properties sit in the owning organization's implicit collection, and a transfer must be endorsed by peers from both buyer and seller. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)
- A collection definition sets which organizations may hold the data, how widely it is disseminated at endorsement, when it is purged, who may read and write it, and an optional collection-level endorsement policy. (docs/source/private-data-arch.rst)
- Purge removes private data from peers so that chaincode queries, block events, and peer pull requests no longer return it. The on-chain hash stays behind as immutable evidence. (docs/source/private-data/private-data.md)
- A collection can also purge automatically when its data has not been modified for a configured number of blocks, set by `blockToLive`. (docs/source/private-data-arch.rst)

## Flow

- Step 1: The client sends a proposal to a target peer, which manages the submission. The private data, or the data used to produce it, travels in the proposal's `transient` field. The client can name the endorsing organizations, or let the gateway pick endorsers from the authorized organizations of the affected collections. (docs/source/private-data/private-data.md)
- Step 2: The endorsing peers simulate the transaction, keep the private data in a local transient data store, and disseminate it by gossip to authorized peers according to the collection policy. (docs/source/private-data/private-data.md)
- Step 3: Each endorsing peer returns a proposal response with the endorsed read/write set. The set holds public data and a hash of each private key and value. No private data goes back to the target peer or the client. (docs/source/private-data/private-data.md)
- Step 4: The target peer checks that the responses match, assembles the endorsements into a transaction, and sends it to ordering. Every peer validates the hashes without seeing the private data. (docs/source/private-data/private-data.md)
- Step 5: At block commit, an authorized peer checks its transient store. If the data is missing, it pulls the data from another authorized peer, validates it against the hashes in the block, moves it to its private state database, and deletes the transient copy. (docs/source/private-data/private-data.md)
- Dissemination: `maxPeerCount` is the maximum number of other authorized peers that each endorsing peer tries to reach. `requiredPeerCount` is the minimum. If the endorsing peer cannot reach that many, it returns an error to the client. (docs/source/private-data-arch.rst)
- Pull window: a peer that lacks the data at commit pulls it for the period set by `peer.gossip.pvtData.pullRetryThreshold` in `core.yaml`. (docs/source/private-data-arch.rst)
- Missing data: if the pull does not succeed in time, the peer commits the transaction without the data. That peer cannot endorse later transactions that reference the missing data, and a chaincode query for a missing key receives an error. (docs/source/private-data-arch.rst)
- Reconciliation: a peer added to a collection later, or a peer that missed data during a network failure, periodically fetches the missing data. The keys `peer.gossip.pvtData.reconciliationEnabled` and `peer.gossip.pvtData.reconcileSleepInterval` control it. (docs/source/private-data-arch.rst)
- Purge timing: purged data leaves the state database at every block commit. Historical values stay in the private database until the next purge interval, which `ledger.pvtdataStore.purgeInterval` sets. (docs/source/private-data-arch.rst)

## Lifecycle

- Step 1, define: write a collection definition JSON file. It is an array of collection objects, and each object uses the properties listed in Reference. (docs/source/private_data_tutorial.rst)
- Step 2, approve: each organization approves the chaincode definition with the peer CLI and passes the file with `--collections-config`. The collection definition must be identical for every required channel member. (docs/source/private-data-arch.rst)
- Step 3, commit: `peer lifecycle chaincode commit` carries the same `--collections-config` flag and commits the chaincode definition, with its collections, to the channel. (docs/source/private_data_tutorial.rst)
- Step 4, effective: the collections become effective when the chaincode definition is committed to the channel. (docs/source/private-data-arch.rst)
- Step 5, use: chaincode reads and writes with `GetPrivateData(collection, key)` and `PutPrivateData(collection, key, value)`. One chaincode can reference several collections. (docs/source/private-data-arch.rst)
- Change: to update a collection or add one, submit a new chaincode definition with the new collection configuration. The configuration must include a definition for each existing collection. (docs/source/private-data-arch.rst)
- Change limits: you can add collections, add members, or change other properties, but you cannot change a collection's name or its `blockToLive`. (docs/source/private-data-arch.rst)
- Change timing: an update takes effect when a peer commits the block that holds the updated chaincode definition. (docs/source/private-data-arch.rst)
- Removal: collections cannot be deleted, because earlier private data hashes may remain on the blockchain. (docs/source/private-data-arch.rst)
- Implicit collections do not need to be defined explicitly. Their name has the form `_implicit_org_<MSPID>`, for example `_implicit_org_Org1MSP`. (docs/source/private-data-arch.rst)
- Indexes: for an explicit collection, package CouchDB indexes in `META-INF/statedb/couchdb/collections/<collection_name>/indexes`. (docs/source/private-data-arch.rst)

## Best practices

- Use channels when entire transactions and ledgers must stay confidential within a set of organizations. Use collections when transactions must be shared among organizations but only some of them should see part or all of the data. (docs/source/private-data/private-data.md)
- Use collections when transaction data must be kept from ordering service nodes, because collection data moves peer-to-peer and not through blocks. (docs/source/private-data/private-data.md)
- Prefer a few collections, such as one per organization or one per pair of organizations, and share data with other collections when needed. Many multilateral collections multiply the definitions you must maintain. (docs/source/private-data/private-data.md)
- Use implicit organization collections when you want per-organization storage without defining it in the chaincode. (docs/source/private-data-arch.rst)
- With `memberOnlyRead` or `memberOnlyWrite` set to `true`, peers enforce membership automatically. Set one to `false` when you need finer control in chaincode, for example so that certain clients from non-member organizations can create data in a collection. (docs/source/private-data-arch.rst)
- Avoid a `requiredPeerCount` of `0`. The docs say it "would typically not be recommended", because private data can be lost if the endorsing peers become unavailable. (docs/source/private-data-arch.rst)
- Use a collection-level `endorsementPolicy` to restrict writers to the distribution policy members. Without it, organizations named in the chaincode-level endorsement policy can endorse write-only transactions to the collection. (docs/source/private-data-arch.rst)
- Pass private data in the `transient` field, which is excluded from the channel transaction. Keep private data out of the main part of the proposal, because the proposal is stored on the blockchain. (docs/source/private-data-arch.rst)
- Keep private data out of a write's proposal response payload, because that payload becomes part of the transaction that every channel member can read. A read-only function may return private data to the requesting client. (docs/source/private-data-arch.rst)
- Salt predictable private data: concatenate a random value with the key, include it in the value, and pass it in the transient field, so that a brute-force hash match is not realistic. (docs/source/private-data-arch.rst)
- Use `PurgePrivateData`, not `DelPrivateData`, to remove data from every peer that has access. `DelPrivateData` leaves the history in the peer's private database. (docs/source/private-data-arch.rst)
- Use key-based and key-range queries on implicit collections. The docs advise against JSON queries there, because implicit collections cannot have CouchDB indexes. (docs/source/private-data-arch.rst)
- Do not combine a range or JSON query with an update in one transaction. Reading single keys with `GetPrivateData` in the same transaction as `PutPrivateData` is allowed. (docs/source/private-data-arch.rst)
- Verify shared data against the on-chain hash with `GetPrivateDataHash()`, which non-member peers can call. (docs/source/private-data/private-data.md)
- To share data out of band, send the key and value to the other party. The receiver hashes them and compares the result with the on-chain hash. (docs/source/private-data/private-data.md)
- To share data with another collection, pass the value in the transient field, check its hash with `GetPrivateDataHash()`, and write it to the other organization's collection. (docs/source/private-data/private-data.md)
- To require a counterparty's pre-approval, have chaincode check a pre-approval key in their collection with `GetPrivateDataHash()`. The docs say that starting with v2.0, collection-level endorsement policies make this pattern more powerful. (docs/source/private-data/private-data.md)
- To specify which organizations must endorse transactions that share or transfer private data, use state-based (key-level) endorsement with `SetPrivateDataValidationParameter()`. (docs/source/private-data/private-data.md)
- To restrict reads in chaincode, check the submitter with `GetCreator()`, or with the CID library's `GetID()` or `GetMSPID()`, before returning data. (docs/source/private-data/private-data.md)
- Configure cross-organization gossip: set anchor peers on the channel and `CORE_PEER_GOSSIP_EXTERNALENDPOINT` on each peer. The docs say both are required for cross-organization communication. (docs/source/private-data/private-data.md)
- Deploy the same collection definition file on every organization that uses the chaincode, including an organization that belongs to no collection. (docs/source/private_data_tutorial.rst)

## Tutorial

Asset transfer private data sample (`docs/source/private_data_tutorial.rst`). It uses `assetCollection`, `Org1MSPPrivateCollection`, and `Org2MSPPrivateCollection` on the Fabric test network with CAs and CouchDB.

- Start a clean test network with CAs and CouchDB. (docs/source/private_data_tutorial.rst)

```bash
cd fabric-samples/test-network
./network.sh down
./network.sh up createChannel -ca -s couchdb
```

- Deploy the chaincode and its collection file with the test network script. (docs/source/private_data_tutorial.rst)

```bash
./network.sh deployCC -ccn private -ccp ../asset-transfer-private-data/chaincode-go/ -ccl go -ccep "OR('Org1MSP.peer','Org2MSP.peer')" -cccg ../asset-transfer-private-data/chaincode-go/collections_config.json
```

- The script logs print the approve and commit commands. Both carry `--collections-config`. (docs/source/private_data_tutorial.rst)

```bash
peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name private --version 1.0 --collections-config ../asset-transfer-private-data/chaincode-go/collections_config.json --signature-policy "OR('Org1MSP.member','Org2MSP.member')" --package-id $CC_PACKAGE_ID --sequence 1 --tls --cafile $ORDERER_CA
peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name private --version 1.0 --sequence 1 --collections-config ../asset-transfer-private-data/chaincode-go/collections_config.json --signature-policy "OR('Org1MSP.member','Org2MSP.member')" --tls --cafile $ORDERER_CA --peerAddresses localhost:7051 --tlsRootCertFiles $ORG1_CA --peerAddresses localhost:9051 --tlsRootCertFiles $ORG2_CA
```

- Register and enroll the owner (Org1) with the Org1 CA. Set `FABRIC_CA_CLIENT_HOME` to the Org1 CA admin's MSP, enroll the identity into its own msp folder, then copy the Node OU `config.yaml` into that folder. (docs/source/private_data_tutorial.rst)

```bash
export PATH=${PWD}/../bin:${PWD}:$PATH
export FABRIC_CFG_PATH=$PWD/../config/
export FABRIC_CA_CLIENT_HOME=${PWD}/organizations/peerOrganizations/org1.example.com/
fabric-ca-client register --caname ca-org1 --id.name owner --id.secret ownerpw --id.type client --tls.certfiles "${PWD}/organizations/fabric-ca/org1/tls-cert.pem"
fabric-ca-client enroll -u https://owner:ownerpw@localhost:7054 --caname ca-org1 -M "${PWD}/organizations/peerOrganizations/org1.example.com/users/owner@org1.example.com/msp" --tls.certfiles "${PWD}/organizations/fabric-ca/org1/tls-cert.pem"
cp "${PWD}/organizations/peerOrganizations/org1.example.com/msp/config.yaml" "${PWD}/organizations/peerOrganizations/org1.example.com/users/owner@org1.example.com/msp/config.yaml"
```

- The buyer uses the same pattern with the Org2 CA. The docs run `fabric-ca-client register --caname ca-org2 --id.name buyer --id.secret buyerpw --id.type client`, then `fabric-ca-client enroll -u https://buyer:buyerpw@localhost:8054 --caname ca-org2`, with the `ca-org2` TLS certificate path. (docs/source/private_data_tutorial.rst)
- Create an asset as the owner. Set the owner's environment (`CORE_PEER_LOCALMSPID="Org1MSP"`, the owner MSP path, `CORE_PEER_ADDRESS=localhost:7051`), then invoke `CreateAsset`. The appraised value goes to `Org1MSPPrivateCollection`. An endorsement from Org1 alone satisfies both endorsement policies. (docs/source/private_data_tutorial.rst)

```bash
export ASSET_PROPERTIES=$(echo -n "{\"objectType\":\"asset\",\"assetID\":\"asset1\",\"color\":\"green\",\"size\":20,\"appraisedValue\":100}" | base64 | tr -d \\n)
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n private -c '{"function":"CreateAsset","Args":[]}' --transient "{\"asset_properties\":\"$ASSET_PROPERTIES\"}"
```

- Query as an authorized Org1 peer. `ReadAsset` returns the public asset fields. `ReadAssetPrivateDetails` on `Org1MSPPrivateCollection` returns the appraised value. The docs show the second result as `{"assetID":"asset1","appraisedValue":100}`. (docs/source/private_data_tutorial.rst)

```bash
peer chaincode query -C mychannel -n private -c '{"function":"ReadAsset","Args":["asset1"]}'
peer chaincode query -C mychannel -n private -c '{"function":"ReadAssetPrivateDetails","Args":["Org1MSPPrivateCollection","asset1"]}'
```

- Query as an Org2 peer. Switch to the buyer's environment (`CORE_PEER_LOCALMSPID="Org2MSP"`, the buyer MSP path, `CORE_PEER_ADDRESS=localhost:9051`). `ReadAsset` succeeds because Org2 is a member of `assetCollection`. (docs/source/private_data_tutorial.rst)

```bash
export CORE_PEER_LOCALMSPID="Org2MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org2.example.com/users/buyer@org2.example.com/msp
export CORE_PEER_ADDRESS=localhost:9051
peer chaincode query -C mychannel -n private -c '{"function":"ReadAsset","Args":["asset1"]}'
```

- Org2 cannot read Org1's appraisal. The query on `Org1MSPPrivateCollection` fails with `endorsement failure during query` and the message `tx creator does not have read access permission on privatedata`, because `memberOnlyRead` is `true`. The same query on `Org2MSPPrivateCollection` returns an empty response, which the docs read as the private details not existing in the buyer's collection. (docs/source/private_data_tutorial.rst)
- Agree on the price as the buyer. Org2 runs `AgreeToTransfer` with the appraised value in the transient field `asset_value`. The agreed value is stored in Org2's private data collection. (docs/source/private_data_tutorial.rst)

```bash
export ASSET_VALUE=$(echo -n "{\"assetID\":\"asset1\",\"appraisedValue\":100}" | base64 | tr -d \\n)
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n private -c '{"function":"AgreeToTransfer","Args":[]}' --transient "{\"asset_value\":\"$ASSET_VALUE\"}"
```

- Transfer as the owner. Switch back to the owner's environment. The owner reads the buyer's identity with `ReadTransferAgreement`, then runs `TransferAsset` with the asset ID and the buyer's MSP ID in the transient field `asset_owner`. The chaincode compares both appraisal hashes with `GetPrivateDataHash()`. On a match, it moves ownership to the buyer, deletes the appraisal from the former owner's collection, and removes the transfer agreement from `assetCollection`. (docs/source/private_data_tutorial.rst)

```bash
export ASSET_OWNER=$(echo -n "{\"assetID\":\"asset1\",\"buyerMSP\":\"Org2MSP\"}" | base64 | tr -d \\n)
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n private -c '{"function":"TransferAsset","Args":[]}' --transient "{\"asset_owner\":\"$ASSET_OWNER\"}" --peerAddresses localhost:7051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
```

- After the transfer, `ReadAsset` shows the buyer's identity as owner. A `ReadAssetPrivateDetails` query on `Org1MSPPrivateCollection` returns an empty result. (docs/source/private_data_tutorial.rst)
- Purge the buyer's appraisal. `Org2MSPPrivateCollection` has `blockToLive` set to `3`. Org2 then creates three more assets, `asset2`, `asset3`, and `asset4`, each in its own block. The docs read the private data logs to track block height, with the command below, which names `peer0.org1.example.com` as written. After three new blocks the appraisal is purged, and the same query returns an empty response. (docs/source/private_data_tutorial.rst)

```bash
docker logs peer0.org1.example.com 2>&1 | grep -i -a -E 'private|pvt|privdata'
```

- Index private data: package CouchDB indexes in `META-INF/statedb/couchdb/collections/<collection_name>/indexes` alongside the chaincode. (docs/source/private_data_tutorial.rst)
- Clean up: `./network.sh down` brings down the CAs, peers, and orderer, and all ledger data is lost. (docs/source/private_data_tutorial.rst)

Secured asset transfer sample (`docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md`). Each asset is a non-fungible token. Its ID is a hash of its immutable properties, and its owner is recorded on the channel.

- Start the network and deploy the secured sample. The deploy command passes no collection definition file (`-cccg`). (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)

```bash
./network.sh up createChannel -c mychannel
./network.sh deployCC -ccn secured -ccp ../asset-transfer-secured-agreement/chaincode-go/ -ccl go -ccep "OR('Org1MSP.peer','Org2MSP.peer')"
```

- Create the asset as Org1. The asset properties include a random `salt`, and travel in the transient field `asset_properties`. The `CreateAsset` return value is the asset ID, which is the hash of the properties. The details stay in Org1's implicit collection. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)
- Only the owning organization may change the public description. Org2's attempt to change it fails with `a client from Org2MSP cannot update the description of an asset owned by Org1MSP`. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)
- Agree on the sale. Org1 runs `AgreeToSell` with a `trade_id` and price 110. Org2 runs `AgreeToBuy` with price 100, so the two disagree on purpose. A transfer then fails with `failed transfer verification`, and the message says the buyer has not agreed to the passed trade ID and price. Org1 reruns `AgreeToSell` at price 100, and the docs then show the record listing Org2MSP as owner. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)
- Transfer the asset. The `TransferAsset` call targets the peers of both organizations, because both must endorse the transfer. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)

```bash
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n secured -c "{\"function\":\"TransferAsset\",\"Args\":[\"$ASSET_ID\",\"Org2MSP\"]}" --transient "{\"asset_price\":\"$ASSET_PRICE\"}" --peerAddresses localhost:7051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" --peerAddresses localhost:9051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"
```

- After the transfer, the record names Org2 as owner. The asset details now sit only in Org2's implicit collection. Org2 can then change the public description, for example to `This asset is not for sale`. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)
- Clean up with `./network.sh down`, which deletes the ledger data created in the tutorial. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)

## Reference

Collection definition properties (`docs/source/private-data-arch.rst`). The docs state no default for any of these properties.

| Property | What the docs state | Source |
|---|---|---|
| `name` | Name of the collection. Application-defined names cannot start with an underscore. | docs/source/private-data-arch.rst |
| `policy` | Distribution policy: which organizations' peers may retrieve and persist the data, in `Signature` policy syntax with each member in an `OR` list. For read/write transactions it must cover a broader set of organizations than the endorsement policy. | docs/source/private-data-arch.rst |
| `requiredPeerCount` | Minimum number of authorized peers that each endorsing peer must disseminate to before it signs. `0` means no distribution is required. | docs/source/private-data-arch.rst |
| `maxPeerCount` | Maximum number of other authorized peers each endorsing peer tries to distribute to. `0` means no distribution at endorsement, so commit-time pulls go to the endorsers. | docs/source/private-data-arch.rst |
| `blockToLive` | Number of blocks the data lives in the private database before purge. `0` means never purge. It cannot be updated. | docs/source/private-data-arch.rst |
| `memberOnlyRead` | `true` makes peers enforce that only member-organization clients read the data. A non-member read ends the invocation with an error. `false` allows finer control in chaincode. Since v1.4. | docs/source/private-data-arch.rst |
| `memberOnlyWrite` | `true` makes peers enforce that only member-organization clients write the data from chaincode. `false` allows finer control in chaincode. Since v2.0. | docs/source/private-data-arch.rst |
| `endorsementPolicy` | Optional collection-level endorsement policy that overrides the chaincode-level policy. It takes a `signaturePolicy` or a `channelConfigPolicy` reference. It may match the distribution `policy` or differ from it. | docs/source/private-data-arch.rst |

Collection object `assetCollection` from the tutorial's `collections_config.json` example (docs/source/private_data_tutorial.rst):

```json
{
"name": "assetCollection",
"policy": "OR('Org1MSP.member', 'Org2MSP.member')",
"requiredPeerCount": 1,
"maxPeerCount": 1,
"blockToLive":1000000,
"memberOnlyRead": true,
"memberOnlyWrite": true
}
```

Implicit organization collections (`docs/source/private-data-arch.rst`):

| Aspect | What the docs state | Source |
|---|---|---|
| Name | `_implicit_org_<MSPID>`, for example `_implicit_org_Org1MSP`, passed as the collection parameter. | docs/source/private-data-arch.rst |
| Policies | Dissemination and endorsement policy is the organization itself. | docs/source/private-data-arch.rst |
| Not available | `memberOnlyRead`, `memberOnlyWrite`, and `blockToLive`. Private data in an implicit collection is never purged automatically. | docs/source/private-data-arch.rst |
| Dissemination keys | Set in `core.yaml`: `peer.gossip.pvtData.implicitCollectionDisseminationPolicy.requiredPeerCount` and `peer.gossip.pvtData.implicitCollectionDisseminationPolicy.maxPeerCount`. | docs/source/private-data-arch.rst |
| Indexes | CouchDB indexes cannot be associated with an implicit collection. | docs/source/private-data-arch.rst |

Chaincode APIs for private data (shim functions, as the docs name them):

| API | What the docs state | Source |
|---|---|---|
| `PutPrivateData(collection, key, value)` / `GetPrivateData(collection, key)` | Write and read a key in a named collection. | docs/source/private-data-arch.rst |
| `GetTransient()` | Reads the `transient` field of the proposal. That field is excluded from the channel transaction. | docs/source/private-data-arch.rst |
| `GetPrivateDataHash()` | Reads the hash of a key, so non-member peers can verify data. Available starting in v1.4.2. | docs/source/private-data/private-data.md |
| `DelPrivateData` | Deletes the key from state. The history remains in the private database. | docs/source/private-data-arch.rst |
| `PurgePrivateData` | Removes the private data from every peer that has access. Available starting in Fabric v2.5. | docs/source/private-data-arch.rst |
| `SetPrivateDataValidationParameter()` | Used for state-based (key-level) endorsement. The docs use it to name the organizations that must endorse transactions that share or transfer private data. | docs/source/private-data/private-data.md |
| `GetPrivateDataByRange(collection, startKey, endKey string)` | Key-range query on a collection. | docs/source/private-data-arch.rst |
| `GetPrivateDataByPartialCompositeKey(collection, objectType string, keys []string)` | Composite-key query on a collection. | docs/source/private-data-arch.rst |
| `GetPrivateDataQueryResult(collection, query string)` | JSON query. The docs say it applies with explicit collections and the CouchDB state database. | docs/source/private-data-arch.rst |
| `GetCreator()`, CID `GetID()`, `GetMSPID()` | Identify the submitting client for access checks in chaincode. | docs/source/private-data/private-data.md |

Purge and dissemination settings:

| Setting | What the docs state | Source |
|---|---|---|
| `ledger.pvtdataStore.purgeInterval` (peer `core.yaml`) | Purge requests are processed at this block interval. Default purges every 100 blocks. Set to `1` to process every block. | docs/source/private-data-arch.rst |
| `peer.gossip.pvtData.transientstoreMaxBlockRetention` (peer `core.yaml`) | Uncommitted private data is purged from the transient store after this many blocks. No default is stated. | docs/source/private-data-arch.rst |
| `peer.gossip.pvtData.pullRetryThreshold` (peer `core.yaml`) | Time window for pulling private data from authorized peers at commit. No default is stated. | docs/source/private-data-arch.rst |
| `peer.gossip.pvtData.reconciliationEnabled`, `peer.gossip.pvtData.reconcileSleepInterval` (peer `core.yaml`) | Control periodic reconciliation of missing private data. No default is stated. | docs/source/private-data-arch.rst |
| `CORE_PEER_GOSSIP_EXTERNALENDPOINT` (environment) | Set on each peer to bootstrap cross-organization gossip. | docs/source/private-data/private-data.md |
| `--collections-config` (CLI flag) | Path to the collection definition file, passed to `approveformyorg` and `commit`. | docs/source/private_data_tutorial.rst |

## Others

- Capability requirement, quoted exactly from the docs: "The ``PurgePrivateData`` chaincode API is available starting in Fabric v2.5. To ensure that all peers are at v2.5 or later, the application capability ``V2_5`` or higher must be set in the channel's configuration before using the feature." (docs/source/private-data-arch.rst)
- Version notes stated by the docs: `memberOnlyRead` since v1.4 and `memberOnlyWrite` since v2.0. Collection-based access control was enforced for peers only until v1.3. (docs/source/private-data-arch.rst)
- Version notes: the chaincode lifecycle that the tutorial uses was introduced in Fabric v2.0. The docs point to the v1.4 tutorial for the previous lifecycle model. (docs/source/private_data_tutorial.rst)
- Version note: implicit organization collections start in v2.0. (docs/source/private-data-arch.rst)
- Version note: collection-level endorsement policies start in v2.0. (docs/source/private-data/private-data.md)
- Version note: private data reconciliation works only on peers running v1.4 or later. (docs/source/private-data-arch.rst)
- Pitfall: `DelPrivateData` leaves the history in the private database. That history is still returned in block events and to peers that are catching up. (docs/source/private-data-arch.rst)
- Pitfall: after a purge, the state database deletes the value at every block commit, but historical values stay in the private database until the next purge interval. (docs/source/private-data-arch.rst)
- Pitfall: when a peer is missing private data, range and JSON queries may return a subset of the results. Clients can query several peers and compare the results. (docs/source/private-data-arch.rst)
- Pitfall: a chaincode invocation that both runs a range or JSON query and updates private data returns an error. The docs suggest splitting the query and the update into two functions when the application tolerates changes between them. (docs/source/private-data-arch.rst)
- Pitfall: collections cannot be deleted, and `blockToLive` cannot be updated. A collection update goes through a chaincode definition update, and that update must include a definition for each existing collection. (docs/source/private-data-arch.rst)
- Pitfall: predictable private data, such as a transaction dollar amount, can be guessed by brute-forcing its hash, so add a random salt. (docs/source/private-data-arch.rst)
- Pitfall: private data queries must come from a client whose org ID matches the peer's org ID, which must match the asset owner's org ID. (docs/source/secured_asset_transfer/secured_private_asset_transfer_tutorial.md)
- Database note: the docs say either LevelDB or CouchDB may be used with collections. The tutorial uses CouchDB to demonstrate indexes. (docs/source/private_data_tutorial.rst)
