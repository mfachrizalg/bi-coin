'use strict';

const fs = require('node:fs');
const path = require('node:path');

function readJSON(file) {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function format(value, digits = 2) {
    return Number.isFinite(value) ? value.toFixed(digits) : 'n/a';
}

// no-loss: nothing failed or timed out. client-bound: no loss, but the single client delivered less than the target,
// so the rate it did deliver is a lower bound. loss: at least one failed or timed-out transaction.
function levelLabel(level) {
    if (level.classification === 'client-bound') return `client-bound (>= ${format(level.offered_ops_per_second)} ops/s)`;
    return level.classification || 'inconclusive';
}

function ladderRows(capacity) {
    return (capacity?.workloads || []).flatMap(workload => (workload.ladder?.levels || []).map(level => ({
        workload: workload.id,
        method: `${workload.chaincode}.${workload.transaction}`,
        label: levelLabel(level),
        ...level,
    })));
}

function resourceRows(levels) {
    return levels.flatMap(level => Object.entries(level.resource?.components || {}).map(([component, stats]) => ({
        workload: level.workload,
        rate: level.rate_ops_per_second,
        component,
        cpu_mean_percent: stats.cpu_mean_percent,
        cpu_peak_percent: stats.cpu_peak_percent,
        memory_mean_bytes: stats.memory_mean_bytes,
        memory_peak_bytes: stats.memory_peak_bytes,
        net_rx_delta_bytes: stats.net_rx_delta_bytes,
        net_tx_delta_bytes: stats.net_tx_delta_bytes,
        block_read_delta_bytes: stats.block_read_delta_bytes,
        block_write_delta_bytes: stats.block_write_delta_bytes,
        sample_count: level.resource.sample_count,
        sample_complete: level.resource.complete,
    })));
}

function failureRows(levels) {
    return levels.flatMap(level => {
        const examples = new Map((level.failure_examples || []).map(example => [example.failure_class, example]));
        const rows = Object.entries(level.failure_causes || {}).map(([failureClass, count]) => ({
            workload: level.workload,
            rate: level.rate_ops_per_second,
            failure_class: failureClass,
            count,
            validation_code: examples.get(failureClass)?.validation_code || null,
            diagnostic: examples.get(failureClass)?.diagnostic || '',
        }));
        if (!rows.length && level.diagnostic && level.classification !== 'no-loss' && level.classification !== 'client-bound') {
            rows.push({ workload: level.workload, rate: level.rate_ops_per_second, failure_class: level.classification, count: 1, validation_code: null, diagnostic: level.diagnostic });
        }
        return rows;
    });
}

function headline(levels) {
    const noLoss = levels.filter(level => level.classification === 'no-loss').map(level => level.rate_ops_per_second);
    return {
        highest_no_loss_rate_ops_per_second: noLoss.length ? Math.max(...noLoss) : null,
        level_count: levels.length,
        labels: Object.fromEntries(levels.map(level => [String(level.rate_ops_per_second), level.label])),
    };
}

function makeReport(directory) {
    const correctness = readJSON(path.join(directory, 'correctness.json'));
    const capacity = readJSON(path.join(directory, 'capacity.json'));
    const levels = ladderRows(capacity);
    const resources = resourceRows(levels);
    const failures = failureRows(levels);
    const summary = {
        schema_version: 3,
        evaluation: path.basename(directory),
        generated_at: new Date().toISOString(),
        worker_count: 1,
        workload_count: capacity?.performance_workload_count ?? null,
        method_count: capacity?.performance_method_count ?? null,
        ladder: capacity?.protocol?.ladder ?? null,
        ladder_overridden: capacity?.ladder_overridden ?? null,
        headline: headline(levels),
        correctness: correctness ? {
            classification: correctness.classification,
            overall_conformance_claim_allowed: correctness.overall_conformance_claim_allowed,
            functional_scenario_count: correctness.functional_scenario_count,
            functional_scenarios_executed: correctness.functional_scenarios_executed,
            functional_scenarios_missing: correctness.functional_cases_missing,
            api_route_role_cells: correctness.api_route_role_cells,
            api_access_passed: correctness.api_access_passed,
            api_access_unresolved: correctness.api_access_unresolved,
            api_validation_cells: correctness.api_validation_cells,
            api_validation_passed: correctness.api_validation_passed,
            api_validation_unresolved: correctness.api_validation_unresolved,
            api_action_cells: correctness.api_action_cells,
            api_action_passed: correctness.api_action_passed,
            api_action_violations: correctness.api_action_violations,
            api_action_unresolved: correctness.api_action_unresolved,
        } : null,
        levels,
        resources,
        failures,
        host: { start: capacity?.host_start ?? null, end: capacity?.host_end ?? null },
        commit_barrier: capacity?.commit_barrier ?? null,
        interpretation: 'Local observed result, single host, one worker, one repeat. Each level is one 60-second run at a fixed offered rate. Labels are descriptive: no-loss means nothing failed or timed out, a client-bound rate is a lower bound set by the single client, and loss means at least one transaction failed or timed out. The spread between repeats was not measured.',
    };
    const ladderTable = levels.length
        ? ['| Workload | Offered ops/s | Delivered ops/s | Achieved TPS | Success % | Failed / timeout / unresolved | Drain s | Min / median / p95 / max ms (n) | Label |', '|---|---:|---:|---:|---:|---|---:|---|---|', ...levels.map(row => `| ${row.workload} | ${row.rate_ops_per_second} | ${format(row.offered_ops_per_second)} | ${format(row.achieved_tps)} | ${format(row.success_percent)} | ${row.failed_count ?? 'n/a'}/${row.timeout_count ?? 'n/a'}/${row.unresolved_count ?? 'n/a'} | ${format(row.drain_seconds)} | ${format(row.latency_ms?.minimum)}/${format(row.latency_ms?.median)}/${format(row.latency_ms?.p95)}/${format(row.latency_ms?.maximum)} (${row.latency_ms?.sample_count ?? 0}) | ${row.label} |`)].join('\n')
        : 'No ladder levels were run.';
    const resourceTable = resources.length
        ? ['| Workload | Offered ops/s | Component | CPU mean / peak % | Memory mean / peak bytes | Network RX / TX delta bytes | Disk read / write delta bytes | Samples |', '|---|---:|---|---:|---:|---:|---:|---:|', ...resources.map(row => `| ${row.workload} | ${row.rate} | ${row.component} | ${format(row.cpu_mean_percent)}/${format(row.cpu_peak_percent)} | ${format(row.memory_mean_bytes, 0)}/${format(row.memory_peak_bytes, 0)} | ${row.net_rx_delta_bytes ?? 'n/a'}/${row.net_tx_delta_bytes ?? 'n/a'} | ${row.block_read_delta_bytes ?? 'n/a'}/${row.block_write_delta_bytes ?? 'n/a'} | ${row.sample_count}${row.sample_complete ? '' : ' incomplete'} |`)].join('\n')
        : 'Resource samples are not present yet.';
    const failureTable = failures.length
        ? ['| Workload | Offered ops/s | Failure class | Count | Validation code | Example diagnostic |', '|---|---:|---|---:|---|---|', ...failures.map(row => `| ${row.workload} | ${row.rate} | ${row.failure_class} | ${row.count} | ${row.validation_code || 'n/a'} | ${String(row.diagnostic || '').replace(/\s+/g, ' ').replaceAll('|', '\\|')} |`)].join('\n')
        : 'No transaction failures recorded.';
    const hostStart = capacity?.host_start;
    const hostEnd = capacity?.host_end;
    const hostLine = hostStart
        ? `CPU ${hostStart.cpu_model}, ${hostStart.cpu_cores ?? 'n/a'} cores, ${hostStart.cpu_threads} threads, governor ${hostStart.cpu_governor ?? 'n/a'}. RAM ${format(hostStart.ram_total_bytes / 2 ** 30, 1)} GiB. Swap used ${format((hostStart.swap_used_bytes ?? NaN) / 2 ** 30, 2)} GiB at start, ${format((hostEnd?.swap_used_bytes ?? NaN) / 2 ** 30, 2)} GiB at end. Load average at start ${hostStart.load_average.map(value => value.toFixed(2)).join('/')}, at end ${(hostEnd?.load_average || []).map(value => value.toFixed(2)).join('/') || 'n/a'}. Kernel ${hostStart.kernel}.`
        : 'Host facts were not recorded.';
    const barrier = capacity?.commit_barrier;
    const barrierLine = barrier
        ? `Setup commit barrier: ${barrier.writes} writes, ${barrier.waits} waited for a lagging peer, ${format(barrier.wait_seconds, 3)} s waiting in total, longest ${format(barrier.max_wait_seconds, 3)} s.`
        : 'Setup commit barrier statistics were not recorded.';
    const top = summary.headline.highest_no_loss_rate_ops_per_second;
    const report = [
        // shortcut: archived stamps keep "study"; drop when no cited stamp predates this commit
        `# ${summary.evaluation ?? summary.study} compliance benchmark`,
        '',
        `Generated: ${summary.generated_at}`,
        '',
        'One Caliper Fabric worker ran on the captured local host. Backend routes are covered by the correctness checks and excluded from the performance measurement.',
        '',
        '## Functional correctness',
        '',
        correctness
            ? `Classification: **${correctness.classification}**. Executed ${correctness.functional_scenarios_executed}/${correctness.functional_scenario_count} catalogued correctness scenarios; API authorization ${correctness.api_access_passed}/${correctness.api_route_role_cells} cells passed; malformed-request validation ${correctness.api_validation_passed}/${correctness.api_validation_cells} cells passed; bodyless action outcomes ${correctness.api_action_passed}/${correctness.api_action_cells} passed; unresolved API checks ${(correctness.api_access_unresolved || 0) + (correctness.api_action_unresolved || 0)}. Overall conformance claim allowed: **${correctness.overall_conformance_claim_allowed}**.`
            : 'Correctness artifacts not present.',
        '',
        '## Fixed-rate ladder',
        '',
        `Highest no-loss level: **${top === null ? 'none' : `${top} ops/s`}**.${summary.ladder_overridden ? ' The ladder was overridden by the run environment, so this run is not evidence.' : ''}`,
        '',
        ladderTable,
        '',
        'Each level is one Caliper launch at a fixed offered rate, in ascending order, with no warm-up, search or confirmation. Achieved TPS is verified transactions over the window plus the drain after it. Drain is reported, not a gate.',
        '',
        '## Failure causes',
        '',
        failureTable,
        '',
        '## Per-component resources',
        '',
        resourceTable,
        '',
        'CPU and memory are mean and peak per component. Network and disk I/O are deltas over the measured window. Samples are collected once per second.',
        '',
        '## Host and setup',
        '',
        hostLine,
        '',
        barrierLine,
        '',
        summary.interpretation,
        '',
        'The experiment is single-host, one-worker, one repeat and short. It does not establish production capacity, cross-worker scaling, geographically distributed latency, or live sanctions effectiveness.',
        '',
    ].join('\n');
    fs.writeFileSync(path.join(directory, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
    fs.writeFileSync(path.join(directory, 'REPORT.md'), report);
    return summary;
}

if (require.main === module) {
    const directory = process.argv[2];
    if (!directory) throw new Error('usage: node benchmark/compliance/write-report.js <run-directory>');
    makeReport(path.resolve(directory));
    console.log(path.join(path.resolve(directory), 'REPORT.md'));
}

module.exports = { failureRows, ladderRows, levelLabel, makeReport };
