'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { makeReport } = require('./write-report');

const level = (rate, extra) => ({
    rate_ops_per_second: rate,
    classification: 'no-loss',
    offered_ops_per_second: rate,
    achieved_tps: rate - 0.5,
    delivered_count: rate * 60,
    verified_count: rate * 60,
    success_percent: 100,
    failed_count: 0,
    timeout_count: 0,
    unresolved_count: 0,
    drain_seconds: 1.2,
    latency_ms: { minimum: 100, median: 200, p95: 400, maximum: 900, sample_count: rate * 60 },
    failure_causes: {},
    failure_examples: [],
    resource: { complete: true, sample_count: 60, components: { peer: { cpu_mean_percent: 10, cpu_peak_percent: 20, net_rx_delta_bytes: 100, block_read_delta_bytes: 50 } } },
    ...extra,
});

test('report keeps every ladder level with its label, and the headline is the highest no-loss level', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ladder-report-'));
    fs.writeFileSync(path.join(directory, 'capacity.json'), JSON.stringify({
        performance_workload_count: 1,
        performance_method_count: 1,
        protocol: { ladder: { rates_ops_per_second: [10, 25, 50, 75], duration_seconds: 60 } },
        ladder_overridden: false,
        workloads: [{
            id: 'transfer-retail', chaincode: 'rupiah-payments', transaction: 'Transfer', operation_kind: 'write',
            ladder: { complete: true, levels: [
                level(10),
                level(25),
                level(50, { classification: 'client-bound', offered_ops_per_second: 44.1 }),
                level(75, { classification: 'loss', failed_count: 12, failure_causes: { 'transaction-failure': 12 }, failure_examples: [{ failure_class: 'transaction-failure', validation_code: 'MVCC_READ_CONFLICT', diagnostic: 'peer | validation' }] }),
            ] },
        }],
        commit_barrier: { writes: 91000, waits: 40, wait_seconds: 1.5, max_wait_seconds: 0.2 },
    }));
    const summary = makeReport(directory);
    const report = fs.readFileSync(path.join(directory, 'REPORT.md'), 'utf8');
    fs.rmSync(directory, { recursive: true, force: true });

    assert.equal(summary.levels.length, 4);
    assert.equal(summary.headline.highest_no_loss_rate_ops_per_second, 25);
    assert.deepEqual(summary.headline.labels, { 10: 'no-loss', 25: 'no-loss', 50: 'client-bound (>= 44.10 ops/s)', 75: 'loss' });
    assert.equal(summary.failures.length, 1);
    assert.equal(summary.failures[0].validation_code, 'MVCC_READ_CONFLICT');
    assert.equal(summary.resources.length, 4);
    assert.match(report, /Highest no-loss level: \*\*25 ops\/s\*\*/);
    assert.match(report, /peer \\\| validation/);
    assert.match(report, /91000 writes, 40 waited/);
});

test('a ladder with no no-loss level reports none, and an overridden ladder is marked not evidence', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ladder-report-'));
    fs.writeFileSync(path.join(directory, 'capacity.json'), JSON.stringify({
        ladder_overridden: true,
        workloads: [{ id: 'transfer-retail', chaincode: 'rupiah-payments', transaction: 'Transfer', ladder: { levels: [level(10, { classification: 'loss', failed_count: 1 })] } }],
    }));
    const summary = makeReport(directory);
    const report = fs.readFileSync(path.join(directory, 'REPORT.md'), 'utf8');
    fs.rmSync(directory, { recursive: true, force: true });
    assert.equal(summary.headline.highest_no_loss_rate_ops_per_second, null);
    assert.match(report, /Highest no-loss level: \*\*none\*\*/);
    assert.match(report, /not evidence/);
});

test('functional report separates API authorization, validation, and action outcomes', t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'compliance-report-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    fs.writeFileSync(path.join(directory, 'correctness.json'), JSON.stringify({
        classification: 'pass',
        overall_conformance_claim_allowed: true,
        functional_scenario_count: 20,
        functional_scenarios_executed: 20,
        functional_cases_missing: [],
        api_route_role_cells: 207,
        api_access_passed: 207,
        api_access_unresolved: 0,
        api_validation_cells: 27,
        api_validation_passed: 27,
        api_validation_unresolved: 0,
        api_action_cells: 15,
        api_action_passed: 15,
        api_action_violations: 0,
        api_action_unresolved: 0,
    }));
    fs.writeFileSync(path.join(directory, 'capacity.json'), JSON.stringify({ workloads: [] }));

    const summary = makeReport(directory);
    const report = fs.readFileSync(path.join(directory, 'REPORT.md'), 'utf8');
    assert.equal(summary.correctness.api_action_passed, 15);
    assert.match(report, /bodyless action outcomes 15\/15 passed/);
});
