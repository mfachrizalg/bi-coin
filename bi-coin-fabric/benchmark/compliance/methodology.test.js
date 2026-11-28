'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const catalog = require('./case-catalog.json');

test('the ladder measures 5 minutes in total: five 60-second levels, one run each', () => {
    const { rates_ops_per_second: rates, duration_seconds: duration } = catalog.protocol.ladder;
    assert.equal(rates.length * duration, 300);
});

test('protocol selects one worker and a fixed ladder, with no search, confirmation, warmup or curve', () => {
    assert.equal(catalog.protocol.worker_count, 1);
    assert.equal(catalog.protocol.measurement_mode, 'fixed-ladder');
    for (const key of ['probe_duration_seconds', 'confirmation_repetitions', 'confirmation_duration_seconds', 'timing_candidates', 'load_curve', 'search_hints_ops_per_second', 'max_drain_seconds']) {
        assert.equal(key in catalog.protocol, false, key);
    }
});
