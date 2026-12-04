# Fabric Gateway, Peer Event Services, and the First Application

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- Fabric Gateway is a service introduced in Hyperledger Fabric v2.4 peers. It gives a simplified, minimal API for submitting transactions. (docs/source/gateway.md)
- The gateway runs inside a peer and takes over work that client SDKs did before, such as gathering endorsements from peers of several organizations. (docs/source/gateway.md)
- From Fabric v2.4, client applications should use a Fabric Gateway client API in Go, Node, or Java. These APIs keep the high-level programming model first introduced in Fabric v1.4. (docs/source/gateway.md)
- The gateway manages five steps: evaluate, endorse, submit, wait for commit status events, and receive chaincode events. (docs/source/gateway.md)
- The client APIs use organization and contract abstractions, not peer and chaincode. The doc says the gateway API is not an admin API. (docs/source/gateway.md)
- Peer channel-based event services let a client receive block events as blocks are committed to a peer's ledger. (docs/source/peer_event_services.rst)
- A client can request block events from a starting block number. This lets it receive earlier events, or resume after an application or peer restart or a lost connection. (docs/source/peer_event_services.rst)
- Each transaction may carry one chaincode event, which the called chaincode emits. Block events include these chaincode events. (docs/source/peer_event_services.rst)
- Fabric client SDKs use the peer event services and expose block and chaincode events through higher-level APIs. (docs/source/peer_event_services.rst)
- The Asset Transfer (basic) sample has two parts: a client application that calls transactions, and a smart contract that implements them on the ledger. (docs/source/write_first_app.rst)

## Flow

- Evaluate: the gateway invokes a chaincode function on one peer and returns the result to the client. The doc describes this as typically a query that makes no ledger update. (docs/source/gateway.md)
- Evaluate, peer choice: the gateway prefers a peer in its own organization with the highest ledger block height. If no such peer is available, it chooses a peer from another organization. (docs/source/gateway.md)
- Endorse: the gateway gathers enough endorsement responses to satisfy the combined signature policies. It returns a prepared transaction envelope to the client for signing. (docs/source/gateway.md)
- Submit: the gateway sends the signed transaction envelope to the ordering service to commit. (docs/source/gateway.md)
- Commit status: the client waits for a commit status event. The event gives the commit status code, which shows whether the transaction was validated or invalidated. (docs/source/gateway.md)
- Combined call: the client APIs combine endorse, submit, and commit status into one blocking `SubmitTransaction` call. The individual actions can also be called separately. (docs/source/gateway.md)
- Policy source: the endorsement policy applied to a transaction depends on the invoked chaincode function. It is determined at chaincode runtime and cannot necessarily be derived by static analysis. (docs/source/gateway.md)
- Chaincode policy: the policy that channel members agreed to when they approved the chaincode definition. If the function invokes another chaincode, both policies must be satisfied. (docs/source/gateway.md)
- Collection policy: when the function writes to a private data collection, that collection's endorsement policy overrides the chaincode policy for the state. A read from a collection is limited to the collection's member organizations. (docs/source/gateway.md)
- State-based policy: a key-level policy for an individual state. It overrides the chaincode or collection policy for private data states. It is stored on the ledger and can be updated by new transactions. (docs/source/gateway.md)
- Endorsement step 1: the gateway selects the endorsing peer from its own organization, identified by MSP ID, with the highest ledger block height. The doc assumes the client trusts all peers in that organization. (docs/source/gateway.md)
- Endorsement step 2: the proposal is simulated on the selected peer. The simulation records the accessed states and the endorsement policies to combine. (docs/source/gateway.md)
- Endorsement step 3: the recorded policy information is assembled into a `ChaincodeInterest` protobuf structure. It is passed to the discovery service, which derives an endorsement plan. (docs/source/gateway.md)
- Endorsement step 4: the gateway asks the organizations required by the plan for endorsements. For each organization it asks the available peer with the highest block height. (docs/source/gateway.md)
- Discovery dependency: the gateway uses the discovery service for peer and orderer connection details and for the endorsement combinations. Discovery must stay enabled wherever the gateway is enabled. (docs/source/gateway.md)
- Transient private data: the gateway limits endorsers to the members of the collection being accessed. If that limit cannot satisfy the endorsement policy, the gateway returns an error. It does not forward the private data to other organizations. (docs/source/gateway.md)
- Named endorsers: the client can name the endorsing organizations. The gateway then selects the available endorsing peer with the highest block count from each named organization. (docs/source/gateway.md)
- Named endorsers that fail the policy: the transaction may still be endorsed and submitted, but all channel peers invalidate it at validation and commit. The invalid transaction is recorded on the ledger, and its updates are not written to any state database. (docs/source/gateway.md)
- Retry on node failure: the gateway retries when a peer or ordering node is unavailable. It tries another qualifying node in the same organization. (docs/source/gateway.md)
- Retry on endorsement failure: if an organization fails to endorse a proposal, another one is selected. If an organization fails entirely, a group of organizations that satisfies the endorsement policy is targeted. (docs/source/gateway.md)
- Retry limit: the gateway stops only when no combination of available peers satisfies the endorsement policy. It tries every combination of endorsing peers once. (docs/source/gateway.md)
- Errors: for an error from an external peer or ordering node, the gateway returns the error, the endpoint, and the organization (MSP ID) in the `Details` field. An empty `Details` field means the error came from the gateway peer. (docs/source/gateway.md)
- Event registration: the client sends an envelope that contains a deliver seek info message. The message sets the start and stop positions and the seek behavior. (docs/source/peer_event_services.rst)
- Seek behavior: the seek behavior is either to block until the block is ready or to fail if it is not ready. (docs/source/peer_event_services.rst)
- Event delivery: the service sends `DeliverResponse` messages. Each message carries a status, plus a block, a block with private data, or a filtered block, depending on the service. (docs/source/peer_event_services.rst)
- Status: a failure returns the matching failure code. Otherwise the service returns `200 - SUCCESS` after it has sent everything the seek info requested. (docs/source/peer_event_services.rst)
- Event authorization: the event services accept requests from identities of the same organization and from other organizations as defined by the channel configuration. By default they use the Channel Readers policy. (docs/source/peer_event_services.rst)
- Filtered block contents: a filtered block carries the channel ID, the block number, and the filtered transactions. Each filtered transaction has its transaction ID, its type (for example `ENDORSER_TRANSACTION` or `CONFIG`), and its validation code. (docs/source/peer_event_services.rst)
- Filtered chaincode events: a filtered transaction action holds filtered chaincode actions. Each holds the chaincode event with its payload nilled out. (docs/source/peer_event_services.rst)

## Lifecycle

- Setup step 1, gRPC connection: create a gRPC connection to the gateway endpoint. Use the TLS certificate of the signing certificate authority, so the gateway's TLS certificate can be verified. (docs/source/write_first_app.rst)
- Setup step 1, endpoint match: the endpoint address must match the address in the gateway's TLS certificate. The sample sets an override gRPC option so the localhost address is read as the gateway's configured hostname. (docs/source/write_first_app.rst)
- Setup step 1, reuse: the doc says to keep the gRPC connection and reuse it for all interactions with the gateway, because creating one has significant overhead. (docs/source/write_first_app.rst)
- Setup step 2, Gateway connection: a Gateway connection needs three things: the gRPC connection, a client identity, and a signing implementation. (docs/source/write_first_app.rst)
- Setup step 2, hash: specify the hash algorithm explicitly, because signing implementations can have different hash requirements. (docs/source/write_first_app.rst)
- Setup step 3, network and contract: `getNetwork(channelName)` returns the network, which the doc calls analogous to a channel. `getContract(chaincodeName)` returns the default contract in the chaincode. (docs/source/write_first_app.rst)
- Setup step 3, named contract: when a chaincode package has several smart contracts, pass the smart contract name as the second argument to `getContract`. (docs/source/write_first_app.rst)
- Setup step 4, initial data: right after deployment the ledger is empty. The sample calls `InitLedger` with `submitTransaction` to populate it. (docs/source/write_first_app.rst)
- Change: the docs do not describe a procedure for changing the identity or the endpoint of an existing gateway connection. (docs/source/write_first_app.rst)
- Event registration: the SeekInfo message sets the start and stop positions. To send events indefinitely, set the stop position to `MAXINT64`. (docs/source/peer_event_services.rst)
- Event removal: the event service doc does not describe a step that cancels a registration. (docs/source/peer_event_services.rst)
- Teardown: bring the test network down with `./network.sh down` when finished. The doc says this brings down the certificate authorities, peers, and ordering nodes, all ledger data is lost, and a repeat run starts from a clean initial state. (docs/source/write_first_app.rst)

## Best practices

- Use a Fabric Gateway client API (Go, Node, or Java) for new client applications. The docs say client applications should use these APIs starting with Fabric v2.4. (docs/source/gateway.md)
- The combined `SubmitTransaction` call supports submission with a single line of code. The individual actions support more flexible application patterns. (docs/source/gateway.md)
- Use `evaluateTransaction` for a read-only query. The transaction is not sent to the ordering service, and no ledger update occurs. (docs/source/write_first_app.rst)
- Use `submitAsync` when the application should do other work while the transaction commits. It returns after the endorsed transaction is submitted to ordering, before the commit. (docs/source/write_first_app.rst)
- Wait for commit status events after a submit. They let the client confirm the commit and read the validation or invalidation code. (docs/source/gateway.md)
- Application clients should listen for commit events on peers even after the ordering service acknowledges receipt. The doc says a Raft ordering service can lose a transaction after acknowledging receipt. (docs/source/orderer/ordering_service.md)
- Applications should also tolerate a timeout in which the transaction is not committed in the configured time. The doc says resubmitting, or collecting a new set of endorsements, may be desirable, depending on the application. (docs/source/orderer/ordering_service.md)
- Keep one gRPC connection to the gateway and reuse it for all calls. (docs/source/write_first_app.rst)
- Connect to a gateway in the same organization as the client identity. If that organization hosts no gateway, use a trusted gateway in another organization. (docs/source/write_first_app.rst)
- For private data passed as transient data, the client should explicitly define the endorsing organizations. The doc says this applies when the transient-data restriction would not satisfy the endorsement policy. (docs/source/gateway.md)
- `DeliverFiltered` is intended for networks where the peer owners want external clients to receive primarily information about their transactions and the status of those transactions. (docs/source/peer_event_services.rst)
- `Deliver` sends entire committed blocks. Chaincode events are in the `ChaincodeActionPayload` of each transaction. (docs/source/peer_event_services.rst)
- `DeliverWithPrivateData` sends the same data as `Deliver`, and also the private data from collections the client's organization is authorized to access. (docs/source/peer_event_services.rst)
- The doc presents the Fabric Gateway application API as the way to receive block events from all committed blocks and chaincode events from successfully committed transactions. Legacy application SDKs use the deliver service. (docs/source/peer_event_services.rst)
- Specify the hash algorithm explicitly, as the sample does with `hash.sha256` in TypeScript, `hash.SHA256` in Go, and `Hash.SHA256` in Java. (docs/source/write_first_app.rst)

## Tutorial

- Launch the test network from `fabric-samples/test-network`. Run `./network.sh down` first if a network is running, then run `./network.sh up createChannel -c mychannel -ca`. (docs/source/write_first_app.rst)
- The `-ca` flag brings up three certificate authorities (Orderer, Org1, Org2) instead of using cryptogen. The network has two peers and an ordering service. (docs/source/write_first_app.rst)
- Deploy the TypeScript smart contract with `./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-typescript/ -ccl typescript`. (docs/source/write_first_app.rst)
- For Go, the doc uses `-ccp ../asset-transfer-basic/chaincode-go/ -ccl go`. For Java, it uses `-ccp ../asset-transfer-basic/chaincode-java/ -ccl java`. (docs/source/write_first_app.rst)
- The deploy script uses the chaincode lifecycle: it packages, installs, queries the installed chaincode, approves for Org1 and Org2, and commits. (docs/source/write_first_app.rst)
- A successful deploy ends with the line `Committed chaincode definition for chaincode 'basic' on channel 'mychannel':`. (docs/source/write_first_app.rst)
- Prepare the TypeScript app: `cd asset-transfer-basic/application-gateway-typescript`, then `npm install`. (docs/source/write_first_app.rst)
- Prepare the Go app: `cd asset-transfer-basic/application-gateway-go`. Its dependencies are listed in `go.mod`, and the doc gives no separate install command for Go. (docs/source/write_first_app.rst)
- Prepare the Java app: `cd asset-transfer-basic/application-gateway-java`, then `./gradlew build`. (docs/source/write_first_app.rst)
- Run the app from the `asset-transfer-basic/application-gateway-(typescript, go, java)` directory: `npm start` for TypeScript, `go run .` for Go, and `./gradlew run` for Java. (docs/source/write_first_app.rst)
- Connection endpoint: `localhost:7051` for TypeScript and Java, and `dns:///localhost:7051` for Go. The host override is `peer0.org1.example.com`. (docs/source/write_first_app.rst)
- Identity: the client identity is the Org1 user's X.509 certificate, with MSP ID `Org1MSP`. The signer uses that user's private key. (docs/source/write_first_app.rst)
- Get the contract: `network.getContract(chaincodeName)`. Pass the smart contract name as a second argument to target one contract in a package. (docs/source/write_first_app.rst)
- Populate the ledger: `contract.submitTransaction('InitLedger')` endorses, submits to ordering, and waits for the commit. (docs/source/write_first_app.rst)
- Query all assets: `contract.evaluateTransaction('GetAllAssets')` is read-only and does not send the transaction to ordering. (docs/source/write_first_app.rst)
- Result format: transaction function results are always returned as bytes. The app must decode them, here as a UTF-8 JSON string. (docs/source/write_first_app.rst)
- Create an asset: `contract.submitTransaction("CreateAsset", assetId, "yellow", "5", "Tom", "1300")`. (docs/source/write_first_app.rst)
- Argument order: the arguments must match the smart contract's expected sequence, which is ID, Color, Size, Owner, AppraisedValue. (docs/source/write_first_app.rst)
- Transfer an asset: `submitAsync()` returns after successfully submitting the endorsed transaction. The app then calls `commit.getStatus()` to wait for the commit. (docs/source/write_first_app.rst)
- Read the updated asset: `contract.evaluateTransaction('ReadAsset', assetId)`. (docs/source/write_first_app.rst)
- Error example: the sample app submits an `UpdateAsset` transaction for an asset ID that does not exist. Endorsement fails with gRPC status `ABORTED`, and the peer reports `chaincode response 500, the asset asset70 does not exist`. (docs/source/write_first_app.rst)
- Error types: the doc says a `submitTransaction` failure may raise several error types, each showing the point in the submit flow where the error occurred. The API reference lists the types per language. (docs/source/write_first_app.rst)
- Retry guidance: the doc says `UNAVAILABLE` or `DEADLINE_EXCEEDED` suggests the gateway was not reachable or a timely response was not received, so retrying might be appropriate. (docs/source/write_first_app.rst)
- Clean up: run `./network.sh down`. It brings down the certificate authorities, peers, and ordering nodes, and all ledger data is lost. (docs/source/write_first_app.rst)

## Reference

| Item | Stated meaning | Source |
|---|---|---|
| `Evaluate` | Invokes a chaincode function on one peer and returns the result. Typically a query with no ledger update. | (docs/source/gateway.md) |
| `Endorse` | Gathers enough endorsements for the combined policies. Returns a prepared envelope for signing. | (docs/source/gateway.md) |
| `Submit` | Sends the signed envelope to the ordering service. | (docs/source/gateway.md) |
| `SubmitTransaction` | Single blocking call that combines Endorse, Submit, and commit status. | (docs/source/gateway.md) |
| `peer.gateway.endorsementTimeout` | Limits the wait for `Evaluate` and `Endorse` gRPC requests to external peers. Overridable in the gateway section of the peer `core.yaml`. | (docs/source/gateway.md) |
| `peer.gateway.broadcastTimeout` | Limits the wait for `Submit` connections to ordering nodes. Overridable in the gateway section of the peer `core.yaml`. | (docs/source/gateway.md) |
| Client timeouts | The client API sets default and per-call timeouts for each gateway method. | (docs/source/gateway.md) |
| Default timeout values | The doc does not state default values. | (docs/source/gateway.md) |
| `Details` field | Error, endpoint, and MSP ID from an external node. Empty when the error came from the gateway peer. | (docs/source/gateway.md) |
| Gateway languages | Go, Node (TypeScript/JavaScript), and Java. | (docs/source/gateway.md) |
| `Deliver` | Sends entire committed blocks. Chaincode events are in each transaction's `ChaincodeActionPayload`. | (docs/source/peer_event_services.rst) |
| `DeliverWithPrivateData` | Same as `Deliver`, plus private data from collections the client's organization can access. | (docs/source/peer_event_services.rst) |
| `DeliverFiltered` | Sends minimal filtered blocks. Chaincode events are in `FilteredChaincodeAction`. | (docs/source/peer_event_services.rst) |
| `SeekOldest`, `SeekNewest` | Helper variables for the oldest and the newest block on the ledger. | (docs/source/peer_event_services.rst) |
| Stop position `MAXINT64` | Sends events indefinitely. | (docs/source/peer_event_services.rst) |
| Mutual TLS | When enabled on the peer, the TLS certificate hash must be set in the envelope's channel header. | (docs/source/peer_event_services.rst) |
| Default event authorization | Channel Readers policy. | (docs/source/peer_event_services.rst) |
| Chaincode event API, Go | `Network.ChaincodeEvents`. | (docs/source/peer_event_services.rst) |
| Chaincode event API, Node.js | `getChaincodeEvents`. | (docs/source/peer_event_services.rst) |
| Sample channel and chaincode | Channel `mychannel`, chaincode `basic`. | (docs/source/write_first_app.rst) |
| Sample peer endpoint | `localhost:7051`, with host override `peer0.org1.example.com`. | (docs/source/write_first_app.rst) |
| Sample identity | MSP ID `Org1MSP`, SHA-256 hash. | (docs/source/write_first_app.rst) |
| `./network.sh up` arguments and flags | `createChannel`, `-c mychannel`, `-ca`. | (docs/source/write_first_app.rst) |
| `./network.sh deployCC` example flags | `-ccn basic`, `-ccp ../asset-transfer-basic/chaincode-typescript/`, `-ccl typescript`. | (docs/source/write_first_app.rst) |

## Others

- Version note: the Fabric Gateway was introduced in Fabric v2.4 peers. (docs/source/gateway.md)
- Version note: from Fabric v2.4, the Fabric Gateway service is installed and enabled on each peer by default. (docs/source/peers/peers.md)
- Version note: Gateway SDKs are v1.0.0 for Go, Node, and Java. (docs/source/peers/peers.md)
- Version note: client applications built with Fabric v2.3 or earlier SDKs continue to run in Fabric v2.4. (docs/source/peers/peers.md)
- Pitfall: the payload of chaincode events is not included in filtered blocks. (docs/source/peer_event_services.rst)
- Pitfall: without listening for transaction events, the application does not know whether the transaction was ordered, validated, and committed. (docs/source/txflow.rst)
- Pitfall: the doc says an `ABORTED` status with an Endorse error means the failure occurred during endorsement, after the application reached the gateway. (docs/source/write_first_app.rst)
- Pitfall: with named endorsers, a transaction that fails the policy is still ordered and then invalidated, so it stays on the ledger. (docs/source/gateway.md)
- Terminology: the doc describes a Network as analogous to a channel. (docs/source/write_first_app.rst)
