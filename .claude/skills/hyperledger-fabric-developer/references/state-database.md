# State database: LevelDB and CouchDB

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- The peer state database options are LevelDB and CouchDB. LevelDB is the default key-value state database embedded in the peer process. CouchDB is an alternative external state database. (docs/source/couchdb_as_state_database.rst)
- LevelDB stores chaincode data as simple key-value pairs and supports only key, key range, and composite key queries. CouchDB is optional, lets you model ledger data as JSON, and supports rich queries against data values rather than only keys. (docs/source/couchdb_tutorial.rst)
- Both databases support core chaincode operations such as getting and setting a key, and queries by key. Keys can be queried by range, and composite keys can model equivalence queries over several parameters, for example a composite key of `owner,asset_id` to query all assets of one owner. (docs/source/couchdb_as_state_database.rst)
- CouchDB can store any binary data modeled in chaincode, and uses CouchDB attachments internally for non-JSON data. As a document store it also supports JSON queries and indexes. (docs/source/couchdb_as_state_database.rst)
- CouchDB runs as a separate database process alongside the peer, so it adds considerations for setup, management, and operations. (docs/source/couchdb_as_state_database.rst)
- When using CouchDB, each chaincode is represented as its own CouchDB database, so each chaincode has its own namespace for keys. (docs/source/couchdb_tutorial.rst)
- A CouchDB document key can only contain valid UTF-8 strings and cannot begin with an underscore. With either database, avoid U+0000 (nil byte) in keys. (docs/source/couchdb_as_state_database.rst)
- JSON documents in CouchDB cannot use these as top level field names, because they are reserved: any field beginning with an underscore, and `~version`. (docs/source/couchdb_as_state_database.rst)
- If you have a mix of JSON and binary values you can still use CouchDB, but the binary values can only be queried by key, key range, and composite key. (docs/source/couchdb_tutorial.rst)

## Flow

- When chaincode writes JSON with `PutState` and reads it back with `GetState` on CouchDB, the JSON format and field order are not guaranteed by the JSON specification. Chaincode should unmarshal the JSON before using it. (docs/source/couchdb_as_state_database.rst)
- When marshaling, use a library with deterministic results so proposed writes and responses are identical across endorsing peers. Go `json.Marshal()` sorts keys deterministically, but other languages may need a canonical JSON library. (docs/source/couchdb_as_state_database.rst)
- Most shim APIs work with either database, for example `GetState`, `PutState`, `GetStateByRange`, and `GetStateByPartialCompositeKey`. With CouchDB and JSON assets you can also call `GetQueryResult` with a CouchDB query string. (docs/source/couchdb_as_state_database.rst)
- The query string follows the CouchDB JSON query syntax. A parameterized selector from the asset transfer sample: `{"selector":{"docType":"asset","owner":<OWNER_ID>}}`. (docs/source/couchdb_as_state_database.rst)
- A JSON query result set is not guaranteed stable between chaincode execution and commit. Do not run a JSON query and update the ledger in one transaction. For example, a new asset may be assigned to Alice by another transaction between execution and commit. (docs/source/couchdb_as_state_database.rst)
- Pagination: with a `pageSize` set through the paginated APIs, a set of results bound by the page size returns with a bookmark. The client passes the bookmark in a follow-on query to get the next page. (docs/source/couchdb_as_state_database.rst)
- Fabric manages pagination and sets the page size limit passed to CouchDB, so the CouchDB `limit` keyword is not honored in CouchDB queries. (docs/source/couchdb_as_state_database.rst)
- All chaincode queries are bound by `totalQueryLimit` from `core.yaml`, the maximum number of results chaincode iterates and returns. The peer also queries CouchDB in batches of `internalQueryLimit`, transparently to chaincode and clients. (docs/source/couchdb_as_state_database.rst)
- Index deployment: indexes in `META-INF/statedb/couchdb/indexes` are packaged with the chaincode. They deploy to the peer's channel and chaincode specific database when the package is installed and the definition is committed to the channel. If you install first and commit later, the index deploys at commit. If the definition is already committed and the package is installed later, it deploys at installation. (docs/source/couchdb_as_state_database.rst)
- After deployment CouchDB can pick an index from the fields in a query, or you name it in the selector with `use_index`. During transaction processing indexes refresh as blocks are committed. (docs/source/couchdb_as_state_database.rst)
- A JSON query with no index may work but logs a warning in the peer log that the index was not found. A query with a sort needs an index on the sorted field, otherwise it fails with an error. (docs/source/couchdb_tutorial.rst)
- Bookmarks for range queries: `GetStateByRangeWithPagination` returns a bookmark that is the next `startKey`. When results are exhausted the bookmark is an empty string. If an `endKey` was given, the returned bookmark is that `endKey` with CouchDB and an empty string with LevelDB. (docs/source/couchdb_tutorial.rst)

## Lifecycle

- Setup step 1: decide between LevelDB and CouchDB before setting up the network. Switching a peer from LevelDB to CouchDB is not supported, and all peers on the network must use the same database type. (docs/source/couchdb_tutorial.rst)
- Setup step 2: run one CouchDB container per peer, ideally on the same server as the peer. Edit the `stateDatabase` section of `core.yaml` to `CouchDB`, fill in `couchDBAddress`, `username`, and `password` (admin credentials), and restart the peer. (docs/source/couchdb_as_state_database.rst)
- Setup step 3: write index definitions as JSON files and place them under `META-INF/statedb/couchdb/indexes` in the chaincode directory. (docs/source/couchdb_tutorial.rst)
- Setup step 4: package and install with the `peer lifecycle chaincode` commands, then commit the definition. Indexes deploy to each peer's CouchDB. Verify with the peer log. (docs/source/couchdb_tutorial.rst)
- Change an index: keep the same index name, and edit the JSON file to add or remove fields. The original definition must have included `ddoc` and an index name. The updated definition is redeployed when the chaincode definition is committed. (docs/source/couchdb_tutorial.rst)
- Changing the index name or `ddoc` creates a new index, and the original stays in CouchDB until removed. Changing the index type is not supported, because Fabric only supports the `json` type. (docs/source/couchdb_tutorial.rst)
- A large data volume makes index creation or rebuild slow. During that time chaincode invokes that issue queries may fail or time out, so avoid those calls. If the peer crashes during installation, the indexes may not be created, and you need to reinstall the chaincode. (docs/source/couchdb_as_state_database.rst)
- Remove an index: Fabric tooling does not manage index deletion. Issue a `curl` DELETE against the database or use the Fauxton interface. (docs/source/couchdb_tutorial.rst)
- Tutorial cleanup: `./network.sh down` brings down the CAs, peers, and ordering node, and all ledger data is lost. (docs/source/couchdb_tutorial.rst)

## Best practices

- Model asset data as JSON even when you start with simple queries, so you keep the option of complex JSON queries later. (docs/source/couchdb_as_state_database.rst)
- Choose LevelDB or CouchDB before deploying a production peer, because the data are incompatible and the database cannot be converted. Use CouchDB for JSON queries on values and for auditing and reporting needs that LevelDB does not support. (docs/source/couchdb_as_state_database.rst)
- Create indexes for JSON queries. Indexes are required for any JSON query with a sort, and make queries efficient on large datasets. (docs/source/couchdb_as_state_database.rst)
- Install only a few indexes per chaincode, enough for most queries. Too many indexes, or too many fields in an index, degrade the network because indexes update after each block. (docs/source/couchdb_tutorial.rst)
- Use `use_index` in queries. Without it CouchDB may pick a less optimal index or none, and you may only notice at higher volumes. (docs/source/couchdb_tutorial.rst)
- Include `ddoc` in every index definition. It lets you update the index later and name it in `use_index`. CouchDB recommends one index per design document. (docs/source/couchdb_tutorial.rst)
- Put the most restrictive field first in the index `fields` list, for example `owner` when it carries a unique user identifier. (docs/source/couchdb_tutorial.rst)
- Model index fields to match the fields used in query filters and sorts. All index fields must be in the selector or sort of a query for the index to be used. (docs/source/couchdb_tutorial.rst)
- Avoid operators `$or`, `$in`, and `$regex`, which lead to full scans of the database or index. Do not use chaincode for queries that scan the whole CouchDB database. (docs/source/couchdb_as_state_database.rst)
- Use paging for range, composite key, and JSON queries instead of one large result set. Use the pagination APIs in read-only transactions only. For transactions that read and write, use the non-paginated query APIs. (docs/source/couchdb_as_state_database.rst)
- For dashboards and aggregate data, query an off-chain database that replicates the data. Use block or chaincode events to write transaction data to it. The doc says a blockchain is not suited for analytics or reporting. (docs/source/couchdb_tutorial.rst)
- Run CouchDB on the same server as the peer and do not map the CouchDB container port to a server port in docker-compose, unless you secure the connection between the peer's CouchDB client and the server. (docs/source/couchdb_as_state_database.rst)
- Pass the CouchDB password as an environment variable at startup. If it is stored in `core.yaml`, protect the file with access control. (docs/source/couchdb_as_state_database.rst)
- In production expose the CouchDB container port only to the relevant peer. In development you may expose it for REST API or Fauxton work, for example to check that indexes suit a query. (docs/source/couchdb_as_state_database.rst)
- Ad hoc query versus parameterized query: the sample `QueryAssets` takes a selector string, which suits clients that build queries at runtime. `QueryAssetsByOwner` defines the query in chaincode and takes only an owner. (docs/source/couchdb_tutorial.rst)

## Tutorial

- Bring up the test network with CouchDB. The tutorial uses the Asset transfer ledger queries sample, so vendor its dependencies first. (docs/source/couchdb_tutorial.rst)

```bash
cd fabric-samples/test-network
./network.sh down
cd ../asset-transfer-ledger-queries/chaincode-go
GO111MODULE=on go mod vendor
cd ../../test-network
./network.sh up createChannel -s couchdb
```

- Deploy the smart contract with an endorsement policy that lets either organization create an asset. (docs/source/couchdb_tutorial.rst)

```bash
./network.sh deployCC -ccn ledger -ccp ../asset-transfer-ledger-queries/chaincode-go/ -ccl go -ccep "OR('Org1MSP.peer','Org2MSP.peer')"
```

- Verify that the index was created by searching the peer log. (docs/source/couchdb_tutorial.rst)

```bash
docker logs peer0.org1.example.com  2>&1 | grep "CouchDB index"
```

```
[couchdb] createIndex -> INFO 072 Created CouchDB index [indexOwner] in state database [mychannel_ledger] using design document [_design/indexOwnerDoc]
```

- Define the index in its own `.json` file. The sample's `indexOwner.json`. (docs/source/couchdb_tutorial.rst)

```json
{"index":{"fields":["docType","owner"]},"ddoc":"indexOwnerDoc", "name":"indexOwner","type":"json"}
```

- Create an asset as Org1, then query it by owner with the index named explicitly. (docs/source/couchdb_tutorial.rst)

```bash
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp
export CORE_PEER_ADDRESS=localhost:7051
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" -C mychannel -n ledger -c '{"Args":["CreateAsset","asset1","blue","5","tom","35"]}'
peer chaincode query -C mychannel -n ledger -c '{"Args":["QueryAssets", "{\"selector\":{\"docType\":\"asset\",\"owner\":\"tom\"}, \"use_index\":[\"_design/indexOwnerDoc\", \"indexOwner\"]}"]}'
```

- The chaincode function passes the query string to the shim. (docs/source/couchdb_tutorial.rst)

```bash
    func (t *SimpleChaincode) QueryAssets(ctx contractapi.TransactionContextInterface, queryString string) ([]*Asset, error) {
            return getQueryResultForQueryString(ctx, queryString)
    }
```

- Pagination, first page of 3 with an empty bookmark. The result has `records`, `fetchedRecordsCount`, and `bookmark`. Pass that bookmark in the next call to get the next page. (docs/source/couchdb_tutorial.rst)

```bash
peer chaincode query -C mychannel -n ledger -c '{"Args":["QueryAssetsWithPagination", "{\"selector\":{\"docType\":\"asset\",\"owner\":\"tom\"}, \"use_index\":[\"_design/indexOwnerDoc\", \"indexOwner\"]}","3",""]}'
```

```bash
    func (t *SimpleChaincode) QueryAssetsWithPagination(
            ctx contractapi.TransactionContextInterface,
            queryString,
            pageSize int,
            bookmark string) (*PaginatedQueryResult, error) {

            return getQueryResultForQueryStringWithPagination(ctx, queryString, int32(pageSize), bookmark)
    }
```

- Update an index by editing the JSON file and redeploying with the commit. To try indexes on a development CouchDB, create one with `curl`. For the test network replace `hostname:port` with `localhost:5984` and `username:password` with `admin:adminpw`. (docs/source/couchdb_tutorial.rst)

```bash
   curl -i -X POST -H "Content-Type: application/json" -d \
          "{\"index\":{\"fields\":[\"docType\",\"owner\"]}, \
            \"name\":\"indexOwner\", \
            \"ddoc\":\"indexOwnerDoc\", \
            \"type\":\"json\"}" http://username:password@hostname:port/mychannel_ledger/_index
```

- Delete an index, using the form and then the tutorial's own index. (docs/source/couchdb_tutorial.rst)

```bash
curl -X DELETE http://admin:adminpw@localhost:5984/{database_name}/_index/{design_doc}/json/{index_name} -H  "accept: */*" -H  "Host: localhost:5984"
curl -X DELETE http://admin:adminpw@localhost:5984/mychannel_ledger/_index/indexOwnerDoc/json/indexOwner -H  "accept: */*" -H  "Host: localhost:5984"
```

- Clean up. (docs/source/couchdb_tutorial.rst)

```bash
./network.sh down
```

## Reference

- The `stateDatabase` section of `core.yaml`, as the doc prints it. The prose says `totalQueryLimit` defaults to 100000 while this excerpt shows 10000. Check the `core.yaml` shipped with your binaries. (docs/source/couchdb_as_state_database.rst)

```yaml
    state:
      # stateDatabase - options are "goleveldb", "CouchDB"
      # goleveldb - default state database stored in goleveldb.
      # CouchDB - store state database in CouchDB
      stateDatabase: goleveldb
      # Limit on the number of records to return per query
      totalQueryLimit: 10000
      couchDBConfig:
         # It is recommended to run CouchDB on the same server as the peer, and
         # not map the CouchDB container port to a server port in docker-compose.
         # Otherwise proper security must be provided on the connection between
         # CouchDB client (on the peer) and server.
         couchDBAddress: couchdb:5984
         # This username must have read and write authority on CouchDB
         username:
         # The password is recommended to pass as an environment variable
         # during start up (e.g. LEDGER_COUCHDBCONFIG_PASSWORD).
         # If it is stored here, the file must be access control protected
         # to prevent unintended users from discovering the password.
         password:
         # Number of retries for CouchDB errors
         maxRetries: 3
         # Number of retries for CouchDB errors during peer startup
         maxRetriesOnStartup: 10
         # CouchDB request timeout (unit: duration, e.g. 20s)
         requestTimeout: 35s
         # Limit on the number of records per each CouchDB query
         # Note that chaincode queries are only bound by totalQueryLimit.
         # Internally the chaincode may execute multiple CouchDB queries,
         # each of size internalQueryLimit.
         internalQueryLimit: 1000
         # Limit on the number of records per CouchDB bulk update batch
         maxBatchUpdateSize: 1000
```

- Defaults and limits stated in prose: `totalQueryLimit` 100000, `internalQueryLimit` 1000. CouchDB peer options are read on each peer startup, and `core.yaml` changes take effect after a peer restart. (docs/source/couchdb_as_state_database.rst)
- Environment variable overrides of `core.yaml`: `CORE_LEDGER_STATE_STATEDATABASE` and `CORE_LEDGER_STATE_COUCHDBCONFIG_COUCHDBADDRESS`. (docs/source/couchdb_as_state_database.rst)
- CouchDB container: with Docker compose set `COUCHDB_USER` and `COUCHDB_PASSWORD` when the container is created. To change them later, use the CouchDB `local.ini` file. (docs/source/couchdb_as_state_database.rst)
- As of CouchDB 3.0.0 `max_document_size` defaults to `8000000` (8MB) and can be set as high as `4294967296` (4GB) for large JSON documents. (docs/source/couchdb_as_state_database.rst)
- Index file rules: each index lives in its own text file with a `.json` extension in `META-INF/statedb/couchdb/indexes`, formatted in the CouchDB index JSON syntax. An index needs `fields`, `name`, and `type`, and `type` is always `json`. `ddoc` is optional but recommended. (docs/source/couchdb_tutorial.rst)
- Index example with a sort order per field, as the doc prints it. The doc's own examples carry `//` comments that are annotations, not JSON. (docs/source/couchdb_tutorial.rst)

```json
{
  "index":{
    "fields":[
       {
          "owner":"desc"
       },
       {
          "color":"desc"
       },
       {
          "size":"desc"
       }
    ]
 },
  "ddoc":"index3Doc",
  "name":"index3",
  "type":"json"
}
```

- Query APIs named in the docs: `GetQueryResult`, `GetState`, `PutState`, `GetStateByRange`, `GetStateByPartialCompositeKey`, `GetStateByRangeWithPagination`, `GetStateByPartialCompositeKeyWithPagination`, and `GetQueryResultWithPagination`. (docs/source/couchdb_as_state_database.rst)
- Pagination inputs and outputs: `pageSize` is the number of records per query, and `bookmark` is the anchor for where to start a page, unique per query. The sample response holds `records`, `fetchedRecordsCount`, and `bookmark`. The returned bookmark of the last page, passed again, returns no more results. (docs/source/couchdb_tutorial.rst)
- `use_index` takes the design document and index name as a two element array. The index must have been defined with `ddoc` to be referenced this way. (docs/source/couchdb_tutorial.rst)
- Reading the doc's query examples: a fully supported query has all index fields in the selector. Extra fields still use the index but add scanning. A query missing an index field cannot use the index. `$or` terms force a scan of the whole index or skip the index. (docs/source/couchdb_tutorial.rst)
- Database name pattern seen in the doc: `mychannel_ledger`, for channel `mychannel` and chaincode `ledger`. The Fauxton interface of the test network CouchDB is at `http://localhost:5984/_utils`. (docs/source/couchdb_tutorial.rst)

## Others

- The tutorial writes `use_index` in three forms: `["_design/indexOwnerDoc", "indexOwner"]`, `["indexOwnerDoc", "indexOwner"]`, and `["/indexOwnerDoc", "indexOwner"]`. The doc does not say whether they are equivalent. (docs/source/couchdb_tutorial.rst)
- Example four in the tutorial is labeled "supported by the index" yet still requires a scan of all items in the index. Do not read the label as a performance promise. (docs/source/couchdb_tutorial.rst)
- The state database page still speaks of "installation/instantiation" and of "the above marble query", which are leftovers from older docs. The tutorial says it uses the Fabric v2.0 lifecycle and points to the v1.4 docs for the previous lifecycle model. (docs/source/couchdb_as_state_database.rst)
- The `LEDGER_COUCHDBCONFIG_PASSWORD` example in the `core.yaml` comment has no `CORE_` prefix, unlike the override variables named in the prose. (docs/source/couchdb_as_state_database.rst)
- `GetStateByRangeWithPagination` works with both databases. The one difference the doc names is the final bookmark when an `endKey` was given: the `endKey` itself with CouchDB, an empty string with LevelDB. (docs/source/couchdb_tutorial.rst)
- Queries and indexes are not a solution for collecting large amounts of data. Block and chaincode events from the peer event services provide replayable events for downstream data stores, and the Fabric Samples include an off chain data sample. (docs/source/couchdb_tutorial.rst)
