# Operations and monitoring

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- The peer and the orderer each host an HTTP "operations" server with a RESTful API. The API is unrelated to Fabric network services and is meant for operators, not for administrators or users of the network. (docs/source/operations_service.rst)
- The operations API provides log level management, health checks, a Prometheus target for operational metrics (when configured), and an endpoint for version information. (docs/source/operations_service.rst)
- Logging in the peer and the orderer is provided by the `common/flogging` package. It controls logging by message severity and by the software logger that generates the message, and it offers different pretty-printing options by severity. (docs/source/logging-control.rst)
- Some peer and orderer components expose metrics. Fabric offers two ways to expose them: a pull model based on Prometheus and a push model based on StatsD. (docs/source/operations_service.rst)
- The metrics reference lists the metrics that the orderer and the peer export for Prometheus and for StatsD. (docs/source/metrics_reference.rst)
- The error-handling page sets the rule for Hyperledger Fabric code: use the vendored package `github.com/pkg/errors` in place of the standard error type, so that errors carry stack traces. (docs/source/error-handling.rst)
- The performance page covers hardware, peer, orderer, application, chaincode, and CouchDB choices that affect network performance. (docs/source/performance.md)
- The operations guides index is a toctree with no prose. It lists 20 pages, among them `operations_service`, `metrics_reference`, `error-handling`, and `logging-control`. (docs/source/ops_guide.rst)

## Flow

- **Bind.** The operations server listens on the host and port set by `listenAddress` (peer, core.yaml) or `ListenAddress` (orderer, orderer.yaml). If the host portion is omitted, the server listens on all addresses. (docs/source/operations_service.rst)
- **Authorization.** The operations service does not use the Membership Service Provider for access control. It relies entirely on mutual TLS with client certificate authentication. (docs/source/operations_service.rst)
- **TLS disabled.** Authorization is bypassed, and any client that can connect to the endpoint can use the API. (docs/source/operations_service.rst)
- **TLS enabled, logging and metrics.** A valid client certificate is required for the logging and metrics services. (docs/source/operations_service.rst)
- **TLS enabled, health and version.** The health and version services require a valid client certificate only when `clientAuthRequired` is enabled. (docs/source/operations_service.rst)
- **clientAuthRequired enabled.** The TLS layer requires a client certificate for every resource. (docs/source/operations_service.rst)
- **Read the log spec.** `GET /logspec` returns the current logging spec as JSON, for example `{"spec":"info"}`. (docs/source/operations_service.rst)
- **Set the log spec.** `PUT /logspec` reads a JSON body with a single attribute named `spec`. A successful activation returns `204 "No Content"`. An error returns `400 "Bad Request"` with a body such as `{"error":"error message"}`. (docs/source/operations_service.rst)
- **Log spec authorization.** With TLS enabled, `/logspec` requires a valid client certificate even when `clientAuthRequired` is `false`. (docs/source/operations_service.rst)
- **Health, all checks pass.** `GET /healthz` calls all registered health checkers. When all succeed, it returns `200 "OK"` with a JSON body that holds `status` and `time`. (docs/source/operations_service.rst)
- **Health, a check fails.** The endpoint returns `503 "Service Unavailable"`. The JSON body adds a `failed_checks` list, and each entry names the `component` and the `reason`. (docs/source/operations_service.rst)
- **Peer health checkers.** The peer has a Docker daemon check when a Docker endpoint is configured for chaincodes, and a CouchDB check when CouchDB is the state database. (docs/source/operations_service.rst)
- **Health model.** The health endpoint is intended to be compatible with the Kubernetes liveness probe model, and it can be used in other contexts too. (docs/source/operations_service.rst)
- **Version.** `GET /version` on both the orderer and the peer returns a JSON document with the version and the commit SHA on which the release was created. (docs/source/operations_service.rst)
- **Prometheus flow.** When configured, the node presents a `/metrics` resource on the operations service, and Prometheus requests it. The docs call this a pull system. (docs/source/operations_service.rst)
- **StatsD flow.** The node sends metrics to a `statsd` daemon, which collects and aggregates them and pushes them to a backend for visualization and alerting. The docs call this a push system. (docs/source/operations_service.rst)
- **Log output.** All logs go to `stderr`. A logger is an arbitrary name that developers give to a group of related messages. Loggers can be created at run time, so there is no global list of loggers. (docs/source/logging-control.rst)
- **Log level resolution.** `FABRIC_LOGGING_SPEC` sets the levels. A level on its own is the overall default, and `<logger>[,<logger>...]=<level>` sets an override. The order of the terms does not matter. (docs/source/logging-control.rst)
- **Chaincode output.** User-provided chaincodes are independently executed programs. Their stdout and stderr reach the peer log only when `CORE_VM_DOCKER_ATTACHSTDOUT=true` is set on that peer. Each chaincode then gets its own logging channel keyed by its container ID. (docs/source/logging-control.rst)
- **Block cutting.** The orderer fills a batch until the preferred max bytes, the max message count, or the batch timeout is reached, and then writes the batch as a block. A message larger than the preferred max bytes forms a batch of its own. (docs/source/performance.md)
- **CouchDB writes.** The peer sends CouchDB bulk updates at block level, so more transactions per block can raise throughput, at the cost of latency. (docs/source/performance.md)
- **Endorsement.** A transaction commits as valid only when its signatures satisfy the chaincode endorsement policy and any state-based endorsement policies. The Peer Gateway Service sends requests only to enough peers to satisfy those policies, and tries other peers when the preferred ones are unavailable. (docs/source/performance.md)
- **Chaincode process reuse.** Fabric reuses one chaincode process across channels when the chaincode ID and version match. (docs/source/performance.md)
- **Error propagation.** Errors from an external source are wrapped with a stack. Errors from another Fabric function get more context without changing the stack. A panic must not propagate to other packages. (docs/source/error-handling.rst)

## Lifecycle

1. Configure the peer operations server: in core.yaml, set `operations.listenAddress`, then `operations.tls` with `enabled`, `cert.file`, `key.file`, `clientAuthRequired`, and `clientRootCAs.files`. (docs/source/operations_service.rst)
2. Configure the orderer operations server: in orderer.yaml, set `Operations.ListenAddress`, then `Operations.TLS` with `Enabled`, `PrivateKey`, `Certificate`, `ClientAuthRequired`, and `ClientRootCAs`. (docs/source/operations_service.rst)
3. Issue the operations certificates from a separate, dedicated CA. Do not use a CA that has generated certificates for any organization in any channel. (docs/source/operations_service.rst)
4. Set the trusted client roots. When `enabled` is true, most operations endpoints require client authentication, so `clientRootCAs.files` (orderer: `ClientRootCAs`) must be set. (docs/source/operations_service.rst)
5. Enable Prometheus metrics: on the peer, set `metrics.provider` to `prometheus`; on the orderer, set `Metrics.Provider` to `prometheus`. (docs/source/operations_service.rst)
6. Enable StatsD metrics: set the provider to `statsd`, then set the `statsd` block with `network` (`tcp` or `udp`), `address`, `writeInterval`, and an optional `prefix`. (docs/source/operations_service.rst)
7. Set the starting log levels with the `FABRIC_LOGGING_SPEC` environment variable. (docs/source/logging-control.rst)
8. Check the node with `GET /healthz` for health and `GET /version` for the running version. (docs/source/operations_service.rst)

Change:

- Change the log spec at run time with `PUT /logspec`. (docs/source/operations_service.rst)
- Change the starting log levels by setting `FABRIC_LOGGING_SPEC` to a new spec. (docs/source/logging-control.rst)
- The metrics model is selected by `metrics.provider` (core.yaml) or `Metrics.Provider` (orderer.yaml), with the `statsd` settings beside it. The page gives no separate procedure for switching models. (docs/source/operations_service.rst)
- Change block-cutting parameters through the channel configuration, because they are set when you create or update a channel configuration. (docs/source/performance.md)

Removal:

- The operations service page does not describe removing the operations service or a metrics provider. (docs/source/operations_service.rst)

## Best practices

- Keep TLS enabled on the operations service. With TLS disabled, any client that can reach the endpoint can use the API. (docs/source/operations_service.rst)
- The peer and orderer production checklists say the operations service relies on mutual TLS and that `clientAuthRequired` must be set to `true`, so that a client that sends no valid certificate is rejected. See deployment-production.md. (docs/source/deploypeer/peerchecklist.md)
- Use a CA dedicated to operations certificates, separate from the CAs that issue organization and channel certificates. (docs/source/operations_service.rst)
- Health and version endpoints need a client certificate only when `clientAuthRequired` is enabled. The docs say these services are often used by network operators and return read-only information. (docs/source/operations_service.rst)
- Prometheus pulls metrics from the node, and StatsD receives metrics that the node pushes. The docs give no preference between the two. (docs/source/operations_service.rst)
- Chaincode logging is the responsibility of the chaincode developer. (docs/source/logging-control.rst)
- Do not forward chaincode stdout and stderr to the peer log in production. The docs say these channels are normally disabled on production networks and not recommended for production. (docs/source/logging-control.rst)
- The docs give no formal rules for what each severity level must log. When you submit bug reports, the docs suggest providing full logs down to the DEBUG level. (docs/source/logging-control.rst)
- For targeted debugging, start from the typical log specs in the docs, such as `info:kvledger,ledgerstorage,transientstore,pvtdatastorage,gossip.privdata=debug` for private data. (docs/source/logging-control.rst)
- Use Go chaincode for high-throughput applications. The docs rank Go first for performance, then Node, then Java, which they do not recommend for high-throughput applications. (docs/source/performance.md)
- Allocating more than two vCPUs to Node chaincode may not improve performance, so monitor how much vCPU it uses. Node executes code on a single thread. (docs/source/performance.md)
- Go chaincode can use all CPUs available to it and needs no tuning. (docs/source/performance.md)
- To get a distinct chaincode process per channel, use Go chaincode, or deploy Node chaincode to each channel under different IDs or version numbers. (docs/source/performance.md)
- Prefer the Peer Gateway Service and the Fabric-Gateway client SDKs over the legacy Go, Java, and Node SDKs. The docs cite much improved throughput and fewer client connections, and they say client CPU and memory needs fall, with a modest increase in peer resource needs. (docs/source/performance.md)
- Avoid CouchDB for high-throughput applications. CouchDB is noticeably slower than embedded LevelDB, sometimes by a factor of 2, and its extra capability is JSON queries. (docs/source/performance.md)
- Never allow direct access to CouchDB data, for instance through the Fauxton UI, so that the integrity of the state data is kept. (docs/source/performance.md)
- For high-throughput applications, consider range queries built on additional keys instead of CouchDB JSON queries. JSON queries are not re-executed at validation, so Fabric gives no built-in protection from phantom reads, and range queries provide that protection. (docs/source/performance.md)
- For queries, consider an off-chain store, such as an SQL database or an analytics service. Query transactions then do not affect peer and network performance. (docs/source/performance.md)
- Include CouchDB indexes with any chaincode that uses JSON queries, and test that the queries use them. Avoid `$or`, `$in`, and `$regex`, because they cause full data scans. (docs/source/performance.md)
- The CouchDB cache does not improve the performance of JSON queries. It replaces expensive lookups during the endorsement and validation phases with fast local cache reads. (docs/source/performance.md)
- Check the peer and CouchDB logs for a warning that a query "should be indexed", and for the CouchDB warning that the number of documents examined is high in proportion to the number of results returned. If queries are slow, more CPU and memory for CouchDB or faster storage may help. (docs/source/performance.md)
- Avoid chaincode queries that are unbounded, or bounded but large enough to make a transaction time out. (docs/source/performance.md)
- Store large data off-chain and keep its hash on-chain, because large payloads are an anti-pattern in blockchain solutions. (docs/source/performance.md)
- Choose private data collections for privacy and isolation, not for performance. The docs note that a private data collection holding an asset gives about half the TPS of the world state. (docs/source/performance.md)
- Use multiple channels to improve performance only where data silos are acceptable, because multiple channels let the peer use more of its resources. (docs/source/performance.md)
- Endorsement policies affect performance because they set how many peer signatures a transaction needs. (docs/source/performance.md)
- More peers per organization spread endorsement load, but the distribution among endorsing peers is not easily predicted. Round-robin selection of gateway peers can reduce work per gateway peer, but the docs say these scenarios have NOT been formally benchmarked. (docs/source/performance.md)
- Use the fastest disk storage practicable, because a Fabric network performs a high volume of disk I/O. (docs/source/performance.md)
- Provide at least 1 Gbps of network connectivity between all nodes and organizations. (docs/source/performance.md)
- Give each peer, and each CouchDB instance, the maximum CPU available, since network performance generally scales with peer CPU. (docs/source/performance.md)
- Monitor CPU, memory, disk space, and disk and network I/O continuously, and plan to add compute over time because database performance slows as state data grows. (docs/source/performance.md)
- Treat 70% to 80% resource usage as the general guideline for maximum workload, and add resources before reaching it. (docs/source/performance.md)
- Keep one CPU core available for each channel that runs at maximum load. If the load in each channel is not highly correlated, the number of channels can exceed the number of CPU cores. (docs/source/performance.md)
- Expect an impact on performance from HSMs that the docs cannot quantify. Anything that requires signing uses the HSM, including block creation by orderers, endorsements and block events by peers, and all client requests. HSMs are not involved in signature verification. (docs/source/performance.md)
- For an orderer node, the docs give 1 CPU and 2 GB of memory as a general guideline. (docs/source/performance.md)
- Five ordering nodes are a good starting point because they tolerate two crash faults while a majority of three remains. If one ordering set becomes a bottleneck, deploy a separate ordering set per channel. (docs/source/performance.md)
- Keep the v2.5 default `SendBufferSize` of 100 for each orderer, because the older default of 10 caused a bottleneck. (docs/source/performance.md)
- Set Preferred max bytes close to Max message count multiplied by the expected average transaction size. The docs put a minimum transaction with no endorsements at around 1 KB, plus about 1 KB per required endorsement, so a typical transaction is about 3-4 KB. Preferred max bytes must be less than Absolute max bytes. (docs/source/performance.md)
- Absolute max bytes can typically be 2-10 times larger than Preferred max bytes. (docs/source/performance.md)
- Set BatchTimeout to at least the max message count divided by the maximum transactions per second. Setting it too low can keep batches from filling, and setting it too high raises latency. (docs/source/performance.md)
- Do not set Absolute max bytes above 49 MB, which leaves headroom under the default gRPC maximum message size of 100 MB. (docs/source/performance.md)
- For an error that services a user request, log the error and return it. (docs/source/error-handling.rst)
- Wrap errors from an external source with `errors.Wrap()`. Add context to errors from another Fabric function with `errors.WithMessage()`, which leaves the stack unchanged. (docs/source/error-handling.rst)

## Tutorial

1. Configure the peer operations server in core.yaml with the docs' example. (docs/source/operations_service.rst)

```yaml
operations:
  listenAddress: 127.0.0.1:9443
  tls:
    enabled: true
    cert:
      file: tls/server.crt
    key:
      file: tls/server.key
    clientAuthRequired: false
    clientRootCAs:
      files: []
```

2. Configure the orderer operations server in orderer.yaml with the docs' example. (docs/source/operations_service.rst)

```yaml
Operations:
  ListenAddress: 127.0.0.1:8443
  TLS:
    Enabled: true
    PrivateKey: tls/server.key
    Certificate: tls/server.crt
    ClientRootCAs: []
    ClientAuthRequired: false
```

3. Enable Prometheus metrics on the peer in core.yaml. (docs/source/operations_service.rst)

```yaml
metrics:
  provider: prometheus
```

4. Enable Prometheus metrics on the orderer in orderer.yaml. (docs/source/operations_service.rst)

```yaml
Metrics:
  Provider: prometheus
```

5. Enable StatsD metrics on the peer in core.yaml. (docs/source/operations_service.rst)

```yaml
metrics:
  provider: statsd
  statsd:
    network: udp
    address: 127.0.0.1:8125
    writeInterval: 10s
    prefix: peer-0
```

6. Enable StatsD metrics on the orderer in orderer.yaml. (docs/source/operations_service.rst)

```yaml
Metrics:
  Provider: statsd
  Statsd:
    Network: udp
    Address: 127.0.0.1:8125
    WriteInterval: 30s
    Prefix: org-orderer
```

7. Set a starting log spec with one of the typical debug levels from the docs. (docs/source/logging-control.rst)
- Peer smart contract debug: `FABRIC_LOGGING_SPEC=info:dockercontroller,endorser,chaincode,chaincode.platform=debug` (docs/source/logging-control.rst)
- Peer private data debug: `FABRIC_LOGGING_SPEC=info:kvledger,ledgerstorage,transientstore,pvtdatastorage,gossip.privdata=debug` (docs/source/logging-control.rst)
- Peer ledger and state database debug: `FABRIC_LOGGING_SPEC=info:kvledger,lockbasedtxmgr,ledgerstorage,stateleveldb,statecouchdb,couchdb=debug` (docs/source/logging-control.rst)
- Peer full debug, noisy components at info: `FABRIC_LOGGING_SPEC=debug:cauthdsl,policies,msp,grpc,peer.gossip.mcs,gossip,leveldbhelper=info` (docs/source/logging-control.rst)
- Ordering node full debug, noisy components at info: `FABRIC_LOGGING_SPEC=debug:cauthdsl,policies,msp,grpc,orderer.consensus.etcdraft,orderer.common.cluster,orderer.common.cluster.step,common.configtx,blkstorage=info` (docs/source/logging-control.rst)
- To print JSON logs, set `FABRIC_LOGGING_FORMAT` to `json`. (docs/source/logging-control.rst)
- Read the active log spec: `GET /logspec` returns `{"spec":"info"}` in the docs' example. (docs/source/operations_service.rst)
- Change the log spec at run time: send `PUT /logspec` with the body `{"spec":"chaincode=debug:info"}`. A successful change returns 204. (docs/source/operations_service.rst)
- Check health with `GET /healthz`, and check the version with `GET /version`. (docs/source/operations_service.rst)
- Read chaincode output that is not forwarded to the peer log, using the command for your container platform: `docker logs <chaincode_container_id>`, `kubectl logs -n <namespace> <pod_name>`, or `oc logs -n <namespace> <pod_name>`. (docs/source/logging-control.rst)
- To forward chaincode stdout and stderr into a peer's log, set `CORE_VM_DOCKER_ATTACHSTDOUT=true` on that peer. The docs say not to enable this for production. (docs/source/logging-control.rst)
- For error handling, import `github.com/pkg/errors`, use its creation functions in place of `fmt.Errorf()` and `errors.New()`, and change the `%s` directive to `%+v` in logger and `fmt.Printf()` calls. (docs/source/error-handling.rst)
- Wrap an error from an external source with `return errors.Wrap(err, "wrapping an error with stack")`. (docs/source/error-handling.rst)
- Add context to an error from a Fabric function with `return errors.WithMessage(err, "wrapping an error without stack")`. (docs/source/error-handling.rst)
- Print the error with its stack with `fmt.Printf("print error with stack: %+v\n\n", err)`. (docs/source/error-handling.rst)
- To raise the peer's query record limit, change `ledger.state.totalQueryLimit` in core.yaml. The sample core.yaml and the test images use `totalQueryLimit: 100000`. (docs/source/performance.md)
- To set the peer's concurrency limits, change `peer.limits.concurrency`. The docs' example sets `endorserService: 2500`, `deliverService: 2500`, and `gatewayService: 500`. (docs/source/performance.md)
- To enlarge the peer's CouchDB state cache, set `cacheSize` under `couchDBConfig`. The value is in megabytes, is rounded up to a multiple of 32 MB, and 0 disables the cache. The docs' example is `cacheSize: 64`. (docs/source/performance.md)
- To set orderer egress buffering, set `General.Cluster.SendBufferSize` in orderer.yaml. The docs' value is `SendBufferSize: 100`. (docs/source/performance.md)
- Set block-cutting parameters in the channel's configtx.yaml `Orderer` defaults, which the docs show as `BatchTimeout: 2s`, `MaxMessageCount: 500`, `AbsoluteMaxBytes: 10 MB`, and `PreferredMaxBytes: 2 MB`. (docs/source/performance.md)

## Reference

- `operations.listenAddress` (peer) and `Operations.ListenAddress` (orderer): the host and port of the operations server. The docs' examples are `127.0.0.1:9443` and `127.0.0.1:8443`. (docs/source/operations_service.rst)
- `operations.tls.enabled` (peer) and `Operations.TLS.Enabled` (orderer): the docs' examples set `true`. (docs/source/operations_service.rst)
- `operations.tls.cert.file` and `operations.tls.key.file` (peer): the docs' examples are `tls/server.crt` and `tls/server.key`. (docs/source/operations_service.rst)
- `Operations.TLS.Certificate` and `Operations.TLS.PrivateKey` (orderer): the docs' examples are `tls/server.crt` and `tls/server.key`. (docs/source/operations_service.rst)
- `clientAuthRequired` (peer `operations.tls`, orderer `Operations.TLS.ClientAuthRequired`): the docs' examples set `false`. When `true`, the TLS layer requires a client certificate for every resource. (docs/source/operations_service.rst)
- `clientRootCAs.files` (peer) and `Operations.TLS.ClientRootCAs` (orderer): lists of file paths to PEM-encoded CA certificates to trust for client authentication. The docs' examples use `[]`. (docs/source/operations_service.rst)
- `metrics.provider` (peer) and `Metrics.Provider` (orderer): one of `prometheus` or `statsd` in the operations service page. (docs/source/operations_service.rst)
- `metrics.statsd.network` and `Metrics.Statsd.Network`: `tcp` or `udp`. The docs' example is `udp`. (docs/source/operations_service.rst)
- `metrics.statsd.address` and `Metrics.Statsd.Address`: the StatsD server address. The docs' example is `127.0.0.1:8125`. (docs/source/operations_service.rst)
- `writeInterval` (peer) and `WriteInterval` (orderer): the docs' examples are `10s` and `30s`. (docs/source/operations_service.rst)
- `prefix` and `Prefix`: optional text prepended to all metrics, to tell apart the sources of metrics. The docs' examples are `peer-0` and `org-orderer`. (docs/source/operations_service.rst)
- `GET /logspec`: returns the current spec as JSON. `PUT /logspec`: reads `{"spec": ...}` as the body; returns `204 "No Content"` on success and `400 "Bad Request"` with `{"error": ...}` on error. (docs/source/operations_service.rst)
- `GET /healthz`: returns `200 "OK"` with `status` and `time`, or `503 "Service Unavailable"` with `failed_checks`. Each failed check has `component` and `reason`, for example `"component": "docker"`. (docs/source/operations_service.rst)
- `GET /version`: returns the version and commit SHA as JSON. (docs/source/operations_service.rst)
- `/metrics`: the Prometheus metrics resource, present when Prometheus is configured. (docs/source/operations_service.rst)
- `FABRIC_LOGGING_SPEC`: the logging spec, in the form `[<logger>[,<logger>...]=]<level>[:[<logger>[,<logger>...]=]<level>...]`. (docs/source/logging-control.rst)
- Logging severity levels, case-insensitive: `FATAL | PANIC | ERROR | WARNING | INFO | DEBUG`. (docs/source/logging-control.rst)
- `FABRIC_LOGGING_FORMAT`: a format string, or `json` for JSON output. The default format is `"%{color}%{time:2006-01-02 15:04:05.000 MST} [%{module}] %{shortfunc} -> %{level:.4s} %{id:03x}%{color:reset} %{message}"`. (docs/source/logging-control.rst)
- `CORE_VM_DOCKER_ATTACHSTDOUT`: set to `true` to forward chaincode stdout and stderr to the peer log. (docs/source/logging-control.rst)
- Error creation functions in the vendored package: `errors.New()`, `errors.Errorf()`, `errors.WithMessage()`, `errors.Wrap()`, and `errors.Wrapf()`. (docs/source/error-handling.rst)
- `ledger.state.totalQueryLimit`: records returned per range or JSON query. The default is 100000 in the sample core.yaml. (docs/source/performance.md)
- `peer.limits.concurrency.endorserService` (2500 in the docs' example), `deliverService` (2500), and `gatewayService` (500). A missing property or a value of 0 disables that service's limit. (docs/source/performance.md)
- `couchDBConfig.cacheSize` (shown under a top-level `state:` in the snippet): the docs' example is 64 MB. The value is a multiple of 32 MB, a value that is not a multiple is rounded to the next multiple of 32 MB, and 0 disables the cache. (docs/source/performance.md)
- `General.Cluster.SendBufferSize` (orderer.yaml): the maximum messages in the egress buffer. The docs say the v2.5 default is 100, up from 10 before v2.5. (docs/source/performance.md)
- Orderer batch settings in `configtx.yaml`: `BatchTimeout` example `2s`, `MaxMessageCount` example `500`, `AbsoluteMaxBytes` example `10 MB` (recommended not above 49 MB), `PreferredMaxBytes` example `2 MB`. (docs/source/performance.md)
- Hardware figures: at least 1 Gbps between nodes; 70% to 80% usage as the workload guideline; about 1 CPU and 2 GB of memory for an orderer; a peer with ample CPU that participates in only one channel cannot be driven beyond 65% to 70% CPU, because of how the peer does serialization and locking internally. (docs/source/performance.md)
- Node runtime: Hyperledger Fabric v2.5 mandates using Node v16, or later. (docs/source/performance.md)
- Metric families, Prometheus names, orderer. Block and broadcast: `blockcutter_block_fill_duration` (histogram; label `channel`), `broadcast_enqueue_duration` (histogram), `broadcast_processed_count` (counter), and `broadcast_validate_duration` (histogram); the broadcast metrics carry `channel`, `type`, and `status` labels. (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, orderer. Cluster communication: `cluster_comm_egress_queue_capacity`, `cluster_comm_egress_queue_length`, `cluster_comm_egress_queue_workers`, `cluster_comm_egress_stream_count`, `cluster_comm_egress_tls_connection_count`, `cluster_comm_ingress_stream_count`, `cluster_comm_msg_dropped_count` (counter), and `cluster_comm_msg_send_time` (histogram). (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, orderer. Raft consensus (etcdraft): `consensus_etcdraft_is_leader` (gauge; 1 if the node is the leader, else 0), `consensus_etcdraft_leader_changes` (counter), `consensus_etcdraft_committed_block_number`, `consensus_etcdraft_active_nodes`, `consensus_etcdraft_cluster_size`, `consensus_etcdraft_proposal_failures` (counter), `consensus_etcdraft_snapshot_block_number`, `consensus_etcdraft_config_proposals_received` (counter), `consensus_etcdraft_normal_proposals_received` (counter), and `consensus_etcdraft_data_persist_duration` (histogram). (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, orderer. Other families: `consensus_kafka_*` (twelve gauges for broker and topic statistics), `deliver_blocks_sent`, `deliver_requests_completed`, `deliver_requests_received`, `deliver_streams_closed`, `deliver_streams_opened`, `fabric_version` (gauge; label `version`), `grpc_comm_conn_closed`, `grpc_comm_conn_opened`, the `grpc_server_*` stream and unary families, `ledger_blockchain_height` (gauge; label `channel`), `ledger_blockstorage_commit_time` (histogram), `logging_entries_checked`, `logging_entries_written` (label `level`), `participation_consensus_relation` (gauge; 0 other, 1 consenter, 2 follower, 3 config-tracker), and `participation_status` (gauge; 0 inactive, 1 active, 2 onboarding, 3 failed). (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, peer. Chaincode: `chaincode_execute_timeouts`, `chaincode_launch_duration` (histogram; labels `chaincode`, `success`), `chaincode_launch_failures`, `chaincode_launch_timeouts`, `chaincode_shim_request_duration`, `chaincode_shim_requests_completed`, `chaincode_shim_requests_received`, and `dockercontroller_chaincode_container_build_duration` (histogram). (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, peer. Endorser: `endorser_proposals_received`, `endorser_successful_proposals`, `endorser_proposal_validation_failures`, `endorser_proposal_acl_failures`, `endorser_proposal_simulation_failures`, `endorser_endorsement_failures` (labels `channel`, `chaincode`, `chaincodeerror`), `endorser_duplicate_transaction_failures`, `endorser_chaincode_instantiation_failures`, and `endorser_proposal_duration` (histogram; labels `channel`, `chaincode`, `success`). (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, peer. Gossip: `gossip_comm_messages_received`, `gossip_comm_messages_sent`, `gossip_comm_overflow_count`, `gossip_leader_election_leader` (gauge; 1 leader, 0 follower), `gossip_membership_total_peers_known`, `gossip_payload_buffer_size`, `gossip_state_height` (gauge; current ledger height), and `gossip_state_commit_duration`. The private data families are `gossip_privdata_commit_block_duration`, `gossip_privdata_fetch_duration`, `gossip_privdata_list_missing_duration`, `gossip_privdata_pull_duration`, `gossip_privdata_purge_duration`, `gossip_privdata_reconciliation_duration`, `gossip_privdata_retrieve_duration`, `gossip_privdata_send_duration`, and `gossip_privdata_validation_duration`. (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, peer. Ledger: `ledger_blockchain_height` (gauge; label `channel`), `ledger_block_processing_time`, `ledger_blockstorage_commit_time`, `ledger_blockstorage_and_pvtdata_commit_time`, `ledger_statedb_commit_time` (histograms), and `ledger_transaction_count` (counter; labels `channel`, `transaction_type`, `chaincode`, `validation_code`). (docs/source/metrics_reference.rst)
- Metric families, Prometheus names, peer. CouchDB and other families: `couchdb_processing_time` (histogram; labels `database`, `function_name`, `result`), the same five `deliver_*` names as the orderer, `fabric_version`, the same ten `grpc_*` names as the orderer (`grpc_comm_conn_closed`, `grpc_comm_conn_opened`, and the eight `grpc_server_*` names), `logging_entries_checked`, and `logging_entries_written`. (docs/source/metrics_reference.rst)
- Most operationally relevant peer names, selected by this digest from the metric descriptions, since the docs do not rank them: `ledger_blockchain_height`, `gossip_state_height`, `endorser_proposals_received`, `endorser_successful_proposals`, `endorser_proposal_duration`, `endorser_endorsement_failures`, `chaincode_launch_failures`, `chaincode_execute_timeouts`, `ledger_transaction_count`, `ledger_blockstorage_commit_time`, `ledger_statedb_commit_time`, `couchdb_processing_time`, `gossip_leader_election_leader`, `gossip_membership_total_peers_known`, and `fabric_version`. (docs/source/metrics_reference.rst)
- Most operationally relevant orderer names, selected the same way: `consensus_etcdraft_is_leader`, `consensus_etcdraft_leader_changes`, `consensus_etcdraft_committed_block_number`, `consensus_etcdraft_proposal_failures`, `consensus_etcdraft_active_nodes`, `consensus_etcdraft_cluster_size`, `ledger_blockchain_height`, `broadcast_validate_duration`, `broadcast_processed_count`, `blockcutter_block_fill_duration`, `cluster_comm_msg_dropped_count`, and `participation_status`. (docs/source/metrics_reference.rst)
- StatsD buckets use dots, and `%{variable_name}` marks a segment that depends on context, such as `%{channel}`, which the docs say is replaced with the channel name. Examples: `consensus.etcdraft.is_leader.%{channel}`, `broadcast.processed_count.%{channel}.%{type}.%{status}`, `blockcutter.block_fill_duration.%{channel}`, `chaincode.execute_timeouts.%{chaincode}`, `endorser.proposal_duration.%{channel}.%{chaincode}.%{success}`, `ledger.transaction_count.%{channel}.%{transaction_type}.%{chaincode}.%{validation_code}`, `couchdb.processing_time.%{database}.%{function_name}.%{result}`, and `gossip.state.height.%{channel}`. (docs/source/metrics_reference.rst)

## Others

- The full metric list is in `docs/source/metrics_reference.rst`, which is about 125 KB. This file gives only the metric families and the most relevant names. (docs/source/metrics_reference.rst)
- The metrics reference lists `consensus_kafka_*` gauges for the orderer. No other page in this group discusses Kafka. (docs/source/metrics_reference.rst)
- Version note: the Peer Gateway Service is new in v2.4. The docs say its default `gatewayService` limit of 500 can restrict network TPS, so you may need to raise it. (docs/source/performance.md)
- Version note: the default `SendBufferSize` changed to 100 in Fabric v2.5. Before v2.5 the default was 10, which caused a bottleneck. (docs/source/performance.md)
- Version note: Hyperledger Fabric v2.5 mandates Node v16 or later. The docs say Node processes before v12 were limited to 1.5 GB of memory by default. (docs/source/performance.md)
- Caveat: the docs say gateway peer selection can be made predictable with round-robin, but these scenarios have NOT been formally benchmarked for performance gains. (docs/source/performance.md)
- Caveat: sending single transactions periodically shows a latency close to the block cutting parameters. For example, a 100-byte transaction with BatchTimeout of 2 seconds commits in just over 2 seconds. The docs say this is not a true benchmark. (docs/source/performance.md)
- Pitfall: the orderer operations prose says `RootCAs` must be set, but the YAML key is `ClientRootCAs`. Use the YAML key. (docs/source/operations_service.rst)
- Pitfall: with TLS enabled, `/logspec` needs a valid client certificate even when `clientAuthRequired` is `false`. (docs/source/operations_service.rst)
- Doc difference: the operations service page's examples set `clientAuthRequired` to `false`, while the production checklists say it must be `true` for mutual TLS. The docs do not reconcile the two, so state which one you follow. (docs/source/operations_service.rst)- Pitfall: the CouchDB cache snippet in the performance page shows `state:` at the top level, while the total query limit snippet nests `state` under `ledger`. The docs do not state the full key path for the cache. (docs/source/performance.md)
- Pitfall: the docs say chaincode stdout forwarding is a per-peer option. Set it on each peer that should forward output. (docs/source/logging-control.rst)
- Scope: the operations guides index lists pages outside this group, including `certs_management.md`, `hsm.md`, `peer_ledger_snapshot`, `cc_launcher`, `cc_service`, `enable_tls`, `raft_configuration.md`, and `kafka_raft_migration.md`. This file does not cover them. (docs/source/ops_guide.rst)
