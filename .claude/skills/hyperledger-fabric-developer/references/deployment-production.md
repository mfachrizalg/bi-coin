# Deployment and production

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- The deployment guide overview is a high level sequence for setting up production Fabric network components, with best practices and considerations. Real production networks are usually built by several individuals or organizations, not one person. (docs/source/deployment_guide_overview.rst)
- Deploying a production Fabric network presumes understanding of Public Key Infrastructure and of managing distributed systems. Smart contract and application developers do not need that level of expertise, but should know how networks are deployed. (docs/source/deployment_guide_overview.rst)
- The test network is not a blueprint for production components and should not be used as one. (docs/source/deployment_guide_overview.rst)
- Peer nodes host ledgers and smart contracts, which encapsulate the shared processes and shared information of the network. (docs/source/deploypeer/peerplan.md)
- Peers connect to the ordering service and to other peers, have smart contracts installed on them, and are where ledgers are stored. (docs/source/deployment_guide_overview.rst)
- In the peer docs, "chaincode" means the packages installed on peers, and "smart contracts" means the business logic that organizations agree on. (docs/source/deploypeer/peerplan.md)
- The ordering service orders endorsed transactions into blocks, which peers validate and commit to their ledgers. (docs/source/deployment_guide_overview.rst)
- Production networks need a more robust ordering service than a single node, with at least three nodes. (docs/source/deployorderer/ordererplan.md)
- The overview recommends at least three nodes and optimally five for an ordering service. (docs/source/deployment_guide_overview.rst)
- Peers are configured with core.yaml and ordering nodes with orderer.yaml. Some cluster decisions are made in configtx.yaml, which generates the genesis block for an application channel. (docs/source/deployment_guide_overview.rst)
- The peer checklist covers the key configuration parameters for setting up a production peer. (docs/source/deploypeer/peerchecklist.md)
- The ordering node checklist covers the key configuration parameters for setting up a production ordering service. (docs/source/deployorderer/ordererchecklist.md)

## Flow

1. Decide the network configuration. Consider high availability, data residency, key security, CA layout, organizational units, state database type, system channel use, channels versus private data, container orchestration, chaincode deployment method, and firewalls. (docs/source/deployment_guide_overview.rst)
2. Set up a cluster for the resources. Fabric does not depend on how it is deployed. Persistent storage keeps MSPs, ledgers, and installed chaincodes off the container filesystem. (docs/source/deployment_guide_overview.rst)
3. Set up the CAs. Deploy the TLS CA first, and use its root certificate when you bootstrap the enrollment CA. (docs/source/deployment_guide_overview.rst)
4. Create identities and MSPs. Register and enroll the organization admin first, then register and enroll each node with the enrollment CA (role `peer` or `orderer`) and with the TLS CA. (docs/source/deployment_guide_overview.rst)
5. Deploy the nodes. Edit core.yaml or orderer.yaml before deployment, or override values with environment variables, or specify CLI flags. (docs/source/deployment_guide_overview.rst)
- Environment variable names are built from the YAML path. A parameter `peer.localMSPid` becomes `CORE_PEER_LOCALMSPID`, and `General.LocalMSPID` becomes `ORDERER_GENERAL_LOCALMSPID`. (docs/source/deployment_guide_overview.rst)
- Peer path: the peer plan lists the decisions, the peer checklist covers the core.yaml parameters, and the peer deploy page covers the start-up steps. (docs/source/deployment_guide_overview.rst)
- Peer state database: CouchDB allows JSON queries, and embedded goleveldb does not. All peers on a channel must use the same state database. (docs/source/deploypeer/peerplan.md)
- Peer block delivery: since v2.2, the default core.yaml makes peers pull blocks from the ordering service, and private data still moves peer to peer over gossip. (docs/source/deploypeer/peerplan.md)
- Peer chaincode: before Fabric 2.0, the peer built and launched chaincode with logic hard-coded into the peer. Starting with Fabric 2.0, External Builders and Launchers let operators extend the peer. (docs/source/deploypeer/peerplan.md)
- Peer discovery: service discovery depends on gossip, so the bootstrap, endpoint, and externalEndpoint parameters and anchor peers on each channel must be configured. (docs/source/deploypeer/peerplan.md)
- Orderer path: the ordering service uses Raft. A single leader validates transactions, orders blocks, and replicates them to followers, and the cluster stays available while a majority of its nodes is online. (docs/source/deployorderer/ordererplan.md)
- Orderer channels: each channel an ordering node participates in is, logically, a separate Raft instance. (docs/source/deployorderer/ordererplan.md)
- Orderer deploy path: the tutorial builds a three-node Raft ordering service that does not use a system channel genesis block, and it joins channels through the channel participation process. (docs/source/deployorderer/ordererdeploy.md)

## Lifecycle

1. Set up the CAs for each organization: at least one CA for enrollment and another for TLS. Users generally register and enroll only with the enrollment CA, and nodes register and enroll with both. The docs' example: three peers of one organization plus an ordering node of an ordering organization need at least four CAs. (docs/source/deployment_guide_overview.rst)
2. Create the organization admin identity and the organization MSP before the local MSP of any node, because the node admin certificate is needed when the local MSP is created. (docs/source/deployment_guide_overview.rst)
3. Lay out the peer certificate folders under `organizations/peerOrganizations/`. (docs/source/deploypeer/peerdeploy.md)
   - For an orderer, lay out the certificate folders under `organizations/ordererOrganizations/`. (docs/source/deployorderer/ordererdeploy.md)
4. Customize core.yaml, then start the peer with `./peer node start`. (docs/source/deploypeer/peerdeploy.md)
   - For an orderer, customize orderer.yaml, then start the node with `./orderer start`. (docs/source/deployorderer/ordererdeploy.md)
5. Join a peer to a channel only after its organization is a channel member. (docs/source/deploypeer/peerdeploy.md)
   - Ordering nodes join channels through the channel participation process. (docs/source/deployorderer/ordererdeploy.md)
6. Change configuration by editing the YAML file, which keeps changes across restarts, or by using environment variables at deployment time. (docs/source/deployment_guide_overview.rst)
7. On a binary upgrade, port your customizations into the new YAML file, and use the latest YAML file. (docs/source/deployment_guide_overview.rst)
8. Add or remove orderers from the consenter set as your use case needs. The docs point to the ordering service reconfiguration topic, which is outside this group. (docs/source/deployorderer/ordererdeploy.md)
9. Upgrade nodes after deployment through the upgrading components topic, and change channels through the config update topics. These pages are outside this group. (docs/source/deployment_guide_overview.rst)
10. The TLS CA is only used to issue certificates for nodes, and it can be shut down when that work is done. (docs/source/deployment_guide_overview.rst)
11. The docs in this group do not describe removing a peer or an orderer node. (docs/source/deployment_guide_overview.rst)

## Best practices

- Run a TLS CA and an enrollment CA for each organization, and deploy the TLS CA first. (docs/source/deployment_guide_overview.rst)
- Use intermediate CAs when you want to limit the exposure of a root CA. The docs say they are not mandatory. (docs/source/deployment_guide_overview.rst)
- LDAP can manage identities for enterprises that already have an LDAP implementation and do not want another layer of identity management. The LDAP pre-registers the members of the directory, who can then enroll based on the criteria given. (docs/source/deployment_guide_overview.rst)
- Node identities need Elliptic Curve certificates. You can use any issuing tool, and the Fabric CA is convenient because it generates the MSPs. (docs/source/deploypeer/peerdeploy.md)
- Do not use cryptogen to generate identities for a production network. The peer plan says it should never be used to generate any identities in a production scenario. (docs/source/deploypeer/peerplan.md)
- Store the ledger, the MSP, and the chaincode files on persistent storage that you mount from outside the container. (docs/source/deploypeer/peerplan.md)
- Mount the volumes for each node from outside the place where the node is deployed, so a restart does not require regenerating crypto material. (docs/source/deployment_guide_overview.rst)
- Secure configuration files with Kubernetes secrets, and consider Hardware Security Modules or encrypted persistent volumes. (docs/source/deployment_guide_overview.rst)
- Pass the CouchDB password as the environment variable `CORE_LEDGER_STATE_COUCHDBCONFIG_PASSWORD`, rather than storing it in core.yaml. (docs/source/deploypeer/peerchecklist.md)
- Run CouchDB on the same server as the peer, and do not map its container port to a server port unless connection security is in place. (docs/source/deploypeer/peerchecklist.md)
- Use CouchDB when JSON queries are required, and goleveldb when the states are simple key-value pairs. (docs/source/deploypeer/peerchecklist.md)
- If JSON queries are not needed, goleveldb improves performance and requires less management, because it is embedded in the peer process. (docs/source/deploypeer/peerplan.md)
- Do not mix CouchDB and LevelDB peers on the same channel, because CouchDB imposes data restrictions on keys and values. (docs/source/deployment_guide_overview.rst)
- Choose channels or private data by the privacy need. Some networks use more channels for isolation, while others use fewer channels with private data collections. (docs/source/deployment_guide_overview.rst)
- Bootstrap ordering nodes without a system channel configuration block. The overview says this is the recommended method. (docs/source/deployment_guide_overview.rst)
- Pick a chaincode deployment method from the three the docs list: the built-in build and run support, a customized build and run with the chaincode launcher, or a chaincode service. (docs/source/deployment_guide_overview.rst)
- Deploy each chaincode into a separate container, even when several peers on the same channel install the same chaincode. (docs/source/deploypeer/peerplan.md)
- Keep at least one redundant peer per organization on a separate virtual machine, so that a peer can go down for maintenance. (docs/source/deploypeer/peerplan.md)
- Configure client applications to use Service Discovery, so that transactions go only to peers that are available. (docs/source/deploypeer/peerplan.md)
- Give each ordering node its own node identity and its own TLS certificates. (docs/source/deployorderer/ordererplan.md)
- Enable Node OU for the MSP, so that an admin is identified by an "admin" OU in the certificate. The `config.yaml` file enables this. (docs/source/deployorderer/ordererdeploy.md)
- You do not need to specify an admin of the peer when you bootstrap it, because the role of admin comes from the OU value in the certificate. (docs/source/deploypeer/peerdeploy.md)
- Consenter sets of three, five, seven, or nine nodes are the most popular, with no more than about 50 channels per orderer. (docs/source/deployorderer/ordererplan.md)
- Keep the ordering consenter set balanced, so that each node is a consenter on about the same number of channels. (docs/source/deployorderer/ordererplan.md)
- A five-node cluster tolerates two down nodes, and a seven-node cluster tolerates three. Adding nodes adds communication overhead, so more nodes is not always better. (docs/source/deployorderer/ordererplan.md)
- Keep the default KeepAlive values unless testing shows that you need to change them. (docs/source/deployorderer/ordererchecklist.md)
- Plan a peer with about three times the resources of one ordering node, and a CA with about a tenth of the resources of a peer. Test a proof of concept under load before you size production. (docs/source/deployment_guide_overview.rst)
- As you join a peer to more channels, increase its CPU and memory allocation. Monitor storage for the state database and the blockchain. (docs/source/deployment_guide_overview.rst)
- Monitor peer and orderer storage, CPU, and memory. Extend storage when needed, and add resources if a peer struggles with simple tasks such as querying the ledger. (docs/source/deploypeer/peerplan.md)
- If an orderer struggles, for example by calling for leader elections that are not needed, increase its resource allocation. (docs/source/deployorderer/ordererplan.md)
- If the storage of a peer is exhausted, one option is to deploy a new peer with a larger storage allocation and let the ledger sync. (docs/source/deploypeer/peerplan.md)
- If the storage of an ordering node is exhausted, one option is to deploy a new node with a larger storage allocation and let it sync with the relevant ledgers. (docs/source/deployorderer/ordererplan.md)
- Consider an autoscaler for an ordering node, which allocates more resources, if your infrastructure allows it. (docs/source/deployorderer/ordererplan.md)
- Use TLS on any production network, to prevent "man in the middle" attacks. Register each peer identity with the organization's TLS CA as well as with the organization CA. (docs/source/deploypeer/peerplan.md)
- Create certificates for each ordering node with the organization's TLS CA as well as registering the node identity with the organization CA. The docs call TLS a requirement for any production network. (docs/source/deployorderer/ordererplan.md)
- Protect and secure the peer file system, make it writable by authorized users only, and back it up regularly. Use externally mounted volumes for `peer.fileSystemPath` and `peer.mspConfigPath`, so they are easy to reference when you restart or upgrade the peer. (docs/source/deploypeer/peerplan.md)
- Plan firewalls for cross-organization access. Applications that use the Fabric SDK need access to all endorsing peers from all organizations and to the ordering services for all channels, and peers need access to the ordering service on the channels where they receive blocks. (docs/source/deployment_guide_overview.rst)
- In general, keep the default value of a tuning parameter if you have no need to change it. Only a small percentage of the `core.yaml` and `orderer.yaml` parameters need customizing. (docs/source/deployment_guide_overview.rst)
- Raft clusters of more than a few dozen nodes begin to see noticeable performance degradation, and clusters of about 100 nodes begin having trouble maintaining quorum. Parameters such as the tick interval can mitigate the larger communications overhead. (docs/source/deployorderer/ordererplan.md)

## Tutorial

1. Download the peer binary and configuration files from the Fabric GitHub releases, extract them, and find the binaries in `/bin` and the configuration files in `/config`. (docs/source/deploypeer/peerdeploy.md)
2. Add the peer binary location to your PATH: (docs/source/deploypeer/peerdeploy.md)

```
export PATH=<path to download location>/bin:$PATH
```

3. Create the recommended folder structure for the peer certificates: (docs/source/deploypeer/peerdeploy.md)

```
organizations/peerOrganizations/org1.example.com/msp
organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/msp
organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls
```

4. Copy the TLS CA certificate `ca-cert.pem` to `organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/tls-cert.pem`. That path matches `peer.tls.rootcert.file`. (docs/source/deploypeer/peerdeploy.md)
5. Rename the generated TLS private key in the `keystore` folder to `peer0-key.pem`, and copy the peer TLS certificate and key into the `tls` folder. These match `peer.tls.cert.file` and `peer.tls.key.file`. (docs/source/deploypeer/peerdeploy.md)
6. If `clientAuthRequired` is `true`, copy the organization's TLS CA root certificate `ca-cert.pem` to `organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca-cert.pem`. That path matches `peer.tls.clientRootCAs.files`, and multiple files can be configured, one for each client organization. Skip this step when `clientAuthRequired` is `false`. (docs/source/deploypeer/peerdeploy.md)
7. Copy the local MSP, which holds the enrollment certificate and private key, to `organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/msp`. That path matches `peer.mspConfigPath`. (docs/source/deploypeer/peerdeploy.md)
8. Set `FABRIC_CFG_PATH` to the location of core.yaml. When you run the binary from the `fabric/bin` folder, the docs use: (docs/source/deploypeer/peerdeploy.md)

```
export FABRIC_CFG_PATH=../config
```

9. Start the peer from the `bin` folder: (docs/source/deploypeer/peerdeploy.md)

```
cd bin
./peer node start
```

10. A successful start prints a message like this one: (docs/source/deploypeer/peerdeploy.md)

```
[nodeCmd] serve -> INFO 017 Started peer with ID=[peer0.org1.example.com], network ID=[prod], address=[peer0.org1.example.com:7060]
```

11. Join the peer to a channel only after its organization is a channel member. Set at least one anchor peer for the organization, then install chaincode with the Fabric chaincode lifecycle. Only peer admin identities can install a package on a peer. (docs/source/deploypeer/peerdeploy.md)
12. For high availability, deploy at least one other peer for the organization on a separate system or virtual machine. (docs/source/deploypeer/peerdeploy.md)
13. Download the orderer binary and configuration files from the Fabric GitHub releases, extract them, and find the binaries in `/bin` and the configuration files in `/config`. The `orderer.yaml` file is required to launch an orderer. (docs/source/deployorderer/ordererdeploy.md)
14. Add the orderer binary location to your PATH, so the binary can run without its full path. (docs/source/deployorderer/ordererdeploy.md)
15. Create the folder structure for the orderer organization and its node: `organizations/ordererOrganizations/ordererOrg1.example.com/msp` with `cacerts` and `tlscacerts`, and `organizations/ordererOrganizations/ordererOrg1.example.com/orderers/orderer0.ordererOrg1.example.com`. (docs/source/deployorderer/ordererdeploy.md)
16. Copy the TLS CA root `ca-cert.pem` to `organizations/ordererOrganizations/ordererOrg1.example.com/msp/tlscacerts/tls-cert.pem`. (docs/source/deployorderer/ordererdeploy.md)
17. Copy the CA root `ca-cert.pem` to `organizations/ordererOrganizations/ordererOrg1.example.com/msp/cacerts/ca-cert.pem`. (docs/source/deployorderer/ordererdeploy.md)
18. Rename the orderer's TLS private key in the `keystore` folder to `orderer0-tls-key.pem`. Copy the orderer TLS certificate and key into `organizations/ordererOrganizations/ordererOrg1.example.com/orderers/orderer0.ordererOrg1.example.com/tls`. These match `General.TLS.Certificate` and `General.TLS.PrivateKey`. (docs/source/deployorderer/ordererdeploy.md)
19. Create `config.yaml` to enable Node OU support, and add it to the organization MSP and to the local MSP of each ordering node. (docs/source/deployorderer/ordererdeploy.md)
20. Copy the local MSP to `organizations/ordererOrganizations/ordererOrg1.example.com/orderers/orderer0.ordererOrg1.example.com/msp`. That path matches `General.LocalMSPDir`. (docs/source/deployorderer/ordererdeploy.md)
21. Set the 11 minimum parameters listed in Reference. For channels created with `osnadmin`, also set the 6 Admin parameters listed in Reference. (docs/source/deployorderer/ordererdeploy.md)
22. Set `FABRIC_CFG_PATH` to the folder that holds `orderer.yaml`, using the form from the troubleshooting section: (docs/source/deployorderer/ordererdeploy.md)

```
export FABRIC_CFG_PATH=<PATH_TO_ORDERER_YAML>
```

23. Start the orderer from the `bin` folder: (docs/source/deployorderer/ordererdeploy.md)

```
cd bin
./orderer start
```

24. A successful start shows lines like these: (docs/source/deployorderer/ordererdeploy.md)

```
INFO 01d Registrar initializing without a system channel, number of application channels: 0, with 0 consensus.Chain(s) and 0 follower.Chain(s)
INFO 01f Starting orderer:
```

25. Repeat these orderer steps to configure and start the other two orderers, to build the three-node Raft ordering service the tutorial describes. (docs/source/deployorderer/ordererdeploy.md)
26. Once the nodes exist, join them to a channel with the create channel participation process. (docs/source/deployorderer/ordererdeploy.md)
- Peer troubleshooting: `ERRO 001 Fatal error when initializing core config` means `FABRIC_CFG_PATH` is unset or wrong. Set it to the folder that holds core.yaml, for example `export FABRIC_CFG_PATH=../config`. (docs/source/deploypeer/peerdeploy.md)
- Orderer troubleshooting: `ERRO 001 failed to parse config: Error reading configuration: Unsupported Config Type ""` means `FABRIC_CFG_PATH` is not set. Set it to the location of orderer.yaml. (docs/source/deployorderer/ordererdeploy.md)
- Orderer troubleshooting: `PANI 003 Failed to setup local msp with config: administrators must be declared when no admin ou classification is set` means the local MSP lacks `config.yaml`. Create the file and copy it into the local MSP `/msp` folder. (docs/source/deployorderer/ordererdeploy.md)
- Orderer troubleshooting: `PANI 27c Failed creating a block puller: client certificate isn't in PEM format` means orderer.yaml lacks `General.Cluster.ClientCertificate` and `General.Cluster.ClientPrivateKey`. Set both to the TLS CA-issued certificate and private key, then restart the node. (docs/source/deployorderer/ordererdeploy.md)

## Reference

- **Peer checklist (core.yaml).** The checklist covers the parameter groups below. It says to edit core.yaml directly before startup, because a single environment override can affect other settings. (docs/source/deploypeer/peerchecklist.md)
- **peer.id.** (Default value should be overridden.) Gives the peer a name, such as `peer0.org1.example.com`, and it names the peer's chaincode images and containers. (docs/source/deploypeer/peerchecklist.md)
- **peer.networkId.** (Default value should be overridden.) Any name. The docs suggest a name for the planned use, such as dev, staging, test, or production. (docs/source/deploypeer/peerchecklist.md)
- **peer.listenAddress.** (Default value should be overridden.) The address the peer listens on, for example `0.0.0.0:7051`. (docs/source/deploypeer/peerchecklist.md)
- **peer.chaincodeListenAddress.** (Default value should be overridden.) Where the peer listens for chaincode. It must differ from `peer.listenAddress`, for example `0.0.0.0:7052`. If it is commented out, the peer address is used with port 7052. (docs/source/deploypeer/peerchecklist.md)
- **peer.chaincodeAddress.** (Default value should be overridden.) The address chaincode containers use to connect to the peer, for example `peer0.org1.example.com:7052`. (docs/source/deploypeer/peerchecklist.md)
- **peer.address.** (Default value should be overridden.) The address other peers in the same organization use to reach this peer, for example `peer0.org1.example.com:7051`. (docs/source/deploypeer/peerchecklist.md)
- **peer.mspConfigPath.** (Default value should be overridden.) The local MSP path. It must exist before the peer deploys, and it can be absolute or relative to `FABRIC_CFG_PATH`. Store it on persistent storage. (docs/source/deploypeer/peerchecklist.md)
- **peer.localMspId.** (Default value should be overridden.) The MSP ID of the peer's organization. It must match one MSP name in each channel the peer joins, or other nodes will not identify the peer's messages as valid. (docs/source/deploypeer/peerchecklist.md)
- **peer.fileSystemPath.** (Default value should be overridden.) Where the ledger and installed chaincodes are stored. It defaults to `/var/hyperledger/production`, the peer user needs write access, and ledger snapshots go to `ledger.snapshots.rootDir`. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.bootstrap.** (Default value should be overridden.) The other peers in the same organization that this peer contacts at startup. The peer refuses endpoints from other organizations. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.endpoint.** (Default value should be overridden.) The address that other peers in this organization use to connect to this peer. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.externalEndpoint.** (Default value should be overridden.) The address that peers in other organizations use. If it is not set, the peer is not known to other organizations and is not exposed through service discovery. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.useLeaderElection.** Defaults to `false` as of v2.2, which the docs recommend, so that peers get blocks from the ordering service. Set `true` to disseminate blocks among peers with gossip. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.orgLeader.** Defaults to `true` as of v2.2. Set `false` if you want gossip to disseminate blocks among the peers of the organization. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.state.enabled.** Defaults to `false` as of v2.2. Set `true` to use gossip to sync missing blocks, so that a lagging peer can catch up. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.pvtData.implicitCollectionDisseminationPolicy.requiredPeerCount.** (Recommended that you override this value when using private data implicit collections.) New in Fabric 2.0. It defaults to 0, and you increase it based on the number of peers in your organization. The value is the number of peers in your own organization that must receive the data, for redundancy in case a peer goes down after it endorses a transaction. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip.pvtData.implicitCollectionDisseminationPolicy.maxPeerCount.** (Recommended that you override this value when using private data implicit collections.) New in Fabric 2.0. It is the number of attempted peer disseminations, and the default is `1`. The docs recommend `n-1` for a production organization with `n` peers. (docs/source/deploypeer/peerchecklist.md)
- **peer.gossip endpoints.** Gossip is required for service discovery and private data dissemination. To use them, configure `bootstrap`, `endpoint`, and `externalEndpoint`, and set at least one anchor peer in the peer's channel configuration. (docs/source/deploypeer/peerchecklist.md)
- **peer.tls.enabled.** (Default value should be overridden.) The sample sets `false`. The docs say TLS should be enabled for all communications between nodes in production, which configures server-side TLS. After TLS is enabled, all nodes that transact with the peer also need to enable TLS. (docs/source/deploypeer/peerchecklist.md)
- **peer.tls.clientAuthRequired.** Defaults to `false`. Set `true` for mutual TLS, which adds client certificate verification. (docs/source/deploypeer/peerchecklist.md)
- **peer.tls.cert.file** and **peer.tls.key.file.** (Default values should be overridden.) The peer's TLS certificate and private key, for example `tls/server.crt` and `tls/server.key`. Before you deploy a peer, register a user for the peer and enroll the peer identity with the TLS CA to generate the TLS signed certificate. Leave the key blank if an HSM stores the private key. (docs/source/deploypeer/peerchecklist.md)
- **peer.tls.rootcert.file.** (Default value can be unset.) The root certificate chain for verifying other nodes during outbound connections. The sample path is `tls/ca.crt`. (docs/source/deploypeer/peerchecklist.md)
- **peer.tls.clientRootCAs.files.** Root certificates for verifying client connections under mutual TLS. Minimally, include the organization's TLS CA root so the peer can receive join channel requests. (docs/source/deploypeer/peerchecklist.md)
- **peer.bccsp.** (Optional.) Set `BCCSP.Default` to `PKCS11` when you use an HSM, and provide `BCCSP.PKCS11.*` according to your HSM configuration. (docs/source/deploypeer/peerchecklist.md)
- **chaincode.externalBuilders.** (Optional.) New in Fabric 2.0. Each builder needs a `name`, which is used for logging, and a `path` to the parent of the builder's `bin` directory. An optional `propagateEnvironment` list names environment variables to pass from the peer. (docs/source/deploypeer/peerchecklist.md)
- **ledger.state.stateDatabase.** Defaults to `goleveldb`, which is appropriate when ledger states are simple key-value pairs, and a LevelDB database is embedded in the peer process. Override it to `CouchDB` when you plan to use CouchDB. To avoid errors, all peers should use the same database type. There is a 1:1 relation between a peer and a CouchDB instance. (docs/source/deploypeer/peerchecklist.md)
- **ledger.state.couchDBConfig.couchDBAddress.** Required with CouchDB. The sample is `127.0.0.1:5984`. (docs/source/deploypeer/peerchecklist.md)
- **ledger.state.couchDBConfig.username** and **password.** Required with CouchDB. The user needs read and write authority on the database. (docs/source/deploypeer/peerchecklist.md)
- **ledger.snapshots.rootDir.** (Default value should be overridden.) Where snapshots are stored. It defaults to `/var/hyperledger/production/snapshots`, and the peer user needs write access. (docs/source/deploypeer/peerchecklist.md)
- **operations.** (Required when you use the operations service.) Set `operations.listenAddress`. The TLS certificate and key can be the same files as the peer's TLS files. The docs say `operations.tls.clientAuthRequired` must be set to `true` to enable mutual TLS, and `operations.tls.clientRootCAs.files` lists the client root CAs. If the client enrolled with the peer organization CA, the value is the peer organization root CA certificate. If you plan to use Prometheus metrics, you must configure the operations service here. (docs/source/deploypeer/peerchecklist.md)
- **operations (client rule).** With `clientAuthRequired` set to `true`, a client that gives no certificate, or whose certificate the service cannot verify, is rejected. Clients register with the peer's TLS CA and provide their TLS signing certificate on requests. (docs/source/deploypeer/peerchecklist.md)
- **metrics.provider.** One of `statsd`, `prometheus`, or `disabled`. The default is `disabled`. Prometheus needs no configuration beyond making the operations service available. (docs/source/deploypeer/peerchecklist.md)
- **metrics.statsd.** For `statsd`, set `network` (`tcp` or `udp`, sample `udp`) and `address` (sample `127.0.0.1:8125`). The push model does not need the operations service. (docs/source/deploypeer/peerchecklist.md)
- **Orderer checklist (orderer.yaml).** The checklist covers the parameter groups below. The key names below use the YAML spelling. (docs/source/deployorderer/ordererchecklist.md)
- **General.ListenAddress.** (default value should be overridden) The IP the orderer binds to, for example `0.0.0.0`. The address and the port are separate keys. (docs/source/deployorderer/ordererchecklist.md)
- **General.ListenPort.** (default value should be overridden) The port the orderer listens on. The sample is `7050`. (docs/source/deployorderer/ordererchecklist.md)
- **General.TLS.Enabled.** (default value should be overridden) Should be `true` in a production network. (docs/source/deployorderer/ordererchecklist.md)
- **General.TLS.PrivateKey** and **General.TLS.Certificate.** The paths to the TLS CA-issued private key and signed certificate for the node. The samples are `tls/server.key` and `tls/server.crt`. (docs/source/deployorderer/ordererchecklist.md)
- **General.TLS.RootCAs.** Should be commented out. It is normally unset and lists extra root certificates for verifying other orderers during outbound connections. (docs/source/deployorderer/ordererchecklist.md)
- **General.TLS.ClientAuthRequired.** Mutual TLS only. Setting it to `true` must be done for the entire network, not for one node. (docs/source/deployorderer/ordererchecklist.md)
- **General.TLS.ClientRootCAs.** Mutual TLS only. It can be left blank if mutual TLS is disabled. (docs/source/deployorderer/ordererchecklist.md)
- **General.KeepAlive.** The samples are `ServerMinInterval: 60s`, `ServerInterval: 7200s`, and `ServerTimeout: 20s`. Tune them only for firewalls or proxies, and only after testing. (docs/source/deployorderer/ordererchecklist.md)
- **General.Cluster.SendBufferSize.** The sample is `100`, the maximum number of messages in the egress buffer. Consensus messages are dropped when the buffer is full. (docs/source/deployorderer/ordererchecklist.md)
- **General.Cluster.ClientCertificate** and **ClientPrivateKey.** If unset, they default to `General.TLS.Certificate` and `General.TLS.PrivateKey` when the orderer does not use a separate cluster port. (docs/source/deployorderer/ordererchecklist.md)
- **General.Cluster separate listener.** `ListenPort`, `ListenAddress`, `ServerCertificate`, and `ServerPrivateKey` are an advanced option. Set all four together or leave all four unset, and set `ClientCertificate` and `ClientPrivateKey` when you set them. (docs/source/deployorderer/ordererchecklist.md)
- **General.BootstrapMethod.** `file` takes a path to a genesis or config block for the system channel. `none` lets the orderer start without a system channel. For a network without a system channel, set `none` and set `ChannelParticipation.Enabled` to `true`. (docs/source/deployorderer/ordererchecklist.md)
- **General.BootstrapFile.** Set it when the node joins a system channel. It defaults to the file `genesisblock` in `$FABRIC_CFG_PATH` if not specified. Generate a genesis block by updating `$FABRIC_CFG_PATH/configtx.yaml` and running `configtxgen` with the `-outputBlock` option. (docs/source/deployorderer/ordererchecklist.md)
- **General.LocalMSPDir.** Defaults to `msp`, relative to `FABRIC_CFG_PATH`. The YAML comment says to change it to the real location in production, and to store it on persistent storage. (docs/source/deployorderer/ordererchecklist.md)
- **General.LocalMSPID.** (default value should be overridden) Must match the orderer organization MSP ID in the channel configuration. The sample is `SampleOrg`. (docs/source/deployorderer/ordererchecklist.md)
- **General.BCCSP.** `Default` is `SW` in the sample. Set it to `PKCS11` if you use an HSM. When the key store is unset, the location is `LocalMSPDir/keystore`. (docs/source/deployorderer/ordererchecklist.md)
- **FileLedger.Location.** The sample is `/var/hyperledger/production/orderer`. Each channel gets a subdirectory. Override it only when two ordering nodes run on the same node, and store it on persistent storage. (docs/source/deployorderer/ordererchecklist.md)
- **Operations.ListenAddress.** Required when you use the operations service. It sets the host and port of the operations server. (docs/source/deployorderer/ordererchecklist.md)
- **Operations.TLS.Enabled.** Required when you use the operations service. Set it to `true`. (docs/source/deployorderer/ordererchecklist.md)
- **Operations.TLS.Certificate** and **Operations.TLS.PrivateKey.** Required when you use the operations service. Each can be the same file as the matching `General.TLS` file. (docs/source/deployorderer/ordererchecklist.md)
- **Operations.TLS.ClientAuthRequired.** Required when you use the operations service. Set it to `true` to enable mutual TLS between the client and the server. The docs' prose writes this key in lowercase. (docs/source/deployorderer/ordererchecklist.md)
- **Operations.TLS.ClientRootCAs.** Required when you use the operations service. It lists client root CA certificates, and if the client enrolled with the orderer organization CA, this is that organization's root CA certificate. (docs/source/deployorderer/ordererchecklist.md)
- **Operations (client rule).** With `ClientAuthRequired` set to `true`, a client that gives no certificate, or whose certificate the service cannot verify, is rejected. Clients register with the ordering node's TLS CA and provide their TLS signing certificate on requests. If you plan to use Prometheus metrics, you must configure the operations service. (docs/source/deployorderer/ordererchecklist.md)
- **Metrics.Provider.** One of `statsd`, `prometheus`, or `disabled`. The default is `disabled`. StatsD is a push model and needs no operations service. Prometheus metrics are pulled from the ordering node, with no configuration beyond making the operations service available. (docs/source/deployorderer/ordererchecklist.md)
- **Metrics.Statsd.** For `statsd`: `Network` (`tcp` or `udp`), `Address` (required, the StatsD server host and port), `WriteInterval` (sample `30s`, the push interval for cached counters and gauges; timings are pushed immediately), and `Prefix` (prepended to all emitted metrics). (docs/source/deployorderer/ordererchecklist.md)
- **Admin.ListenAddress.** The orderer admin server address, which `osnadmin` uses to configure channels. Each value must be a unique host and port. The sample is `127.0.0.1:9443`. (docs/source/deployorderer/ordererchecklist.md)
- **Admin.TLS.Enabled.** Technically can be `false`, but the docs do not recommend that. Set `true`. (docs/source/deployorderer/ordererchecklist.md)
- **Admin.TLS.Certificate** and **Admin.TLS.PrivateKey.** The paths to the orderer signed certificate and private key issued by the TLS CA. (docs/source/deployorderer/ordererchecklist.md)
- **Admin.TLS.ClientAuthRequired.** Must be `true`. The orderer panics on startup if it is `false` while TLS is enabled. Mutual TLS is required for the admin endpoint, but not for the whole network. (docs/source/deployorderer/ordererchecklist.md)
- **Admin.TLS.ClientRootCAs.** The path to and file name of the admin client TLS CA root certificate. (docs/source/deployorderer/ordererchecklist.md)
- **Admin.TLS.ClientRootCAs (ordererdeploy).** The docs say that in their folder structure this is `admin-client/client-tls-ca-cert.pem`. The tree printed above that line does not list an `admin-client` folder. (docs/source/deployorderer/ordererdeploy.md)
- **ChannelParticipation.Enabled.** If the node bootstraps with a system channel genesis block, `true` or `false` is allowed, and `true` lets you list channels and migrate away from the system channel later. Without a system channel genesis block, it must be `true`, and `General.BootstrapMethod` must be `none`. (docs/source/deployorderer/ordererchecklist.md)
- **ChannelParticipation.MaxRequestBodySize.** The sample is `1 MB`. The docs say not to override it unless a configuration block is too large, in which case bring the node down, increase the value, and restart. (docs/source/deployorderer/ordererchecklist.md)
- **Consensus (etcdraft).** The values depend on the consensus plugin, and the values here are for `etcdraft`. For a different plugin, see its own documentation. `WALDir` (sample `/var/hyperledger/production/orderer/etcdraft/wal`) holds the write-ahead logs, one subdirectory per channel ID. `SnapDir` (sample `/var/hyperledger/production/orderer/etcdraft/snapshot`) holds snapshots, also one subdirectory per channel ID. Store both on persistent storage. (docs/source/deployorderer/ordererchecklist.md)
- **Minimum orderer parameters (ordererdeploy).** The docs list 11 items to configure at a minimum. First, `General.ListenAddress`, the hostname the node listens on. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 2: `General.ListenPort`, the port the node listens on. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 3: `General.TLS.Enabled: true`. Server-side TLS should be enabled in all production networks. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 4: `General.TLS.PrivateKey`, the node private key from the TLS CA. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 5: `General.TLS.Certificate`, the node signed certificate from the TLS CA. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 6: `General.TLS.RootCAs`, which should be unset. The docs spell this `RootCAS` in this list. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 7: `General.BootstrapMethod: none`, which lets the orderer start without a system channel configuration block. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 8: `General.LocalMSPDir`, the path to the ordering node MSP folder. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 9: `General.LocalMSPID`, the MSP ID of the ordering organization as specified in the channel configuration. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 10: `FileLedger.Location`, the location of the ledgers of the channels this orderer services. (docs/source/deployorderer/ordererdeploy.md)
- Minimum item 11: `ChannelParticipation.Enabled: true`, which lets the orderer join an application channel without joining a system channel first. (docs/source/deployorderer/ordererdeploy.md)
- **Peer certificates (peerdeploy).** Cryptogen is convenient for a test network, but it must never be used on a production network. Certificates must be Elliptic Curve (EC) certificates. (docs/source/deploypeer/peerdeploy.md)
- **Storage (peerdeploy).** Two `core.yaml` settings control where ledger files and snapshots are written: `peer.fileSystemPath` (default `/var/hyperledger/production`) and `ledger.snapshots.rootDir` (default `/var/hyperledger/production/snapshots`). (docs/source/deploypeer/peerdeploy.md)
- **Storage (ordererdeploy).** The default ledger location is `/var/hyperledger/production/orderer`. If you use another location, provide it in the `FileLedger:` parameter of orderer.yaml. (docs/source/deployorderer/ordererdeploy.md)
- **Fabric CA commands.** The `fabric-ca client` tool connects to the enrollment CA, using the TLS certificate, to enroll identities for users and nodes. (docs/source/deployment_guide_overview.rst)
- **Peer sizing (peerplan).** A peer typically has several containers. The peer container validates and commits transactions for all channels, and its storage holds each channel's blockchain, local databases (including a Goleveldb state database), and installed chaincodes. The CouchDB container (optional) stores the state database of each channel. The chaincode launcher container (optional) launches a separate container for each chaincode, and the chaincode container is where the chaincode runs. (docs/source/deploypeer/peerplan.md)
- **Orderer sizing (ordererplan).** Ordering nodes host no state database or chaincode, so a node typically has a single container, which orders transactions into blocks for all channels where the node is a consenter. Every channel's consenter set is, logically, a separate ordering service, so resource needs grow with the size of the consenter set. (docs/source/deployorderer/ordererplan.md)
- **Service discovery (peerplan).** The discovery service runs on peers and uses the network metadata that the gossip layer maintains to find which peers are online. Without it, a request that targets an offline peer fails and must be resubmitted to another peer. (docs/source/deploypeer/peerplan.md)

## Others

- Setting both `peer.gossip.useLeaderElection` and `peer.gossip.orgLeader` to `true` is an undefined state, and the docs say it results in the termination of the peer. The docs also say that when `useLeaderElection` is `false`, at least one peer in the organization must have `orgLeader` set to `true`. (docs/source/deploypeer/peerchecklist.md)
- If two peers run on the same node, the second peer needs a different operations port. Otherwise it fails to start and reports that the addresses are already in use. (docs/source/deploypeer/peerchecklist.md)
- The orderer panics on startup when TLS is enabled and `Admin.TLS.ClientAuthRequired` is `false`. (docs/source/deployorderer/ordererchecklist.md)
- Container local storage disappears when the container goes away, so provision or mount persistent storage for the ledger before you deploy a peer. (docs/source/deploypeer/peerdeploy.md)
- Container local storage disappears when the container goes away, so provision or mount persistent storage for the ledger before you deploy an orderer. (docs/source/deployorderer/ordererdeploy.md)
- The peer's local MSP holds the private key used to sign transactions. Secure it, and consider an HSM to generate and store that key. (docs/source/deploypeer/peerdeploy.md)
- Version note: `implicitCollectionDisseminationPolicy` settings are new in Fabric 2.0 for private data implicit collections. (docs/source/deploypeer/peerchecklist.md)
- Version note: starting with Fabric 2.0, External Builders and Launchers let operators extend the peer. Before 2.0, chaincode build and launch was part of the peer implementation. (docs/source/deploypeer/peerplan.md)
- Version note: since v2.2, the default core.yaml pulls blocks from the ordering service instead of through gossip, and the `useLeaderElection`, `orgLeader`, and `state.enabled` defaults changed to match. (docs/source/deploypeer/peerplan.md)
- Version note: the system channel genesis block bootstrap steps are in the Fabric v2.2 documentation, not in this group. (docs/source/deployorderer/ordererdeploy.md)
- Version note: the CA links in the peer and orderer plans point to Fabric CA release-1.4 documentation. (docs/source/deploypeer/peerplan.md)
- Pitfall: the `SnapDir` prose in the orderer checklist says the default is `/var/hyperledger/production/orderer/etcdraft/wal`, which is the `WALDir` path. The sample value is `/var/hyperledger/production/orderer/etcdraft/snapshot`. Use the sample value. (docs/source/deployorderer/ordererchecklist.md)
- Pitfall: the orderer docs spell the bootstrap key `BoostrapMethod` in headings and in the ordererdeploy minimum list, and `General.TLS.RootCAS` there. The YAML in the checklist uses `BootstrapMethod` and `RootCAs`. Use the YAML spelling. (docs/source/deployorderer/ordererchecklist.md)
- Pitfall: the peer checklist writes the key as `peer.localMspId`, while the overview's environment variable example writes `peer.localMSPid`, giving `CORE_PEER_LOCALMSPID`. (docs/source/deployment_guide_overview.rst)
- Pitfall: the ordererdeploy prerequisites sentence lists "generate the genesis block", but the same page says the tutorial does not use a system channel genesis block. (docs/source/deployorderer/ordererdeploy.md)
- Pitfall: the peer and orderer checklists say `clientAuthRequired` must be `true` for the operations service, while the operations service page's examples set it to `false`. See operations-and-monitoring.md. (docs/source/deploypeer/peerchecklist.md)
- Scope: the CA deployment pages, the chaincode launcher, the chaincode service, `osnadmin` channel join, and ordering service reconfiguration are linked from these pages but are outside this group. (docs/source/deployment_guide_overview.rst)
