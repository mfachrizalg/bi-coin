# External builders, launchers, and chaincode as an external service

Derived from Hyperledger Fabric v2.5.16 docs (`docs/source/`). Fabric 2.5 LTS only.

## Definition

- External builders and launchers let operators extend the peer with programs that build, launch, and discover chaincode. They were introduced in Fabric 2.0. (docs/source/cc_launcher.md)
- Before Fabric 2.0 the build and launch process was part of the peer and could not be customized. Chaincode was built with language specific logic hard coded in the peer into a Docker image that launched and connected to the peer as a client. This limited chaincode to a handful of languages, required Docker in the deployment environment, and prevented running chaincode as a long running server process. (docs/source/cc_launcher.md)
- The model is loosely based on Heroku buildpacks. A buildpack is a collection of programs or scripts that turn application artifacts into something that can run, and here it is extended for chaincode execution and discovery. (docs/source/cc_launcher.md)
- An external builder and launcher is four programs or scripts: `bin/detect`, `bin/build`, `bin/release` (optional), and `bin/run` (optional). (docs/source/cc_launcher.md)
- Chaincode as an external service means the chaincode runs outside Fabric, so a user manages its runtime independently of the peer, for example on Kubernetes. The package then holds only the endpoint information of the running chaincode server and TLS artifacts. (docs/source/cc_service.md)
- In the new lifecycle a chaincode package is a gzip compressed POSIX tape archive. It replaced serialized protocol buffer messages. It holds `code.tar.gz` and `metadata.json`. (docs/source/cc_launcher.md)
- This is an advanced feature. The cc_service page opens with "Attention: This page is for advanced users who choose to configure chaincode as a service external to the Fabric peer. Proceed with caution!" (docs/source/cc_service.md)

## Flow

- The peer is told about builders through a new `externalBuilder` element in `core.yaml`. If no configured builder claims a package, the peer processes it as if it were created with the standard Fabric packaging tools such as the peer CLI or Node SDK. (docs/source/cc_launcher.md)
- With builders configured, the peer goes through the list in the order given and calls `bin/detect` until one succeeds. If none does, the peer falls back to the legacy Docker build process built into the peer. External builders are therefore optional. (docs/source/cc_launcher.md)
- `detect` decides whether a buildpack applies. An exit code of `0` means apply, and any other exit code means do not apply. (docs/source/cc_launcher.md)
- `build` transforms the package contents into artifacts for `release` and `run`. On exit code `0` the contents of `BUILD_OUTPUT_DIR` are copied to the peer's persistent storage, and any other exit code is a failure. (docs/source/cc_launcher.md)
- `release` is optional and gives the peer metadata. The peer consumes two kinds from `RELEASE_OUTPUT_DIR`: CouchDB state database index definitions and external chaincode server connection information in `chaincode/server/connection.json`. (docs/source/cc_launcher.md)
- When server connection information is provided, the peer does not call `run`. (docs/source/cc_launcher.md)
- `run` starts the chaincode and receives `chaincode.json` with what the chaincode needs to connect and register with the peer. When `run` ends, the peer treats the chaincode as terminated, and on the next request it calls `run` again. (docs/source/cc_launcher.md)
- When a package is installed, the contents of `code.tar.gz` and `metadata.json` are not processed before the external builders are called, except that the `label` field is used to compute the package ID. (docs/source/cc_launcher.md)
- For chaincode as a service, the sample `detect` checks that `type` in `metadata.json` is `external`, `build` copies `connection.json` from the package to the build output, and `release` copies it to `chaincode/server` in the release directory. (docs/source/cc_service.md)
- After the chaincode server runs and its endpoint is deployed to the peer, you continue with the normal process: commit the chaincode definition to the channel and invoke the chaincode. (docs/source/cc_service.md)

## Lifecycle

- Setup step 1: put the scripts on the peer under a `bin` directory with `build`, `detect`, and `release`. (docs/source/cc_service.md)
- Setup step 2: add an `externalBuilders` element to the `chaincode` stanza of the peer `core.yaml`, with a name and the path to the parent of `bin`. (docs/source/cc_service.md)
- Setup step 3: write the chaincode with `shim.ChaincodeServer` in Go, or `shim.server` or the `fabric-chaincode-node server` command in Node.js, then build it. (docs/source/cc_service.md)
- Setup step 4: package `connection.json` and any metadata as `code.tar.gz`, then wrap it with `metadata.json` in the outer archive. (docs/source/cc_service.md)
- Setup step 5: install, approve, and commit as described for the Fabric chaincode lifecycle. The `CCID` the server uses is the package ID returned at install, or from `peer lifecycle chaincode queryinstalled`. (docs/source/cc_service.md)
- Setup step 6: run the built executable in the environment you chose, such as Kubernetes or directly as a process on the peer machine. (docs/source/cc_service.md)
- Restart: the peer calls `run` again whenever a request arrives after `run` terminated, and the contents of `chaincode.json` must not be cached across invocations. (docs/source/cc_launcher.md)
- Removal: if you do not need the fallback to the legacy Docker build, remove the Docker endpoint from the peer `core.yaml` `vm.endpoint` configuration. This also removes the Docker daemon health check. (docs/source/cc_launcher.md)

## Best practices

- Plan custom packaging of the peer image. The builder samples use `go` and `bash`, and the external service samples use `jq` and `bash`, none of which are in the official `fabric-peer` image. (docs/source/cc_launcher.md)
- Treat `CHAINCODE_SOURCE_DIR`, `CHAINCODE_METADATA_DIR`, and `BUILD_OUTPUT_DIR` (in `release` and `run`) as read only. Only `BUILD_OUTPUT_DIR` is writable inside `build`, and `RELEASE_OUTPUT_DIR` inside `release`. (docs/source/cc_launcher.md)
- Use an external builder when the built in build does not fit: it limits you to a few languages, needs Docker, and cannot run chaincode as a long running server. Use chaincode as a service when you want to manage the chaincode runtime independently of the peer, as on Kubernetes. (docs/source/cc_launcher.md)
- Use TLS for the chaincode server connection. It is optional but highly recommended for all environments except a simple test environment. (docs/source/cc_service.md)
- If CouchDB indexes are needed, have `release` put them in `statedb/couchdb/indexes` under `RELEASE_OUTPUT_DIR`, and give each a `.json` extension. (docs/source/cc_launcher.md)
- Package flexibility is intended. A package can carry a precompiled binary with a `metadata.json` that a binary buildpack detects and validates by hash. A package can also carry only index definitions plus the data an external launcher needs to connect to a running server. (docs/source/cc_launcher.md)
- Keep to the two package rules: `code.tar.gz` may hold only regular file and directory entries, and entries must not resolve to paths outside the logical root of the package. (docs/source/cc_launcher.md)
- Pass the `ccid` and endpoint to a chaincode server in a standard way. The Go sample hard codes them only for illustration. (docs/source/cc_service.md)

## Tutorial

- Package structure, which the doc shows with `tar xvfz`, and the commands that create it. (docs/source/cc_service.md)

```sh
$ tar xvfz myccpackage.tgz
metadata.json
code.tar.gz
```

```
tar cfz code.tar.gz connection.json metadata
tar cfz myccpackage.tgz metadata.json code.tar.gz
```

- Configure the peer `core.yaml` with one external builder for the service scripts. (docs/source/cc_service.md)

```yaml
externalBuilders:
     - name: myexternal
       path: <fully qualified path on the peer's env>   
```

- A fuller `core.yaml` example with two builders, `propagateEnvironment`, and the order of use. The peer tries `my-golang-builder`, then `noop-builder`, then its internal build. (docs/source/cc_launcher.md)

```yaml
chaincode:
  externalBuilders:
  - name: my-golang-builder
    path: /builders/golang
    propagateEnvironment:
    - GOPROXY
    - GONOPROXY
    - GOSUMDB
    - GONOSUMDB
  - name: noop-builder
    path: /builders/binary
```

- `metadata.json` marks the package as an external service, and `bin/detect` tests for it. (docs/source/cc_service.md)

```json
{"path":"","type":"external","label":"mycc"}
```

```sh
#!/bin/bash

set -euo pipefail

METADIR=$2
#check if the "type" field is set to "external"
if [ "$(jq -r .type "$METADIR/metadata.json")" == "external" ]; then
    exit 0
fi

exit 1
```

- `bin/build` copies `connection.json` to the build output. (docs/source/cc_service.md)

```sh
#!/bin/bash

set -euo pipefail

SOURCE=$1
OUTPUT=$3

#external chaincodes expect connection.json file in the chaincode package
if [ ! -f "$SOURCE/connection.json" ]; then
    >&2 echo "$SOURCE/connection.json not found"
    exit 1
fi

#simply copy the endpoint information to specified output location
cp $SOURCE/connection.json $OUTPUT/connection.json

if [ -d "$SOURCE/metadata" ]; then
    cp -a $SOURCE/metadata $OUTPUT/metadata
fi

exit 0
```

- `bin/release` places `connection.json` where the peer expects it. (docs/source/cc_service.md)

```sh
#!/bin/bash

set -euo pipefail

BLD="$1"
RELEASE="$2"

if [ -d "$BLD/metadata" ]; then
   cp -a "$BLD/metadata/"* "$RELEASE/"
fi

#external chaincodes expect artifacts to be placed under "$RELEASE"/chaincode/server
if [ -f $BLD/connection.json ]; then
   mkdir -p "$RELEASE"/chaincode/server
   cp $BLD/connection.json "$RELEASE"/chaincode/server

   #if tls_required is true, copy TLS files (using above example, the fully qualified path for these fils would be "$RELEASE"/chaincode/server/tls)

   exit 0
fi

exit 1
```

- `connection.json` example. (docs/source/cc_service.md)

```json
{
  "address": "your.chaincode.host.com:9999",
  "dial_timeout": "10s",
  "tls_required": "true",
  "client_auth_required": "true",
  "client_key": "-----BEGIN EC PRIVATE KEY----- ... -----END EC PRIVATE KEY-----",
  "client_cert": "-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----",
  "root_cert": "-----BEGIN CERTIFICATE---- ... -----END CERTIFICATE-----"
}
```

- Go chaincode server, copied as the doc prints it. The doc's `Address` line has no trailing comma and the `Init` and `Invoke` bodies are placeholders, so it is an illustration and not compilable as shown. (docs/source/cc_service.md)

```go

package main

import (
        "fmt"

        "github.com/hyperledger/fabric-chaincode-go/shim"
        pb "github.com/hyperledger/fabric-protos-go/peer"
)

// SimpleChaincode example simple Chaincode implementation
type SimpleChaincode struct {
}

func (s *SimpleChaincode) Init(stub shim.ChaincodeStubInterface) pb.Response {
        // init code
}

func (s *SimpleChaincode) Invoke(stub shim.ChaincodeStubInterface) pb.Response {
        // invoke code
}

//NOTE - parameters such as ccid and endpoint information are hard coded here for illustration. This can be passed in in a variety of standard ways
func main() {
       //The ccid is assigned to the chaincode on install (using the “peer lifecycle chaincode install <package>” command) for instance
        ccid := "mycc:fcbf8724572d42e859a7dd9a7cd8e2efb84058292017df6e3d89178b64e6c831"

        server := &shim.ChaincodeServer{
                        CCID: ccid,
                        Address: "myhost:9999"
                        CC: new(SimpleChaincode),
                        TLSProps: shim.TLSProperties{
                                Disabled: true,
                        },
                }
        err := server.Start()
        if err != nil {
                fmt.Printf("Error starting Simple chaincode: %s", err)
        }
}
```

- Node.js chaincode server with `fabric-shim`, and the `package.json` script for contract API chaincode. (docs/source/cc_service.md)

```javascript
const shim = require('fabric-shim');

class SimpleChaincode extends shim.ChaincodeInterface {
        async Init(stub) {
                // ... Init code
        }
        async Invoke(stub) {
                // ... Invoke code
        }
}

const server = shim.server(new SimpleChaincode(), {
        ccid: "mycc:fcbf8724572d42e859a7dd9a7cd8e2efb84058292017df6e3d89178b64e6c831",
        address: "0.0.0.0:9999"
});

server.start();
```

```javascript
{
        "scripts": {
                "start": "fabric-chaincode-node server"
        },
        ...
}
```

- A `bin/run` sample for a Go chaincode that connects to the peer. The peer does not call `run` when connection information for a chaincode server is provided. The sample's last line reads `$ARTIFACTS/chaincode.json`, while the other lines use `$RUN_METADATA_DIR`. (docs/source/cc_launcher.md)

```sh
#!/bin/bash

BUILD_OUTPUT_DIR="$1"
RUN_METADATA_DIR="$2"

# setup the environment expected by the go chaincode shim
export CORE_CHAINCODE_ID_NAME="$(jq -r .chaincode_id "$RUN_METADATA_DIR/chaincode.json")"
export CORE_PEER_TLS_ENABLED="true"
export CORE_TLS_CLIENT_CERT_FILE="$RUN_METADATA_DIR/client.crt"
export CORE_TLS_CLIENT_KEY_FILE="$RUN_METADATA_DIR/client.key"
export CORE_PEER_TLS_ROOTCERT_FILE="$RUN_METADATA_DIR/root.crt"
export CORE_PEER_LOCALMSPID="$(jq -r .mspid "$RUN_METADATA_DIR/chaincode.json")"

# populate the key and certificate material used by the go chaincode shim
jq -r .client_cert "$RUN_METADATA_DIR/chaincode.json" > "$CORE_TLS_CLIENT_CERT_FILE"
jq -r .client_key  "$RUN_METADATA_DIR/chaincode.json" > "$CORE_TLS_CLIENT_KEY_FILE"
jq -r .root_cert   "$RUN_METADATA_DIR/chaincode.json" > "$CORE_PEER_TLS_ROOTCERT_FILE"
if [ -z "$(jq -r .client_cert "$RUN_METADATA_DIR/chaincode.json")" ]; then
    export CORE_PEER_TLS_ENABLED="false"
fi

# exec the chaincode to replace the script with the chaincode process
exec "$BUILD_OUTPUT_DIR/chaincode" -peer.address="$(jq -r .peer_address "$ARTIFACTS/chaincode.json")"
```

## Reference

- Script calls the peer makes. (docs/source/cc_launcher.md)

Script contract (docs/source/cc_launcher.md):

| Script | Invocation | Notes |
|---|---|---|
| `bin/detect` | `bin/detect CHAINCODE_SOURCE_DIR CHAINCODE_METADATA_DIR` | Both inputs read only. Metadata dir holds `metadata.json`. Exit `0` to apply. |
| `bin/build` | `bin/build CHAINCODE_SOURCE_DIR CHAINCODE_METADATA_DIR BUILD_OUTPUT_DIR` | Writes artifacts for release and run into `BUILD_OUTPUT_DIR`. Exit `0` copies them to peer storage. |
| `bin/release` | `bin/release BUILD_OUTPUT_DIR RELEASE_OUTPUT_DIR` | Optional. Skipped if absent. |
| `bin/run` | `bin/run BUILD_OUTPUT_DIR RUN_METADATA_DIR` | Optional. `RUN_METADATA_DIR` holds `chaincode.json`. |

- Keys in `chaincode.json` given to `run`: `chaincode_id` (unique ID of the package), `peer_address` (`host:port` of the peer's `ChaincodeSupport` gRPC endpoint), `client_cert` and `client_key` (PEM, generated by the peer, used when connecting), `root_cert` (PEM root for the `ChaincodeSupport` endpoint), and `mspid` (local MSP ID of the peer). (docs/source/cc_launcher.md)
- `release` outputs: CouchDB indexes under `statedb/couchdb/indexes` (each a `.json` file) and server connection data in `chaincode/server/connection.json`. (docs/source/cc_launcher.md)
- `core.yaml` keys: `chaincode.externalBuilders` is a list. Each entry has `name` (used for logging), `path` (parent of the `bin` directory), and optional `propagateEnvironment` (a list of environment variable names to pass from the peer). (docs/source/cc_launcher.md)
- Environment variables always passed to external builders: `LD_LIBRARY_PATH`, `LIBPATH`, `PATH`, and `TMPDIR`. Others are passed only if listed in `propagateEnvironment`. (docs/source/cc_launcher.md)
- Lifecycle package files: `code.tar.gz` holds source artifacts, with chaincode source under `src` and metadata such as CouchDB indexes under `META-INF` for packages created by the peer CLI. `metadata.json` has three keys: `type` (for example GOLANG, JAVA, NODE), `path` (for Go, the GOPATH or GOMOD relative path to the main package, undefined otherwise), and `label`. `type` and `path` are used only by Docker platform builds. (docs/source/cc_launcher.md)
- `connection.json` keys. `address`: server endpoint reachable from the peer, in `<host>:<port>` form. `dial_timeout`: wait for connection, a string with time units such as "10s", "500ms", or "1m", default "3s". `tls_required`: true or false, default "true", and if false the client and root keys are not required. `client_auth_required`: default false, ignored if `tls_required` is false, and if true `client_key` and `client_cert` are required. `client_key`, `client_cert`, `root_cert`: PEM encoded strings of the client private key, client certificate, and the server (peer) root certificate. (docs/source/cc_service.md)
- Go `shim.ChaincodeServer` properties: `CCID` (string, must match the package ID returned by install or `queryinstalled`), `Address` (string, listen address), `CC` (Chaincode handling Init and Invoke), `TLSProps` (`TLSProperties`), and `KaOpts` (`keepalive.ServerParameters`, sensible defaults if nil). (docs/source/cc_service.md)
- Node.js `fabric-chaincode-node server` options as arguments or environment variables: `CORE_CHAINCODE_ID` (`--chaincode-id`), `CORE_CHAINCODE_ADDRESS` (`--chaincode-address`). With TLS add `CORE_CHAINCODE_TLS_CERT_FILE` (`--chaincode-tls-cert-file`) and `CORE_CHAINCODE_TLS_KEY_FILE` (`--chaincode-tls-key-file`). With mutual TLS add `CORE_CHAINCODE_TLS_CLIENT_CACERT_FILE` (`--chaincode-tls-client-cacert-file`) for the CA of acceptable client certificates. (docs/source/cc_service.md)
- `shim.server` options in the Node.js sample: `ccid` and `address`. (docs/source/cc_service.md)
- Shim environment for a Go chaincode started by `run`: `CORE_CHAINCODE_ID_NAME`, `CORE_PEER_TLS_ENABLED`, `CORE_TLS_CLIENT_CERT_FILE`, `CORE_TLS_CLIENT_KEY_FILE`, `CORE_PEER_TLS_ROOTCERT_FILE`, and `CORE_PEER_LOCALMSPID`. (docs/source/cc_launcher.md)

## Others

- Version note: the doc says Fabric v2.0 supports chaincode deployment and execution outside of Fabric and added the Go `ChaincodeServer` type. The `Invoke` and `Query` APIs are unaffected. (docs/source/cc_service.md)
- The doc says the chaincode as an external service model is currently supported by the Go chaincode shim and the Node.js chaincode shim. (docs/source/cc_service.md)
- Using this model, installing the chaincode on each peer is "no longer required" according to the closing section, yet the same page tells you to package and deploy as in the Fabric chaincode lifecycle, and the package ID comes from install. See uncertain-chaincode.md. (docs/source/cc_service.md)
- Sample script caveats: the `bin/run` sample refers to `$ARTIFACTS`, a variable it never defines. The `release` sample for services leaves TLS file copying as a comment. The package example creates `myccpackage.tgz` while another line mentions `myccpackage.tar.gz`. (docs/source/cc_service.md)
- In the `connection.json` example `tls_required` and `client_auth_required` are strings, while the field description says true or false. (docs/source/cc_service.md)
- If no configured external builder claims a package, the peer attempts to process it as a package created with the standard Fabric packaging tools. (docs/source/cc_launcher.md)
- The sample `build` script for Go copies `META-INF` into the build output so that `release` can pass CouchDB index metadata to the peer. (docs/source/cc_launcher.md)
