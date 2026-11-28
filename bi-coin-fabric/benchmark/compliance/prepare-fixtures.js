'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { login } = require('./http-access-matrix');

// Holdings stay at the 20000000 verified CDD ceiling, the highest value SetLimits accepts.
const LIMITS = { per_transaction: '1000000000', daily: '1000000000', monthly: '1000000000', holdings: '20000000' };
const REVIEW = { dttot_result: 'not_listed', low_risk: true, low_risk_reason: 'capped product' };

async function createApiClient(api) {
    const tokens = new Map();
    async function request(userKey, method, route, body, idempotencyKey) {
        if (!tokens.has(userKey)) tokens.set(userKey, login(api.baseURL, api.namedUsers[userKey]));
        const headers = { Authorization: `Bearer ${await tokens.get(userKey)}` };
        const form = body instanceof FormData;
        if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
        if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
        const response = await fetch(new URL(route, api.baseURL), {
            method,
            headers,
            ...(body === undefined ? {} : { body: form ? body : JSON.stringify(body) }),
            signal: AbortSignal.timeout(120000),
        });
        const payload = await response.text();
        if (!response.ok) {
            const diagnostic = payload.replace(/\s+/g, ' ').replace(/Bearer\s+\S+/ig, 'Bearer [redacted]').slice(0, 500);
            throw new Error(`fixture setup ${method} ${route} failed with HTTP ${response.status}: ${diagnostic}`);
        }
        // The backend returns once the gateway peer committed; wait for the other endorser before the next step reads the record.
        if (method !== 'GET') await api.commitBarrier?.wait();
        return payload;
    }
    return { request };
}

function reference(stamp, attempt, scenario, pathName, index, purpose) {
    return crypto.createHash('sha256').update(`${stamp}:${attempt}:${scenario}:${pathName}:${index}:${purpose}`).digest('hex');
}

// Synthetic onboarding document: a solid-colour PNG built with zlib. No real identity document is used.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});

function crc32(buffer) {
    let crc = 0xffffffff;
    for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
}

// rgb is a 3-byte Buffer. Returns an 8x8 truecolour PNG filled with that colour.
function solidPNG(rgb) {
    const size = 8;
    const row = Buffer.alloc(1 + size * 3); // filter byte 0, then RGB triples
    for (let x = 0; x < size; x += 1) rgb.copy(row, 1 + x * 3);
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header[8] = 8; // bit depth
    header[9] = 2; // colour type RGB
    const scanlines = Buffer.concat(Array.from({ length: size }, () => row));
    return Buffer.concat([PNG_SIGNATURE, pngChunk('IHDR', header), pngChunk('IDAT', zlib.deflateSync(scanlines)), pngChunk('IEND', Buffer.alloc(0))]);
}

// Fields for the multipart POST /subjects route. Each call gets its own colour, so no two documents share a hash.
function onboardingFields() {
    return {
        category: 'retail',
        legal_name: 'Synthetic retail subject',
        address: 'Synthetic address 1',
        birth_place: 'Yogyakarta',
        birth_date: '1990-01-01',
        document_type: 'synthetic-fixture',
        document_number: crypto.randomBytes(8).toString('hex'),
        document: { filename: 'fixture.png', type: 'image/png', base64: solidPNG(crypto.randomBytes(3)).toString('base64') },
    };
}

function toFormData({ document, ...fields }) {
    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) form.append(name, value);
    form.append('document', new Blob([Buffer.from(document.base64, 'base64')], { type: document.type }), document.filename);
    return form;
}

// The server generates the subject ID, so the fixture reads it from the response.
async function onboardSubject(client, owner) {
    const response = JSON.parse(await client.request(owner, 'POST', '/subjects', toFormData(onboardingFields())));
    return response.subject_id;
}

async function registerBank(request, distributorID) {
    // A repeated registration is rejected; the issuance that follows fails if the bank is still unregistered.
    await request('bank_indonesia', 'POST', '/distributors', { distributor_id: distributorID }).catch(() => {});
}

async function topUpReserve(api, stamp) {
    const { request } = await createApiClient(api);
    const topupAmount = '1000000000000';
    await registerBank(request, 'retail-bank');
    await request('bank_indonesia', 'POST', '/issuances', { distributor_id: 'retail-bank', amount: topupAmount }, `compliance-topup-retail-${stamp}`);
}

// Gateway endorsement timeouts surface as HTTP 500 during setup (seen in a pilot run). Each retry onboards a new subject, so an abandoned attempt is never used.
async function retrySetup(task, { attempts = 3, delayMs = 5000 } = {}) {
    for (let attempt = 1; ; attempt += 1) {
        try {
            return await task();
        } catch (error) {
            if (attempt >= attempts || !/failed with HTTP 500/.test(error.message)) throw error;
            await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
        }
    }
}

async function prepareSubject(client, owner, options = {}) {
    return retrySetup(() => prepareSubjectOnce(client, owner, options));
}

async function prepareSubjectOnce(client, owner, { active = false, restricted = false, releaseRequested = false } = {}) {
    const id = await onboardSubject(client, owner);
    await client.request('reviewer', 'POST', `/subjects/${encodeURIComponent(id)}/endorsement-policies`);
    await client.request('reviewer', 'PUT', `/subjects/${encodeURIComponent(id)}/limits`, LIMITS);
    await client.request('reviewer', 'POST', `/subjects/${encodeURIComponent(id)}/reviews`, REVIEW);
    if (active) {
        await client.request('reviewer', 'POST', `/subjects/${encodeURIComponent(id)}/decisions`, { approved: true });
    }
    if (restricted) {
        await client.request('compliance', 'POST', `/subjects/${encodeURIComponent(id)}/restrictions`, { reason_code: 'internal_review' });
        if (releaseRequested) {
            await client.request('reviewer', 'POST', `/subjects/${encodeURIComponent(id)}/restriction-release-requests`, {
                authority_evidence_ref: reference(id, 'release', 'fixture', 'fixture', 0, 'evidence'),
            });
        }
    }
    return id;
}

async function prepareAccessMatrixFixtures(api, subjectID, stamp) {
    const client = await createApiClient(api);
    const fixtureID = purpose => `matrix-${crypto.createHash('sha256').update(`${stamp}:${subjectID}:${purpose}`).digest('hex').slice(0, 24)}`;
    const protectSubjectByRole = {};
    const releaseDecisionByRole = {};
    const revokeLowRiskByRole = {};
    for (const role of ['retail_bank']) {
        protectSubjectByRole[role] = await onboardSubject(client, 'kyc_verified');
        releaseDecisionByRole[role] = await prepareSubject(client, 'kyc_verified', { active: true, restricted: true, releaseRequested: true });
        revokeLowRiskByRole[role] = await prepareSubject(client, 'kyc_verified', { active: true });
    }
    const pendingStaffClientID = fixtureID('pending-staff');
    await client.request('bank_indonesia', 'POST', '/staff', { client_id: pendingStaffClientID });
    await topUpReserve(api, stamp);
    return { protectSubjectByRole, releaseDecisionByRole, revokeLowRiskByRole, pendingStaffClientID };
}

function directIdentity(api, userKey) {
    const username = api.namedUsers[userKey].username;
    if (!api.identities.some(identity => identity.username === username)) throw new Error(`no direct ledger certificate for ${userKey}`);
    return username;
}

// transfer-retail is the only measured workload: POST /retail-transfers, signed by a verified end user, one unit per transfer.
function operationFixture({ api, scenario, index, stamp, attempt, from, to }) {
    if (scenario.id !== 'transfer-retail') throw new Error(`unsupported Caliper operation ${scenario.id}`);
    const ref = reference(stamp, attempt, scenario.id, 'caliper', index, 'operation');
    const [method, route] = scenario.api.split(' ');
    const identity = directIdentity(api, scenario.actor);
    const mspId = api.identities.find(item => item.username === identity)?.msp_id;
    if (!mspId) throw new Error(`missing MSP mapping for Caliper signer ${identity}`);
    return {
        api: { user: scenario.actor, method, path: route, body: { from, to, amount: '1' }, headers: { 'Idempotency-Key': ref } },
        ledger: { identity, msp_id: mspId, chaincode: scenario.chaincode, transaction: scenario.transaction, args: [from, to, '1', ref], read_only: false, reference: ref },
    };
}

// The pool is built once per run for the highest rate. A round uses entries [0, count) in order, so its senders are
// distinct (one use per sender per round); the next round reuses them only after the previous round has ended.
const SETUP_CONCURRENCY = 32;
const FUNDING_BATCH = 1024;
const SENDER_FUNDING = 200; // units per sender; each measured transfer moves 1 unit
const BANK_REFILL_MINIMUM = 10000000; // needs the verified ceiling, and stays below the 20000000 holdings limit

const pools = new Map();
const runTopUps = new Set();

async function topUpOnce(api, stamp) {
    if (runTopUps.has(stamp)) return;
    await topUpReserve(api, stamp);
    runTopUps.add(stamp);
}

function poolState(stamp) {
    if (!pools.has(stamp)) pools.set(stamp, { token: crypto.randomBytes(3).toString('hex'), entries: [], bank: null });
    return pools.get(stamp);
}

async function mapLimit(items, limit, task) {
    const results = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next;
            next += 1;
            results[index] = await task(items[index], index);
        }
    }));
    return results;
}

function subtreeSize(index, count) {
    if (index >= count) return 0;
    return 1 + subtreeSize(2 * index + 1, count) + subtreeSize(2 * index + 2, count);
}

// Heap-shaped funding tree over one batch of senders. Each level lists parent groups; a parent sends to its two children
// one after the other (same key), and the groups of one level run in parallel (distinct keys).
// A child receives SENDER_FUNDING units for every sender in its subtree, so each sender keeps SENDER_FUNDING of its own.
function fundingSchedule(count) {
    const levels = [];
    for (let start = 0, depth = 0; start < count; start += 2 ** depth, depth += 1) {
        const level = [];
        for (let parent = start; parent < Math.min(count, start + 2 ** depth); parent += 1) {
            const children = [2 * parent + 1, 2 * parent + 2]
                .filter(child => child < count)
                .map(child => ({ child, units: SENDER_FUNDING * subtreeSize(child, count) }));
            if (children.length) level.push({ parent, children });
        }
        if (level.length) levels.push(level);
    }
    return levels;
}

async function fundBank(client, state, stamp, units) {
    if (!state.bank) {
        const id = await prepareSubject(client, 'kyc_verified', { active: true });
        // The bank holds more than the unverified ceiling, so its identity is verified first.
        await client.request('reviewer', 'POST', `/subjects/${encodeURIComponent(id)}/verifications`, { evidence_ref: reference(stamp, id, 'pool-bank', 'fixture', 0, 'evidence') });
        await client.request('kyc_verified', 'POST', '/customer-wallets', { subject_id: id });
        state.bank = { id, balance: 0, refills: 0 };
    }
    if (state.bank.balance < units) {
        const amount = Math.max(BANK_REFILL_MINIMUM, units);
        if (amount > 20000000) throw new Error('pool funding batch exceeds the holdings limit; reduce the pool batch size');
        const tag = `${stamp}-${state.token}-${state.bank.refills}`;
        await client.request('reviewer', 'POST', '/conversions', { distributor_id: 'retail-bank', amount: String(amount) }, `pool-convert-${tag}`);
        await client.request('reviewer', 'POST', '/wallet-fundings', { subject_id: state.bank.id, distributor_id: 'retail-bank', amount: String(amount) }, `pool-fund-${tag}`);
        state.bank.balance += amount;
        state.bank.refills += 1;
    }
    state.bank.balance -= units;
    return state.bank.id;
}

async function fundBatch(client, state, stamp, senders, batchTag) {
    const schedule = fundingSchedule(senders.length);
    const bankId = await fundBank(client, state, stamp, SENDER_FUNDING * senders.length);
    await client.request('kyc_verified', 'POST', '/retail-transfers', { from: bankId, to: senders[0], amount: String(SENDER_FUNDING * senders.length) }, `pool-root-${state.token}-${batchTag}`);
    for (const level of schedule) {
        await mapLimit(level, SETUP_CONCURRENCY, async group => {
            for (const edge of group.children) {
                await client.request('kyc_verified', 'POST', '/retail-transfers', { from: senders[group.parent], to: senders[edge.child], amount: String(edge.units) }, `pool-tree-${state.token}-${batchTag}-${group.parent}-${edge.child}`);
            }
        });
    }
}

async function createPoolEntries(client, indices, onCreated) {
    let created = 0;
    return mapLimit(indices, SETUP_CONCURRENCY, async () => {
        const sender = await prepareSubject(client, 'kyc_verified', { active: true });
        await client.request('kyc_verified', 'POST', '/customer-wallets', { subject_id: sender });
        const receiver = await prepareSubject(client, 'retail_two', { active: true });
        await client.request('retail_two', 'POST', '/customer-wallets', { subject_id: receiver });
        created += 1;
        onCreated(created);
        return { sender, receiver };
    });
}

async function ensurePool(client, count, stamp, onProgress) {
    const state = poolState(stamp);
    const start = state.entries.length;
    if (start >= count) return state;
    const created = await createPoolEntries(client, Array.from({ length: count - start }, (_, offset) => start + offset), done => {
        if (done % 100 === 0 || done === count - start) onProgress({ phase: 'pool-creation', created: start + done, requested: count });
    });
    for (let batch = 0; batch < created.length; batch += FUNDING_BATCH) {
        const senders = created.slice(batch, batch + FUNDING_BATCH).map(entry => entry.sender);
        await fundBatch(client, state, stamp, senders, `${start + batch}`);
    }
    state.entries.push(...created);
    return state;
}

async function prepareFixturePool({ api, catalogScenario, count, stamp, outputPath, phase, pathName = 'caliper', onProgress = () => {} }) {
    if (!Number.isInteger(count) || count < 1) throw new Error('fixture count must be a positive integer');
    if (catalogScenario.fixture_profile !== 'retail-transfer-pair') throw new Error(`unsupported fixture profile ${catalogScenario.fixture_profile} for ${catalogScenario.id}`);
    if (fs.existsSync(outputPath)) {
        const prior = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        if (prior.phase === phase && prior.path === pathName && prior.scenario === catalogScenario.id && prior.count >= count) return prior.fixtures;
    }
    const client = await createApiClient(api);
    const attempt = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const report = progress => {
        onProgress(progress);
        console.log(JSON.stringify({ scenario: catalogScenario.id, path: pathName, ...progress }));
    };
    await topUpOnce(api, stamp);
    const { entries } = await ensurePool(client, count, stamp, report);
    const apiItems = [];
    const ledgerItems = [];
    for (let index = 0; index < count; index += 1) {
        const fixture = operationFixture({ api, scenario: catalogScenario, index, stamp, attempt, from: entries[index].sender, to: entries[index].receiver });
        apiItems.push(fixture.api);
        ledgerItems.push(fixture.ledger);
    }
    report({ phase: 'fixture-preparation', prepared: count, requested: count });

    const document = {
        phase,
        path: pathName,
        scenario: catalogScenario.id,
        count,
        fixtures: {
            api: { reuse: false, items: apiItems },
            ledger: { reuse: false, items: ledgerItems },
        },
        preparation_attempt: attempt,
        commit_barrier: api.commitBarrier?.stats() ?? null,
    };
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, `${JSON.stringify(document)}\n`);
    return document.fixtures;
}

module.exports = { fundingSchedule, operationFixture, prepareAccessMatrixFixtures, prepareFixturePool, retrySetup, SENDER_FUNDING, solidPNG, topUpReserve };
