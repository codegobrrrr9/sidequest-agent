import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collect } from '../skills/sidequest/src/collect.js';
import { log, put, home, envFor, NOW } from './helpers.js';

const get = (files) => { const d = home(); for (const [rel, text] of files) put(d, rel, text); return collect({ env: envFor(d), now: Date.now() }); };
const one = (steps) => get([['p/a.jsonl', log(steps)]]).sessions[0];

test('two different ranges of one file are not a repeat', () => {
  assert.equal(one([{ read: ['/f.js', 1, 50] }, { read: ['/f.js', 200, 50] }]).counts.redundantReads, 0);
});
test('overlapping ranges are a repeat', () => {
  assert.equal(one([{ read: ['/f.js', 1, 50] }, { read: ['/f.js', 40, 50] }]).counts.redundantReads, 1);
  assert.equal(one([{ read: ['/f.js'] }, { read: ['/f.js', 10, 5] }]).counts.redundantReads, 1);
});
test('read, edit, read is not a repeat; a failed edit does not reset', () => {
  assert.equal(one([{ read: ['/f.js'] }, { edit: '/f.js' }, { read: ['/f.js'] }]).counts.redundantReads, 0);
  assert.equal(one([{ read: ['/f.js'] }, { read: ['/g.js'] }, { read: ['/f.js'] }]).counts.redundantReads, 1);
});
test('a read after compaction is not a repeat', () => {
  assert.equal(one([{ read: ['/f.js'] }, { compact: true }, { read: ['/f.js'] }]).counts.redundantReads, 0);
});
test('hand-worked session counts', () => {
  const s = one([{ say: 'go' }, { read: ['/big.js'], lines: 400 }, { bash: 'npm test', chars: 9000 }, { bash: 'ls', error: true }, { edit: '/big.js' }, { agent: 'look' }]);
  assert.equal(s.turns, 5);
  assert.equal(s.humans, 1);
  assert.deepEqual([s.counts.toolCalls, s.counts.errors, s.counts.edits, s.counts.delegations, s.counts.wholeReads, s.counts.bigOutputs, s.counts.testRuns], [5, 1, 1, 1, 1, 1, 1]);
});
test('a resumed file that repeats old lines counts them once and starts at the new work', () => {
  const old = log([{ bash: 'a' }, { bash: 'b' }], { at: NOW - 10 * 86400000 });
  const fresh = log([{ bash: 'c' }], { at: NOW });
  const d = home();
  const { utimesSync } = process.getBuiltinModule('node:fs');
  const a = put(d, 'p/a.jsonl', old); utimesSync(a, new Date(NOW - 10 * 86400000), new Date(NOW - 10 * 86400000));
  put(d, 'p/b.jsonl', old + fresh);
  const r = collect({ env: envFor(d), now: Date.now(), days: 3650 });
  assert.equal(r.sessions.reduce((n, s) => n + s.turns, 0), 3);
  assert.equal(r.sessions.find(s => s.turns === 1).first, NOW + 1000);
});
test('subagent logs join their parent session, and reads are not repeats across them', () => {
  const r = get([['p/abc.jsonl', log([{ read: ['/f.js'] }, { edit: '/x.js' }])], ['p/abc/subagents/agent-1.jsonl', log([{ read: ['/f.js'] }, { bash: 'npm test' }])]]);
  assert.equal(r.sessions.length, 1);
  assert.equal(r.sessions[0].turns, 4);
  assert.equal(r.sessions[0].counts.redundantReads, 0);
  assert.equal(r.sessions[0].counts.testRuns, 1);
});
test('broken and empty lines are ignored', () => {
  assert.equal(get([['p/a.jsonl', '\n{not json\n' + log([{ bash: 'a' }]) + '{"type":"assistant"']]).sessions[0].turns, 1);
});
