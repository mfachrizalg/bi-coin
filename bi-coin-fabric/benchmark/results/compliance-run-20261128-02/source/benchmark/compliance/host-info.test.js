'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { captureHost } = require('./host-info');

const files = {
    '/proc/cpuinfo': 'processor : 0\nphysical id : 0\ncore id : 0\n\nprocessor : 1\nphysical id : 0\ncore id : 0\n\nprocessor : 2\nphysical id : 0\ncore id : 1\n',
    '/proc/meminfo': 'MemTotal: 16000000 kB\nSwapTotal: 8388608 kB\nSwapFree: 6291456 kB\n',
    '/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor': 'performance\n',
};

test('captures cores, governor and swap use from the kernel files', () => {
    const host = captureHost({ read: file => { if (!(file in files)) throw new Error('ENOENT'); return files[file]; } });
    assert.equal(host.cpu_cores, 2);
    assert.equal(host.cpu_governor, 'performance');
    assert.equal(host.swap_used_bytes, 2097152 * 1024);
    assert.equal(host.load_average.length, 3);
    assert.match(host.kernel, /^Linux /);
});

test('fields the kernel does not expose are null, not invented', () => {
    const host = captureHost({ read: () => { throw new Error('ENOENT'); } });
    assert.equal(host.cpu_cores, null);
    assert.equal(host.cpu_governor, null);
    assert.equal(host.swap_used_bytes, null);
});
