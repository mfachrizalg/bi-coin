# Fabric trust and endorsement boundaries

## Status

Accepted (2026-09-17). Amended (2026-11-28): who governs the channel and its chaincode definitions (see Amendment).


Hyperledger Fabric provides defense in depth: network endorsement policy limits who can endorse, while chaincode independently authorizes every protected operation. OJK is read-only and excluded from endorsement; Bank Indonesia retains issuance authority, and its endorsement is required for monetary operations: the `rupiah-monetary` policy `AND('CentralBankMSP.peer','DistributorMSP.peer')` enforces it. Issuance can credit only a Distributor reserve.

## Amendment (2026-11-28): who governs the channel

Only CentralBank, Distributor and the Auditor (`ValidatorMSP`) decide chaincode definitions and channel configuration changes. All three are required. EndUser is never involved.

`network/configtx.yaml` sets two Application policies:

- `LifecycleEndorsement`: `AND('CentralBankMSP.peer','DistributorMSP.peer','ValidatorMSP.peer')`.
- `Admins`: `AND('CentralBankMSP.admin','DistributorMSP.admin','ValidatorMSP.admin')`.

The default Application `Endorsement` policy stays `MAJORITY Endorsement`, because every chaincode sets its own endorsement policy (`scripts/deploy-chaincodes.sh`).

Why: with `MAJORITY`, Distributor, Auditor and EndUser could approve a new definition of `rupiah-payments` that drops CentralBank from the endorsement policy, and could rewrite the lifecycle rule itself through the Application `Admins` policy. EndUser holds no private data collection and takes no part in CDD decisions, so it has no basis to govern the rules.

`scripts/deploy-chaincodes.sh` still collects the EndUser approval and peer endorsement. They are harmless and no longer needed. See ADR 0017 for the topology.
