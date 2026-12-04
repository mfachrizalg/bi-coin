# Identity, MSP, Fabric CA, TLS, HSM, and Idemix

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- An identity is an X.509 digital certificate that each actor (peer, orderer, client application, administrator) holds. The identity determines the actor's permissions over resources and information in the network. (docs/source/identity/identity.md)
- A principal is an identity together with its attributes, such as organization, organizational unit, role, or the specific identity. Fabric uses principals to determine permissions. (docs/source/identity/identity.md)
- A membership service provider (MSP) is the trusted authority for an organization. It defines the rules that govern which identities are valid for that organization. The default implementation uses X.509 certificates in a PKI hierarchy. (docs/source/identity/identity.md)
- An MSP does not actually provide anything. Its implementation is a set of folders added to the network configuration that defines an organization inwardly (the organization decides who its admins are) and outwardly (other organizations can validate that entities have the authority to do what they attempt). (docs/source/membership/membership.md)
- A local MSP sits on a node or client file system and defines that node's or user's permissions. A channel MSP is defined in the channel configuration and defines administrative and participatory rights at the channel level. (docs/source/membership/membership.md)
- Fabric CA is the built-in private root CA. It manages X.509 identities for Fabric participants. The docs say it cannot issue SSL certificates for general browser use. (docs/source/identity/identity.md)
- A certificate revocation list (CRL) lists certificates that a CA has revoked. A revoked certificate has not expired. (docs/source/identity/identity.md)
- A registration is a username and password stored in the CA. An enrollment is a key pair and an X.509 certificate issued for a registration. An identity is a public certificate and its private key. (docs/source/certs_management.md)
- Enrollment certificates identify identities and come in four types: admin, peer, orderer, and client. TLS certificates secure node and client communication. A valid TLS certificate is required for any channel communication. (docs/source/certs_management.md)
- Idemix is a protocol suite that provides anonymity (the transactor is not revealed) and unlinkability (one identity's transactions cannot be linked). Its actors are the user, the issuer, and the verifier. (docs/source/idemix.rst)
- The HSM feature delegates the cryptographic operations of peers and orderers to a hardware security module through the PKCS11 standard, so private keys are not exposed. (docs/source/hsm.md)
- TLS secures communication between nodes with one-way (server only) or two-way (server and client) authentication. (docs/source/enable_tls.rst)
- The security model covers identities, MSPs, policies, peers, orderers, TLS, the operations service, HSMs, and client applications. (docs/source/security_model.md)
- The `idemixgen` utility creates configuration files for an Idemix-based MSP. (docs/source/idemixgen.rst)

## Flow

- Endorsement check: a peer signs (endorses) a transaction with its private key. The MSP checks that the peer is allowed to endorse, and the public key in the peer's certificate verifies the signature. (docs/source/membership/membership.md)
- To transact on a Fabric network, a member needs an identity from a CA that its organization MSP trusts, the organization MSP added to the channel, and the MSP included in the policy definitions. (docs/source/membership/membership.md)
- Chain of trust: a root CA can issue intermediate CA certificates, and every certificate in the chain traces back to the root CA. (docs/source/identity/identity.md)
- Identity validity: a certificate is valid under an MSP if it has a verifiable certificate path to exactly one root-of-trust certificate, is not in any CRL, and lists at least one of the MSP's organizational units in its OU field. (docs/source/msp.rst)
- Intermediate CA validity: each intermediate CA certificate in an MSP must be signed by exactly one root CA or intermediate CA of that MSP. If a root CA is in the CRL, the configuration must not include an intermediate CA that is also in the CRL, or MSP setup fails. (docs/source/msp-identity-validity-rules.rst)
- Leaf validity: the default MSP accepts certificates signed by the appropriate authorities and rejects certificates signed by internal nodes of the CA tree. (docs/source/msp-identity-validity-rules.rst)
- OU check: if a certificate is signed by a CA for which the MSP specifies an OU, the certificate must include that OU string to be valid. (docs/source/msp-identity-validity-rules.rst)
- Role assignment: a user registered with the CA must have a role of admin, peer, client, orderer, or member. Enrollment generates the certificates, and the role appears in the signing certificate as the `hf.Type` attribute. (docs/source/membership/membership.md)
- Node OU classification: when enabled, an identity is classified as a client, admin, peer, or orderer from the OU in its certificate. The four classifications are mutually exclusive. (docs/source/msp.rst)
- Revocation check: a channel MSP holds a Revoked Certificates list of Subject Key Identifier and Authority Access Identifier pairs, checked whenever a certificate is used. (docs/source/membership/membership.md)
- TLS roles: a peer is a TLS server when another peer, an application, or the CLI connects to it, and a TLS client when it connects to another peer or an orderer. (docs/source/enable_tls.rst)
- Channel roots: when a peer joins a channel, the root CA certificate chains of channel members are read from the config block and added to the peer's TLS root CA structures. (docs/source/enable_tls.rst)
- HSM key use: the private key is generated and stored in the HSM, and the `keystore` folder stays empty. The node finds its key by the subject key identifier of the signing certificate in `signcerts`. (docs/source/hsm.md)
- Idemix issuer: Fabric CA (version 1.3 or later) acts as an Idemix issuer. Starting or initializing `fabric-ca-server` creates the `IssuerPublicKey` and `IssuerRevocationPublicKey` files in its home directory. (docs/source/idemix.rst)
- Idemix verifier: the verifier is an Idemix MSP that uses the issuer's public key files. (docs/source/idemix.rst)
- Idemix user: the Java SDK enrolls an X.509 identity into an Idemix credential with `idemixEnroll`. (docs/source/idemix.rst)
- Idemix and chaincode: the cid library's `GetAttributeValue` (Go only) discloses only the `ou` and `role` attributes to chaincode. (docs/source/idemix.rst)
- Expiry: enrollment and TLS certificates get an expiration date from the issuing CA. The `Not After` field holds it, and certificates must be re-enrolled before that date. (docs/source/certs_management.md)

## Lifecycle

- Local MSP setup: create the local MSP folder structure. The `cacerts`, `keystore`, `signcert`, and `tlscacerts` folders carry mandatory or at-least-one requirements, given in Reference. (docs/source/membership/membership.md)
- Node OU setup: set `NodeOUs.Enable` to `true` in `config.yaml` and set an OU identifier for each class. (docs/source/msp.rst)
- Identity setup: register each identity with Fabric CA and assign its role. Then enroll to generate the MSP folder. (docs/source/membership/membership.md)
- Channel MSP setup: add each organization's MSP to the channel configuration. The docs point to the channel creation overview for adding MSPs to a channel. (docs/source/msp.rst)
- MSP change: reconfigure a local MSP manually. Reconfigure a channel MSP with a properly constructed `config_update` message. (docs/source/msp.rst)
- Block an intermediate CA: remove its certificate from the `intermediatecerts` folder. The docs state this is the only supported method in the current implementation, and a CRL entry is not supported. (docs/source/msp.rst)
- Revoke an identity: the administrator of a channel MSP advertises the updated CRL of the CA, which revokes the actor or node from the organization. (docs/source/membership/membership.md)
- Expiry: MSP identities never expire. They are revoked only by adding them to the appropriate CRLs. (docs/source/msp.rst)
- Renew a client certificate: re-enroll it with the Fabric CA command line utilities or the Fabric CA client SDK. (docs/source/certs_management.md)
- Idemix issuer with Fabric CA: starting `fabric-ca-server`, or running `fabric-ca-server init`, creates the issuer files. (docs/source/idemix.rst)
- Idemix issuer setup for development: run `idemixgen ca-keygen` to create the `ca` and `msp` directories. (docs/source/idemixgen.rst)
- Idemix default signer: run `idemixgen signerconfig` to add a default signer to the `user` directory. (docs/source/idemixgen.rst)
- Idemix verifier setup: add an Idemix MSP with `msptype` set to `idemix` and `mspdir` pointing to a folder that contains the issuer public key files. (docs/source/idemix.rst)
- HSM setup, before you begin: create a partition on the HSM server, record its `Label` and `PIN`, and configure an HSM client as the HSM provider documents. (docs/source/hsm.md)
- HSM setup, Fabric CA path: point the CA server `bccsp` section at the HSM, register the node identities, then enroll each node with a PKCS11 CA client configuration. The keystore stays empty. (docs/source/hsm.md)
- HSM setup, node configuration: set the node `bccsp` section to PKCS11, then point `mspConfigPath` (peer) or `LocalMSPDir` (orderer) at the generated MSP folder. (docs/source/hsm.md)
- HSM setup, own CA path: configure your CA to communicate with the HSM using PKCS11 and create a `Label` and `PIN`, then use the CA to generate each node's private key inside the HSM and its signing certificate. Place the signing certificate in `signcerts` and leave `keystore` empty. (docs/source/hsm.md)
- Peer TLS setup: set `peer.tls.enabled`, `peer.tls.cert.file`, and `peer.tls.key.file`. Client authentication is optional. (docs/source/enable_tls.rst)
- Orderer TLS setup: set `General.TLS.Enabled`, `General.TLS.PrivateKey`, and `General.TLS.Certificate`. Client authentication is optional. (docs/source/enable_tls.rst)
- TLS certificate SANs: add Subject Alternative Names when the certificate is created. Use the `--csr.hosts` flag with Fabric CA, or the `SANS` element of the cryptogen config yaml. (docs/source/enable_tls.rst)

## Best practices

- Map one organization to one MSP. The docs recommend a one-to-one mapping. If one MSP covers several organizations, peers propagate organization-scoped messages to every peer under that MSP. (docs/source/msp.rst)
- For one organization with several divisions, choose between one MSP with OUs (one MSP to manage, but gossip peers treat peers under that MSP as members of the same organization) and one MSP per division (no overlapping certification path, but more MSPs to manage). (docs/source/msp.rst)
- To separate clients from peers, the docs describe a separate intermediate CA for each node type, with two MSPs (one for clients, one for peers and orderers). They state that support for this requirement is limited. (docs/source/msp.rst)
- Keep MSP admin certificates different from every root and intermediate CA certificate, so that membership management and certificate issuance stay separate. (docs/source/msp.rst)
- Use the local MSP to define who operates a node, and the channel MSP to define rights on a channel. The two scopes are separate. (docs/source/membership/membership.md)
- Grant channel administration through policies. The docs state that an admin role alone does not grant the power to administer a resource. (docs/source/membership/membership.md)
- Use Node OU roles to narrow endorsement policies. For example, require Org1 peers to endorse, not any Org1 member. (docs/source/membership/membership.md)
- Fabric CA is the built-in option for issuing identities. The docs state that a public or commercial root or intermediate CA is also fully appropriate for identification. (docs/source/identity/identity.md)
- Use intermediate CAs to let organizations issue certificates. Different organizations may use different root CAs, or the same root CA with different intermediate CAs. (docs/source/identity/identity.md)
- Use `idemixgen` for development environments. The docs name Fabric CA for production environments or development. (docs/source/idemix.rst)
- Keep only one Idemix MSP per channel or, at the extreme, per network. A ledger reader can tell apart transactions from different Idemix MSPs, because each transaction leaks the signer's MSP ID. (docs/source/idemix.rst)
- Idemix organizations cannot endorse or approve chaincode definitions. When a channel has many Idemix organizations, use a signature policy to name the required MSP organizations. (docs/source/idemix.rst)
- Use an HSM for MSP identity keys. TLS must use file-based keys. (docs/source/hsm.md)
- Set `Immutable` to `true` only after you confirm the HSM supports PKCS11 object copy. Keys are mutable by default. (docs/source/hsm.md)
- Restrict access to the `keystore` folder to the users who administer the node. (docs/source/membership/membership.md)
- Leave `CA` and `TLS CA` roots in separate folders. Reusing a CA for both is not forbidden, but the docs advise against it in production. (docs/source/msp.rst)
- The docs say it is typical to leave the NodeOU `Certificate` field unset, so that other CA or intermediate certificates can be added later without reissuing credentials. (docs/source/msp.rst)
- Give each TLS server one or more Subject Alternative Names that match its domain name or IP address. The client checks that one SAN matches the address it connects to. (docs/source/enable_tls.rst)
- Behind a proxy, use TLS passthrough (non-terminating), so the Fabric components can verify each other. (docs/source/enable_tls.rst)
- Monitor expiry dates, and re-enroll certificates before they expire. (docs/source/certs_management.md)

## Tutorial

- The HSM example uses SoftHSM. Install a PKCS11 implementation, set `SOFTHSM2_CONF` to its configuration file, and create a token labelled `fabric` in an HSM slot. The example PIN is `71811222`. The docs show no command for creating the token. (docs/source/hsm.md)
- Build your own Docker images with PKCS11 enabled. The prebuilt images do not enable it. (docs/source/hsm.md)

```
make docker GO_TAGS=pkcs11
```

- Add the `bccsp` section to the node configuration file, such as `core.yaml` or `orderer.yaml`. (docs/source/hsm.md)

```
bccsp:
  default: PKCS11
  pkcs11:
    Library: /etc/hyperledger/fabric/libsofthsm2.so
    Pin: "71811222"
    Label: fabric
    hash: SHA2
    security: 256
    Immutable: false
```

- Development Idemix issuer and default signer: create the CA key pair, then add a default signer with flags. (docs/source/idemixgen.rst)

```
idemixgen ca-keygen
idemixgen signerconfig -u OrgUnit1 --admin -e "johndoe" -r 1234
```

- Idemix verifier entry in `configtx.yaml`, condensed from the docs' Java SDK sample. (docs/source/idemix.rst)

```
- &Org1Idemix
  name: idemixMSP1
  id: idemixMSPID1
  msptype: idemix
  mspdir: crypto-config/peerOrganizations/org3.example.com
```

- Idemix user, with the Java SDK. The result is an `IdemixEnrollment` that works like an X.509 enrollment. (docs/source/idemix.rst)

```
IdemixEnrollment idemixEnrollment = hfcaClient.idemixEnroll(x509enrollment, "idemixMSPID1");
```

- Node OU configuration in the MSP `config.yaml`. (docs/source/membership/membership.md)

```
NodeOUs:
  Enable: true
  ClientOUIdentifier:
    Certificate: cacerts/ca.sampleorg-cert.pem
    OrganizationalUnitIdentifier: client
  PeerOUIdentifier:
    Certificate: cacerts/ca.sampleorg-cert.pem
    OrganizationalUnitIdentifier: peer
  AdminOUIdentifier:
    Certificate: cacerts/ca.sampleorg-cert.pem
    OrganizationalUnitIdentifier: admin
  OrdererOUIdentifier:
    Certificate: cacerts/ca.sampleorg-cert.pem
    OrganizationalUnitIdentifier: orderer
```

- Decode a certificate with OpenSSL. The docs prefix this line with a `#` shell prompt, which is omitted here. (docs/source/certs_management.md)

```
openssl x509 -in cert.pem -text -noout
```

- Check a TLS certificate against a trusted CA certificate with the `openssl verify` command. The docs give no full example. (docs/source/enable_tls.rst)
- The Fabric CA `register` and `enroll` commands for an organization identity are shown step by step in the private data tutorial. See private-data.md. (docs/source/private_data_tutorial.rst)

## Reference

Local MSP folders, from the docs' list of subfolders:

| Folder | Requirement and what the docs state | Source |
| --- | --- | --- |
| `config.yaml` | Configures Node OU classification and accepted roles. | docs/source/membership/membership.md |
| `cacerts` | Self-signed root CA certificates that form the root of trust. At least one is required. | docs/source/membership/membership.md |
| `intermediatecerts` | Optional. Intermediate CA certificates, each signed by a root CA or by an intermediate chain that leads to one. | docs/source/membership/membership.md |
| `admincerts` | deprecated, know for migration, never for new work. Deprecated from Fabric v1.4.3 and higher. | docs/source/membership/membership.md |
| `keystore` | Mandatory for local MSPs. Exactly one private key. Empty when an HSM holds the key. Not in a channel MSP. | docs/source/membership/membership.md |
| `signcert` | Mandatory for local MSPs. Holds the node's CA-issued certificate, and must contain exactly one public key. Not in a channel MSP. | docs/source/membership/membership.md |
| `tlscacerts` | Self-signed root CA certificates for TLS between nodes. At least one is required. | docs/source/membership/membership.md |
| `tlsintermediatecacerts` | Optional. Intermediate CAs for TLS, useful with commercial CAs. | docs/source/membership/membership.md |
| `operationscerts` | Certificates for the Fabric Operations Service API. | docs/source/membership/membership.md |
| Revoked Certificates | Channel MSP only. Optional. Subject Key Identifier and Authority Access Identifier pairs of revoked identities. | docs/source/membership/membership.md |

MSP configuration keys, from `msp.rst` and `msp-identity-validity-rules.rst`:

| Key | What the docs state | Source |
| --- | --- | --- |
| MSP ID | Unique per MSP instance. Examples in the docs are `msp1`, `org2`, and `org3.divA`. | docs/source/msp.rst |
| `OrganizationalUnitIdentifiers` | List of entries with `Certificate` (path to the CA or intermediate CA, relative to the MSP root, cannot be empty) and `OrganizationalUnitIdentifier`. An identity is valid if it carries at least one listed OU. | docs/source/msp.rst |
| `NodeOUs.Enable` | `true` enables identity classification. | docs/source/msp.rst |
| `NodeOUs.ClientOUIdentifier`, `AdminOUIdentifier`, `PeerOUIdentifier`, `OrdererOUIdentifier` | Each takes `OrganizationalUnitIdentifier`, the OU value that classifies the identity. An empty value means that class is not applied. | docs/source/msp.rst |
| `Certificate` under a NodeOU entry | Optional. Only one certificate per entry. If unset, identities validate under any CA in the MSP. | docs/source/msp.rst |
| Missing NodeOU entry | That classification is not applied. If `NodeOUs.Enable` is `true` and no keys are set, classification is disabled. | docs/source/msp.rst |
| Valid identity | An X.509 certificate with a verifiable certificate path to exactly one root-of-trust certificate. It must not be in any CRL, and it must list one or more of the MSP's OUs in its OU field. | docs/source/msp.rst |

Certificate types and expiry, from `certs_management.md`:

| Certificate | Impact if it expires, as the docs state | Source |
| --- | --- | --- |
| Org CA root and TLS CA root | A new root certificate must be issued. Both are valid for 15 years. | docs/source/certs_management.md |
| Org CA admin | The organization administrator cannot register new identities. Transactions continue. | docs/source/certs_management.md |
| TLS CA admin | The Fabric administrator cannot register TLS certificates for nodes. | docs/source/certs_management.md |
| Peer enrollment | Production outage. Peers do not start without a valid enrollment certificate. | docs/source/certs_management.md |
| Peer TLS | Production outage. No communication to the peer is possible. | docs/source/certs_management.md |
| Orderer enrollment | Production outage. Orderers do not start without a valid enrollment certificate. | docs/source/certs_management.md |
| Orderer TLS | Ordering nodes are no longer allowed to participate in the cluster. | docs/source/certs_management.md |
| Ordering service org channel admin | Transactions continue. Channels cannot be modified from a client application. | docs/source/certs_management.md |
| Peer service org channel admin | Transactions continue. Smart contracts cannot be installed from a client application. | docs/source/certs_management.md |
| Client enrollment and client TLS | Expire after one year with the Fabric CA defaults. Must be re-enrolled before expiry, or the client cannot interact with Fabric nodes. | docs/source/certs_management.md |

Roles and admin status:

- The roles are admin, peer, client, orderer, and member. (docs/source/membership/membership.md)
- Idemix credentials default to the `member` role. A user is registered with `role` value `2` to make an admin. (docs/source/idemix.rst)

Idemix credential attributes, from `idemix.rst`:

| Attribute | Type and revealed | What the docs state | Source |
| --- | --- | --- | --- |
| `ou` | String, always revealed | Same usage as X.509. With Fabric CA, its value is the identity's affiliation, for example `org1.department1`. | docs/source/idemix.rst |
| `role` | Integer, always revealed | Same usage as X.509. Value is `member` or `admin`. | docs/source/idemix.rst |
| Enrollment ID | BIG, never revealed in the signature | Identifies a user across that user's enrollment credentials. Revealed only to generate an authentication token for Fabric CA. | docs/source/idemix.rst |
| Revocation handle | Integer, never revealed | Identifies a credential. Revocation of Idemix credentials is not yet supported. | docs/source/idemix.rst |

`idemixgen signerconfig` flags, from `idemixgen.rst`:

| Flag | What the docs state | Source |
| --- | --- | --- |
| `-u, --org-unit=ORG-UNIT` | Organizational Unit of the default signer. | docs/source/idemixgen.rst |
| `-a, --admin` | Makes the default signer an admin. | docs/source/idemixgen.rst |
| `-e, --enrollment-id=ENROLLMENT-ID` | Enrollment ID of the default signer. | docs/source/idemixgen.rst |
| `-r, --revocation-handle=REVOCATION-HANDLE` | Handle used to revoke this signer. | docs/source/idemixgen.rst |

`idemixgen` output directories, from `idemixgen.rst`:

- `ca` holds `IssuerSecretKey`, `IssuerPublicKey`, and `RevocationKey`. It is present only for a CA. (docs/source/idemixgen.rst)
- `msp` holds `IssuerPublicKey` and `RevocationPublicKey`, the information needed to verify Idemix signatures. (docs/source/idemixgen.rst)
- `user` holds `SignerConfig`, the default signer. (docs/source/idemixgen.rst)

HSM `bccsp` settings, from `hsm.md`:

| Key | Environment variable | What the docs state | Source |
| --- | --- | --- | --- |
| `bccsp.default` | `<prefix>BCCSP_DEFAULT` | `PKCS11` selects the PKCS11 provider. | docs/source/hsm.md |
| `pkcs11.Library` | `<prefix>BCCSP_PKCS11_LIBRARY` | Path to the PKCS11 library. | docs/source/hsm.md |
| `pkcs11.Pin` | `<prefix>BCCSP_PKCS11_PIN` | PIN of the token. | docs/source/hsm.md |
| `pkcs11.Label` | `<prefix>BCCSP_PKCS11_LABEL` | Label of the token. | docs/source/hsm.md |
| `pkcs11.hash`, `pkcs11.security` | None stated | Example values are `SHA2` and `256`. | docs/source/hsm.md |
| `pkcs11.Immutable` | None stated | Default is mutable. `true` stops PKCS11 attribute changes after key generation. Check object copy support first. | docs/source/hsm.md |
| `pkcs11.AltID` | None stated | AWS HSM only. A long secure string, created outside Fabric, that sets a unique Subject Key Identifier. | docs/source/hsm.md |

The `<prefix>` in the table is `FABRIC_CA_SERVER_` for the CA server, `CORE_PEER_` for peers, and `ORDERER_GENERAL_` for orderers. The docs list the variables for each. (docs/source/hsm.md)

TLS settings, from `enable_tls.rst`:

| Config key | Environment variable | What the docs state | Source |
| --- | --- | --- | --- |
| `peer.tls.enabled` | `CORE_PEER_TLS_ENABLED` | `true` enables TLS on the peer. | docs/source/enable_tls.rst |
| `peer.tls.cert.file` | `CORE_PEER_TLS_CERT_FILE` | Full path of the server certificate file. | docs/source/enable_tls.rst |
| `peer.tls.key.file` | `CORE_PEER_TLS_KEY_FILE` | Full path of the server private key file. | docs/source/enable_tls.rst |
| `peer.tls.clientAuthRequired` | `CORE_PEER_TLS_CLIENTAUTHREQUIRED` | Default off. `true` requires the client to send a certificate, or the handshake fails. | docs/source/enable_tls.rst |
| `peer.tls.clientRootCAs.files` | `CORE_PEER_TLS_CLIENTROOTCAS_FILES` | CA chain file(s) that issued the clients' TLS certificates. | docs/source/enable_tls.rst |
| `peer.tls.clientCert.file` | `CORE_PEER_TLS_CLIENTCERT_FILE` | Client certificate, used when it differs from the server pair. By default the peer uses the server pair. | docs/source/enable_tls.rst |
| `peer.tls.clientKey.file` | `CORE_PEER_TLS_CLIENTKEY_FILE` | Client private key, under the same condition as the client certificate. | docs/source/enable_tls.rst |
| `peer.tls.rootcert.file` | None stated | Adds root CA certificates beyond those read from the channel config. | docs/source/enable_tls.rst |
| `General.TLS.Enabled` | `ORDERER_GENERAL_TLS_ENABLED` | `true` enables TLS on the orderer. | docs/source/enable_tls.rst |
| `General.TLS.PrivateKey` | `ORDERER_GENERAL_TLS_PRIVATEKEY` | Full path of the server private key file. | docs/source/enable_tls.rst |
| `General.TLS.Certificate` | `ORDERER_GENERAL_TLS_CERTIFICATE` | Full path of the server certificate file. | docs/source/enable_tls.rst |
| `General.TLS.ClientAuthRequired` | `ORDERER_GENERAL_TLS_CLIENTAUTHREQUIRED` | Default off, as on peers. `true` enables client authentication. | docs/source/enable_tls.rst |
| `General.TLS.RootCAs`, `General.TLS.ClientRootCAs` | None stated | Adds root CA certificates beyond those read from the channel config. | docs/source/enable_tls.rst |

Peer CLI and orderer-connecting flags, from `enable_tls.rst`:

| Setting | What the docs state | Source |
| --- | --- | --- |
| `CORE_PEER_TLS_ENABLED=true`, `CORE_PEER_TLS_ROOTCERT_FILE` | Required for peer CLI commands against a TLS-enabled peer. The root file holds the CA chain of the TLS server certificate. | docs/source/enable_tls.rst |
| `CORE_PEER_TLS_CLIENTAUTHREQUIRED`, `CORE_PEER_TLS_CLIENTCERT_FILE`, `CORE_PEER_TLS_CLIENTKEY_FILE` | Needed in addition when the remote server enables client authentication. | docs/source/enable_tls.rst |
| `--tls`, `--cafile <path>` | Required for `peer channel <create\|update\|fetch>` and `peer chaincode <invoke>` when TLS is enabled on the orderer. `--cafile` is the orderer CA chain. | docs/source/enable_tls.rst |
| `--clientauth`, `--keyfile <path>`, `--certfile <path>` | Required when client authentication is enabled on the orderer. | docs/source/enable_tls.rst |
| `FABRIC_LOGGING_SPEC` set to `grpc=debug:info` | Turns on GRPC debug on client and server. The docs use it for TLS debugging. | docs/source/enable_tls.rst |

Fabric CA commands and flags, from `fabric-ca-commands.rst` and the other docs in this group:

| Command or flag | What the docs state | Source |
| --- | --- | --- |
| `fabric-ca-client` | Manages identities, including attribute management, and certificates, including renewal and revocation. | docs/source/commands/fabric-ca-commands.rst |
| `fabric-ca-server` | Initializes and starts a server process that may host one or more certificate authorities. | docs/source/commands/fabric-ca-commands.rst |
| `fabric-ca-server init` | Initializes the server, which creates `IssuerPublicKey` and `IssuerRevocationPublicKey` in its home directory. | docs/source/idemix.rst |
| `fabric-ca-client enroll --csr.hosts` | Comma-separated list of Subject Alternative Names for a TLS certificate issued by Fabric CA. | docs/source/enable_tls.rst |
| `fabric-ca-client register` and `enroll` flags `--caname`, `--id.name`, `--id.secret`, `--id.type`, `--tls.certfiles`, `-u`, `-M` | The tutorial uses these flags. The docs give no further definition of them in this group. | docs/source/private_data_tutorial.rst |
| Full CLI flag list | Not stated in this doc set. `fabric-ca-commands.rst` links to the release-1.4 CLI pages. | docs/source/commands/fabric-ca-commands.rst |

## Others

- Deprecated: `admincerts` is deprecated, know for migration, never for new work. The docs say that from Fabric v1.4.3, admins are identified by the admin role in the Node OU, and certificates in this folder are no longer required. (docs/source/membership/membership.md)
- `admincerts`, deprecated, know for migration, never for new work: certificates in this folder still grant the admin role to their bearer, if the bearer also has the client or admin OU. (docs/source/msp.rst)
- Version note, quoted exactly: "The 1.1 channel capability needs to be enabled before identities can be classified as clients or peers. The 1.4.3 channel capability needs to be enabled for identities to be classified as an admin or orderer." (docs/source/msp.rst)
- Version note: from Fabric v1.4.3, there is an OU for the orderer and for admins. (docs/source/membership/membership.md)
- Version note: the docs say using a system channel is now the legacy process, since the v2.3 release. (docs/source/membership/membership.md)
- Version note: Fabric v2.x SDKs support only transaction and query functions and event listening. Administrative functions for channels and nodes were removed from the SDKs in favor of the CLI tools. (docs/source/security_model.md)
- Pitfall: a revoked certificate has not expired. It is still valid by every other measure, so a verifier that skips the CRL risks accepting a compromised identity. (docs/source/identity/identity.md)
- Pitfall: there is currently no support for enforcing revocation of TLS certificates. (docs/source/msp.rst)
- Pitfall: Fabric does not support RSA keys and certificates. Node signing keys must be ECDSA. (docs/source/msp.rst)
- Pitfall: if `NodeOUs.Enable` is `true` and no classification keys are defined, identity classification is assumed to be disabled. (docs/source/msp.rst)
- Pitfall: the channel admin role does not by itself grant administrative power. Channel policies decide what each admin can do. (docs/source/membership/membership.md)
- Pitfall: Idemix organizations can be used only for signature verification by peers. Signing with Idemix happens only through a client SDK, and peers do not use Idemix for endorsement. (docs/source/idemix.rst)
- Pitfall: the Idemix attribute set is fixed. It is not yet possible to issue or use a credential with custom attributes. (docs/source/idemix.rst)
- Pitfall: an Idemix channel with several Idemix MSPs leaks the MSP ID of each signer, so the docs recommend one Idemix MSP per channel. (docs/source/idemix.rst)
- Pitfall: the operations service does not use the MSP. It relies entirely on mutual TLS with client certificate authentication. (docs/source/security_model.md)
- Pitfall: a SAN mismatch fails the client handshake with `tls: failed to verify certificate: x509: certificate is valid for <configured_SAN>, not <attempted_address>`. (docs/source/enable_tls.rst)
- Pitfall: when an AWS HSM is used, `AltID` is required. (docs/source/hsm.md)
