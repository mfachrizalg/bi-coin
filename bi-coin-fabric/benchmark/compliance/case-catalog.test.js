'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { LEDGER_SCENARIO_IDS } = require('../../scripts/smoke-test');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'case-catalog.json'), 'utf8'));
const roles = catalog.application_roles;

test('catalog covers every public ledger transaction and route role cell', () => {
    const methods = catalog.contract_methods;
    const methodKeys = methods.map(item => `${item.chaincode}.${item.method}`);
    assert.equal(methods.length, 40);
    assert.equal(new Set(methodKeys).size, methodKeys.length, 'contract method duplicated');
    assert.ok(methods.every(item => item.cases.length > 0), 'method has no correctness cases');

    assert.equal(catalog.api_routes.length, 37);
    const routeKeys = catalog.api_routes.map(item => `${item.method} ${item.path}`);
    assert.equal(new Set(routeKeys).size, routeKeys.length, 'API route duplicated');
    assert.equal(catalog.api_routes.reduce((count, route) => count + route.roles.length, 0), 58);
    assert.equal(catalog.api_routes.length * roles.length, 222);

    const sourceRoot = path.resolve(__dirname, '../../chaincode');
    const files = {
        'rupiah-controls': ['controls', 'ControlsContract'],
        'rupiah-monetary': ['monetary', 'MonetaryContract'],
        'rupiah-payments': ['payments', 'PaymentsContract'],
    };
    for (const [chaincode, [directory, contract]] of Object.entries(files)) {
        const source = fs.readFileSync(path.join(sourceRoot, directory, `${directory}.go`), 'utf8');
        const actual = [...source.matchAll(new RegExp(`func \\(c \\*${contract}\\) ([A-Z][A-Za-z0-9]*)\\(`, 'g'))]
            .map(match => match[1]).sort();
        const expected = methods.filter(item => item.chaincode === chaincode).map(item => item.method).sort();
        assert.deepEqual(expected, actual, `${chaincode} catalog must match exported contract methods`);
    }

    const handlerSource = fs.readFileSync(path.resolve(__dirname, '../../backend/handlers/ledger_handlers.go'), 'utf8');
    const actualRoutes = [...handlerSource.matchAll(/HandleFunc\("([^"]+)",\s*h\.\w+\)\.Methods\("(GET|POST|PUT|DELETE)"\)/g)]
        .map(match => `${match[2]} ${match[1]}`).sort();
    const expectedRoutes = catalog.api_routes.map(route => `${route.method} ${route.path}`).sort();
    assert.deepEqual(expectedRoutes, actualRoutes, 'API catalog must match registered ledger routes');
});

test('performance catalog is the one CDD-gated transfer workload (ADR 0022)', () => {
    assert.deepEqual(catalog.performance_scenarios.map(item => item.id), ['transfer-retail']);
    assert.equal(catalog.protocol.performance_workload_count, 1);
    assert.equal(catalog.protocol.performance_method_count, 1);
    const publicMethods = new Set(catalog.contract_methods.map(item => `${item.chaincode}.${item.method}`));
    for (const scenario of catalog.performance_scenarios) {
        assert.ok(publicMethods.has(`${scenario.chaincode}.${scenario.transaction}`), scenario.id);
        assert.ok(scenario.fixture_profile, `${scenario.id} has no fixture profile`);
        assert.ok(scenario.actor, `${scenario.id} has no signer`);
        assert.equal(scenario.operation_kind, 'write');
    }
    // Only the transfer is load-tested; every other method gets correctness checks only.
    const measured = catalog.performance_scenarios.map(item => `${item.chaincode}.${item.transaction}`);
    assert.deepEqual(measured, ['rupiah-payments.Transfer']);
});

test('protocol is a fixed ladder of five absolute rates, ascending, 60 seconds each', () => {
    assert.equal(catalog.protocol.worker_count, 1);
    assert.equal(catalog.protocol.measurement_mode, 'fixed-ladder');
    assert.deepEqual(catalog.protocol.ladder, { rates_ops_per_second: [10, 25, 50, 75, 100], duration_seconds: 60 });
    assert.equal(catalog.protocol.resource_sample_interval_ms, 1000);
    assert.equal(catalog.protocol.delivered_load_tolerance_percent, 5);
});

test('each functional correctness scenario has one executable runner', () => {
    const scenarios = catalog.correctness_scenarios;
    assert.ok(scenarios.length > 0);
    assert.equal(new Set(scenarios.map(item => item.id)).size, scenarios.length);
    assert.ok(scenarios.every(item => item.assertion), 'scenario has no assertion description');
    assert.ok(scenarios.every(item => ['ledger-smoke', 'api-access-matrix'].includes(item.executor)));
    assert.ok(scenarios.some(item => item.id === 'conversion-failure-atomicity'));
    assert.ok(scenarios.some(item => item.id === 'api-route-authorization-matrix'));
    assert.ok(scenarios.some(item => item.id === 'api-request-validation-matrix'));
    assert.deepEqual(
        [...LEDGER_SCENARIO_IDS].sort(),
        scenarios.filter(item => item.executor === 'ledger-smoke').map(item => item.id).sort(),
    );
});
