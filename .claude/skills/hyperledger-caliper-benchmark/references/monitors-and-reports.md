# Caliper 0.6.0 resource monitors, transaction observers, and the HTML report
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

## Definition
- Monitoring modules "collect resource utilization and transaction statistics during test execution, with the output being collated into the generated reports." (S060/concepts/caliper-monitors/#overview)
- Resource monitors collect resource use during the benchmark, "with monitoring reset between test rounds". Transaction monitors collect worker transaction statistics and provide conditional dispatch actions. (S060/concepts/caliper-monitors/#overview)
- Resource monitors are declared as an array under `monitors.resource` in the benchmark config. The manager reads that array and builds one monitor per `module`. (S060/concepts/caliper-monitors/#resource; v0.6.0:packages/caliper-core/lib/manager/orchestrators/monitor-orchestrator.js:42-66)
- The valid resource module names in code are `none`, `docker`, `process`, `prometheus`. Any other name throws "Unsupported monitor type ... must be one of ...". `none` is skipped. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/monitor-orchestrator.js:24-28; v0.6.0:packages/caliper-core/lib/manager/orchestrators/monitor-orchestrator.js:58-63)
- Transaction monitors are declared as an array under `monitors.transaction`. Each entry has a `module` and an `options` block. Workers read the array. (S060/concepts/caliper-monitors/#transaction; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-interface.js:48)
- The built-in transaction module names in code are `logging`, `prometheus`, `prometheus-push`. A worker also always loads an internal observer. (S060/concepts/caliper-monitors/#transaction; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-dispatch.js:21-25; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-dispatch.js:52-53)
- The internal observer drives scheduling statistics and sends them to the manager. S060 says transaction monitors are "used internally to aggregate and dispatch transaction statistics to the manager process". (S060/concepts/caliper-monitors/#transaction; v0.6.0:packages/caliper-core/lib/worker/tx-observers/internal-tx-observer.js:23-26)
- The manager also has a progress observer ("default transaction monitor" in S060). It prints progress lines from the internal observer updates. (S060/concepts/caliper-monitors/#transaction; v0.6.0:packages/caliper-core/lib/manager/test-observers/default-observer.js:24-27)
- The report is one HTML file made from a Mustache template. (v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:343-345)
- deepwiki describes the same three parts: transaction observer, resource monitors, report generator. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/1.2-architecture, query-06-monitors-reports.md)

## Flow
- A worker connector emits `txsSubmitted` and `txsFinished` events. The worker forwards them to the observer dispatch, which forwards them to every loaded observer. (v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:43-49; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-dispatch.js:86-108; v0.6.0:packages/caliper-core/lib/common/utils/constants.js:44-49)
- The dispatch ignores events while it is not active. It is activated per round with the round index and label, and deactivated after. (v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-dispatch.js:62-80; v0.6.0:packages/caliper-core/lib/worker/caliper-worker.js:192)
- The internal observer sends a `txUpdate` message with its current statistics every `caliper-observer-internal-interval` ms (default 1000). On deactivate it sends a last update, sleeps one interval, then sends `txReset`. (v0.6.0:packages/caliper-core/lib/worker/tx-observers/internal-tx-observer.js:36; v0.6.0:packages/caliper-core/lib/worker/tx-observers/internal-tx-observer.js:46-78; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:82-84)
- The manager progress observer pulls the buffered updates every `caliper-progress-reporting-interval` ms (default 5000). It merges worker collectors and logs counts and latencies of successful transactions. (v0.6.0:packages/caliper-core/lib/manager/test-observers/default-observer.js:36; v0.6.0:packages/caliper-core/lib/manager/test-observers/default-observer.js:121-185; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:68-74)
- The progress observer type is chosen by one key: `caliper-progress-reporting-enabled` true loads `default`, false loads `none`. (v0.6.0:packages/caliper-core/lib/manager/test-observers/test-observer.js:20-23; v0.6.0:packages/caliper-core/lib/manager/test-observers/test-observer.js:32)
- Each progress log line reads `[<name> Round <n> Transaction Info] - Submitted: <n> Succ: <n> Fail:<n> Unfinished:<n>`. (v0.6.0:packages/caliper-core/lib/manager/test-observers/default-observer.js:181-184)
- Resource monitors start right before the main test of each round, after the round preparation. They are stopped after the report rows for the round are built. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:189-214)
- Per round the manager adds the throughput row first, then one resource table per monitor type, then calls `stopAllMonitors`. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:206-214; v0.6.0:packages/caliper-core/lib/manager/report/report.js:218-230)
- At the end the manager prints the all-rounds table, sets it as the summary table, and writes the HTML file. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:228-230; v0.6.0:packages/caliper-core/lib/manager/report/report.js:177-183; v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:343-363)
- Report content comes from `createReport`: metadata `DLT` (the network `caliper.blockchain`), `Name` and `Description` (from `test`), `Benchmark Rounds`, optional SUT info from the network config `info` block, and the `test` block as JSON. (v0.6.0:packages/caliper-core/lib/manager/report/report.js:47-76)
- Rounds that share a label are grouped under one test entry as `round 0`, `round 1`, and so on. (v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:170-214)
- A Prometheus monitor queries Prometheus at the end of each round over the window from monitor start to the statistics call. Caliper "will add time bounding for the query". (S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:76-78; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:117; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:133)

## Lifecycle
- Monitors are constructed once with the round orchestrator. First start calls `start()` on each. Later starts call `restart()`, which clears data. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/round-orchestrator.js:40-43; v0.6.0:packages/caliper-core/lib/manager/orchestrators/monitor-orchestrator.js:104-117; v0.6.0:packages/caliper-core/lib/manager/orchestrators/monitor-orchestrator.js:140-145)
- Process monitor: `start` builds one stats slot per `processes` entry that has a `command`, reads once, then reads every interval. The first memory and CPU sample of each entry is dropped from the statistics. `stop` clears the timer and calls `usage.unmonitor` for each tracked pid. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:184-215; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:226-241; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:313-327)
- Docker monitor: the container list is found once and kept between rounds. Each start reads stats at once, then every interval. Restart clears the sample arrays. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:239-248; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:255-264)
- Prometheus monitor: `start` and `restart` only reset a start timestamp. No polling happens. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:76-78; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:92-95)
- Scrape observer lifecycle: `activate` starts an HTTP server on the scrape port and `deactivate` resets all metrics and closes it. The server lives for one round. (v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:120-146)
- Push observer lifecycle: `activate` starts a push timer. `deactivate` resets metrics, clears the timer, and pushes once more. (v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:124-148)
- Resource monitors share a base class. The `interval` option is read in seconds and multiplied by 1000. Without it the base class uses `caliper-monitor-interval` (default 10000) as given, so that fallback is in milliseconds. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-interface.js:31; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:76-78)

## Best practices
- Build and test Prometheus queries in Grafana first. The docs call this advisable "to ensure correct operation before transferring the query into the monitor". (S060/concepts/caliper-monitors/#prometheus-monitor)
- Queries should return a single value, or a vector that a statistic can reduce to one value. (S060/concepts/caliper-monitors/#prometheus-monitor)
- Use `metrics.include` to limit which returned components reach the report. Items match as JavaScript regular expressions. (S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:191-200)
- Use `multiplier` to convert units, for example bytes to GB. (S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor)
- Set Prometheus basic auth through the runtime keys, not in the config file URL. The keys are applied to the configured URL before connecting. (S060/concepts/caliper-monitors/#basic-auth; v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:600-611)
- Configure the Prometheus server yourself so it scrapes the exposed URLs. "It is the responsibility of the user to configure a Prometheus server that correctly targets the exposed URLS". (S060/concepts/caliper-monitors/#prometheus)
- Use a push gateway only when one is available as a scrape target to Prometheus. (S060/concepts/caliper-monitors/#prometheus-push-gateway)
- Enable remote Docker daemon access deliberately, since the default remote setup is unencrypted and unauthenticated. (S060/getting-started/faq/#q-how-can-i-monitor-remote-docker-containers)
- Use `cpuUsageNormalization: true` for Docker CPU scaled to 100 across the host cores. (S060/concepts/caliper-monitors/#docker-monitor)
- Do not mix `all` with other names in a chart `metrics` list. The chart builder logs an error and draws nothing. (v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:77-81)

## Tutorial
- Process monitor, local `node` processes matching `caliper.js`, 3 second interval, average of matches. (S060/concepts/caliper-monitors/#process-monitor)
  ```yaml
  monitors:
    resource:
    - module: process
      options:
        interval: 3
        processes: [{ command: 'node', arguments: 'caliper.js', multiOutput: 'avg' }]
  ```
- Docker monitor, one local and one remote container, 5 second interval. (S060/concepts/caliper-monitors/#docker-monitor)
  ```yaml
  monitors:
    resource:
    - module: docker
      options:
        interval: 5
        containers:
        - peer0.org1.example.com
        - http://192.168.1.100:2375/orderer.example.com
  ```
- Docker monitor, all local containers, CPU normalised. (S060/concepts/caliper-monitors/#docker-monitor)
  ```yaml
  monitors:
    resource:
    - module: docker
      options:
        interval: 5
        cpuUsageNormalization: true
        containers:
        - all
  ```
- Prometheus monitor with two queries. (S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor)
  ```yaml
  monitors:
    resource:
    - module: prometheus
      options:
        url: "http://localhost:9090"
        metrics:
          include: [dev-.*, couch, peer, orderer]
          queries:
            - name: Endorse Time (s)
              query: rate(endorser_propsal_duration_sum{chaincode="marbles:v0"}[1m])/rate(endorser_propsal_duration_count{chaincode="marbles:v0"}[1m])
              step: 1
              label: instance
              statistic: avg
            - name: Max Memory (MB)
              query: sum(container_memory_rss{name=~".+"}) by (name)
              step: 10
              label: name
              statistic: max
              multiplier: 0.000001
  ```
- Transaction monitors. (S060/concepts/caliper-monitors/#logging; S060/concepts/caliper-monitors/#prometheus; S060/concepts/caliper-monitors/#prometheus-push-gateway)
  ```yaml
  monitors:
    transaction:
    - module: logging
    - module: prometheus
    - module: prometheus-push
      options:
        pushInterval: 5000
        pushUrl: "http://localhost:9091"
  ```
- Charting is a `charting` block inside the monitor `options`. The shape shown here is the object form that the code reads. (S060/concepts/caliper-monitors/#docker-charting; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:41)
  ```yaml
  monitors:
    resource:
    - module: docker
      options:
        interval: 5
        containers:
        - all
        charting:
          bar:
            metrics: [Memory(avg), CPU%(avg)]
          polar:
            metrics: [all]
  ```
- Prometheus charting uses the query `name` as the metric name. The `charting` block sits inside the monitor `options`, next to `url` and `metrics`. (S060/concepts/caliper-monitors/#prometheus-charting)
  ```yaml
      options:
        url: "http://localhost:9090"
        metrics:
          include: [dev.*, couch, peer, orderer]
          queries: []   # the two queries from the example above
        charting:
          polar:
            metrics: [Max Memory (MB)]
          bar:
            metrics: [all]
  ```

## Reference
- The tables below list module options. Defaults are shown only when the code or default file sets them. (v0.6.0:packages/caliper-core/lib/common/config/default.yaml:75-99)

| Resource module | Option | Meaning and default | Cite |
|---|---|---|---|
| process | `interval` | Update interval in seconds. Falls back to `caliper-monitor-interval` (10000, used as ms) | S060/concepts/caliper-monitors/#process-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-interface.js:31 |
| process | `processes[].command` | Name of the parent process to find. An entry without it is ignored | S060/concepts/caliper-monitors/#process-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:200 |
| process | `processes[].arguments` | Filter on the process arguments (passed to the process lookup). Part of the row name | S060/concepts/caliper-monitors/#process-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:57-61 |
| process | `processes[].multiOutput` | `avg` averages the found processes. Any other value, or none, sums them. Row name ends in `(avg)` or `(sum)` | S060/concepts/caliper-monitors/#process-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:63-67; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:135-138 |
| docker | `interval` | Update interval in seconds, same fallback as process | S060/concepts/caliper-monitors/#docker-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-interface.js:31 |
| docker | `cpuUsageNormalization` | Optional. Truthy divides CPU% by the core count of the machine running the manager. Not set means no division. S060: "default is set to false" | S060/concepts/caliper-monitors/#docker-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:326-331 |
| docker | `containers[]` | Container names. `all` selects every container on that host. `http://<host>:<port>/<name>` selects a container on a remote daemon. Remote row names are prefixed with the host | S060/concepts/caliper-monitors/#docker-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:67-88; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:110-125 |
| prometheus | `url` | Prometheus URL for direct queries. Basic auth is added if both auth keys are set | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:42-43 |
| prometheus | `metrics.include` | String array of regular expressions matched against the returned label value | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:47-48; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:191-200 |
| prometheus | `metrics.queries[].name` | Metric name in the report. Used as the chart metric name | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:152; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:163 |
| prometheus | `metrics.queries[].query` | Query sent as a range query. Text inside braces is URI-encoded | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/common/prometheus/prometheus-query-helper.js:32-43 |
| prometheus | `metrics.queries[].step` | Range query step | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/common/prometheus/prometheus-query-helper.js:42 |
| prometheus | `metrics.queries[].label` | Label used to name each returned component | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:144 |
| prometheus | `metrics.queries[].statistic` | `avg`, `max`, `min`, or `sum` over the returned values | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/common/prometheus/prometheus-query-helper.js:153-166 |
| prometheus | `metrics.queries[].multiplier` | Optional. Default 1 | S060/concepts/caliper-monitors/#configuring-the-prometheus-monitor; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:155 |
| any resource module | `charting` | Chart settings, see the charting table | S060/concepts/caliper-monitors/#resource-charting; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:297 |

| Transaction module | Option | Meaning and default | Cite |
|---|---|---|---|
| logging | `loggerModuleName` | Logger module name. Default `txInfo` | v0.6.0:packages/caliper-core/lib/worker/tx-observers/logging-tx-observer.js:34 |
| logging | `messageLevel` | Log level used for each result. Default `info` | v0.6.0:packages/caliper-core/lib/worker/tx-observers/logging-tx-observer.js:35 |
| prometheus | `metricPath` | Scrape path. Default `/metrics` | S060/concepts/caliper-monitors/#prometheus; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:39 |
| prometheus | `scrapePort` | Port. Default from `caliper-observer-prometheus-scrapeport` (3000). In a forked worker the worker index is added | S060/concepts/caliper-monitors/#prometheus; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:40-43 |
| prometheus, prometheus-push | `processMetricCollectInterval` | Enables default process metrics when present | S060/concepts/caliper-monitors/#prometheus; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:44; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:39 |
| prometheus, prometheus-push | `defaultLabels` | Extra default labels (object) | S060/concepts/caliper-monitors/#prometheus; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:45; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:46 |
| prometheus, prometheus-push | `histogramBuckets` | One of `explicit` (array), `linear` (`start`, `width`, `count`), `exponential` (`start`, `factor`, `count`). Default linear 0.1, 0.5, 10 | S060/concepts/caliper-monitors/#prometheus; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:72-84 |
| prometheus-push | `pushInterval` | Push interval in ms. Default `caliper-observer-prometheuspush-interval` (10000) | S060/concepts/caliper-monitors/#prometheus-push-gateway; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:38 |
| prometheus-push | `pushUrl` | Push gateway URL. Required, else the constructor throws | S060/concepts/caliper-monitors/#prometheus-push-gateway; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:95-99 |

- Exposed metrics (both Prometheus modules): `caliper_tx_submitted` (counter), `caliper_tx_finished` (counter, label `final_status`), `caliper_tx_e2e_latency` (histogram in seconds, label `final_status`). (S060/concepts/caliper-monitors/#prometheus; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:59-92)
- Default labels: the scrape module sets `workerIndex`, `roundIndex`, `roundLabel`. The push module sets `roundLabel` as a default label and pushes with job name `caliper-workers` grouped by `workerIndex` and `roundIndex`. (S060/concepts/caliper-monitors/#grafana-visualization; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-tx-observer.js:53-55; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:47; v0.6.0:packages/caliper-core/lib/worker/tx-observers/prometheus-push-tx-observer.js:109-112)

| Runtime key | Default | Used for | Cite |
|---|---|---|---|
| `caliper-monitor-interval` | 10000 | Resource monitor fallback interval | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:76-78 |
| `caliper-progress-reporting-enabled` | true | Manager progress observer on or off | S060/concepts/caliper-monitors/#transaction; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:72 |
| `caliper-progress-reporting-interval` | 5000 (ms) | Progress update frequency | S060/concepts/caliper-monitors/#transaction; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:74 |
| `caliper-observer-internal-interval` | 1000 (ms) | Internal observer update interval | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:82-84 |
| `caliper-observer-prometheus-scrapeport` | 3000 | Default scrape port | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:89-92 |
| `caliper-observer-prometheuspush-interval` | 10000 (ms) | Default push interval | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:85-88 |
| `caliper-observer-prometheusmanager-method`, `-interval`, `-collationcount` | `periodic`, 1000, 10 | Settings of the prometheus-manager observer, which the dispatch does not register | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:93-99; v0.6.0:packages/caliper-core/lib/worker/tx-observers/tx-observer-dispatch.js:21-25 |
| `caliper-auth-prometheus-username`, `-password` | empty | Basic auth for the Prometheus server URL | S060/concepts/caliper-monitors/#basic-auth; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:24-29 |
| `caliper-auth-prometheuspush-username`, `-password` | empty | Basic auth for the push gateway URL | S060/concepts/caliper-monitors/#basic-auth_1; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:18-23 |
| `caliper-report-path` | `report.html` | Report file. Relative paths resolve from the workspace. Missing parent folders are created | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:347-355 |
| `caliper-report-options` | `flag: 'w'`, `mode: 0666` | Options passed to `fs.writeFileSync` | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:44-47; v0.6.0:packages/caliper-core/lib/manager/report/report-builder.js:357 |
| `caliper-report-precision` | 3 | Significant digits in resource and Prometheus values | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-utilities.js:110-116; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:156 |
| `caliper-report-charting-hue`, `-scheme`, `-transparency` | 21, `triade`, 0.6 | Chart colour inputs | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:191-193 |

- The summary and per-round performance table has these columns, in order. (v0.6.0:packages/caliper-core/lib/manager/report/report.js:137)

| Column | Computation | Cite |
|---|---|---|
| Name | Round label, or `unknown` | v0.6.0:packages/caliper-core/lib/manager/report/report.js:156 |
| Succ | Count of committed transactions | v0.6.0:packages/caliper-core/lib/manager/report/report.js:157 |
| Fail | Count of failed transactions | v0.6.0:packages/caliper-core/lib/manager/report/report.js:158 |
| Send Rate (TPS) | (Succ + Fail) / ((last create time - first create time) in seconds), one decimal | v0.6.0:packages/caliper-core/lib/manager/report/report.js:164-165 |
| Max Latency (s) | Largest latency among successful transactions, two decimals, `-` if none succeeded | v0.6.0:packages/caliper-core/lib/manager/report/report.js:159 |
| Min Latency (s) | Smallest latency among successful transactions, same rules | v0.6.0:packages/caliper-core/lib/manager/report/report.js:160 |
| Avg Latency (s) | Total successful latency / Succ, same rules | v0.6.0:packages/caliper-core/lib/manager/report/report.js:161 |
| Throughput (TPS) | (Succ + Fail) / ((last finish time - first create time) in seconds), one decimal | v0.6.0:packages/caliper-core/lib/manager/report/report.js:168-169 |

- Latency of one transaction is finish time minus create time. Successful and failed latencies are kept apart. (v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:85-113)
- Worker collectors are merged for the report: first create time is the minimum, last create time and last finish time are the maximum across workers. (v0.6.0:packages/caliper-core/lib/common/core/transaction-statistics-collector.js:333-336)

| Monitor | Result columns | Cite |
|---|---|---|
| process | Name, Memory(max), Memory(avg), CPU%(max), CPU%(avg) | v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-process.js:248 |
| docker | Name, Memory(max), Memory(avg), CPU%(max), CPU%(avg), Traffic In, Traffic Out, Disc Read, Disc Write | v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:285 |
| prometheus | Metric, Prometheus Query, Name, Value | v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:104-106; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-prometheus.js:156 |

- Docker values: memory is usage minus inactive file cache. Traffic and disc columns are last sample minus first sample. CPU% is the container CPU delta over the system CPU delta, scaled by the core count in use. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:188-202; v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-docker.js:332-335)
- Memory, traffic, and disc columns are rewritten to one unit chosen from the largest value, and renamed with a suffix such as `Memory(max) [MB]`. Values use `caliper-report-precision` significant digits. (v0.6.0:packages/caliper-core/lib/manager/monitors/monitor-utilities.js:74-125)
- Charting rules: chart types are `bar` (drawn as `horizontalBar`, no legend) and `polar` (drawn as `polarArea`, with legend). A metric matches a column if the column name contains the given text. `Name` and `Type` columns are never charted. (S060/concepts/caliper-monitors/#resource-charting; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:43-56; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:86-104; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:234; v0.6.0:packages/caliper-core/lib/manager/charts/chart-builder.js:247)
- The HTML template loads Chart.js 2.5.0 from a CDN script tag. (v0.6.0:packages/caliper-core/lib/manager/report/template/report.html:2)
- Where S060 or deepwiki differ from the code on logging output, process I/O columns, charting shape, push gateway default, the top-level `observer` block, `$interval`, or how chart metric names match, see `_coverage.md` items CC-4, CC-10, CC-11, CC-12, CC-13, CC-14, CC-15. (S060/concepts/caliper-monitors/#overview)

## Others
- Grafana: Caliper clients expose the three metrics above, directly or through a push gateway, each tagged `roundLabel`, `roundIndex`, `workerIndex`. The docs say a Grafana dashboard is still being worked on. (S060/concepts/caliper-monitors/#grafana-visualization)
- The docs say charts are rendered with charting.js and list horizontal bar and polar area. (S060/concepts/caliper-monitors/#resource-charting)
- The docs list Process charting metrics as Memory(max), Memory(avg), CPU%(max), CPU%(avg), and Docker charting metrics as Memory(max), Memory(avg), CPU%(max), CPU%(avg), Traffic In, Traffic Out, Disc Read, Disc Write. (S060/concepts/caliper-monitors/#process-charting; S060/concepts/caliper-monitors/#docker-charting)
- deepwiki lists report parts: per-round summaries (throughput, latency min/max/average, success rate), charts, and resource data. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/3-benchmarking-framework, query-06-monitors-reports.md)
- The FAQ formula for throughput is in overview-and-cli.md, with the conflict CC-1 in `_coverage.md`. (S060/getting-started/faq/#iv-other-questions-related-to-caliper)
- The page ends with the standard License section: Apache 2.0 for the codebase, Creative Commons Attribution 4.0 International for documentation. (S060/concepts/caliper-monitors/#license)
