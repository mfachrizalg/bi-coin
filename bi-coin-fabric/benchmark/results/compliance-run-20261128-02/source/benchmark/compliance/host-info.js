'use strict';

const fs = require('node:fs');
const os = require('node:os');

function tryRead(read, file) {
    try {
        return read(file);
    } catch {
        return null;
    }
}

// Host facts a reader needs to judge a single-host measurement. Fields the kernel does not expose are null.
function captureHost({ read = file => fs.readFileSync(file, 'utf8') } = {}) {
    const cpus = os.cpus();
    const cpuinfo = tryRead(read, '/proc/cpuinfo');
    const cores = cpuinfo === null
        ? null
        : new Set(cpuinfo.split(/\n\n+/).filter(Boolean).map(block => `${/^physical id\s*:\s*(\d+)/m.exec(block)?.[1]}:${/^core id\s*:\s*(\d+)/m.exec(block)?.[1]}`)).size;
    const meminfo = tryRead(read, '/proc/meminfo') || '';
    const kilobytes = name => Number(new RegExp(`^${name}:\\s+(\\d+) kB`, 'm').exec(meminfo)?.[1]);
    const swapTotal = kilobytes('SwapTotal');
    const swapFree = kilobytes('SwapFree');
    return {
        captured_at: new Date().toISOString(),
        cpu_model: cpus[0]?.model ?? null,
        cpu_cores: cores,
        cpu_threads: cpus.length,
        cpu_governor: tryRead(read, '/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor')?.trim() ?? null,
        ram_total_bytes: os.totalmem(),
        ram_free_bytes: os.freemem(),
        swap_used_bytes: Number.isFinite(swapTotal) && Number.isFinite(swapFree) ? (swapTotal - swapFree) * 1024 : null,
        load_average: os.loadavg(),
        kernel: `${os.type()} ${os.release()}`,
    };
}

module.exports = { captureHost };
