'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { selectScenarios } = require('./capacity-runner');

const scenarios = [{ id: 'create-pending' }, { id: 'read-balance' }, { id: 'read-receipt' }, { id: 'fund-wallet' }];
const allIDs = ['create-pending', 'read-balance', 'read-receipt', 'fund-wallet'];

test('selects every scenario when no filter is given', () => {
    assert.deepEqual(selectScenarios(scenarios, undefined).map(item => item.id), allIDs);
    assert.deepEqual(selectScenarios(scenarios, '').map(item => item.id), allIDs);
});

test('keeps catalog order and selects only the named scenarios', () => {
    assert.deepEqual(selectScenarios(scenarios, 'fund-wallet, read-balance').map(item => item.id), ['read-balance', 'fund-wallet']);
});

test('rejects unknown scenario names instead of silently running fewer workloads', () => {
    assert.throws(() => selectScenarios(scenarios, 'read-balnce'), /unknown scenario/);
});

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runCapacityEvaluation, summarizeLevel } = require('./capacity-runner');

function fakeRun({ failedAt = null, calls }) {
    return async ({ rounds }) => {
        const [round] = rounds;
        calls.push({ label: round.label, rate: round.rate, durationSeconds: round.durationSeconds });
        const count = Math.round(round.rate * (round.durationSeconds || 1));
        const failed = failedAt === round.rate;
        const events = Array.from({ length: count }, (_, index) => ({
            transaction_id: `tx-${round.label}-${index}`,
            started_at_ms: 1000 + Math.floor((index * (round.durationSeconds || 1) * 1000) / count),
            completed_at_ms: 1000 + (round.durationSeconds || 1) * 1000 + 500,
            status: failed && index === 0 ? 'failed' : 'success',
            verified: !(failed && index === 0),
            failure_class: failed && index === 0 ? 'transaction-failure' : undefined,
            diagnostic: failed && index === 0 ? 'MVCC_READ_CONFLICT' : '',
        }));
        const output = { label: round.label, event_count: count, caliper_trace: { consistent: true }, window_start_ms: 1000, resource: { complete: true, sample_count: 1, components: {} }, events };
        return { exit_status: 0, rounds: [output], runDirectory: path.join(os.tmpdir(), 'unused') };
    };
}

test('ladder builds the pool once for the top level, runs levels in ascending order, and labels each level', async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ladder-run-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    fs.writeFileSync(path.join(directory, 'preflight.json'), JSON.stringify({ workloads: [{ id: 'transfer-retail', classification: 'pass' }] }));
    const caliper = [];
    const pools = [];
    let barrierClosed = false;
    const report = await runCapacityEvaluation({
        projectRoot: directory,
        resultDirectory: directory,
        stamp: 'test',
        fixtureIds: {},
        startAPI: async () => ({ identities: [], close: async () => {} }),
        networkConfigPath: 'network.json',
        identityMapPath: 'identity.json',
        ladder: { rates_ops_per_second: [10, 25, 50], duration_seconds: 2 },
        deps: {
            openCommitBarrier: () => ({ stats: () => ({ writes: 5, waits: 1, wait_seconds: 0.1, max_wait_seconds: 0.1 }), close: () => { barrierClosed = true; } }),
            prepareFixturePool: async ({ count, phase }) => { pools.push({ count, phase }); },
            runCaliperRounds: fakeRun({ failedAt: 50, calls: caliper }),
        },
    });
    const [workload] = report.workloads;
    assert.deepEqual(caliper.map(call => call.rate), [10, 25, 50], 'ascending, one Caliper launch each');
    assert.deepEqual(pools[0], { count: 106, phase: 'ladder' }, 'the pool for the top level is built before level 1');
    assert.deepEqual(workload.ladder.levels.map(level => level.classification), ['no-loss', 'no-loss', 'loss']);
    assert.deepEqual(workload.ladder.levels[2].failure_causes, { 'transaction-failure': 1 });
    assert.equal(workload.ladder.complete, true);
    assert.equal(report.ladder_overridden, true);
    assert.deepEqual(report.commit_barrier, { writes: 5, waits: 1, wait_seconds: 0.1, max_wait_seconds: 0.1 });
    assert.ok(report.host_start && report.host_end && report.completed_at);
    assert.equal(barrierClosed, true);
});

test('a resumed ladder skips the levels that already finished', async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ladder-resume-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    fs.writeFileSync(path.join(directory, 'preflight.json'), JSON.stringify({ workloads: [{ id: 'transfer-retail', classification: 'pass' }] }));
    fs.writeFileSync(path.join(directory, 'capacity.json'), JSON.stringify({ workloads: [{
        id: 'transfer-retail', preflight: { classification: 'pass' },
        ladder: { rates_ops_per_second: [10, 25], duration_seconds: 2, complete: false, levels: [{ rate_ops_per_second: 10, classification: 'no-loss' }] },
    }] }));
    const caliper = [];
    const report = await runCapacityEvaluation({
        projectRoot: directory, resultDirectory: directory, stamp: 'test', fixtureIds: {}, networkConfigPath: 'n', identityMapPath: 'i',
        startAPI: async () => ({ identities: [], close: async () => {} }),
        ladder: { rates_ops_per_second: [10, 25], duration_seconds: 2 },
        deps: { openCommitBarrier: () => ({ stats: () => ({}), close() {} }), prepareFixturePool: async () => {}, runCaliperRounds: fakeRun({ calls: caliper }) },
    });
    assert.deepEqual(caliper.map(call => call.rate), [25]);
    assert.deepEqual(report.workloads[0].ladder.levels.map(level => level.rate_ops_per_second), [10, 25]);
});

test('a ladder must be strictly ascending, and a failed preflight skips the ladder', async t => {
    await assert.rejects(runCapacityEvaluation({ resultDirectory: os.tmpdir(), ladder: { rates_ops_per_second: [25, 10], duration_seconds: 2 } }), /strictly ascending/);
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ladder-skip-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    fs.writeFileSync(path.join(directory, 'preflight.json'), JSON.stringify({ workloads: [{ id: 'transfer-retail', classification: 'fixture-error' }] }));
    const caliper = [];
    const report = await runCapacityEvaluation({
        projectRoot: directory, resultDirectory: directory, stamp: 'test', fixtureIds: {}, networkConfigPath: 'n', identityMapPath: 'i',
        startAPI: async () => ({ identities: [], close: async () => {} }),
        ladder: { rates_ops_per_second: [10], duration_seconds: 2 },
        deps: { openCommitBarrier: () => ({ stats: () => ({}), close() {} }), prepareFixturePool: async () => {}, runCaliperRounds: fakeRun({ calls: caliper }) },
    });
    assert.equal(caliper.length, 0);
    assert.match(report.workloads[0].ladder.skipped, /preflight did not verify/);
});

test('summarizeLevel keeps counts, success percent and failure causes, and tolerates a run with no events', () => {
    const level = summarizeLevel(25, { classification: 'loss', offered_ops_per_second: 24.9, verified_achieved_tps: 20, delivered_count: 100, verified_count: 90, failures: [{ failure_class: 'timeout', diagnostic: 'deadline' }, { failure_class: 'timeout', diagnostic: 'deadline' }] });
    assert.equal(level.success_percent, 90);
    assert.deepEqual(level.failure_causes, { timeout: 2 });
    assert.equal(level.achieved_tps, 20);
    const empty = summarizeLevel(25, { classification: 'configuration-error', diagnostic: 'caliper crashed' });
    assert.equal(empty.success_percent, null);
    assert.equal(empty.diagnostic, 'caliper crashed');
});
