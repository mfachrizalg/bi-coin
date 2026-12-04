# Policies and ACLs

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- A policy is a set of rules that decides how members come to agreement on accepting or rejecting changes to a network, a channel, or a smart contract. Everything you want to do on a Fabric network is controlled by a policy. (docs/source/policies/policies.md)
- At its most basic level, a policy is a function that takes a set of signed data and either evaluates successfully or returns an error. (docs/source/policies.rst)
- Fabric has two policy types: `SignaturePolicy`, which names the MSP principals whose signatures are required, and `ImplicitMetaPolicy`, which aggregates the results of sub-policies deeper in the channel configuration tree. (docs/source/policies.rst)
- An access control list (ACL) associates a resource with a policy. Resources include system chaincode functions, user chaincodes, and the events stream. (docs/source/access_control.md)
- An endorsement policy specifies which peers on a channel must execute and endorse a chaincode transaction for the transaction to be valid. (docs/source/endorsement-policies.rst)
- A modification policy specifies the identities that must sign a configuration update. Each channel configuration element refers to one. (docs/source/policies/policies.md)
- Pluggable endorsement and validation lets a chaincode select custom endorsement or validation logic instead of the built-in logic. The custom logic is compiled into the peer or built as a Go plugin. (docs/source/pluggable_endorsement_and_validation.rst)

## Flow

- Each policy is defined in the administrative domain of the action it governs. The policy for adding a peer organization lives in the `Application` group. The policy for adding ordering nodes to the consenter set lives in the `Orderer` group. Actions that cross both domains lie in the `Channel` group. (docs/source/policies/policies.md)
- Policies typically default to a majority of admins in their group. For `Channel` policies, the majority spans peer organizations and orderer organizations. (docs/source/policies/policies.md)
- An `ImplicitMeta` policy finds its sub-policies by path. The policy `ANY foo` at `/Channel/Readers` checks `/Channel/Application/foo` and `/Channel/Orderer/foo`, and passes if either one passes. With `ALL`, both must pass. (docs/source/policies.rst)
- The policy `MAJORITY bar` at `/Channel/Application/Writers`, with three application organizations, passes when two of the three `bar` policies pass. (docs/source/policies.rst)
- Signatures are consumed in the order they appear, even when one signature could satisfy more than one principal. (docs/source/policies.rst)
- During validation, a peer checks that a transaction has the required number of endorsements from the expected sources. It also checks that each endorsement is a valid signature from a valid certificate. (docs/source/endorsement-policies.rst)
- A request that calls several system chaincodes must satisfy the ACL of each one. (docs/source/access_control.md)
- For a key with no key-level policy, the chaincode-level or collection-level policy applies. A key-level policy overrides that policy, so it can be less strict or more strict. (docs/source/endorsement-policies.rst)
- The first key-level policy set for a key must be endorsed under the existing chaincode-level or collection-level policy. (docs/source/endorsement-policies.rst)
- If a transaction changes several keys that have different key-level policies, all of those policies must be satisfied. (docs/source/endorsement-policies.rst)
- Setting a key's endorsement policy to nil returns that key to the chaincode-level or collection-level policy. (docs/source/endorsement-policies.rst)
- For each channel, the peer creates a plugin instance by calling `New` on the plugin factory. It then calls `Init` with the declared dependencies. (docs/source/pluggable_endorsement_and_validation.rst)
- A validation plugin that returns an error marks the transaction invalid. The exception is `ExecutionFailureError`, which halts chain processing to prevent state divergence between peers. (docs/source/pluggable_endorsement_and_validation.rst)

## Lifecycle

Set policies when a channel is created:

- Review the policy and ACL defaults in `configtx.yaml`. `configtxgen` uses that file to build the channel configuration. (docs/source/access_control.md)
- Add a named policy under `Policies` in the `Application` section. The docs example is `MyPolicy`, with `Type: Signature`. (docs/source/access_control.md)
- Point each ACL you want to change at the new policy path, for example `peer/Propose: /Channel/Application/MyPolicy`. (docs/source/access_control.md)
- Run `configtxgen` to create the channel creation transaction. The docs say that when an admin of a consortium member signs and submits it, the channel is created with the defined ACLs and policies. (docs/source/access_control.md)

Change policies on an existing channel:

- Pull the channel configuration block, translate it, and strip its metadata. The docs refer to the config update process for these steps. (docs/source/access_control.md)
- Add the policy under `policies` in the `Application` group. The docs example sets its `mod_policy` to `Admins`. (docs/source/access_control.md)
- Change the ACL `policy_ref` to the new policy path. If the configuration has no ACL section, add the whole ACL structure. (docs/source/access_control.md)
- Submit the update through the usual channel update process. The steps are covered in `channels-and-config.md`. (docs/source/access_control.md)

Chaincode endorsement policy, set per chaincode definition:

- Each organization approves the chaincode definition with `peer lifecycle chaincode approveformyorg`. The endorsement policy is set with `--signature-policy` or `--channel-config-policy`. (docs/source/endorsement-policies.rst)
- Approvals must meet `Channel/Application/LifecycleEndorsement`, which by default is a majority of channel members. (docs/source/endorsement-policies.rst)
- After enough approvals, the definition and its endorsement policy are committed with `peer lifecycle chaincode commit`. (docs/source/endorsement-policies.rst)
- If no policy is given at approval, the chaincode uses `Channel/Application/Endorsement`. (docs/source/endorsement-policies.rst)
- Collection-level policy: set `endorsementPolicy` in the private data collection configuration, using `signaturePolicy` or `channelConfigPolicy`. The docs say it is specified at approve and commit time, like the chaincode policy. (docs/source/endorsement-policies.rst)

Key-level policy, set from chaincode code:

- Set a key's policy with `SetStateValidationParameter`, or with `SetPrivateDataValidationParameter` for a key in a private data collection. (docs/source/endorsement-policies.rst)
- Remove a key's policy by setting it to nil. (docs/source/endorsement-policies.rst)

Membership changes:

- If the endorsement policy is a `--signature-policy`, update it whenever organizations join or leave the channel. (docs/source/endorsement-policies.rst)

Custom endorsement or validation plugin:

- In `core.yaml`, add a `custom` entry under `endorsers` or `validators` with a `name`. For a Go plugin, add `library` with the path to the `.so` file. (docs/source/pluggable_endorsement_and_validation.rst)
- Place the `.so` plugin files on the peer's local file system. (docs/source/pluggable_endorsement_and_validation.rst)
- Name the plugin in the chaincode definition when you approve with the peer CLI. The pluggable-validation doc writes `--escc` and `--vscc`, but the command reference lists `-E/--endorsement-plugin` and `-V/--validation-plugin` for `peer lifecycle chaincode approveformyorg`, `checkcommitreadiness`, and `commit`. Use the command reference flags. `-E/--escc` and `-V/--vscc` are flags of the old-lifecycle `peer chaincode instantiate`. (docs/source/pluggable_endorsement_and_validation.rst; docs/source/commands/peerlifecycle.md; docs/source/commands/peerchaincode.md)

Removal:

- The docs give no removal steps for channel policies, ACL entries, chaincode endorsement policies, or plugin handlers. The one documented removal is setting a key-level policy to nil. (docs/source/endorsement-policies.rst)

## Best practices

- Use `ImplicitMeta` policies, such as `MAJORITY Admins`, for rules that span organizations. Adding an admin organization then does not require a change to the channel policy. (docs/source/policies/policies.md)
- Use `Signature` policies for rules that name specific identities. The docs call them the most versatile policy form. (docs/source/policies/policies.md)
- Customize the default policies before production. The docs say the defaults are for getting started, developing, and testing. (docs/source/policies/policies.md)
- Override the default ACLs in a production environment. The docs say they "can and should be overridden" there. (docs/source/policies/policies.md)
- Prefer a channel policy when the endorsement set should follow channel membership. The docs say the default channel policy updates automatically when organizations join or leave, while a `--signature-policy` must be updated as membership changes. (docs/source/endorsement-policies.rst)
- Use the `PEER` role to restrict endorsement to peers, if identity classification is enabled. (docs/source/endorsement-policies.rst)
- Use a key-level policy for an asset that needs a different endorsement from the chaincode default. The docs example is a car with historical value that needs a licensed appraiser's endorsement. (docs/source/endorsement-policies.rst)
- Use a collection-level policy when collection members must control writes to their private data. Without one, the chaincode-level policy protects those writes. (docs/source/endorsement-policies.rst)
- Assign roles deliberately. The docs say `Admins` have an operational role, `Writers` propose ledger updates, and `Readers` have a passive role. (docs/source/access_control.md)
- Keep combined ACLs satisfiable. When one request calls several system chaincodes, a single identity must satisfy every ACL it touches. (docs/source/access_control.md)
- In a signature policy, list identities from most privileged to least privileged. Order the signatures from least privileged to most privileged. (docs/source/policies.rst)
- Keep a custom plugin to the dependencies the peer passes in. Import the bare minimum besides protobufs, because the docs discourage importing other Fabric code. (docs/source/pluggable_endorsement_and_validation.rst)
- Build a Go plugin in the same build environment as the peer. (docs/source/pluggable_endorsement_and_validation.rst)

## Tutorial

- Approve a chaincode definition with a signature endorsement policy. (docs/source/endorsement-policies.rst)

```
peer lifecycle chaincode approveformyorg --channelID mychannel --signature-policy "AND('Org1MSP.member', 'Org2MSP.member')" --name mycc --version 1.0 --package-id mycc_1:3a8c52d70c36313cfebbaf09d8616e7a6318ababa01c7cbe40603c373bcfe173 --sequence 1 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem --waitForEvent
```

- After enough channel members approve, commit the definition and its endorsement policy. (docs/source/endorsement-policies.rst)

```
peer lifecycle chaincode commit -o orderer.example.com:7050 --channelID mychannel --signature-policy "AND('Org1MSP.member', 'Org2MSP.member')" --name mycc --version 1.0 --sequence 1 --init-required --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem --waitForEvent --peerAddresses peer0.org1.example.com:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt --peerAddresses peer0.org2.example.com:9051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt
```

- To use a channel policy instead of a signature policy, approve with `--channel-config-policy`. (docs/source/endorsement-policies.rst)

```
peer lifecycle chaincode approveformyorg --channelID mychannel --channel-config-policy Channel/Application/Admins --name mycc --version 1.0 --package-id mycc_1:3a8c52d70c36313cfebbaf09d8616e7a6318ababa01c7cbe40603c373bcfe173 --sequence 1 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem --waitForEvent
```

- To override an ACL, add a named policy to `configtx.yaml` and then point the ACL at it. The docs example adds `MyPolicy` under `Policies` in the `Application` section. (docs/source/access_control.md)

```
Policies: &ApplicationDefaultPolicies
    Readers:
        Type: ImplicitMeta
        Rule: "ANY Readers"
    Writers:
        Type: ImplicitMeta
        Rule: "ANY Writers"
    Admins:
        Type: ImplicitMeta
        Rule: "MAJORITY Admins"
    MyPolicy:
        Type: Signature
        Rule: "OR('SampleOrg.admin')"
```

- In `Application: ACLs`, change `peer/Propose` to the new policy. (docs/source/access_control.md)

```
peer/Propose: /Channel/Application/MyPolicy
```

- For an existing channel, follow the config update steps in `channels-and-config.md`. (docs/source/access_control.md)

## Reference

- The policy `Type` values are `Signature` and `ImplicitMeta`. Each policy is written with a `Rule`. (docs/source/policies/policies.md)
- The default policies in the `Application` section of `configtx.yaml` are `ImplicitMeta` policies that point to the sub-policies defined for each organization. They are listed below. (docs/source/policies/policies.md)

| Policy | Type | Rule | Source |
|---|---|---|---|
| `Readers` | ImplicitMeta | `ANY Readers` | (docs/source/policies/policies.md) |
| `Writers` | ImplicitMeta | `ANY Writers` | (docs/source/policies/policies.md) |
| `Admins` | ImplicitMeta | `MAJORITY Admins` | (docs/source/policies/policies.md) |
| `LifecycleEndorsement` | ImplicitMeta | `MAJORITY Endorsement` | (docs/source/policies/policies.md) |
| `Endorsement` | ImplicitMeta | `MAJORITY Endorsement` | (docs/source/policies/policies.md) |

- The docs' Org1 example in the test network defines four default organization policies, each with `Type: Signature`. They are listed below. (docs/source/policies/policies.md)

| Policy | Type | Rule | Source |
|---|---|---|---|
| `Readers` | Signature | `OR('Org1MSP.admin', 'Org1MSP.peer', 'Org1MSP.client')` | (docs/source/policies/policies.md) |
| `Writers` | Signature | `OR('Org1MSP.admin', 'Org1MSP.client')` | (docs/source/policies/policies.md) |
| `Admins` | Signature | `OR('Org1MSP.admin')` | (docs/source/policies/policies.md) |
| `Endorsement` | Signature | `OR('Org1MSP.peer')` | (docs/source/policies/policies.md) |

- An `ImplicitMeta` policy is written as `"<ANY|ALL|MAJORITY> <SubPolicyName>"`. The three rules mean the following. (docs/source/policies/policies.md)

| Rule | Meaning | Source |
|---|---|---|
| `ANY` | At least one sub-policy must pass. With no sub-policies, the policy always returns true. | (docs/source/policies.rst) |
| `ALL` | Every sub-policy must pass. | (docs/source/policies.rst) |
| `MAJORITY` | More than half of the sub-policies must pass. | (docs/source/policies.rst) |

- A `Signature` rule or endorsement policy writes principals as `'MSP.ROLE'` and combines them with `AND`, `OR`, and `OutOf`. The elements are listed below. (docs/source/endorsement-policies.rst)

| Element | Meaning | Source |
|---|---|---|
| `'MSP.ROLE'` | A principal. `MSP` is the MSP ID. `ROLE` is `member`, `admin`, `client`, or `peer`. Example: `'Org1MSP.member'`. | (docs/source/endorsement-policies.rst) |
| `AND(E, ...)` | Requires one signature from each listed principal or nested expression. | (docs/source/endorsement-policies.rst) |
| `OR(E, ...)` | Requires one signature from one of the listed principals or nested expressions. | (docs/source/endorsement-policies.rst) |
| `OutOf(n, E, ...)` | Requires signatures from `n` of the listed items. `OutOf(1, ...)` equals `OR`, and `OutOf(2, ...)` over two items equals `AND`. | (docs/source/endorsement-policies.rst) |

- The policy concept page names the n-of-m form `NOutOf`. The endorsement page writes it as `OutOf`. (docs/source/policies/policies.md)
- The `MSPRole` message has `msp_identifier` (the MSP ID) and `role`. (docs/source/policies.rst)

MSP roles, as the `MSPRoleType` enum:

| Role | Value | Matches | Source |
|---|---|---|---|
| `MEMBER` | 0 | Any certificate issued by the MSP | (docs/source/policies.rst) |
| `ADMIN` | 1 | Certificates enumerated as admin in the MSP definition | (docs/source/policies.rst) |
| `CLIENT` | 2 | Certificates that carry the client organizational unit | (docs/source/policies.rst) |
| `PEER` | 3 | Certificates that carry the peer organizational unit | (docs/source/policies.rst) |

MSP principal classification, as the `MSPPrincipal` enum:

| Classification | Value | Note | Source |
|---|---|---|---|
| `ROLE` | 0 | The more common choice. Matches many certificates that the MSP's CA issues. | (docs/source/policies.rst) |
| `ORGANIZATION_UNIT` | 1 | Not implemented at the time of writing, per the docs. | (docs/source/policies.rst) |
| `IDENTITY` | 2 | The `principal` field holds the bytes of one certificate. | (docs/source/policies.rst) |

- `common.Policy` holds a `type` and the encoded `policy` bytes. The `PolicyType` values are `UNKNOWN` = 0, `SIGNATURE` = 1, `MSP` = 2, and `IMPLICIT_META` = 3. For outside implementors, the docs say to consider the first 1000 types reserved. (docs/source/policies.rst)
- A `SignaturePolicyEnvelope` has a `version` (only 0 is supported), a recursive `policy`, and a list of `identities` (MSP principals). (docs/source/policies.rst)
- An `ImplicitMetaPolicy` has a `sub_policy` name and a `rule` of `ANY`, `ALL`, or `MAJORITY`. (docs/source/policies.rst)
- The shim API has four key-level endorsement functions, two for public keys and two for keys in a private data collection. They are listed below. (docs/source/endorsement-policies.rst)

| Function | Purpose | Source |
|---|---|---|
| `SetStateValidationParameter(key string, ep []byte) error` | Sets the key-level endorsement policy of a key. | (docs/source/endorsement-policies.rst) |
| `GetStateValidationParameter(key string) ([]byte, error)` | Reads the key-level endorsement policy. | (docs/source/endorsement-policies.rst) |
| `SetPrivateDataValidationParameter(collection, key string, ep []byte) error` | Sets the key-level policy of a key in a private data collection. | (docs/source/endorsement-policies.rst) |
| `GetPrivateDataValidationParameter(collection, key string) ([]byte, error)` | Reads the key-level policy of a key in a private data collection. | (docs/source/endorsement-policies.rst) |

- The Go shim extension `KeyEndorsementPolicy` provides `Policy() ([]byte, error)`, `AddOrgs(roleType RoleType, organizations ...string) error`, `DelOrgs(organizations ...string) error`, and `ListOrgs() ([]string)`. `AddOrgs` adds the orgs that must endorse changes to the key. (docs/source/endorsement-policies.rst)

Peer CLI flags for endorsement policies:

| Flag | Used with | Purpose | Source |
|---|---|---|---|
| `--signature-policy` | `peer lifecycle chaincode approveformyorg`, `peer lifecycle chaincode commit` | Sets the endorsement policy as a signature policy string. | (docs/source/endorsement-policies.rst) |
| `--channel-config-policy` | `peer lifecycle chaincode approveformyorg` | Selects a channel configuration policy as the endorsement policy. | (docs/source/endorsement-policies.rst) |
| `-E/--endorsement-plugin`, `-V/--validation-plugin` | `peer lifecycle chaincode approveformyorg`, `checkcommitreadiness`, `commit` | Select the name of a custom endorsement or validation plugin. The pluggable-validation doc writes these as `--escc` and `--vscc`, the old-lifecycle `instantiate` flag names. | (docs/source/commands/peerlifecycle.md; docs/source/pluggable_endorsement_and_validation.rst) |

ACL examples:

| ACL key | Policy path | Controls | Source |
|---|---|---|---|
| `peer/Propose` | `/Channel/Application/Writers` | Invoking chaincodes on a peer. | (docs/source/access_control.md) |
| `event/Block` | `/Channel/Application/Readers` | Sending block events. | (docs/source/access_control.md) |
| `peer/ChaincodeToChaincode` | `/Channel/Application/Writers` | Chaincode to chaincode invocation. | (docs/source/policies/policies.md) |

- ACL keys follow the `<component>/<resource>` convention, for example `cscc/GetConfigBlock`. (docs/source/access_control.md)
- The default ACLs are in `configtx.yaml`, under `Application: &ApplicationDefaults`. The resource names in `configtx.yaml` are the complete set of internal resources Fabric defines. (docs/source/policies/policies.md)
- In the channel configuration JSON, an ACL names its policy with `policy_ref`. (docs/source/access_control.md)
- The default handler names in `core.yaml` are `escc` with `DefaultEndorsement` and `vscc` with `DefaultValidation`. ESCC is the endorsement logic and VSCC is the validation logic. (docs/source/pluggable_endorsement_and_validation.rst)

```
handlers:
    endorsers:
      escc:
        name: DefaultEndorsement
    validators:
      vscc:
        name: DefaultValidation
```

- A custom plugin entry takes a `name`. A Go plugin entry also takes `library`, the location of the shared library. (docs/source/pluggable_endorsement_and_validation.rst)
- The endorsement `Plugin` interface, in `core/handlers/endorsement/api/endorsement.go`, has `Endorse(payload []byte, sp *peer.SignedProposal) (*peer.Endorsement, []byte, error)` and `Init(dependencies ...Dependency) error`. (docs/source/pluggable_endorsement_and_validation.rst)
- Each endorsement plugin factory implements `New() Plugin`. The endorsement dependencies are `SigningIdentityFetcher` and `StateFetcher`. (docs/source/pluggable_endorsement_and_validation.rst)
- The validation `Plugin` interface, in `core/handlers/validation/api/validation.go`, has `Validate(block *common.Block, namespace string, txPosition int, actionPosition int, contextData ...ContextDatum) error` and `Init(dependencies ...Dependency) error`. (docs/source/pluggable_endorsement_and_validation.rst)
- The validation dependencies are `IdentityDeserializer`, `PolicyEvaluator`, and `StateFetcher`. `PolicyEvaluator` has `Evaluate(policyBytes []byte, signatureSet []*common.SignedData) error`. (docs/source/pluggable_endorsement_and_validation.rst)
- The only `ContextDatum` the peer passes to a validation plugin is the chaincode endorsement policy, as a `SerializedPolicy` with `Bytes() []byte`. (docs/source/pluggable_endorsement_and_validation.rst)
- Error types named by the docs: `ExecutionFailureError`, which halts chain processing. `CollConfigNotDefinedError` and `InvalidCollNameError`, which are deterministic and must not produce an `ExecutionFailureError`. (docs/source/pluggable_endorsement_and_validation.rst)

## Others

- Version: since the v2.3 release, the docs call the system channel process the legacy process. The docs compare this legacy process with creating a channel without a system channel. (docs/source/policies/policies.md)
- In this file the docs call the system channel process `legacy`, not deprecated, so no deprecation label is applied. (docs/source/policies/policies.md)
- Version: Fabric 2.0 introduced the chaincode lifecycle, in which organizations approve a chaincode definition before it is committed. (docs/source/policies/policies.md)
- Version: before Fabric 2.0, chaincode endorsement policies could be updated during chaincode instantiation or with the chaincode lifecycle commands. If none was set, the default was any member of the organizations in the channel. (docs/source/policies/policies.md)
- Version: the policy concept page points to the v2.2 documentation for the version of the topic that includes the system channel. (docs/source/policies/policies.md)
- Version: the `ORGANIZATION_UNIT` classification is "not implemented at the time of this writing", according to the docs. (docs/source/policies.rst)
- Pitfall: signature order matters. For `2 of [org1.Member, org1.Admin]`, the set `[org1.AdminSignature, org1.MemberSignature]` fails, while `[org1.MemberSignature, org1.AdminSignature]` passes. (docs/source/policies.rst)
- Pitfall: an organization added to a channel after a chaincode is defined with `--signature-policy` can query the chaincode but cannot execute or endorse it. Only organizations listed in the policy can sign, so the docs say to update the policy when membership changes. (docs/source/endorsement-policies.rst)
- Pitfall: when a request must satisfy two ACLs, one identity must satisfy both. The docs example pairs `Writers`, which is any member of `SampleOrg`, with `MyPolicy`, which is any admin of `SampleOrg`. The docs warn that such ACLs can make peer proposals impossible to satisfy. (docs/source/access_control.md)
- Pitfall: a Go plugin fails at runtime if its Go package versions, compiler version, tags, or GOPATH differ from the peer's build. (docs/source/pluggable_endorsement_and_validation.rst)
- Pitfall: a validation plugin that cannot decide because of a transient problem, such as a database access failure, must return `ExecutionFailureError`. Any other error marks the transaction invalid. (docs/source/pluggable_endorsement_and_validation.rst)
- Pitfall: the docs say it is currently the operators' responsibility to make sure all peers run the same validation logic for a chaincode. (docs/source/pluggable_endorsement_and_validation.rst)
- Pitfall: importing Fabric code other than protobufs into a plugin is discouraged. It can break when Fabric code changes between releases or when peer versions are mixed. (docs/source/pluggable_endorsement_and_validation.rst)
