# CLI command index (Fabric 2.5.16)

One row per command as written in the docs. Owner is the topic file with the highest rank in the priority order. "Also in" lists the other topic files that name the command.

| Command | Purpose | Owner | Also in |
|---|---|---|---|
| `./addOrg3.sh up -c channel1` | Test network script that adds Org3 to a channel, shown before the manual steps. | channels-and-config.md |  |
| `./gradlew build` | Installs the Java sample application dependencies and builds the application. | gateway-and-events.md |  |
| `./gradlew run` | Runs the Java sample application. | gateway-and-events.md |  |
| `./install-fabric.sh --fabric-version 2.5.16 binary` | Download the v2.5.16 binaries | overview-and-versions.md |  |
| `./install-fabric.sh -h` | Show the install script options | overview-and-versions.md |  |
| `./install-fabric.sh d s b` | Short form of the components docker, samples and binary | overview-and-versions.md |  |
| `./install-fabric.sh docker samples binary` | Download the Docker images, the samples repository and the binaries | overview-and-versions.md |  |
| `./monitordocker.sh fabric_test` | Start Logspout to stream the aggregated logs of the Docker containers on the network. | chaincode-lifecycle.md |  |
| `./network.sh -h` | Print the test network script help text | overview-and-versions.md |  |
| `./network.sh createChannel` | Create and join a channel after the network is created | overview-and-versions.md |  |
| `./network.sh createChannel -c channel1` | Create a channel with a custom name | overview-and-versions.md |  |
| `./network.sh deployCC` | Uses the test network script to deploy the smart contract to the channel. | private-data.md |  |
| `./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-go -ccl go` | Deploy a chaincode to a channel (defaults to asset-transfer-basic) | overview-and-versions.md |  |
| `./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-go/ -ccl go -c channel1` | Test network script: deploys the Basic chaincode to a channel. Mentioned after channel setup, not covered in the topic file. | channels-and-config.md |  |
| `./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-typescript/ -ccl typescript` | Deploys the chaincode package using the chaincode lifecycle: package, install, query installed, approve for Org1 and Org2, commit. | gateway-and-events.md |  |
| `./network.sh deployCC -ccn ledger -ccp ../asset-transfer-ledger-queries/chaincode-go/ -ccl go -ccep "OR('Org1MSP.peer','Org2MSP.peer')"` | Deploy the asset transfer ledger queries smart contract to mychannel with an OR endorsement policy. | state-database.md |  |
| `./network.sh deployCCAAS  -ccn basicj -ccp ../asset-transfer-basic/chaincode-java -ccaasdocker false` | Skip building the image and starting the container, and print the commands that would have run. | chaincode-development.md |  |
| `./network.sh deployCCAAS  -ccn basicts -ccp ../asset-transfer-basic/chaincode-typescript` | Build the chaincode image, install, approve, and commit the definition, and start the chaincode as a service containers. | chaincode-development.md |  |
| `./network.sh down` | Kill any active or stale Docker containers and remove previously generated artifacts, or bring the test network down. | chaincode-lifecycle.md | private-data.md, channels-and-config.md, gateway-and-events.md, overview-and-versions.md |
| `./network.sh up` | Test network script: starts the sample network (used before the channel tutorials). | channels-and-config.md | overview-and-versions.md |
| `./network.sh up -ca` | Bring up the network with Certificate Authorities to generate crypto material | overview-and-versions.md |  |
| `./network.sh up createChannel` | Start the test network and create a channel named mychannel with Org1 and Org2, joining one peer of each. | chaincode-lifecycle.md | overview-and-versions.md |
| `./network.sh up createChannel -c channel1` | Test network script: starts the network with one channel named channel1. | channels-and-config.md |  |
| `./network.sh up createChannel -c mychannel -ca` | Launches the Fabric test network with two peers, an ordering service, and three certificate authorities, and creates the channel. | gateway-and-events.md |  |
| `./network.sh up createChannel -ca -s couchdb` | Deploys a Fabric network with a single channel named mychannel, two organizations, certificate authorities, an ordering service, and CouchDB as the state database. | private-data.md |  |
| `./network.sh up createChannel -s couchdb` | Deploy the test network with CouchDB as the state database, one ordering node, and channel mychannel. | state-database.md |  |
| `./orderer start` | Starts the orderer node after orderer.yaml is configured and the deployment backend is ready (run from the bin folder). | deployment-production.md |  |
| `./peer node start` | Starts the peer node after core.yaml is configured and the deployment backend is ready (run from the bin folder). | deployment-production.md |  |
| `./test-network/monitordocker.sh` | Watch activity from all Docker containers added to the Fabric test network. | chaincode-development.md |  |
| `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/master/install.sh)"` | Install Homebrew, which the docs recommend for managing the macOS prerequisites | overview-and-versions.md |  |
| `bin/build CHAINCODE_SOURCE_DIR CHAINCODE_METADATA_DIR BUILD_OUTPUT_DIR` | Transform the chaincode package into executable chaincode and artifacts for release and run. | external-chaincode.md |  |
| `bin/detect CHAINCODE_SOURCE_DIR CHAINCODE_METADATA_DIR` | Determine whether a buildpack should be used to build the chaincode package and launch it. Exit code 0 means yes. | external-chaincode.md |  |
| `bin/release BUILD_OUTPUT_DIR RELEASE_OUTPUT_DIR` | Optional. Provide chaincode metadata to the peer, such as CouchDB indexes and chaincode/server/connection.json. | external-chaincode.md |  |
| `bin/run BUILD_OUTPUT_DIR RUN_METADATA_DIR` | Optional. Run the chaincode, with chaincode.json in the run metadata directory. | external-chaincode.md |  |
| `brew --version` | Print the Homebrew version | overview-and-versions.md |  |
| `brew cask install --appdir="/Applications" docker` | Install Docker Desktop with Homebrew v2.x | overview-and-versions.md |  |
| `brew install --cask --appdir="/Applications" docker` | Install Docker Desktop with Homebrew, a Mac prerequisite (Homebrew version, not Fabric) | overview-and-versions.md |  |
| `brew install curl` | Install cURL on macOS if it is not already installed | overview-and-versions.md |  |
| `brew install git` | Install git on macOS if it is not already installed | overview-and-versions.md |  |
| `brew install go@1.26.4` | Optional: install Go, needed only for Go chaincode or SDK applications (example version in the docs) | overview-and-versions.md |  |
| `brew install jq` | Optional: install jq, needed only for channel configuration tutorials | overview-and-versions.md |  |
| `CC_CONTAINERS=$(docker ps / grep dev-$PEER_CONTAINER / awk '{print $1}')` | Collect the IDs of the peer's chaincode containers | upgrade.md |  |
| `CC_IMAGES=$(docker images / grep dev-$PEER / awk '{print $1}')` | Collect the IDs of the peer's chaincode images | upgrade.md |  |
| `cd fabric-samples/test-network` | Navigate to the test network directory in the fabric-samples clone. | chaincode-lifecycle.md | overview-and-versions.md |
| `configtxgen` | Creates the genesis block or channel configuration block from configtx.yaml; replaces consenter certificate paths with certificate bytes. | ordering-and-raft.md | overview-and-versions.md |
| `configtxgen -channelID ch1 -outputCreateChannelTx ch1.tx -profile SampleSingleMSPChannel -configPath $FABRIC_CFG_PATH` | Generate the channel creation transaction for channel ch1. | chaincode-development.md |  |
| `configtxgen -inspectBlock` | Print the configuration contained in a genesis block to the screen as JSON. | channels-and-config.md |  |
| `configtxgen -inspectChannelCreateTx` | Print the configuration contained in a channel creation transaction to the screen as JSON. | channels-and-config.md |  |
| `configtxgen -outputAnchorPeersUpdate` | Marked [DEPRECATED] in the docs: deprecated, know for migration, never for new work. Creates a config update to update an anchor peer (works only with the default channel creation, and only for the first update). Use configtxlator instead. | channels-and-config.md |  |
| `configtxgen -outputBlock` | Write a genesis block for a channel from a profile in configtx.yaml. | channels-and-config.md | deployment-production.md |
| `configtxgen -outputCreateChannelTx` | Write a channel creation transaction for a profile in configtx.yaml. | channels-and-config.md |  |
| `configtxgen -printOrg` | Build an organization definition from configtx.yaml and print it as JSON, useful when adding an organization to a channel. | channels-and-config.md |  |
| `configtxgen -profile SampleDevModeSolo -channelID syschannel -outputBlock genesisblock -configPath $FABRIC_CFG_PATH -outputBlock "$(pwd)/sampleconfig/genesisblock"` | Generate the genesis block for the ordering service in the DevMode tutorial. | chaincode-development.md |  |
| `configtxlator` | Listed among the precompiled CLI tool binaries; the FAQ points to its topic for reconfiguring the network | overview-and-versions.md |  |
| `configtxlator compute_update` | Take two marshaled common.Config messages and compute the config update that transitions between the two. | channels-and-config.md |  |
| `configtxlator proto_decode` | Convert a proto message to JSON. | channels-and-config.md |  |
| `configtxlator proto_encode` | Convert a JSON document to protobuf. | channels-and-config.md |  |
| `configtxlator start` | Start the configtxlator REST server. | channels-and-config.md |  |
| `configtxlator version` | Show version information. | channels-and-config.md |  |
| `CORE_CHAINCODE_LOGLEVEL=debug CORE_PEER_TLS_ENABLED=false CORE_CHAINCODE_ID_NAME=mycc:1.0 ./simpleChaincode -peer.address 127.0.0.1:7052` | Start the chaincode and connect it to the DevMode peer. | chaincode-development.md |  |
| `cryptogen` | Creates a TLS certificate. Subject Alternative Names are listed under the SANS element of its config yaml. | identity-msp-ca.md | deployment-production.md, overview-and-versions.md |
| `cryptogen extend` | Extend an existing network. | channels-and-config.md |  |
| `cryptogen generate` | Generate key material. | channels-and-config.md |  |
| `cryptogen help` | Show help. | channels-and-config.md |  |
| `cryptogen showtemplate` | Show the default configuration template. | channels-and-config.md |  |
| `cryptogen version` | Show version information. | channels-and-config.md |  |
| `curl --version` | Print the cURL version | overview-and-versions.md |  |
| `curl -i -X POST -H "Content-Type: application/json" -d "{\"index\":{\"fields\":[\"docType\",\"owner\"]}, \"name\":\"indexOwner\", \"ddoc\":\"indexOwnerDoc\", \"type\":\"json\"}" http://username:password@hostname:port/mychannel_ledger/_index` | Create an index directly in the CouchDB channel_chaincode database. | state-database.md |  |
| `curl -sSLO https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh && chmod +x install-fabric.sh` | Download the Fabric install script and make it executable | overview-and-versions.md |  |
| `curl -X DELETE http://admin:adminpw@localhost:5984/{database_name}/_index/{design_doc}/json/{index_name} -H  "accept: */*" -H  "Host: localhost:5984"` | Delete an index, which Fabric tooling does not manage. | state-database.md |  |
| `curl -X DELETE http://admin:adminpw@localhost:5984/mychannel_ledger/_index/indexOwnerDoc/json/indexOwner -H  "accept: */*" -H  "Host: localhost:5984"` | Delete the index used in the tutorial. | state-database.md |  |
| `discover` | Listed among the precompiled CLI tool binaries installed by the install script | overview-and-versions.md |  |
| `discover [<flags>] <command> [<args> ...]` | Command line client for the Fabric discovery service. | peers-gossip-discovery.md |  |
| `discover config` | Discover channel config (configuration query). | peers-gossip-discovery.md |  |
| `discover endorsers` | Discover chaincode endorsers (endorsers query). | peers-gossip-discovery.md |  |
| `discover peers` | Discover peers (peer membership query). | peers-gossip-discovery.md |  |
| `discover saveConfig` | Save the config passed by flags into the file specified by --configFile. | peers-gossip-discovery.md |  |
| `docker --version` | Confirm that the docker executable is installed | overview-and-versions.md |  |
| `docker build -f ../asset-transfer-basic/chaincode-java/Dockerfile -t basicj_ccaas_image:latest --build-arg CC_SERVER_PORT=9999 ../asset-transfer-basic/chaincode-java` | Manually build the Docker image of the Java chaincode for chaincode as a service. | chaincode-development.md |  |
| `docker cp $ORDERER_CONTAINER:/var/hyperledger/production/orderer/ ./$LEDGERS_BACKUP/$ORDERER_CONTAINER` | Back up the ordering node's ledger and MSP | upgrade.md |  |
| `docker cp $PEER_CONTAINER:/var/hyperledger/production ./$LEDGERS_BACKUP/$PEER_CONTAINER` | Back up the peer's ledger and MSP | upgrade.md |  |
| `docker logs <chaincode_container_id>` | Shows chaincode stdout and stderr that are not forwarded to the peer log (Docker). | operations-and-monitoring.md |  |
| `docker logs peer0.org1.example.com  2>&1 / grep "CouchDB index"` | Search the peer log to confirm the CouchDB index was created. | state-database.md |  |
| `docker logs peer0.org1.example.com 2>&1 / grep -i -a -E 'private/pvt/privdata'` | View the private data logs. Note the highest block number. | private-data.md |  |
| `docker network create fabric-test` | Create the Docker network in advance, before the test network exists. | chaincode-development.md |  |
| `docker network prune` | Remove Docker networks that no container uses | overview-and-versions.md |  |
| `docker ps` | Verify that the chaincode containers started on the peers. | chaincode-lifecycle.md |  |
| `docker ps -a` | List all Docker containers, including the test network nodes | overview-and-versions.md |  |
| `docker rm -f $(docker ps -aq)` | Remove all containers (troubleshooting, when problems persist) | overview-and-versions.md |  |
| `docker rm -f $ORDERER_CONTAINER` | Remove the ordering node container so the new one can take its name | upgrade.md |  |
| `docker rm -f $PEER_CONTAINER` | Remove the peer container so the new one can take its name | upgrade.md |  |
| `docker rm logspout` | Remove the Logspout container when finished. | chaincode-lifecycle.md |  |
| `docker rmi -f $(docker images -q)` | Remove all images (troubleshooting, when problems persist) | overview-and-versions.md |  |
| `docker rmi -f $(docker images / grep dev-peer[0-9] / awk '{print $3}')` | Remove chaincode images left from prior runs | overview-and-versions.md |  |
| `docker run --rm -d --name peer0org1_assettx_ccaas --network fabric_test -e CHAINCODE_SERVER_ADDRESS=0.0.0.0:9999 -e CORE_CHAINCODE_ID_NAME=<use package id here> assettx_ccaas_image:latest` | Run the Java chaincode in as-a-service mode with the two required variables. | chaincode-development.md |  |
| `docker run --rm -it --name peer0org1_basicj_ccaas -p 8000:8000 --network fabric_test -e DEBUG=true -e CHAINCODE_SERVER_ADDRESS=0.0.0.0:9999 -e CHAINCODE_ID=<package id> -e CORE_CHAINCODE_ID_NAME=<package id> basicj_ccaas_image:latest` | Run the Java chaincode in the foreground with the JVM debug port 8000 forwarded. | chaincode-development.md |  |
| `docker run --rm -it -p 9229:9229 --name peer0org2_basic_ccaas --network fabric_test -e DEBUG=true -e CHAINCODE_SERVER_ADDRESS=0.0.0.0:9999 -e CHAINCODE_ID=<package id> -e CORE_CHAINCODE_ID_NAME=<package id> basic_ccaas_image:latest` | Run the Node.js chaincode in the foreground with the debug port 9229 forwarded. | chaincode-development.md |  |
| `docker run --rm -v /opt/backup/$PEER_CONTAINER/:/var/hyperledger/production/ -v /opt/msp/:/etc/hyperledger/fabric/msp/ --env-file ./env<name of node>.list --name $PEER_CONTAINER hyperledger/fabric-peer:2.0 peer node upgrade-dbs` | Drop and prepare the local peer databases for the v2.x format (1.4.x path; the docs use tag 2.0) | upgrade.md |  |
| `docker run -d -v /opt/backup/$ORDERER_CONTAINER/:/var/hyperledger/production/orderer/ -v /opt/msp/:/etc/hyperledger/fabric/msp/ --env-file ./env<name of node>.list --name $ORDERER_CONTAINER hyperledger/fabric-orderer:$IMAGE_TAG orderer` | Launch the new ordering node container with the relevant image tag | upgrade.md |  |
| `docker run -d -v /opt/backup/$PEER_CONTAINER/:/var/hyperledger/production/ -v /opt/msp/:/etc/hyperledger/fabric/msp/ --env-file ./env<name of node>.list --name $PEER_CONTAINER hyperledger/fabric-peer:$IMAGE_TAG peer node start` | Launch the new peer container with the relevant image tag | upgrade.md |  |
| `docker stop $ORDERER_CONTAINER` | Stop the ordering node before upgrading it | upgrade.md |  |
| `docker stop $PEER_CONTAINER` | Stop the peer before upgrading it | upgrade.md |  |
| `docker stop logspout` | Stop the Logspout tool when finished. | chaincode-lifecycle.md |  |
| `docker-compose --version` | Confirm that the docker-compose executable is installed | overview-and-versions.md |  |
| `export FABRIC_CFG_PATH=../config` | Points FABRIC_CFG_PATH at the folder that holds core.yaml (or orderer.yaml) when the binary runs from fabric/bin. | deployment-production.md |  |
| `export FABRIC_CFG_PATH=<PATH_TO_ORDERER_YAML>` | Sets FABRIC_CFG_PATH to the location of orderer.yaml, the fix for the orderer 'Unsupported Config Type' start error. | deployment-production.md |  |
| `export PATH=<path to download location>/bin:$PATH` | Adds the downloaded Fabric binaries to PATH so they run without a fully qualified path. | deployment-production.md |  |
| `FABRIC_LOGGING_SPEC=chaincode=debug CORE_PEER_CHAINCODELISTENADDRESS=0.0.0.0:7052 peer node start --peer-chaincodedev=true` | Start the peer in DevMode. | chaincode-development.md |  |
| `fabric-ca client` | Connects to the enrollment CA, using the TLS CA certificate, to register and enroll identities for users and nodes. | deployment-production.md |  |
| `fabric-ca-client` | Manages identities, including attribute management, and certificates, including renewal and revocation. | identity-msp-ca.md | overview-and-versions.md |
| `fabric-ca-client enroll` | Generates the identity certificates and MSP folder by providing the enroll name and secret. | private-data.md |  |
| `fabric-ca-client register` | Registers a new owner client identity using the fabric-ca-client tool. | private-data.md |  |
| `fabric-ca-server` | Initializes and starts a server process which may host one or more certificate authorities. | identity-msp-ca.md | overview-and-versions.md |
| `fabric-ca-server init` | Initializes the server, which creates IssuerPublicKey and IssuerRevocationPublicKey in its home directory. | identity-msp-ca.md |  |
| `fabric-chaincode-node server` | Run a Node.js contract API chaincode in the external service mode, set as the start script in package.json. | external-chaincode.md |  |
| `fabric-chaincode-node server --chaincode-address=$CHAINCODE_SERVER_ADDRESS --chaincode-id=$CHAINCODE_ID` | Start Node.js chaincode in the as-a-service mode. | chaincode-development.md |  |
| `fabric-chaincode-node start` | Default Node.js chaincode start command in package.json. | chaincode-development.md |  |
| `git --version` | Print the git version | overview-and-versions.md |  |
| `git config --get core.autocrlf` | Check core.autocrlf, which should print false | overview-and-versions.md |  |
| `git config --get core.longpaths` | Check core.longpaths, which should print true | overview-and-versions.md |  |
| `git config --global core.autocrlf false` | Set git core.autocrlf to false on Windows | overview-and-versions.md |  |
| `git config --global core.longpaths true` | Set git core.longpaths to true on Windows | overview-and-versions.md |  |
| `go build -o simpleChaincode ./integration/chaincode/simple/cmd` | Build the simple chaincode from fabric/integration/chaincode. | chaincode-development.md |  |
| `go mod init atcc` | Create the Go module for the chaincode. | chaincode-development.md |  |
| `go mod tidy` | Tidy the Go module dependencies before vendoring. | chaincode-development.md |  |
| `go mod vendor` | Place the external dependencies of the chaincode into a local vendor directory. | chaincode-development.md |  |
| `go run .` | Runs the Go sample application. | gateway-and-events.md |  |
| `go version` | Print the Go version | overview-and-versions.md |  |
| `GO111MODULE=on go mod vendor` | Install the Go chaincode dependencies into a vendor folder before packaging. | chaincode-lifecycle.md |  |
| `idemixgen` | Creates configuration files for the identity mixer based MSP. | identity-msp-ca.md | overview-and-versions.md |
| `idemixgen ca-keygen` | Creates CA (issuer) keys suitable for identity mixer, in the ca and msp directories of the working directory. | identity-msp-ca.md |  |
| `idemixgen signerconfig` | Generates a default signer for this Idemix MSP. | identity-msp-ca.md |  |
| `if [ -n "$CC_CONTAINERS" ] ; then docker rm -f $CC_CONTAINERS ; fi` | Remove the peer chaincode containers if any exist | upgrade.md |  |
| `if [ -n "$CC_IMAGES" ] ; then docker rmi -f $CC_IMAGES ; fi` | Remove the peer chaincode images if any exist | upgrade.md |  |
| `java -agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=0.0.0.0:8000 -jar /chaincode.jar` | Start the Java chaincode with the debugger listening on 0.0.0.0:8000. | chaincode-development.md |  |
| `jq --version` | Check whether jq, which the sample scripts use, is installed. | external-chaincode.md | overview-and-versions.md |
| `jq -s '.[0] * {"channel_group":{"groups":{"Application": {"policies": .[1].appPolicies}}}}' config.json ./enable_lifecycle.json > modified_config.json` | Add the LifecycleEndorsement and Endorsement application channel policies to modified_config.json. | chaincode-lifecycle.md |  |
| `jq -s '.[0] * {"channel_group":{"groups":{"Application": {"values": {"ACLs": {"value": {"acls": .[1].acls}}}}}}}' config.json ./enable_lifecycle.json > modified_config.json` | Add the lifecycle ACLs from enable_lifecycle.json to modified_config.json. | chaincode-lifecycle.md |  |
| `jq -s '.[0] * {"channel_group":{"groups":{"Application": {"values": {"Capabilities": .[1].application}}}}}' config.json ./capabilities.json > modified_config.json` | Add the Application capabilities to the modified channel config | upgrade.md |  |
| `jq -s '.[0] * {"channel_group":{"groups":{"Orderer": {"values": {"Capabilities": .[1].orderer}}}}}' config.json ./capabilities.json > modified_config.json` | Add the Orderer capabilities to the modified channel config | upgrade.md |  |
| `jq -s '.[0] * {"channel_group":{"values": {"Capabilities": .[1].channel}}}' config.json ./capabilities.json > modified_config.json` | Add the Channel capabilities to the modified channel config | upgrade.md |  |
| `jq -s ".[0] * {\"channel_group\":{\"groups\":{\"Application\": {\"groups\": {\"$ORGNAME\": {\"policies\": .[1].${ORGNAME}Policies}}}}}}" config.json ./enable_lifecycle.json > modified_config.json` | Add the lifecycle organization policy from enable_lifecycle.json to modified_config.json for a peer organization. | chaincode-lifecycle.md |  |
| `jq -s ".[0] * {\"channel_group\":{\"groups\":{\"Orderer\": {\"groups\": {\"$ORGNAME\": {\"values\": .[1].${ORGNAME}Endpoint}}}}}}" config.json ./orglevelEndpoints.json > modified_config.json` | Merge the organization-level OrdererEndpoints stanza into the modified channel config | upgrade.md |  |
| `kubectl logs -n <namespace> <pod_name>` | Shows chaincode stdout and stderr that are not forwarded to the peer log (Kubernetes). | operations-and-monitoring.md |  |
| `ledgerutil` | Ledger utility suite for troubleshooting diverged ledgers. Subcommands are compare, identifytxs, and verify. | peers-gossip-discovery.md |  |
| `ledgerutil compare` | Compare channel snapshots from two different peers and write difference files. | peers-gossip-discovery.md |  |
| `ledgerutil identifytxs` | Identify potentially divergent transactions that wrote to a list of keys in a peer block store. | peers-gossip-discovery.md |  |
| `ledgerutil verify` | Verify the integrity of a ledger in a peer block store using hash values. | peers-gossip-discovery.md |  |
| `make docker GO_TAGS=pkcs11` | Builds Docker images with PKCS11 enabled, because the prebuilt images are not enabled to use PKCS11. | identity-msp-ca.md |  |
| `make orderer peer configtxgen` | Build the binaries for orderer, peer, and configtxgen for the DevMode tutorial. | chaincode-development.md |  |
| `mkdir -p $HOME/go/src/github.com/<your_github_userid>` | Create a working directory (the docs give this as a Go community convention) | overview-and-versions.md |  |
| `mkdir atcc && cd atcc` | Create a directory for the asset transfer chaincode and enter it. | chaincode-development.md |  |
| `npm install` | Install the JavaScript or TypeScript chaincode dependencies into a node_modules folder before packaging. | chaincode-lifecycle.md | gateway-and-events.md |
| `npm install fabric-ca-client@latest` | Upgrade the Node.js fabric-ca-client package | upgrade.md |  |
| `npm install fabric-client@latest` | Upgrade the Node.js fabric-client package | upgrade.md |  |
| `npm start` | Runs the TypeScript sample application. | gateway-and-events.md |  |
| `oc logs -n <namespace> <pod_name>` | Shows chaincode stdout and stderr that are not forwarded to the peer log (OpenShift). | operations-and-monitoring.md |  |
| `open /Applications/Docker.app` | Launch Docker Desktop, which must run to complete its installation | overview-and-versions.md |  |
| `openssl verify` | Checks a TLS certificate against a trusted CA certificate. | identity-msp-ca.md |  |
| `openssl x509 -in cert.pem -text -noout` | Decodes the certificate details using the OpenSSL utility. | identity-msp-ca.md |  |
| `orderer` | Container command that starts the ordering node | upgrade.md | overview-and-versions.md |
| `orderer start` | Start an ordering node, shown in the channel participation tutorial before any channels exist. | channels-and-config.md |  |
| `ORDERER_GENERAL_GENESISPROFILE=SampleDevModeSolo orderer` | Start the orderer with the SampleDevModeSolo profile. | chaincode-development.md |  |
| `osnadmin` | CLI used to create and join a channel, and to add the first orderer to a channel when adding a Raft ordering node. | ordering-and-raft.md | deployment-production.md, overview-and-versions.md |
| `osnadmin channel join` | Join an Ordering Service Node (OSN) to a channel. If the channel does not yet exist, it will be created. | channels-and-config.md |  |
| `osnadmin channel list` | List channel information for an Ordering Service Node (OSN). If the channelID flag is set, more detailed information is provided for that channel. | channels-and-config.md |  |
| `osnadmin channel remove` | Remove a channel from an Ordering Service Node (OSN). | channels-and-config.md |  |
| `peer` | Top-level peer command for administrators. Subcommands are chaincode, channel, node, and version. --help gives brief help text. | peers-gossip-discovery.md | overview-and-versions.md |
| `peer chaincode` | Perform chaincode related operations on a peer, such as installing, instantiating, invoking, packaging, querying, and upgrading chaincode. | chaincode-lifecycle.md |  |
| `peer chaincode install` | Install a chaincode on a peer. This installs a chaincode deployment spec package (if provided) or packages the specified chaincode before subsequently installing it. (old lifecycle, know for migration, never for new work) | chaincode-lifecycle.md |  |
| `peer chaincode instantiate` | Deploy the specified chaincode to the network. (old lifecycle, know for migration, never for new work) | chaincode-lifecycle.md |  |
| `peer chaincode invoke` | Invoke the specified chaincode. It will try to commit the endorsed transaction to the network. | chaincode-lifecycle.md | chaincode-development.md, private-data.md, overview-and-versions.md |
| `peer chaincode invoke --isInit` | Pass the --isInit flag on invoke for chaincode that requires initialization | upgrade.md |  |
| `peer chaincode list` | Get the instantiated chaincodes in the channel if specify channel, or get installed chaincodes on the peer (old lifecycle, know for migration, never for new work) | chaincode-lifecycle.md |  |
| `peer chaincode package` | Package a chaincode and write the package to a file. (old lifecycle, know for migration, never for new work) | chaincode-lifecycle.md |  |
| `peer chaincode query` | Get endorsed result of chaincode function call and print it. It won't generate transaction. | chaincode-lifecycle.md | chaincode-development.md, private-data.md, overview-and-versions.md |
| `peer chaincode signpackage` | Sign the specified chaincode package (old lifecycle, know for migration, never for new work) | chaincode-lifecycle.md |  |
| `peer chaincode upgrade` | Upgrade an existing chaincode with the specified one. The new chaincode will immediately replace the existing chaincode upon the transaction committed. (old lifecycle, know for migration, never for new work) | chaincode-lifecycle.md |  |
| `peer channel <create/update/fetch>` | Connects to the orderer. Requires --tls and --cafile when TLS is enabled on the orderer. | identity-msp-ca.md |  |
| `peer channel create` | Create a channel and write the genesis block to a file. | channels-and-config.md |  |
| `peer channel create -o 127.0.0.1:7050 -c ch1 -f ch1.tx` | Create channel ch1 from the channel creation transaction. | chaincode-development.md |  |
| `peer channel fetch` | Fetch a specified block (newest, oldest, config, or a block number) and write it to a file. | channels-and-config.md |  |
| `peer channel getinfo` | Get blockchain information of a specified channel. Requires -c. | channels-and-config.md |  |
| `peer channel getinfo -c <name of channel>` | Shows blockchain info including the ledger height. Used before taking a snapshot and to verify a join by snapshot. | peers-gossip-discovery.md |  |
| `peer channel join` | Join the peer to a channel. | channels-and-config.md | peers-gossip-discovery.md |
| `peer channel join -b ch1.block` | Join the peer to channel ch1. | chaincode-development.md |  |
| `peer channel joinbysnapshot` | Join the peer to a channel by the specified snapshot. | channels-and-config.md |  |
| `peer channel joinbysnapshot --snapshotpath <path to snapshot>` | Joins the peer to a channel using a snapshot instead of the genesis block. | peers-gossip-discovery.md |  |
| `peer channel joinbysnapshotstatus` | Query if joinbysnapshot is running for any channel. | channels-and-config.md |  |
| `peer channel list` | List the channels the peer has joined. | channels-and-config.md |  |
| `peer channel signconfigtx` | Sign the supplied configtx update file in place on the file system. Requires -f. | channels-and-config.md |  |
| `peer channel update` | Sign and send the supplied configtx update file to the channel. Requires -f, -o, -c. | channels-and-config.md |  |
| `peer lifecycle` | Perform _lifecycle operations | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode` | Perform chaincode operations: package/install/queryinstalled/getinstalledpackage/calculatepackageid/approveformyorg/queryapproved/checkcommitreadiness/commit/querycommitted | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode approveformyorg` | Approve the chaincode definition for my organization. | chaincode-lifecycle.md | private-data.md, policies-and-acl.md |
| `peer lifecycle chaincode calculatepackageid` | Calculate the package ID for a packaged chaincode. | chaincode-lifecycle.md | overview-and-versions.md |
| `peer lifecycle chaincode checkcommitreadiness` | Check whether a chaincode definition is ready to be committed on a channel. | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode commit` | Commit the chaincode definition on the channel. | chaincode-lifecycle.md | private-data.md, policies-and-acl.md |
| `peer lifecycle chaincode getinstalledpackage` | Get an installed chaincode package from a peer. | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode install` | Install a chaincode on a peer. | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode package` | Package a chaincode and write the package to a file. | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode queryapproved` | Query an organization's approved chaincode definition from its peer. | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode querycommitted` | Query the committed chaincode definitions by channel on a peer. Optional: provide a chaincode name to query a specific definition. | chaincode-lifecycle.md |  |
| `peer lifecycle chaincode queryinstalled` | Query the installed chaincodes on a peer. | chaincode-lifecycle.md |  |
| `peer node pause` | Pauses a channel on the peer. The peer must be offline. After restart the peer does not receive blocks for the paused channel. | peers-gossip-discovery.md |  |
| `peer node rebuild-dbs` | Drops the databases for all channels and rebuilds them on peer restart. The peer must be offline. Not supported with snapshot-bootstrapped channels. | peers-gossip-discovery.md |  |
| `peer node reset` | Resets all channels to the genesis block. The peer must be offline. Not supported with snapshot-bootstrapped channels. | peers-gossip-discovery.md |  |
| `peer node resume` | Resumes a channel on the peer. The peer must be offline. After restart the peer receives blocks for the resumed channel. | peers-gossip-discovery.md |  |
| `peer node rollback` | Rolls back a channel to a specified block number. The peer must be offline. Not supported with snapshot-bootstrapped channels. | peers-gossip-discovery.md |  |
| `peer node start` | Starts a node that interacts with the network. --peer-chaincodedev starts it in chaincode development mode. | peers-gossip-discovery.md | upgrade.md |
| `peer node unjoin` | Unjoin the peer from a channel. The peer must be offline. Removes all content from the ledger and transient storage. | peers-gossip-discovery.md | overview-and-versions.md |
| `peer node upgrade-dbs` | Upgrades databases by updating the database format or dropping the databases, which are rebuilt in the new format on restart. The peer must be offline. | peers-gossip-discovery.md | upgrade.md |
| `peer snapshot cancelrequest` | Cancel a request for a snapshot at the specified block. | peers-gossip-discovery.md |  |
| `peer snapshot listpending` | List pending requests for snapshots. | peers-gossip-discovery.md |  |
| `peer snapshot submitrequest` | Submit a request for a snapshot at the specified block. Block number 0 or omitted means the last committed block. | peers-gossip-discovery.md |  |
| `peer version` | Check the version of the peer binaries, which need to be 2.0.0 or later for the deploy tutorial. | chaincode-lifecycle.md | peers-gossip-discovery.md |
| `sudo apt-get -y install docker-compose` | Install docker-compose, as the Linux Docker section shows | overview-and-versions.md |  |
| `sudo apt-get install curl` | Install cURL on Linux if it is not already installed | overview-and-versions.md |  |
| `sudo apt-get install git` | Install git on Linux if it is not already installed | overview-and-versions.md |  |
| `sudo chown ????? /var/hyperledger` | Give your user ownership of /var/hyperledger, replacing the question marks with the username. | chaincode-development.md |  |
| `sudo mkdir /var/hyperledger` | Create the default location where Fabric stores blocks, for the DevMode tutorial. | chaincode-development.md |  |
| `sudo systemctl enable docker` | Optional: start the Docker daemon when the system starts | overview-and-versions.md |  |
| `sudo systemctl start docker` | Start the Docker daemon | overview-and-versions.md |  |
| `sudo usermod -a -G docker <username>` | Add your user to the docker group | overview-and-versions.md |  |
| `tar cfz code.tar.gz connection.json metadata` | Create code.tar.gz holding connection.json and the metadata folder. | external-chaincode.md |  |
| `tar cfz myccpackage.tgz metadata.json code.tar.gz` | Create the chaincode package from metadata.json and code.tar.gz. | external-chaincode.md |  |
| `tar xvfz myccpackage.tgz` | Unpack the example package to show its required structure of metadata.json and code.tar.gz. | external-chaincode.md |  |
| `touch atcc.go` | Create the source file that holds the chaincode code. | chaincode-development.md |  |
| `tree organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/` | Show the MSP folder structure of the Org1 admin user | overview-and-versions.md |  |
