'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { BARRIER_MSPS, createCommitBarrier, openCommitBarrier } = require('./peer-heights');

// A height source that replays the given heights, then repeats the last one.
function replay(...heights) {
    let index = 0;
    return { height: async () => heights[Math.min(index++, heights.length - 1)] };
}

function clock() {
    let time = 0;
    return { now: () => time, sleep: async ms => { time += ms; } };
}

test('returns after one poll when both peers are at the same height', async () => {
    const barrier = createCommitBarrier({ sources: [replay(10), replay(10)], ...clock() });
    await barrier.wait();
    assert.deepEqual(barrier.stats(), { writes: 1, waits: 0, wait_seconds: 0, max_wait_seconds: 0 });
});

test('waits until the lagging peer reaches the highest height', async () => {
    const polls = [];
    const lagging = { height: async () => { polls.push('lag'); return polls.length < 4 ? 9 : 10; } };
    const barrier = createCommitBarrier({ sources: [replay(10), lagging], pollIntervalMs: 50, ...clock() });
    await barrier.wait();
    assert.equal(polls.length, 4);
    assert.deepEqual(barrier.stats(), { writes: 1, waits: 1, wait_seconds: 0.15, max_wait_seconds: 0.15 });
});

test('a peer that is ahead of the first poll does not extend the wait', async () => {
    const barrier = createCommitBarrier({ sources: [replay(10, 12), replay(9, 10)], pollIntervalMs: 50, ...clock() });
    await barrier.wait();
    assert.equal(barrier.stats().waits, 1);
});

test('fails closed when a peer never catches up', async () => {
    const barrier = createCommitBarrier({ sources: [replay(10), replay(9)], timeoutMs: 200, pollIntervalMs: 50, ...clock() });
    await assert.rejects(barrier.wait(), /commit barrier timed out after 200 ms: peer heights 10,9, target 10/);
});

test('opening the barrier needs one identity per endorsing org', () => {
    assert.deepEqual(BARRIER_MSPS, ['CentralBankMSP', 'DistributorMSP']);
    assert.throws(() => openCommitBarrier({ identities: [{ msp_id: 'DistributorMSP' }] }), /no identity for CentralBankMSP/);
});
