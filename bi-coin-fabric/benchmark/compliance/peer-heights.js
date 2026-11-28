'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const grpc = require('@grpc/grpc-js');
const { common } = require('@hyperledger/fabric-protos');
const { connect, hash, signers } = require('@hyperledger/fabric-gateway');

// Both orgs that endorse every payment (AND(Distributor, CentralBank)). A backend write returns once the gateway peer
// has committed, so the other endorser can still lag; the next setup step would then fail closed on a stale record.
const BARRIER_MSPS = ['CentralBankMSP', 'DistributorMSP'];

function openHeightSource(identity, channel) {
    const client = new grpc.Client(identity.peer_endpoint, grpc.credentials.createSsl(fs.readFileSync(identity.tls_cert_path)), {
        'grpc.ssl_target_name_override': identity.gateway_peer.replace(/:\d+$/, ''),
    });
    const gateway = connect({
        client,
        identity: { mspId: identity.msp_id, credentials: fs.readFileSync(identity.cert_path) },
        signer: signers.newPrivateKeySigner(crypto.createPrivateKey(fs.readFileSync(identity.key_path))),
        hash: hash.sha256,
    });
    const qscc = gateway.getNetwork(channel).getContract('qscc');
    return {
        msp_id: identity.msp_id,
        async height() {
            const info = common.BlockchainInfo.deserializeBinary(await qscc.evaluateTransaction('GetChainInfo', channel));
            return Number(info.getHeight());
        },
        close() {
            gateway.close();
            client.close();
        },
    };
}

// sources: [{ height(): Promise<number> }]. wait() returns once every source is at the highest height any source
// reported in the first poll, so the write the caller just made is on all of them.
function createCommitBarrier({ sources, pollIntervalMs = 25, timeoutMs = 60000, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), now = Date.now }) {
    const stats = { writes: 0, waits: 0, wait_seconds: 0, max_wait_seconds: 0 };
    const poll = () => Promise.all(sources.map(source => source.height()));
    return {
        async wait() {
            stats.writes += 1;
            let heights = await poll();
            const target = Math.max(...heights);
            if (heights.every(height => height >= target)) return;
            const startedAt = now();
            stats.waits += 1;
            while (!heights.every(height => height >= target)) {
                if (now() - startedAt > timeoutMs) {
                    throw new Error(`commit barrier timed out after ${timeoutMs} ms: peer heights ${heights.join(',')}, target ${target}`);
                }
                await sleep(pollIntervalMs);
                heights = await poll();
            }
            const seconds = (now() - startedAt) / 1000;
            stats.wait_seconds += seconds;
            stats.max_wait_seconds = Math.max(stats.max_wait_seconds, seconds);
        },
        stats: () => ({ ...stats, wait_seconds: Number(stats.wait_seconds.toFixed(3)), max_wait_seconds: Number(stats.max_wait_seconds.toFixed(3)) }),
    };
}

// identities: the Caliper/API identity list. One identity per endorsing org opens one qscc connection to its peer.
function openCommitBarrier({ identities, channel = 'bi-coin', ...options }) {
    const sources = BARRIER_MSPS.map(msp => {
        const identity = identities.find(item => item.msp_id === msp);
        if (!identity) throw new Error(`commit barrier: no identity for ${msp}`);
        return openHeightSource(identity, channel);
    });
    return { ...createCommitBarrier({ sources, ...options }), close: () => sources.forEach(source => source.close()) };
}

module.exports = { BARRIER_MSPS, createCommitBarrier, openCommitBarrier };
