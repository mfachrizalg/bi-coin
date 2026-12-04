# Chaincode and smart contract development

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- A smart contract defines the transaction logic that controls the lifecycle of a business object held in the world state. A chaincode is the technical container that packages related smart contracts for deployment, and one chaincode can hold several smart contracts. (docs/source/smartcontract/smartcontract.md)
- Smart contracts govern transactions, while chaincode governs how smart contracts are packaged for deployment. Users often use the two terms interchangeably. Only administrators need to think about chaincode, and everyone else can think in terms of smart contracts. (docs/source/smartcontract/smartcontract.md)
- Chaincode is a program, written in Go, Node.js, or Java, that implements a prescribed interface. It runs in a separate process from the peer and initializes and manages the ledger state through transactions submitted by applications. (docs/source/chaincode4ade.rst)
- The `fabric-contract-api` provides the contract interface, a high level API for application developers to implement smart contracts. Smart contract APIs exist for Go, Node.js, and Java. (docs/source/chaincode4ade.rst)
- The Go contract API lives at `github.com/hyperledger/fabric-contract-api-go`, the Node.js one at `github.com/hyperledger/fabric-chaincode-node`, and the Java one at `github.com/hyperledger/fabric-chaincode-java`. Client applications use the Fabric Gateway client API (`github.com/hyperledger/fabric-gateway`) for Go, Node.js, and Java. (docs/source/sdk_chaincode.md)
- A smart contract programmatically accesses two parts of the ledger: the blockchain, which immutably records the history of all transactions, and the world state, which caches the current value of each state. It primarily puts, gets, and deletes states in the world state. (docs/source/smartcontract/smartcontract.md)
- A get queries the current state of a business object. A put creates a business object or modifies an existing one. A delete removes a business object from the current state but not from the history. (docs/source/smartcontract/smartcontract.md)
- Every chaincode has one endorsement policy that applies to all smart contracts in it. The policy says which organizations must sign a transaction for it to be declared valid. (docs/source/smartcontract/smartcontract.md)
- The chaincode definition is a struct whose parameters govern how a chaincode operates, including the chaincode name, version, and endorsement policy. (docs/source/smartcontract/smartcontract.md)
- System chaincodes handle domain independent work: `_lifecycle`, LSCC, CSCC, QSCC, ESCC, and VSCC. `_lifecycle` runs in all peers and manages installation on peers, approval of definitions for an organization, and commit of definitions to channels. (docs/source/smartcontract/smartcontract.md)
- LSCC managed the chaincode lifecycle for the 1.x releases and required chaincode to be instantiated or upgraded on channels. It can still manage chaincode only if the channel application capability is V1_4_x or below. LSCC is the old lifecycle: know for migration, never for new work. (docs/source/smartcontract/smartcontract.md)
- Chaincode as a service (also called external chaincode builders) lets the peer run commands external to itself to manage chaincode, instead of the peer orchestrating the whole lifecycle with the Docker daemon. (docs/source/cc_basic.md)
- DevMode starts the peer so a chaincode can be started without ever installing it on the peer. After the chaincode is first committed to a channel, later updates bypass the `peer lifecycle chaincode` commands. (docs/source/peer-chaincode-devmode.md)

## Flow

- A smart contract executes on a peer owned by one organization. It takes the transaction proposal as input and reads and writes the ledger. The changes come back in the proposal response as a read-write set holding the states read and the new states to write if the transaction is valid. The world state is not updated when the smart contract executes. (docs/source/smartcontract/smartcontract.md)
- Each peer validates a distributed transaction in two phases. First it checks that enough organizations signed according to the endorsement policy. Second it checks that the current world state still matches the read set the endorsing peers signed, so there was no intermediate update. (docs/source/smartcontract/smartcontract.md)
- All transactions, valid or invalid, are added to the blockchain history. Only valid transactions update the world state. (docs/source/smartcontract/smartcontract.md)
- With the contract API, each called chaincode function receives a transaction context `ctx`. From it you get the chaincode stub with `GetStub()`, which has functions to read the ledger such as `GetState()` and to request ledger updates such as `PutState()`. (docs/source/chaincode4ade.rst)
- A chaincode can invoke another chaincode in the same channel or a different channel, given the appropriate permission. If the called chaincode is on a different channel, only a read `Query` is allowed, and it does not take part in state validation checks in the commit phase. (docs/source/chaincode4ade.rst)
- A smart contract can call other smart contracts in the same channel and across channels, which lets it read and write world state it could not otherwise reach because of smart contract namespaces. The doc says "There are limitations to this inter-contract communication" and does not list them. (docs/source/smartcontract/smartcontract.md)
- Channel members can execute a smart contract only after the chaincode is defined on the channel. Each member approves a chaincode definition, and once a sufficient number of organizations (a majority by default) approved the same definition it can be committed. (docs/source/smartcontract/smartcontract.md)
- Because the default policy needs a majority to approve a definition, two organizations that both want to endorse must both approve an endorsement policy such as `AND{ORG1,ORG2}`. Otherwise they approve different definitions and cannot commit. (docs/source/smartcontract/smartcontract.md)
- Chaincode as a service has three key steps, in no required order: build a Docker image of the chaincode package that says where the chaincode containers run, install/approve/commit a chaincode definition, and start the Docker containers. The containers must be running before the peer commits the first transaction. (docs/source/cc_basic.md)
- In DevMode the chaincode connects to the peer itself. When it registers, the peer log shows `Changed to state ready for chaincode mycc:1.0`. (docs/source/peer-chaincode-devmode.md)

## Lifecycle

- Setup step 1: choose a location for the code. Create a directory for the chaincode, then `go mod init` and a source file. (docs/source/chaincode4ade.rst)
- Setup step 2: write the contract. Add imports and the `SmartContract` type, define the asset struct, then add init, create, read, update, delete, exists, transfer, and query functions, and a `main` that starts the chaincode. (docs/source/chaincode4ade.rst)
- Setup step 3: vendor the Go dependencies with `go mod tidy` and `go mod vendor` so the shim and other packages are included when the chaincode is packaged and installed. (docs/source/chaincode4ade.rst)
- Setup step 4: deploy with the Fabric chaincode lifecycle (package, install, approve, commit). The chaincode development doc points operators to the deploy tutorial and the lifecycle concept topic for that. (docs/source/chaincode4ade.rst)
- Change in DevMode: edit and save the smart contract, build the chaincode again, and start it again. The peer lifecycle commands are not repeated for each change. (docs/source/peer-chaincode-devmode.md)
- Debug setup with chaincode as a service: build the Docker image, then start the container in the foreground with the debug port forwarded. The peer only needs to reach the `hostname:port` in `connection.json`, so the packaging method is not important to it and the Docker files can be relocated. (docs/source/cc_basic.md)

## Best practices

- Check that something exists on the ledger before acting on it. The sample `CreateAsset`, `UpdateAsset`, and `DeleteAsset` all call `AssetExists` first. (docs/source/chaincode4ade.rst)
- Make the stored bytes deterministic. Given the same inputs the chaincode must produce the same byte array during simulation, otherwise endorsements may not match and the transaction is not submitted or is invalidated. (docs/source/chaincode4ade.rst)
- JSON is not deterministic because element order can change. The doc recommends formatting JSON in alphabetic order as a canonical form shared across languages, and says other methods are acceptable if they work. (docs/source/chaincode4ade.rst)
- In Go, `encoding/json` `Marshal` sorts map keys and keeps struct fields in declaration order, so declare struct fields in alphabetic order. (docs/source/chaincode4ade.rst)
- In Node.js, use `json-stringify-deterministic` with `sort-keys-recursive`. In Java, `Genson` produces consistent alphabetic JSON, while `Gson` gives no consistency and should be avoided. (docs/source/chaincode4ade.rst)
- Use JSON for stored values if you will use CouchDB queries, because JSON is required for them. (docs/source/chaincode4ade.rst)
- Segment a real chaincode so a `main` package imports a chaincode package, which makes unit testing easy. The fabric-samples asset-transfer Go chaincode shows this layout. (docs/source/chaincode4ade.rst)
- Vendor Go dependencies with `go mod vendor` before packaging, because the source of packages outside the standard library must be inside the installed package. (docs/source/chaincode4ade.rst)
- Use the client certificate for access control: `ctx.GetStub().GetCreator()` or the Fabric Contract API client identity extension APIs, which work by client identity, organization identity, or a client identity attribute. (docs/source/chaincode4ade.rst)
- Change system chaincodes only with extreme care. A badly developed system chaincode can make one peer update its world state or blockchain differently from another, which is a ledger fork. (docs/source/smartcontract/smartcontract.md)
- Agree policies in advance as a consortium, although they are not set in stone and policies can define how they change. Custom endorsement policy rules are an advanced topic. (docs/source/smartcontract/smartcontract.md)
- Use chaincode as a service instead of the traditional deployment when you deploy to Kubernetes or other environments with restricted Docker daemon access, or when you need a debug mode. The traditional method needs peer access to the Docker daemon and usually rebuilds code on the peer, which needs internet access. (docs/source/cc_basic.md)
- The cost of chaincode as a service is that an administrator orchestrates the build and deployment phase, which adds a step but gives control. The installed package then holds no code, only where the chaincode is hosted, such as hostname, port, and TLS configuration. (docs/source/cc_basic.md)
- Use DevMode for fast iterative development and debugging, never for production. DevMode needs TLS disabled on all nodes, and TLS is strongly recommended in production. (docs/source/peer-chaincode-devmode.md)
- Remove the `DEBUG=true` entry point script (`docker/docker-entrypoint.sh`) from production images for security reasons. (docs/source/cc_basic.md)
- When single stepping in a debugger, raise the chaincode transaction timeout from the 30 second default to 300 seconds with `CORE_CHAINCODE_EXECUTETIMEOUT=300s` on each peer. (docs/source/cc_basic.md)
- Compile TypeScript chaincode with `sourcemaps`, otherwise a debugger has difficulty matching the source. (docs/source/cc_basic.md)

## Tutorial

- Write the Go asset-transfer chaincode. Create the module and source file. (docs/source/chaincode4ade.rst)

```bash
mkdir atcc && cd atcc
go mod init atcc
touch atcc.go
```

- Housekeeping: import the contract API package and define the `SmartContract` type. (docs/source/chaincode4ade.rst)

```go
package main

import (
  "fmt"
  "encoding/json"
  "log"
  "github.com/hyperledger/fabric-contract-api-go/contractapi"
)

// SmartContract provides functions for managing an Asset
type SmartContract struct {
  contractapi.Contract
}
```

- Define the asset with fields in alphabetic order, as the doc advises for determinism. (docs/source/chaincode4ade.rst)

```go
// Asset describes basic details of what makes up a simple asset
// Insert struct field in alphabetic order => to achieve determinism accross languages
// golang keeps the order when marshal to json but doesn't order automatically

type Asset struct {
  AppraisedValue int    `json:"AppraisedValue"`
  Color          string `json:"Color"`
  ID             string `json:"ID"`
  Owner          string `json:"Owner"`
  Size           int    `json:"Size"`
}
```

- Create an asset only if it does not exist. (docs/source/chaincode4ade.rst)

```go
// CreateAsset issues a new asset to the world state with given details.
func (s *SmartContract) CreateAsset(ctx contractapi.TransactionContextInterface, id string, color string, size int, owner string, appraisedValue int) error {
  exists, err := s.AssetExists(ctx, id)
  if err != nil {
    return err
  }
  if exists {
    return fmt.Errorf("the asset %s already exists", id)
  }

  asset := Asset{
    ID:             id,
    Color:          color,
    Size:           size,
    Owner:          owner,
    AppraisedValue: appraisedValue,
  }
  assetJSON, err := json.Marshal(asset)
  if err != nil {
    return err
  }

  return ctx.GetStub().PutState(id, assetJSON)
}
```

- Read an asset and check existence with `GetState`. (docs/source/chaincode4ade.rst)

```go
// ReadAsset returns the asset stored in the world state with given id.
func (s *SmartContract) ReadAsset(ctx contractapi.TransactionContextInterface, id string) (*Asset, error) {
  assetJSON, err := ctx.GetStub().GetState(id)
  if err != nil {
    return nil, fmt.Errorf("failed to read from world state: %v", err)
  }
  if assetJSON == nil {
    return nil, fmt.Errorf("the asset %s does not exist", id)
  }

  var asset Asset
  err = json.Unmarshal(assetJSON, &asset)
  if err != nil {
    return nil, err
  }

  return &asset, nil
}

// AssetExists returns true when asset with given ID exists in world state
func (s *SmartContract) AssetExists(ctx contractapi.TransactionContextInterface, id string) (bool, error) {
  assetJSON, err := ctx.GetStub().GetState(id)
  if err != nil {
    return false, fmt.Errorf("failed to read from world state: %v", err)
  }

  return assetJSON != nil, nil
}
```

- Delete with `DelState`, and read all assets with an open-ended range query. (docs/source/chaincode4ade.rst)

```go
// DeleteAsset deletes an given asset from the world state.
func (s *SmartContract) DeleteAsset(ctx contractapi.TransactionContextInterface, id string) error {
  exists, err := s.AssetExists(ctx, id)
  if err != nil {
    return err
  }
  if !exists {
    return fmt.Errorf("the asset %s does not exist", id)
  }

  return ctx.GetStub().DelState(id)
}

// GetAllAssets returns all assets found in world state
func (s *SmartContract) GetAllAssets(ctx contractapi.TransactionContextInterface) ([]*Asset, error) {
  // range query with empty string for startKey and endKey does an
  // open-ended query of all assets in the chaincode namespace.
  resultsIterator, err := ctx.GetStub().GetStateByRange("", "")
  if err != nil {
    return nil, err
  }
  defer resultsIterator.Close()

  var assets []*Asset
  for resultsIterator.HasNext() {
    queryResponse, err := resultsIterator.Next()
    if err != nil {
      return nil, err
    }

    var asset Asset
    err = json.Unmarshal(queryResponse.Value, &asset)
    if err != nil {
      return nil, err
    }
    assets = append(assets, &asset)
  }

  return assets, nil
}
```

- The sample also defines `InitLedger`, `UpdateAsset`, and `TransferAsset` the same way. Finish with `main`, which creates the chaincode and starts it. (docs/source/chaincode4ade.rst)

```go
func main() {
  assetChaincode, err := contractapi.NewChaincode(&SmartContract{})
  if err != nil {
    log.Panicf("Error creating asset-transfer-basic chaincode: %v", err)
  }

  if err := assetChaincode.Start(); err != nil {
    log.Panicf("Error starting asset-transfer-basic chaincode: %v", err)
  }
}
```

- A Node.js contract transaction that creates an asset looks like this. (docs/source/smartcontract/smartcontract.md)

```javascript
    async CreateAsset(ctx, id, color, size, owner, appraisedValue) {
        const asset = {
            ID: id,
            Color: color,
            Size: size,
            Owner: owner,
            AppraisedValue: appraisedValue,
        };
        return ctx.stub.putState(id, Buffer.from(JSON.stringify(asset)));
    }
```

- Vendor the Go dependencies before packaging. (docs/source/chaincode4ade.rst)

```bash
go mod tidy
go mod vendor
```

- DevMode tutorial, setup: clone the Fabric repository, build the binaries, set `PATH` and `FABRIC_CFG_PATH`, and create `/var/hyperledger`. All commands run from the `fabric/` folder. (docs/source/peer-chaincode-devmode.md)

```bash
make orderer peer configtxgen
export PATH=$(pwd)/build/bin:$PATH
export FABRIC_CFG_PATH=$(pwd)/sampleconfig
sudo mkdir /var/hyperledger
sudo chown ????? /var/hyperledger
configtxgen -profile SampleDevModeSolo -channelID syschannel -outputBlock genesisblock -configPath $FABRIC_CFG_PATH -outputBlock "$(pwd)/sampleconfig/genesisblock"
```

- DevMode tutorial, start the orderer and then the peer with `--peer-chaincodedev=true`. Set `CORE_OPERATIONS_LISTENADDRESS` only if the orderer and peer share an environment, with any port except 9443. (docs/source/peer-chaincode-devmode.md)

```bash
ORDERER_GENERAL_GENESISPROFILE=SampleDevModeSolo orderer
export CORE_OPERATIONS_LISTENADDRESS=127.0.0.1:9444
FABRIC_LOGGING_SPEC=chaincode=debug CORE_PEER_CHAINCODELISTENADDRESS=0.0.0.0:7052 peer node start --peer-chaincodedev=true
```

- DevMode tutorial, create channel `ch1` and join the peer. (docs/source/peer-chaincode-devmode.md)

```bash
configtxgen -channelID ch1 -outputCreateChannelTx ch1.tx -profile SampleSingleMSPChannel -configPath $FABRIC_CFG_PATH
peer channel create -o 127.0.0.1:7050 -c ch1 -f ch1.tx
peer channel join -b ch1.block
```

- DevMode tutorial, build the `simple` chaincode and start it. `CORE_CHAINCODE_ID_NAME` must be `<CHAINCODE_NAME>:<CHAINCODE_VERSION>`, here `mycc:1.0`, or the peer cannot find the chaincode. (docs/source/peer-chaincode-devmode.md)

```bash
go build -o simpleChaincode ./integration/chaincode/simple/cmd
CORE_CHAINCODE_LOGLEVEL=debug CORE_PEER_TLS_ENABLED=false CORE_CHAINCODE_ID_NAME=mycc:1.0 ./simpleChaincode -peer.address 127.0.0.1:7052
```

- DevMode tutorial, approve and commit the definition once, using the same value for `--package-id` as `CORE_CHAINCODE_ID_NAME`. (docs/source/peer-chaincode-devmode.md)

```bash
peer lifecycle chaincode approveformyorg  -o 127.0.0.1:7050 --channelID ch1 --name mycc --version 1.0 --sequence 1 --init-required --signature-policy "OR ('SampleOrg.member')" --package-id mycc:1.0
peer lifecycle chaincode checkcommitreadiness -o 127.0.0.1:7050 --channelID ch1 --name mycc --version 1.0 --sequence 1 --init-required --signature-policy "OR ('SampleOrg.member')"
peer lifecycle chaincode commit -o 127.0.0.1:7050 --channelID ch1 --name mycc --version 1.0 --sequence 1 --init-required --signature-policy "OR ('SampleOrg.member')" --peerAddresses 127.0.0.1:7051
```

- DevMode tutorial, initialize, move 10 from `a` to `b`, and query `a`, which changes from 100 to 90. (docs/source/peer-chaincode-devmode.md)

```bash
CORE_PEER_ADDRESS=127.0.0.1:7051 peer chaincode invoke -o 127.0.0.1:7050 -C ch1 -n mycc -c '{"Args":["init","a","100","b","200"]}' --isInit
CORE_PEER_ADDRESS=127.0.0.1:7051 peer chaincode invoke -o 127.0.0.1:7050 -C ch1 -n mycc -c '{"Args":["invoke","a","b","10"]}'
CORE_PEER_ADDRESS=127.0.0.1:7051 peer chaincode invoke -o 127.0.0.1:7050 -C ch1 -n mycc -c '{"Args":["query","a"]}'
```

- Chaincode as a service with the test network: run the monitor script in one terminal, bring up the network in another, then deploy. The script watches containers on the `fabric_test` network. (docs/source/cc_basic.md)

```bash
./test-network/monitordocker.sh
cd test-network
./network.sh up createChannel
./network.sh deployCCAAS  -ccn basicts -ccp ../asset-transfer-basic/chaincode-typescript
```

- Chaincode as a service, test the deployed contract as Org1 by querying its metadata, then repeat for `org2`. For Java, deploy with `-ccn basicj -ccp ../asset-transfer-basic/chaincode-java`. (docs/source/cc_basic.md)

```bash
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org1.example.com/tlsca/tlsca.org1.example.com-cert.pem
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp
export CORE_PEER_ADDRESS=localhost:7051
export PATH=${PWD}/../bin:$PATH
export FABRIC_CFG_PATH=${PWD}/../config
peer chaincode query -C mychannel -n basicts -c '{"Args":["org.hyperledger.fabric:GetMetadata"]}' | jq
```

- Chaincode as a service, debugging: `-ccaasdocker false` makes `deployCCAAS` skip building the image and starting the container and print the commands it would have run. Then build the image by hand. (docs/source/cc_basic.md)

```bash
./network.sh deployCCAAS  -ccn basicj -ccp ../asset-transfer-basic/chaincode-java -ccaasdocker false
docker build -f ../asset-transfer-basic/chaincode-java/Dockerfile -t basicj_ccaas_image:latest --build-arg CC_SERVER_PORT=9999 ../asset-transfer-basic/chaincode-java
```

- Chaincode as a service, start a Node.js container in the foreground with the debug port forwarded. The container name must match the name in the peer's `connection.json`. (docs/source/cc_basic.md)

```bash
 docker run --rm -it -p 9229:9229 --name peer0org2_basic_ccaas --network fabric_test -e DEBUG=true -e CHAINCODE_SERVER_ADDRESS=0.0.0.0:9999 -e CHAINCODE_ID=basic_1.0:7c7dff5cdc43c77ccea028c422b3348c3c1fb5a26ace0077cf3cc627bd355ef0 -e CORE_CHAINCODE_ID_NAME=basic_1.0:7c7dff5cdc43c77ccea028c422b3348c3c1fb5a26ace0077cf3cc627bd355ef0 basic_ccaas_image:latest
```

## Reference

- World state access calls the docs use: `GetState`, `PutState`, `DelState`, and `GetStateByRange(startKey, endKey)`, where empty strings for both keys do an open-ended query of the chaincode namespace. Identity: `ctx.GetStub().GetCreator()`. Startup: `contractapi.NewChaincode(&SmartContract{})` and `Start()`. (docs/source/chaincode4ade.rst)
- Contract API documentation by language: Go `godoc.org/github.com/hyperledger/fabric-contract-api-go/contractapi`, Node.js `hyperledger.github.io/fabric-chaincode-node`, Java `hyperledger.github.io/fabric-chaincode-java`. Shim documentation is separate, for example Go `godoc.org/github.com/hyperledger/fabric-chaincode-go/shim`. (docs/source/chaincode4ade.rst)
- System chaincodes: `_lifecycle` (install, approve, commit), LSCC (1.x lifecycle, old lifecycle: know for migration, never for new work), CSCC (channel configuration changes, runs in all peers), QSCC (ledger APIs such as block and transaction query, runs in all peers), ESCC (signs a transaction response, runs in endorsing peers), VSCC (validates a transaction including endorsement policy and read-write set versioning). (docs/source/smartcontract/smartcontract.md)
- Chaincode as a service, Java: no code or build change. The as-a-service mode is used when `CHAINCODE_SERVER_ADDRESS` is set, and the sample `docker run` passes `CHAINCODE_SERVER_ADDRESS=0.0.0.0:9999` and `CORE_CHAINCODE_ID_NAME=<use package id here>`. (docs/source/cc_basic.md)
- Chaincode as a service, Node.js: change the `package.json` start command from `fabric-chaincode-node start` to `fabric-chaincode-node server --chaincode-address=$CHAINCODE_SERVER_ADDRESS --chaincode-id=$CHAINCODE_ID`. (docs/source/cc_basic.md)
- Chaincode as a service, debug ports: Node.js uses 9229 with `-e DEBUG=true`. Java uses 8000 with `java -agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=0.0.0.0:8000 -jar /chaincode.jar`, and the address must be `0.0.0.0` so a debugger can attach from outside the container. (docs/source/cc_basic.md)
- Port 9999 does not need forwarding to the host because the peer reaches the container over the Docker network. (docs/source/cc_basic.md)
- Multiple peers: Fabric requires the package ID to be consistent across all peers in an organization, so `connection.json` supports golang template syntax. The context comes from the `CHAINCODE_AS_A_SERVICE_BUILDER_CONFIG` variable on each peer, and only values, not keys, can be templated. (docs/source/cc_basic.md)

```json
{
  "address": "{{.peername}}_assettransfer_ccaas:9999",
  "dial_timeout": "10s",
  "tls_required": false
}
```

```bash
CHAINCODE_AS_A_SERVICE_BUILDER_CONFIG="{\"peername\":\"org1peer1\"}"
```

- The deployed contract's metadata is read with the function name `org.hyperledger.fabric:GetMetadata` through `peer chaincode query`. (docs/source/cc_basic.md)
- DevMode environment variables: `CORE_CHAINCODE_ID_NAME`, `CORE_CHAINCODE_LOGLEVEL`, `CORE_PEER_TLS_ENABLED`, `CORE_PEER_CHAINCODELISTENADDRESS` (7052 in the tutorial), `CORE_OPERATIONS_LISTENADDRESS`, `FABRIC_LOGGING_SPEC`, and `ORDERER_GENERAL_GENESISPROFILE`. Peer flag: `--peer-chaincodedev=true`. (docs/source/peer-chaincode-devmode.md)

## Others

- The full sample program in the doc declares `Asset` with `ID` first and lower-case JSON tags (`color`, `size`, `owner`, `appraisedValue`), which does not follow the alphabetic order advice. The alphabetic struct shown in the tutorial above is the one the doc builds for determinism. (docs/source/chaincode4ade.rst)
- The vendoring section says `peer chaincode package` and `peer chaincode install` include the vendored code. Those are the old lifecycle commands: know for migration, never for new work. The deploy tutorial uses `peer lifecycle chaincode package`. (docs/source/chaincode4ade.rst)
- A chaincode that calls a chaincode on a different channel gets a read `Query` only, which does not take part in state validation checks in the commit phase. (docs/source/chaincode4ade.rst)
- Endorsement policies distinguish Fabric from systems where any node can generate a valid transaction, because transactions must be validated by trusted organizations. (docs/source/smartcontract/smartcontract.md)
- Version notes for chaincode as a service: the doc says Fabric v2.4.1 added a preconfigured builder named `ccaasbuilder` in the peer Docker image, shipped the `ccaasbuilder` applications in the binary tgz archive, updated `sampleconfig/core.yaml` to refer to it, and removed the Java custom bootstrap main class requirement. The Node.js chaincode already had this, and it was planned for Go. The core functionality exists in earlier releases but needs custom external builder binaries and a correct `core.yaml`. (docs/source/cc_basic.md)
- Troubleshooting a badly formed JSON structure in the package makes the peer log `Failed to unmarshal json: cannot unmarshal string into Go value of type map[string]interface {} command=build`. (docs/source/cc_basic.md)
- DevMode doc caveats: its sample output shows Fabric version 2.3.0 and uses a system channel genesis block (`syschannel`) with the `SampleDevModeSolo` profile. The doc has not been rewritten for 2.5, so check each command against the peer you run. (docs/source/peer-chaincode-devmode.md)
- In DevMode, TLS cannot be enabled and the network is not a template for any production network. (docs/source/peer-chaincode-devmode.md)
- The sdk_chaincode page only lists links to the contract API and application API repositories and their documentation for Go, Node.js, and Java. It holds no code or flags. (docs/source/sdk_chaincode.md)
