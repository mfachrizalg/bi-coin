# Transaction Flow, Read-Write Sets, and Validation

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- The transaction flow is the path a transaction takes from a client proposal to a committed ledger update. The docs illustrate it with two clients, A and B, who trade radishes through peerA and peerB. (docs/source/txflow.rst)
- A read-write set is built during simulation at an endorser. Its read set lists unique keys with the committed version numbers that were read, not the values. Its write set lists unique keys with new values, and a delete marker for a deleted key. (docs/source/readwrite.rst)
- A committer uses the read set to decide whether a transaction is valid and the write set to update the values and versions of the affected keys. (docs/source/readwrite.rst)
- The docs do not use the term MVCC. They state the check as a comparison of key versions between simulation and commit. (docs/source/readwrite.rst)
- A phantom check re-runs each recorded range query at commit. The docs say a transaction that observes phantom items during commit is marked invalid. (docs/source/readwrite.rst)

## Flow

- Step 1, client initiates a transaction. The application uses a supported SDK (Node, Java, Go) to build a transaction proposal, which is a request to invoke a chaincode function with input parameters. (docs/source/txflow.rst)
- Step 1, continued. The SDK packages the proposal as protocol buffers over gRPC and signs it with the user's credentials. It sends the proposal to a target peer, which forwards it to other peers for execution as the endorsement policy requires. (docs/source/txflow.rst)
- Step 2, endorsing peers verify. They check that the proposal is well formed, that it was not submitted before (replay-attack protection), that the signature is valid using the MSP, and that the submitter satisfies the channel's Writers policy. (docs/source/txflow.rst)
- Step 2, endorsing peers execute. The chaincode runs against the current state database and produces a response value, a read set, and a write set. No ledger update happens at this point. (docs/source/txflow.rst)
- Step 2, endorsing peers return. Each endorser signs its result as a proposal response and returns it to the target peer. (docs/source/txflow.rst)
- Step 3, proposal responses are inspected. The target peer verifies that the responses are the same before it submits. Each peer still checks and enforces the endorsement policy at validation, even if a transaction was submitted without this check. (docs/source/txflow.rst)
- Step 4, endorsements are assembled. The target peer sends the proposal and responses in a transaction message to the ordering service. (docs/source/txflow.rst)
- Step 4, transaction contents. The transaction carries the channel ID, the read and write sets, and a signature from each endorsing peer. (docs/source/txflow.rst)
- Step 4, ordering service role. It orders transactions and creates blocks per channel. It does not need to inspect the full content of a transaction for this. (docs/source/txflow.rst)
- Step 5, validation. Blocks are delivered to all peers on the channel. Each transaction is checked for endorsement policy fulfillment and for changes to the ledger state of its read-set keys since simulation. (docs/source/txflow.rst)
- Step 5, tagging. Each transaction in a block is tagged valid or invalid. (docs/source/txflow.rst)
- Step 6, ledger update. Each peer appends the block to the channel chain. For each valid transaction, the write set is committed to the current state database. (docs/source/txflow.rst)
- Step 6, commit event. Each peer emits an event that tells the client the transaction was appended to the chain and whether it was validated or invalidated. (docs/source/txflow.rst)
- Simulation keeps the committed version of each key read. If a transaction writes a key more than once, only the last written value is kept. (docs/source/readwrite.rst)
- A read returns the committed value even if the same transaction wrote the key earlier. (docs/source/readwrite.rst)
- A range query made during simulation is added to the read-write set as `query-info`, together with its results. (docs/source/readwrite.rst)
- Versioning uses the height of the committing transaction. That height is the version of every key the transaction modifies. (docs/source/readwrite.rst)
- In the height tuple, txNumber is the height of the transaction within its block. (docs/source/readwrite.rst)
- Version check: a transaction is valid if each read-set key still has the version it had at simulation. The check counts valid transactions committed since simulation and valid earlier transactions in the same block. (docs/source/readwrite.rst)
- The ledger topic says the version is checked on each update so that a concurrent update is detected. (docs/source/ledger/ledger.md)
- Peer consistency check: a peer checks that the current ledger state is compatible with the state when the proposed update was generated. An endorsed transaction can still fail this check if another transaction changed the same asset first. (docs/source/peers/peers.md)
- Phantom check: if the read-write set has `query-info`, validation re-runs the range queries on committed state. The results must match what the transaction observed during simulation. (docs/source/readwrite.rst)
- Phantom check, scope. The check covers range queries (`GetStateByRange`). It is not yet implemented for other queries (`GetQueryResult`). (docs/source/readwrite.rst)
- Update step. For each valid transaction, each key in the write set takes the new value, and its version changes to the latest version. (docs/source/readwrite.rst)

## Lifecycle

- Setup step 1, channel. The flow assumes a channel is set up and running. (docs/source/txflow.rst)
- Setup step 2, identity. The application user registers and enrolls with the organization's Certificate Authority (CA) and receives the cryptographic material used to authenticate to the network. (docs/source/txflow.rst)
- Setup step 3, chaincode. The chaincode is installed on the peers and deployed to the channel. It holds the initial key-value state and the transaction instructions. (docs/source/txflow.rst)
- Setup step 4, endorsement policy. The chaincode has an endorsement policy. In the docs' example, both peerA and peerB must endorse every transaction. (docs/source/txflow.rst)

## Best practices

- Listen for the transaction event after you submit a transaction. Without it, you do not know whether the transaction was ordered, validated, and committed. (docs/source/txflow.rst)
- The `submitTransaction` API listens for transaction events automatically. (docs/source/txflow.rst)
- The docs state that phantom protection applies to `GetStateByRange`, the range query. (docs/source/readwrite.rst)
- The docs say other queries, such as `GetQueryResult`, should be used only in read-only transactions not submitted to ordering. The stated exception is an application that can guarantee the result set is stable between simulation and commit. (docs/source/readwrite.rst)

## Tutorial

- Worked example from the docs. The world state starts as (k1,1,v1), (k2,1,v2), (k3,1,v3), (k4,1,v4), and (k5,1,v5). Five transactions are simulated against this same snapshot. (docs/source/readwrite.rst)
- T1 writes k1 and k2 and reads nothing. It passes, and k1 and k2 become (k1,2,v1') and (k2,2,v2'). (docs/source/readwrite.rst)
- T2 reads k1 at version 1 and writes k3. It fails, because k1 is now at version 2. (docs/source/readwrite.rst)
- T3 writes k2 and reads nothing. It passes, and k2 becomes (k2,3,v2''). (docs/source/readwrite.rst)
- T4 writes k2 and reads k2 at version 1. It fails, because k2 is now at version 3. (docs/source/readwrite.rst)
- T5 writes k6 and reads k5 at version 1. It passes, because k5 is still at version 1. (docs/source/readwrite.rst)
- The example assumes the transactions are ordered as T1 to T5, whether in one block or several. (docs/source/readwrite.rst)
- The application-side calls that submit and evaluate transactions are in gateway-and-events.md. (docs/source/write_first_app.rst)

## Reference

| Item | Stated meaning | Source |
|---|---|---|
| Read set entry | Unique key and committed version number. No value. | (docs/source/readwrite.rst) |
| Write set entry | Unique key and new value. A delete marker marks a deleted key. | (docs/source/readwrite.rst) |
| `query-info` | Range query and its results, added to the read-write set. | (docs/source/readwrite.rst) |
| Version | Height of the committing transaction, used for every key it modifies. | (docs/source/readwrite.rst) |
| `GetStateByRange` | Range query covered by phantom protection. | (docs/source/readwrite.rst) |
| `GetQueryResult` | Query not yet covered by phantom protection. | (docs/source/readwrite.rst) |
| Writers policy | Channel policy that decides which users may submit transactions. Endorsers check it. | (docs/source/txflow.rst) |
| MSP | Peer component that verifies transaction requests and signs endorsements. | (docs/source/txflow.rst) |
| Transaction message | Channel ID, read and write sets, and one endorsement signature per endorsing peer. | (docs/source/txflow.rst) |
| Commit event | Emitted by each peer. Reports that the transaction was appended, and whether it was valid or invalid. | (docs/source/txflow.rst) |

## Others

- Pitfall: read-your-writes semantics are not supported. A read returns the committed value, not the value the transaction wrote. (docs/source/readwrite.rst)
- Pitfall: transactions with multiple read-write sets are not yet supported. (docs/source/readwrite.rst)
- Pitfall: queries other than range queries are at risk of phantoms. (docs/source/readwrite.rst)
- Pitfall: invalidated transactions stay in the block but do not update the ledger's state. (docs/source/orderer/ordering_service.md)
- Version note: from Fabric v2.4, peers run the Fabric Gateway, which handles proposals and endorsements for Gateway SDK clients. Fabric v2.3 SDKs embed that logic in the client application. (docs/source/peers/peers.md)
- Terminology: the ledger topic points to the transaction flow and read-write set topics for "concurrency control". It does not name MVCC. (docs/source/ledger/ledger.md)
