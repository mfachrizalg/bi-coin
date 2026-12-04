---
address: c-000025
type: source
title: "Hyperledger Fabric 2.5.16 documentation (private data and CouchDB pages)"
created: 2026-12-04
updated: 2026-12-04
tags:
  - "source"
  - "documentation"
  - "hyperledger-fabric"
status: developing
source_type: "official-documentation"
source_availability: full-text
author: "Hyperledger Foundation"
url: "https://github.com/hyperledger/fabric/tree/v2.5.16/docs/source"
release_tag: "v2.5.16"
release_commit: "f871cf92a026aba7b12e6f06d71ded3e6e659d71"
source_files:
  - ".raw/captured/b58742aa319e769b1a857787505781df686cb0140db13ed7b30cc915d7cf2d7e.md"
  - ".raw/captured/a2f0df6a7509493390fc7e56ab775516bbb3785fb5a45a05fbd74f0d0042449c.txt"
confidence: high
related:
  - "[[Hyperledger Fabric]]"
---
# Hyperledger Fabric 2.5.16 documentation (private data and CouchDB pages)

## Summary
Two pages of the official Hyperledger Fabric documentation at release tag v2.5.16: the private data concept page and the CouchDB state database page. The first explains what a private data collection is, when to use one instead of a channel, how a transaction flows when it touches private data, how private data is shared and verified through hashes, and how it is purged. The second covers the LevelDB and CouchDB options, JSON queries and pagination from chaincode, CouchDB indexes, peer and container configuration, and query practices that avoid full scans.

Scope: this page covers 2 of the 120 documentation pages at the tag. The other 118 are not captured in this vault. They are digested in the project skill `hyperledger-fabric-developer` (`references/_coverage.md` maps all 120 paths).

## Key claims
- A private data collection has two parts. The private data itself goes peer to peer by gossip, only to the authorized organizations, and the ordering service does not see it. A hash of that data is endorsed, ordered, and written to the ledger of every peer on the channel. (private-data.md lines 28-42; private-data.md lines 28-42) "The ordering service is not involved here and does not see the private data." "endorsed, ordered, and written to the ledgers of every peer on the channel"
- Use channels when whole transactions and ledgers must stay confidential within a set of organizations. Use collections when transactions are shared among organizations but only a subset may see some of the data, or when the data must stay hidden from ordering service nodes. (private-data.md lines 61-71) "use private data collections when transaction data must be kept confidential from ordering service nodes"
- Gossip distribution of private data across organizations needs anchor peers on the channel and CORE_PEER_GOSSIP_EXTERNALENDPOINT set on each peer. (private-data.md lines 35-38) "it is required to set up anchor peers on the channel, and configure CORE_PEER_GOSSIP_EXTERNALENDPOINT on each peer"
- Private data enters a proposal through the transient field. Endorsing peers return the read/write set with hashes of the private keys and values, so no private data goes back to the target peer or the client. (private-data.md lines 128-129; private-data.md lines 136-139) "is sent in a `transient` field in the proposal" "No private data is sent back to the target peer or client"
- Chaincode on a peer that is not a collection member can read the hash of a private key with GetPrivateDataHash() (since v1.4.2), which lets it verify private data against the on-chain hash. (private-data.md lines 181-184) "a chaincode API GetPrivateDataHash() that allows chaincode on non-member peers to read the hash value of a private key"
- Implicit organization-specific collections are available to any chaincode starting in Fabric v2.0, so the per-organization collections need no definition at deployment. (private-data.md lines 194-197) "Starting in Fabric v2.0, implicit organization-specific collections are available for any chaincode to utilize"
- The docs advise a small number of collections, such as one per organization or one per pair of organizations, and sharing private data from them as needed, instead of many multilateral collections. (private-data.md lines 188-193) "consider using a smaller number of private data collections"
- Deleting private data from state keeps its history in the peer's private database, where it can still appear in block events and reach catching-up peers. To remove it from every peer with access, use PurgePrivateData instead of DelPrivateData. (private-data.md lines 384-386) "use the chaincode API `PurgePrivateData` instead of the `DelPrivateData` API"
- A collection can be configured to purge private data automatically when it has not changed for a configurable number of blocks. (private-data.md lines 390-390) "purge private data automatically if it has not been modified for a configurable number of blocks"
- The state database is LevelDB (default, embedded) or CouchDB (external). The choice must be final before a production peer is deployed, because the database cannot be converted later. (couchdb_as_state_database.rst lines 43-45) "the database choice must be finalized prior to deploying a production peer. The database cannot be converted at a later time."
- A JSON query result set is not guaranteed to be the same at chaincode execution time and at commit time, so one transaction should not both run a JSON query and update the ledger. (couchdb_as_state_database.rst lines 82-88) "you should not use a JSON query and update the channel ledger in a single transaction"
- The pagination APIs are for read-only transactions. Transactions that read and write must use the non-paginated query APIs. (couchdb_as_state_database.rst lines 109-112) "The pagination APIs are for use in read-only transactions only"
- Chaincode queries are bound by totalQueryLimit. The prose gives a default of 100000, but the core.yaml sample on the same page shows 10000. (couchdb_as_state_database.rst lines 114-117; couchdb_as_state_database.rst lines 197-197) "(default 100000)" "totalQueryLimit: 10000"
- JSON queries need CouchDB indexes to be efficient, and any JSON query with a sort requires one. Indexes ship in the chaincode package under META-INF/statedb/couchdb/indexes. (couchdb_as_state_database.rst lines 130-133) "Indexes in CouchDB are required in order to make JSON queries efficient and are required for any JSON query with a sort."
- An index is deployed at commit time if the chaincode is installed first, and at install time if the definition is already committed. (couchdb_as_state_database.rst lines 145-153) "If you install the chaincode first and then commit the chaincode definition to the channel, the index will be deployed at commit time."
- The docs advise avoiding the operators $or, $in and $regex, which lead to full database scans, and using paging instead of one large result set. (couchdb_as_state_database.rst lines 256-264) "Avoid query operators such as ``$or``, ``$in`` and ``$regex``, which lead to full database scans."

## Scope and capture
| Documentation path | Vault copy | SHA-256 | Size |
|---|---|---|---|
| `docs/source/private-data/private-data.md` | `.raw/captured/b58742aa319e769b1a857787505781df686cb0140db13ed7b30cc915d7cf2d7e.md` | `b58742aa319e769b1a857787505781df686cb0140db13ed7b30cc915d7cf2d7e` | 23395 bytes |
| `docs/source/couchdb_as_state_database.rst` | `.raw/captured/a2f0df6a7509493390fc7e56ab775516bbb3785fb5a45a05fbd74f0d0042449c.txt` | `a2f0df6a7509493390fc7e56ab775516bbb3785fb5a45a05fbd74f0d0042449c` | 15793 bytes |

- Origin: a local clone of [hyperledger/fabric at tag v2.5.16](https://github.com/hyperledger/fabric/tree/v2.5.16/docs/source), commit `f871cf92a026aba7b12e6f06d71ded3e6e659d71`, committed 2026-06-18. The clone was made on 2026-12-04 and no network capture was made for this page.
- Both copies are byte-identical to the files in the clone (same SHA-256). The `.rst` file is stored with a `.txt` extension so the capture is read as text.
- Page links: [private data](https://github.com/hyperledger/fabric/blob/v2.5.16/docs/source/private-data/private-data.md) and [CouchDB as the State Database](https://github.com/hyperledger/fabric/blob/v2.5.16/docs/source/couchdb_as_state_database.rst).
- Both pages carry a Creative Commons Attribution 4.0 International license footer.

## Citation mapping
| Thesis key | Bibliography title | Matching page in this capture |
|---|---|---|
| `hyperledger2024offchain` (`thesis/references.bib:1425`) | Hyperledger Fabric Documentation: Private Data Collections | `docs/source/private-data/private-data.md` |
| `hyperledger_fabric_couchdb` (`thesis/references.bib:162`) | CouchDB as the State Database | `docs/source/couchdb_as_state_database.rst` |

- Both bibliography URLs point to the Read the Docs `latest` build, not to v2.5.16. ADR 0012 pins Fabric 2.5.16. Whether the `latest` build differs from v2.5.16 on these two pages was not checked.

## Limitations
- Two pages out of 120. Claims about endorsement policies, Raft ordering, the lifecycle, or the Gateway are not backed by this page.
- The docs describe Fabric as its own maintainers do. They are official but not independent evidence, and the two pages share one origin, so they do not corroborate each other.
- The CouchDB page gives two defaults for `totalQueryLimit` (100000 in the prose, 10000 in the `core.yaml` sample). The conflict is recorded as a contested claim.
- The CouchDB page still says "the above marble query" (line 136) and "installation/instantiation" (line 160), which are leftovers from older text.
- The private data page defers collection definition syntax to the private data reference topic (`private-data-arch.rst`), which is not captured here.

## Relevance to the bi-coin thesis
- The PDC major revision (spec `.scratch/pdc-major-revision/spec.md`) puts CDD subject records in a private data collection. The first four private data claims describe the mechanism it relies on: the hash on every peer's ledger, the data shared only with collection members, and private input carried in the transient field.
- The CouchDB claims bear on chaincode query design: no JSON query and ledger update in one transaction, pagination for read-only queries, and indexes in the chaincode package.
- Cite these two pages from the v2.5.16 copy, not from the `latest` build, to match the Fabric version the thesis pins.

## Open questions
- Should `hyperledger2024offchain` and `hyperledger_fabric_couchdb` move to the v2.5.16 page URLs in `thesis/references.bib`?
- Does the vault need the other 118 pages as captured sources, or is the skill digest enough?
