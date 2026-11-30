'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const catalog = require('./case-catalog.json');
const { classifyFailure } = require('./failure-classifier');
const { captureHost } = require('./host-info');
const { evaluateWindow } = require('./outcome-analysis');
const { openCommitBarrier: defaultOpenCommitBarrier } = require('./peer-heights');
const { prepareFixturePool: defaultPrepareFixturePool } = require('./prepare-fixtures');
const { runCaliperRounds: defaultRunCaliperRounds } = require('./caliper-runner');

function selectScenarios(scenarios, filter) {
    const wanted = String(filter || '').split(',').map(id => id.trim()).filter(Boolean);
    if (!wanted.length) return scenarios;
    const known = new Set(scenarios.map(scenario => scenario.id));
    const unknown = wanted.filter(id => !known.has(id));
    if (unknown.length) throw new Error(`unknown scenario in filter: ${unknown.join(', ')}`);
    return scenarios.filter(scenario => wanted.includes(scenario.id));
}

// The fixed ladder: every level is one Caliper launch at an absolute rate, in ascending order, with no search or retry.
async function runCapacityEvaluation({ projectRoot, resultDirectory, stamp, fixtureIds, startAPI, networkConfigPath, identityMapPath, preflightOnly = false, scenarioFilter, ladder = catalog.protocol.ladder, deps = {} }) {
    const { openCommitBarrier = defaultOpenCommitBarrier, prepareFixturePool = defaultPrepareFixturePool, runCaliperRounds = defaultRunCaliperRounds } = deps;
    const rates = ladder.rates_ops_per_second;
    const durationSeconds = ladder.duration_seconds;
    if (!rates.length || rates.some((rate, index) => !(rate > 0) || (index > 0 && rate <= rates[index - 1]))) {
        throw new Error('ladder rates must be positive and strictly ascending');
    }
    const startedAt = Date.now();
    const preflightPath = path.join(resultDirectory, 'preflight.json');
    const capacityPath = path.join(resultDirectory, 'capacity.json');
    const progressPath = path.join(resultDirectory, 'progress.json');
    const preflight = readJSON(preflightPath, { schema_version: 1, workloads: [] });
    const report = readJSON(capacityPath, {
        schema_version: 2,
        worker_count: 1,
        performance_method_count: catalog.protocol.performance_method_count,
        performance_workload_count: catalog.protocol.performance_workload_count,
        protocol: { ...catalog.protocol, ladder },
        ladder_overridden: !isDeepStrictEqual(ladder, catalog.protocol.ladder),
        workloads: [],
    });
    preflight.workloads ||= [];
    report.workloads ||= [];
    report.scenario_filter = scenarioFilter || null;
    const scenarios = selectScenarios(catalog.performance_scenarios, scenarioFilter);
    let barrier = null;

    function checkpoint(phase, scenario, rate, fixtureProgress) {
        const state = {
            stamp,
            phase,
            workload: scenario?.id || null,
            current_rate_ops_per_second: rate ?? null,
            fixture_prepared: fixtureProgress?.prepared ?? fixtureProgress?.created ?? null,
            fixture_requested: fixtureProgress?.requested ?? null,
            elapsed_seconds: Math.round((Date.now() - startedAt) / 1000),
            updated_at: new Date().toISOString(),
        };
        fs.writeFileSync(progressPath, `${JSON.stringify(state, null, 2)}\n`);
        console.log(`CHECKPOINT ${JSON.stringify(state)}`);
    }

    function saveReport() {
        report.updated_at = new Date().toISOString();
        if (barrier) report.commit_barrier = barrier.stats();
        fs.writeFileSync(capacityPath, `${JSON.stringify(report, null, 2)}\n`);
    }

    async function prepare(scenario, phase, rate, seconds) {
        const count = Math.max(1, Math.ceil(rate * seconds * 1.05) + 1);
        const fixturePath = path.join(resultDirectory, 'fixtures', scenario.id, phase, `rate-${rate}.json`);
        const api = await startAPI(projectRoot, resultDirectory, stamp);
        api.fixtureIds = fixtureIds;
        // One barrier for the whole run: setup writes wait until both endorsing peers hold the block (ADR 0023).
        barrier ||= openCommitBarrier({ identities: api.identities, channel: catalog.network.channel });
        api.commitBarrier = barrier;
        try {
            await prepareFixturePool({
                api,
                catalogScenario: scenario,
                count,
                stamp,
                outputPath: fixturePath,
                phase,
                pathName: 'caliper',
                onProgress: value => checkpoint('fixture-preparation', scenario, rate, value),
            });
        } finally {
            await api.close();
        }
        return fixturePath;
    }

    async function execute(scenario, phase, rate, seconds, preflightRound = false) {
        const fixturePath = await prepare(scenario, phase, rate, seconds || 1);
        const roundLabel = preflightRound ? `preflight-${scenario.id}` : `${phase}-${scenario.id}-${rate}`;
        checkpoint(preflightRound ? 'preflight' : phase, scenario, rate);
        const run = await runCaliperRounds({
            projectRoot,
            resultDirectory,
            networkConfigPath,
            identityMapPath,
            scenario,
            phase,
            sampleResources: !preflightRound,
            rounds: [{
                label: roundLabel,
                rate,
                durationSeconds: seconds,
                txNumber: preflightRound ? 1 : undefined,
                fixturePath,
            }],
        });
        return { run, round: run.rounds[0], fixturePath, roundLabel };
    }

    function storePreflight(result) {
        preflight.workloads = preflight.workloads.filter(item => item.id !== result.id);
        preflight.workloads.push(result);
        fs.writeFileSync(preflightPath, `${JSON.stringify(preflight, null, 2)}\n`);
    }

    try {
        for (const scenario of scenarios) {
            if (preflight.workloads.some(item => item.id === scenario.id)) continue;
            let result;
            try {
                const { run, round, fixturePath, roundLabel } = await execute(scenario, 'preflight', 1, null, true);
                const event = round.events[0];
                let classification = event?.status === 'success' && event.verified && round.caliper_trace?.consistent
                    ? 'pass'
                    : event?.failure_class || 'inconclusive';
                if (!round.events.length) classification = classifyFailure(run.error || runDiagnostic(run));
                result = {
                    id: scenario.id,
                    chaincode: scenario.chaincode,
                    transaction: scenario.transaction,
                    classification,
                    fixture_file: path.relative(resultDirectory, fixturePath),
                    round_label: roundLabel,
                    event_count: round.event_count,
                    caliper_exit_status: run.exit_status,
                    diagnostic: event?.diagnostic || runDiagnostic(run),
                    transaction_id: event?.transaction_id || null,
                };
            } catch (error) {
                result = {
                    id: scenario.id,
                    chaincode: scenario.chaincode,
                    transaction: scenario.transaction,
                    classification: classifyFailure(error),
                    diagnostic: error.message,
                };
            }
            storePreflight(result);
            checkpoint('preflight', scenario, null);
        }

        report.preflight_complete = catalog.performance_scenarios.every(scenario => preflight.workloads.some(item => item.id === scenario.id));
        report.preflight_passed = preflight.workloads.filter(item => item.classification === 'pass').length;
        report.preflight_failed = preflight.workloads.filter(item => item.classification !== 'pass').length;
        if (preflightOnly) {
            saveReport();
            return report;
        }

        const preflightByID = new Map(preflight.workloads.map(item => [item.id, item]));
        for (const scenario of scenarios) {
            let workload = report.workloads.find(item => item.id === scenario.id);
            if (!workload) {
                workload = {
                    id: scenario.id,
                    chaincode: scenario.chaincode,
                    transaction: scenario.transaction,
                    operation_kind: scenario.operation_kind,
                    family: scenario.family,
                    preflight: preflightByID.get(scenario.id) || { classification: 'inconclusive' },
                    ladder: { rates_ops_per_second: rates, duration_seconds: durationSeconds, levels: [], complete: false },
                };
                report.workloads.push(workload);
            }
            if (workload.ladder.complete) continue;
            if (workload.preflight?.classification !== 'pass') {
                workload.ladder.complete = true;
                workload.ladder.skipped = 'preflight did not verify a successful transaction';
                saveReport();
                checkpoint('diagnosis-required', scenario, null);
                continue;
            }

            report.host_start ||= captureHost();
            // The sender pool is built once, for the top level, before level 1, so every level runs against the same ledger size.
            await prepare(scenario, 'ladder', rates.at(-1), durationSeconds);
            const finished = new Set(workload.ladder.levels.map(level => level.rate_ops_per_second));
            for (const rate of rates) {
                if (finished.has(rate)) continue;
                let level;
                try {
                    const { run, round, fixturePath, roundLabel } = await execute(scenario, 'ladder', rate, durationSeconds);
                    const measured = classifyRound({ scenario, rate, durationSeconds, run, round });
                    saveLevel(resultDirectory, scenario.id, rate, measured);
                    level = { ...summarizeLevel(rate, measured), fixture_file: path.relative(resultDirectory, fixturePath), round_label: roundLabel, run_directory: path.relative(resultDirectory, run.runDirectory) };
                } catch (error) {
                    level = { rate_ops_per_second: rate, classification: classifyFailure(error), diagnostic: error.message };
                }
                workload.ladder.levels.push(level);
                saveReport();
                checkpoint('ladder', scenario, rate);
            }
            workload.ladder.complete = true;
            saveReport();
            checkpoint('workload-complete', scenario, null);
        }

        report.host_end = captureHost();
        report.completed_at = new Date().toISOString();
        report.elapsed_seconds = Math.round((Date.now() - startedAt) / 1000);
        saveReport();
        return report;
    } finally {
        barrier?.close();
    }
}

// One ladder level as capacity.json and the report keep it. The full per-transaction detail goes to capacity/<id>/levels/.
function summarizeLevel(rate, measured) {
    const failureCauses = {};
    for (const failure of measured.failures || []) failureCauses[failure.failure_class] = (failureCauses[failure.failure_class] || 0) + 1;
    return {
        rate_ops_per_second: rate,
        classification: measured.classification,
        offered_ops_per_second: measured.offered_ops_per_second ?? null,
        achieved_tps: measured.verified_achieved_tps ?? null,
        delivered_count: measured.delivered_count ?? null,
        verified_count: measured.verified_count ?? null,
        success_percent: measured.delivered_count ? Number(((measured.verified_count / measured.delivered_count) * 100).toFixed(2)) : null,
        failed_count: measured.failed_count ?? null,
        timeout_count: measured.timeout_count ?? null,
        unresolved_count: measured.unresolved_count ?? null,
        backlog_at_cutoff: measured.backlog_at_cutoff ?? null,
        late_completions: measured.late_completions ?? null,
        drain_seconds: measured.drain_seconds ?? null,
        latency_ms: measured.latency_ms ?? null,
        failure_causes: failureCauses,
        failure_examples: (measured.failures || []).slice(0, 3).map(({ failure_class: failureClass, validation_code: validationCode, diagnostic }) => ({ failure_class: failureClass, validation_code: validationCode, diagnostic: String(diagnostic || '').slice(0, 300) })),
        resource: measured.resource ?? null,
        caliper_trace: measured.caliper_trace ?? null,
        caliper_exit_status: measured.caliper_exit_status ?? null,
        diagnostic: measured.diagnostic || '',
    };
}

function classifyRound({ scenario, rate, durationSeconds, run, round }) {
    const events = round.events || [];
    if (!events.length) {
        return {
            rate,
            classification: classifyFailure(run.error || runDiagnostic(run)),
            diagnostic: runDiagnostic(run),
            caliper_exit_status: run.exit_status,
            resource: round.resource,
            caliper_trace: round.caliper_trace,
        };
    }
    const outcome = evaluateWindow({
        rate,
        duration_seconds: durationSeconds,
        operation_kind: scenario.operation_kind,
        events,
        window_start_ms: round.window_start_ms,
        resource_complete: round.resource?.complete === true,
        trace_complete: round.caliper_trace?.consistent === true,
    });
    const failureClasses = new Set(events.filter(event => event.failure_class).map(event => event.failure_class));
    const blockedClass = ['configuration-error', 'fixture-error'].find(value => failureClasses.has(value));
    if (blockedClass) {
        return {
            ...outcome,
            rate,
            classification: blockedClass,
            resource: round.resource,
            caliper_trace: round.caliper_trace,
            caliper_exit_status: run.exit_status,
            diagnostic: events.find(event => event.failure_class === blockedClass)?.diagnostic || runDiagnostic(run),
        };
    }
    if (run.error || (run.exit_status !== 0 && outcome.failed_count === 0 && outcome.timeout_count === 0)) {
        outcome.classification = 'configuration-error';
    }
    return {
        ...outcome,
        rate,
        resource: round.resource,
        caliper_trace: round.caliper_trace,
        caliper_exit_status: run.exit_status,
        diagnostic: runDiagnostic(run),
    };
}

function saveLevel(resultDirectory, scenarioId, rate, measured) {
    const directory = path.join(resultDirectory, 'capacity', scenarioId, 'levels');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, `rate-${rate}.json`), `${JSON.stringify(measured, null, 2)}\n`);
}

function runDiagnostic(run) {
    if (run.error) return run.error;
    try {
        const tail = fs.readFileSync(path.join(run.runDirectory, 'caliper.log'), 'utf8').split(/\r?\n/);
        return tail.filter(line => /error|fail|timeout|validation|endorsement/i.test(line)).slice(-12).join('\n');
    } catch {
        return '';
    }
}

function readJSON(file, fallback) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return fallback;
    }
}

module.exports = { runCapacityEvaluation, classifyRound, selectScenarios, summarizeLevel };
