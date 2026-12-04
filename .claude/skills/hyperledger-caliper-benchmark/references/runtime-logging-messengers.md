# Caliper 0.6.0 runtime configuration, logging control, and messengers
> Sources: S060 (Caliper 0.6.0 docs), v0.6.0 source (tag v0.6.0, 36014fc1), deepwiki snapshots 2026-12-04. Caliper 0.6.0 only.

## Definition
- Caliper "relies on the nconf package to provide a flexible and hierarchical configuration mechanism for runtime-related settings". A setting can come from several sources, and the sources have a priority order. (S060/concepts/runtime-config/#overview)
- A setting is a string key with a value. Keys follow the module hierarchy: lowercase letters, maybe digits, dashes between levels. Every Caliper setting starts with `caliper-`, which separates Caliper settings from SDK and workload settings. (S060/concepts/runtime-config/#overview)
- In code the settings live in one lazily created singleton, `global.caliper.config`. The public API is `ConfigUtil.get(name, defaultValue)` and `ConfigUtil.set(name, value)`, plus the key table `ConfigUtil.keys`. (v0.6.0:packages/caliper-core/lib/common/config/config-util.js:24-57; v0.6.0:packages/caliper-core/index.js:24)
- Logging: Caliper "builds on the winston logger module to provide a flexible, multi-target logging mechanism". The three aspects are the logging style, the logging targets, and your own loggers. (S060/concepts/logging-control/#overview)
- All logging settings live under the `caliper-logging` key hierarchy (`caliper.logging` in YAML). (S060/concepts/logging-control/#overview; v0.6.0:packages/caliper-core/lib/common/config/Config.js:82)
- Messengers: Caliper "uses an orchestrator to control workers". Messages keep the workers synchronized and move the benchmark forward. The protocol is selectable. (S060/concepts/caliper-messengers/#overview)
- Two messengers are permitted: `process` (the default, native Node.js process communication, local workers only) and `mqtt` (needs an MQTT broker such as mosquitto, local or distributed workers). (S060/concepts/caliper-messengers/#messengers)
- In code the built-in messengers are a map from `process` and `mqtt` to factory files. A factory exports `createManagerMessenger` and `createWorkerMessenger`. (v0.6.0:packages/caliper-core/lib/common/utils/caliper-utils.js:32-35; v0.6.0:packages/caliper-core/lib/common/utils/constants.js:39-43; v0.6.0:packages/caliper-core/lib/common/messengers/process/factory.js:28-29; v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/factory.js:40-41)
- deepwiki lists the worker keys `caliper-worker-remote` (default false), `caliper-worker-communication-method` (`process` or `mqtt`), and `caliper-worker-communication-address`. It cites `default.yaml:158-167`. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-03-runtime-logging-messengers.md)

## Flow
- Source priority, highest first: memory, command line arguments, environment variables, project-level file, user-level file, machine-level file, default file. (S060/concepts/runtime-config/#setting-sources; v0.6.0:packages/caliper-core/lib/common/config/Config.js:231-234)
- The code builds the stores in that order: `memory`, then `argv`, then `env`, then the optional files, and last the packaged `default.yaml`. (v0.6.0:packages/caliper-core/lib/common/config/Config.js:236-273)
- The default file ships with the Caliper packages. It holds fallback values and documents each setting, and it has the lowest priority. (S060/concepts/runtime-config/#default-configuration; v0.6.0:packages/caliper-core/lib/common/config/Config.js:271-273)
- Project-level file: set `caliper-projectconfig` from memory, argument, or environment. Without it, Caliper looks for `caliper.yaml` in the workspace and uses it if present. The path is resolved against `caliper-workspace`, read from the earlier stores only (default `.`). (S060/concepts/runtime-config/#project-level; v0.6.0:packages/caliper-core/lib/common/config/Config.js:244-255)
- User-level file: set `caliper-userconfig` from a higher source, including the project file. Machine-level file: set `caliper-machineconfig` from a higher source, including the project and user files. Paths are workspace-relative. (S060/concepts/runtime-config/#user-level; S060/concepts/runtime-config/#machine-level; v0.6.0:packages/caliper-core/lib/common/config/Config.js:257-269)
- YAML files get no key rewriting. The hierarchy is joined with `-` to make flat keys, so `mymodule: performance: shouldbefast: true` is the key `mymodule-performance-shouldbefast`. The file parser uses `-` as its logical separator. (S060/concepts/runtime-config/#configuration-files; v0.6.0:packages/caliper-core/lib/common/config/Config.js:195-197)
- Arguments and environment variables go through a key transform. The code lower-cases and swaps `_` for `-`, and keeps the result only for keys that start with `caliper-`. (v0.6.0:packages/caliper-core/lib/common/config/Config.js:180-188; v0.6.0:packages/caliper-core/lib/common/config/Config.js:239; v0.6.0:packages/caliper-core/lib/common/config/Config.js:242)
- `get` returns the default value when the key is missing or null. `set` writes to the memory store, which beats every other source. (S060/concepts/runtime-config/#in-memory-settings; v0.6.0:packages/caliper-core/lib/common/config/Config.js:283-309)
- Message flow, manager side: the worker orchestrator picks the manager messenger from `caliper-worker-communication-method`, initializes it, and registers handlers for connected, assigned, ready, prepared, txUpdate, testResult, and txReset messages. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:54-62; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:88-130)
- Message flow, worker side: `launch worker` picks the worker messenger from the same key, wraps it in a worker message handler, initializes it, and waits for exit. (v0.6.0:packages/caliper-cli/lib/launch/lib/launchWorker.js:56-87)
- Process messenger: send writes the stringified message to each configured process. Receive listens to each process `message` event and keeps messages addressed to this process id. The uuid is the process id. (v0.6.0:packages/caliper-core/lib/common/messengers/process/process-messenger.js:48-93)
- MQTT messenger: it connects with `mqtt.connect(address)` and subscribes to its source topic. The manager publishes on `manager/update` and listens on `worker/update`. A worker does the opposite. A message is passed on only if it is meant for this messenger (`forRecipient`). Others are ignored with a debug log. (v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/mqtt-messenger.js:43; v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/mqtt-messenger.js:64-105; v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/factory.js:19-20)
- Logging style has two parts, the message structure (`caliper.logging.template`) and the formats (`caliper.logging.formats`). Every leaf under formats can be overridden one by one, even from the command line or environment. Target settings cannot. The style applies to every target. (S060/concepts/logging-control/#customizing-the-logging-style)
- Logging flow: `getLogger(name)` returns a wrapper around one shared winston logger. The shared logger is built on the first call and stored in `global.caliper.logger`. (v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:364-367)
- If no `caliper-logging` config exists, a default logger with one info-level console target is created. If building the configured logger throws, the code falls back to the default logger and logs the warning "Failed to parse logging settings, using a default logger. Error:". (v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:372-398; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:259-267)
- If `caliper-logging-formats` is an object the format pipeline comes from the settings. Otherwise a built-in default pipeline is used. (v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:276-281)
- Format order in code: timestamp, label, JSON (which ends the list), padding, align, attribute formats, colorize, then template substitution. (S060/concepts/logging-control/#applying-formats; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:110-111; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:116-197)
- The wrapper adds the module name, and gathers extra arguments as `metadata`: one argument stays as is, several become an array. (S060/concepts/logging-control/#the-life-of-a-log; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:234-246)
- Target flow: each entry under `caliper.logging.targets` needs a `target` of `console`, `file`, or `daily-rotate-file`. Entries are skipped only when `caliper-logging-targets-<name>-enabled` is exactly false. Relative file names are joined to the workspace. (S060/concepts/logging-control/#configuring-logging-targets; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:291-348)
- The pipeline stages from the S060 walk-through: module added by Caliper, timestamp, label, padding, attribute formats, colorizing, template substitution. (S060/concepts/logging-control/#the-life-of-a-log)

## Lifecycle
- Settings are read on use, not once at start. `ConfigUtil.get` is called by each module when it needs the value. A module can set a value at run time with `ConfigUtil.set`. (S060/concepts/runtime-config/#in-memory-settings; v0.6.0:packages/caliper-core/lib/common/config/config-util.js:51-53)
- The config singleton is built the first time any code calls `get` or `set`. (v0.6.0:packages/caliper-core/lib/common/config/config-util.js:24-34)
- The manager creates its messenger when the worker orchestrator is built. It forks local workers, then configures the messenger with the forked process list. (v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:45-62; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:135-148)
- The MQTT messenger initializes by connecting to the broker and resolving on `connect`. A connection error before connect rejects initialization. After connect, errors only log a warning. `dispose` ends the client. (v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/mqtt-messenger.js:53-87; v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/mqtt-messenger.js:142-158)
- The process messenger has no initialize or dispose work. (v0.6.0:packages/caliper-core/lib/common/messengers/process/process-messenger.js:40-42; v0.6.0:packages/caliper-core/lib/common/messengers/process/process-messenger.js:78-80)
- The logger is created once per process. Changes to logging settings after the first `getLogger` call do not rebuild it. (v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:364-367)

## Best practices
- Follow the key convention: lowercase, dash-separated, prefixed with your module path. Read your own settings through `ConfigUtil.get` with a default, so every source works for them. (S060/concepts/runtime-config/#in-memory-settings)
- Put the settings you always override in a project-level `caliper.yaml` in the workspace. Use user-level and machine-level files to share settings across projects or users. (S060/concepts/runtime-config/#project-level; S060/concepts/runtime-config/#user-level; S060/concepts/runtime-config/#machine-level)
- Treat the default configuration file as the self-documenting list of supported settings. (S060/concepts/runtime-config/#available-settings)
- For logging, command line and environment overrides are "really just a convenience feature". Record your final settings in a project-level `caliper.yaml`. (S060/concepts/logging-control/#use-a-configuration-file)
- Quote a template that contains spaces when you pass it on the command line. (S060/concepts/logging-control/#setting-the-message-structure)
- To change a target option such as a level, use a configuration file. Only the `enabled` flag of a target can be overridden one by one. Use lower-case letters and digits in target names for that to work. (S060/concepts/logging-control/#disabling-loggers; S060/concepts/logging-control/#overriding-logger-target-settings)
- Caliper does not check transport options. Passing correct options to winston is your job. (S060/concepts/logging-control/#overriding-logger-target-settings)
- Keep metadata arguments for debug messages and out of hot loops. (S060/concepts/logging-control/#creating-your-own-loggers)
- Template characters outside the six placeholders are not colorized, because the template is applied after the colorize step. (S060/concepts/logging-control/#the-format-pipeline)
- Choose `mqtt` for distributed workers, and set `caliper-worker-remote` to true for workers started by hand. (S060/getting-started/architecture/#modular-message-transport)

## Tutorial
- Override a setting on the command line. Keys are not case sensitive for `caliper-` settings. (S060/concepts/runtime-config/#command-line-arguments; v0.6.0:packages/caliper-core/lib/common/config/Config.js:180-188)
  ```
  caliper launch manager \
      --caliper-workspace yourworkspace/ \
      --caliper-benchconfig yourconfig.yaml \
      --caliper-networkconfig yournetwork.yaml \
      --caliper-fabric-timeout-invokeorquery 90
  ```
- Set it from the environment instead. (S060/concepts/runtime-config/#environment-variables)
  ```
  export CALIPER_PROJECTCONFIG=mypath/project1-config.yaml
  caliper launch manager \
      --caliper-workspace yourworkspace/ \
      --caliper-benchconfig yourconfig.yaml \
      --caliper-networkconfig yournetwork.yaml
  ```
- Chain user-level and machine-level files from the project file. (S060/concepts/runtime-config/#user-level; S060/concepts/runtime-config/#machine-level)
  ```yaml
  caliper:
    userconfig: ~/.config/my-caliper-config.yaml
    machineconfig: /etc/config/caliper.yaml
  ```
- Local workers over MQTT. Put this in `caliper.yaml`, or pass the two flags. (S060/concepts/caliper-messengers/#messengers)
  ```yaml
  caliper:
    worker:
      communication:
        method: mqtt
        address: mqtt://localhost:1883
  ```
  ```
  --caliper-worker-communication-method mqtt --caliper-worker-communication-address mqtt://localhost:1883
  ```
- Distributed workers need `remote: true` as well. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-03-runtime-logging-messengers.md)
  ```yaml
  caliper:
    worker:
      remote: true
      communication:
        method: mqtt
        address: mqtt://localhost:1883
  ```
- Change one format or one target from the command line. (S060/concepts/logging-control/#applying-formats; S060/concepts/logging-control/#disabling-loggers)
  ```
  --caliper-logging-formats-colorize=false
  --caliper-logging-formats-colorize-colors-info=blue
  --caliper-logging-formats-attributeformat-level="LEVEL[%attribute%]"
  --caliper-logging-targets-mylogger1-enabled=false
  ```
- Disable the default file target, quiet the console, and add an hourly rotating file. (S060/concepts/logging-control/#overriding-logger-target-settings)
  ```yaml
  caliper:
    logging:
      targets:
        console:
          options:
            level: warn
        file:
          enabled: false
        rotatingfile:
          target: daily-rotate-file
          options:
            level: debug
            datePattern: 'YYYY-MM-DD-HH'
            zippedArchive: true
            filename: 'caliper-%DATE%.log'
            options:
              flags: a
              mode: 0666
  ```
- Create a logger in your own module. (S060/concepts/logging-control/#creating-your-own-loggers)
  ```js
  const logger = require('@hyperledger/caliper-core').CaliperUtils.getLogger('my-module');
  logger.debug('My custom debug message', metadataObject1, metadataObject2);
  ```

## Reference
- Runtime keys and defaults follow. The Default column comes from `default.yaml` unless another file is cited. (S060/concepts/runtime-config/#available-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:17-193)

| Key | Default | Meaning | Cite |
|---|---|---|---|
| `caliper-workspace` | `./` | Root for relative paths | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:56 |
| `caliper-benchconfig` | none | Benchmark config path | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:64 |
| `caliper-networkconfig` | none | Network config path | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:66 |
| `caliper-projectconfig` | none | Project-level file (else `caliper.yaml` in the workspace) | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:58 |
| `caliper-userconfig` | none | User-level file | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:60 |
| `caliper-machineconfig` | none | Machine-level file | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:62 |
| `caliper-progress-reporting-enabled` | true | Manager progress display | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:72 |
| `caliper-progress-reporting-interval` | 5000 | Progress update frequency in ms | S060/concepts/runtime-config/#basic-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:74 |
| `caliper-bind-sut`, `-cwd`, `-args`, `-file` | none | Binding settings | S060/concepts/runtime-config/#binding-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:31-39 |
| `caliper-report-path` | `report.html` | Report file | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:43 |
| `caliper-report-options` | `flag: 'w'`, `mode: 0666` | Options for `fs.writeFile` | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:44-47 |
| `caliper-report-precision` | 3 | Significant digits | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:49 |
| `caliper-report-charting-hue`, `-scheme`, `-transparency` | 21, `triade`, 0.6 | Chart colours | S060/concepts/runtime-config/#reporting-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:51-54 |
| `caliper-worker-remote` | false | Workers run in distributed mode | S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:161 |
| `caliper-worker-communication-method` | `process` | `process` or `mqtt` | S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:165 |
| `caliper-worker-communication-address` | `mqtt://localhost:1883` | MQTT broker address | S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:167 |
| `caliper-worker-pollinterval` | none in the default file | Interval for polling for new workers, in ms | S060/concepts/runtime-config/#worker-management-settings; v0.6.0:packages/caliper-core/lib/common/config/Config.js:125; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:64; v0.6.0:packages/caliper-core/lib/manager/orchestrators/worker-orchestrator.js:164 |
| `caliper-flow-skip-<phase>`, `caliper-flow-only-<phase>` | false | Phases `start`, `init`, `install`, `test`, `end` | S060/concepts/runtime-config/#benchmark-phase-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:169-193 |
| `caliper-auth-prometheus-username`, `-password`, `caliper-auth-prometheuspush-username`, `-password` | none | Basic auth for Prometheus server and push gateway | S060/concepts/runtime-config/#authentication-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:17-29 |

- Keys defined in `Config.js` but not in the S060 settings tables: `caliper-monitor-interval`, the `caliper-observer-*` keys, and `caliper-monitorconfig`. The monitor and observer keys are described in monitors-and-reports.md. (v0.6.0:packages/caliper-core/lib/common/config/Config.js:56-74; v0.6.0:packages/caliper-core/lib/common/config/Config.js:81)
- Fabric connector keys on the S060 runtime page (all SUT versions share `caliper-fabric-timeout-invokeorquery`, default 60). The full Fabric key set and the 1.4 versus 2.2 differences are in fabric-connector.md. (S060/concepts/runtime-config/#fabric-connector-settings; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:206-208)

| Fabric key listed on the S060 runtime page | Cite |
|---|---|
| `caliper-fabric-timeout-invokeorquery` | S060/concepts/runtime-config/#fabric-connector-settings; v0.6.0:packages/caliper-core/lib/common/config/Config.js:160 |
| `caliper-fabric-gateway-enabled`, `-localhost`, `-querystrategy`, `-eventstrategy` | S060/concepts/runtime-config/#fabric-connector-settings; v0.6.0:packages/caliper-core/lib/common/config/Config.js:166-171 |
| `caliper-fabric-latencythreshold`, `-loadbalancing`, `-verify-proposalresponse`, `-verify-readwritesets` | S060/concepts/runtime-config/#fabric-connector-settings; v0.6.0:packages/caliper-core/lib/common/config/Config.js:153-156; v0.6.0:packages/caliper-core/lib/common/config/Config.js:162; v0.6.0:packages/caliper-core/lib/common/config/Config.js:164 |

- The S060 runtime page lists eleven logging keys: `caliper-logging-template`, `-formats-align`, `-formats-attributeformat-<attribute>`, `-formats-json`, `-formats-label`, `-formats-pad`, `-formats-timestamp`, `-formats-colorize-all`, `-formats-colorize-<attribute>`, `-formats-colorize-colors-<level>`, and `-targets-<target>-enabled`. It has no row for `caliper-logging-formats-json-space`, which the code reads. (S060/concepts/runtime-config/#logging-settings; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:139)

- Logging keys and defaults follow. (S060/concepts/logging-control/#customizing-the-logging-style; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:100-157)

| Key | Default | Meaning | Cite |
|---|---|---|---|
| `caliper-logging-template` | `'%timestamp%%level%%label%%module%%message%%metadata%'` | Message structure through placeholders | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:103 |
| `caliper-logging-formats-timestamp` | `'YYYY.MM.DD-HH:mm:ss.SSS'` | Timestamp format string, per the fecha package | S060/concepts/logging-control/#timestamp; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:108 |
| `caliper-logging-formats-label` | `caliper` | Label added to every message | S060/concepts/logging-control/#label; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:110 |
| `caliper-logging-formats-json` | `false` | JSON output. Enabled only when the value is an object. `-space` is the `JSON.stringify` space argument, default 0 | S060/concepts/logging-control/#json; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:112; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:136-141 |
| `caliper-logging-formats-pad` | `true` | Pads level strings to 5 characters | S060/concepts/logging-control/#padding; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:114; v0.6.0:packages/caliper-core/lib/common/utils/log-formats.js:45-48 |
| `caliper-logging-formats-align` | `true` | Tab before the message part | S060/concepts/logging-control/#align; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:116 |
| `caliper-logging-formats-attributeformat-<attribute>` | level `' %attribute%'`, label `' [%attribute%]'`, module `' [%attribute%] '`, metadata `' (%attribute%)'`; timestamp and message unset | Format string per attribute. Attributes are timestamp, level, label, module, message, metadata | S060/concepts/logging-control/#attribute-format; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:118-126; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:160-171 |
| `caliper-logging-formats-colorize-level` | `true` | Colorize that attribute | S060/concepts/logging-control/#colorize; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:130 |
| `caliper-logging-formats-colorize-message` | `false` | Colorize that attribute | S060/concepts/logging-control/#colorize; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:132 |
| `caliper-logging-formats-colorize-all` | none | `true` colors every attribute | S060/concepts/logging-control/#colorize; v0.6.0:packages/caliper-core/lib/common/utils/log-formats.js:30 |
| `caliper-logging-formats-colorize-colors-<level>` | info `green`, error `red`, warn `yellow`, debug `grey` | Style names from the colors package, space separated | S060/concepts/logging-control/#colorize; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:134-138; v0.6.0:packages/caliper-core/lib/common/utils/log-formats.js:27 |
| `caliper-logging-targets-<name>-enabled` | console true, file false | Turn a target on or off | S060/concepts/logging-control/#disabling-loggers; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:140-149; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:300-303 |

| Target (default name) | Settings in the default file | Cite |
|---|---|---|
| `console` | `target: console`, `enabled: true`, `options.level: info` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:141-145 |
| `file` | `target: file`, `enabled: false`, `options`: `level: debug`, `filename: caliper.log`, `maxSize: 5m`, `zippedArchive: false`, `options.flags: a`, `options.mode: 0666` | v0.6.0:packages/caliper-core/lib/common/config/default.yaml:147-157 |

| Target type value | Transport | Cite |
|---|---|---|
| `console` | winston Console transport. Entry name is set as the transport `name` | S060/concepts/logging-control/#configuring-logging-targets; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:306-311 |
| `file` | winston File transport. Relative `filename` joins the workspace | S060/concepts/logging-control/#configuring-logging-targets; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:312-328 |
| `daily-rotate-file` | winston daily rotate file transport. Relative `filename` joins the workspace | S060/concepts/logging-control/#configuring-logging-targets; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:329-345 |

| Template placeholder | Needs format | Replaced with | Cite |
|---|---|---|---|
| `%timestamp%` | timestamp | Timestamp of the message | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:46 |
| `%level%` | none | Severity such as info, warn, error | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:47 |
| `%label%` | label | Configured process label | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:48 |
| `%module%` | none | Module name that logged | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:49 |
| `%message%` | none | The message | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:50 |
| `%metadata%` | none | String form of extra arguments | S060/concepts/logging-control/#setting-the-message-structure; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:51 |

| Messenger | Valid for | Settings | Cite |
|---|---|---|---|
| `process` | Local workers only | None. Uses the process id as uuid | S060/concepts/caliper-messengers/#messengers; v0.6.0:packages/caliper-core/lib/common/messengers/process/process-messenger.js:71-73 |
| `mqtt` | Local and distributed workers | `caliper-worker-communication-address`, topics `manager/update` and `worker/update` | S060/concepts/caliper-messengers/#messengers; v0.6.0:packages/caliper-core/lib/common/messengers/mqtt/factory.js:19-20 |

- Logger methods are `debug`, `info`, `warn`, `error`. Each takes a message plus optional metadata objects. (S060/concepts/logging-control/#creating-your-own-loggers; v0.6.0:packages/caliper-core/lib/common/utils/logging-util.js:226)
- Messenger interface methods: `onMessage`, `initialize`, `configureProcessInstances`, `send`, `getUUID`, `dispose`. (v0.6.0:packages/caliper-core/lib/common/messengers/messenger-interface.js:39-79)
- Conflicts for this file are in `_coverage.md`: CC-2 (default template), CC-3 (`%meta%`, `%time%`), CC-5 (key normalisation). Open points remain on nconf flags, JSON from the command line, the Mosquitto note, and the poll interval default. (S060/concepts/runtime-config/#command-line-arguments; S060/concepts/logging-control/#setting-the-message-structure)

## Others
- The S060 runtime page lists the supported event strategies for `caliper-fabric-gateway-eventstrategy` and the query strategies for `caliper-fabric-gateway-querystrategy`. Their values and defaults are covered in fabric-connector.md. (S060/concepts/runtime-config/#supported-event-strategies; S060/concepts/runtime-config/#supported-query-strategies)
- S060 note on brokers: "Mosquitto v2 requires explicit authorization and authentication configurations, which is a breaking change compared to v1." It points to the Mosquitto migration guide. (S060/concepts/caliper-messengers/#messengers)
- The S060 tips section assumes a configuration with `align: false`, `colorize.all: true`, and the default template and attribute formats, then follows one `logger.info('Doing operation X with:', 'someSetting', 'anotherSetting')` call through the pipeline. (S060/concepts/logging-control/#tips-tricks; S060/concepts/logging-control/#assumptions; S060/concepts/logging-control/#the-format-pipeline)
- The S060 logging pipeline example runs one message through module, timestamp, label, padding, attribute format, colorize, and template steps. It ends with `2019.10.07-12:45:47.962 info [caliper] [my-module] Doing operation X with: (["someSetting", "anotherSetting"])`. (S060/concepts/logging-control/#the-life-of-a-log)
- deepwiki gives a short logging key list and a sample config that enables the file target. In code the file target is off by default. (deepwiki https://deepwiki.com/hyperledger-caliper/caliper/2.2-configuration-options, query-03-runtime-logging-messengers.md; v0.6.0:packages/caliper-core/lib/common/config/default.yaml:149)
- Each of the runtime configuration, logging control, and messengers pages ends with the same License section as the other S060 pages. (S060/concepts/runtime-config/#license; S060/concepts/logging-control/#license; S060/concepts/caliper-messengers/#license)
