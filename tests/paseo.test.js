import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { collect } from '../skills/sidequest/src/collect.js';
import { run } from '../skills/sidequest/src/run.js';
import { page } from '../skills/sidequest/src/page.js';
import { addRule } from '../skills/sidequest/src/rule.js';
import { save, historyPath } from '../skills/sidequest/src/history.js';
import { log, put, home, envFor } from './helpers.js';

const ID = '11111111-1111-4111-8111-111111111111', KID = '22222222-2222-4222-8222-222222222222';
const write = (p, text) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); };
const HEAD = 'Created At: 2026-03-20T12:00:00Z\nCompleted At: 2026-03-20T12:00:01Z\n';

// turns: a string is a user message, 'CHECKPOINT' a compaction, an array is one turn of [tool, args, result, extra] calls
function agy(dir, id, turns) {
  let n = 0; const at = Date.now() - 3600000, out = [];
  const push = (o) => out.push(JSON.stringify({ step_index: n, status: 'DONE', created_at: new Date(at + 1000 * n++).toISOString(), ...o }));
  for (const t of turns) {
    if (t === 'CHECKPOINT') { push({ type: 'CHECKPOINT', content: '' }); continue; }
    if (typeof t === 'string') { push({ type: 'USER_INPUT', content: `<USER_REQUEST>\n${t}\n</USER_REQUEST>\n<ADDITIONAL_METADATA>\nx\n</ADDITIONAL_METADATA>` }); continue; }
    push({ type: 'PLANNER_RESPONSE', model: 'gemini', input_tokens: 10, cache_read_tokens: t.ctx || 0, output_tokens: 5, tool_calls: t.map(([name, args]) => ({ name, args })) });
    for (const [, , result = 'OK', extra] of t) push({ type: 'GENERIC', content: HEAD + result, ...extra });
  }
  write(join(dir, '.gemini/antigravity-cli/brain', id, '.system_generated/logs/transcript_full.jsonl'), out.join('\n') + '\n');
}
const record = (dir, sessionId, labels) => write(join(dir, '.paseo/agents/p', sessionId.slice(-40).replace(/\W/g, '') + '.json'), JSON.stringify({ persistence: { sessionId }, labels }));
const lines = (n) => `Showing lines 1-${n} of ${n}\n` + Array(n).fill('x').join('\n');
const sessions = (d) => collect({ env: envFor(d) }).sessions;
const one = (turns) => { const d = home(); agy(d, ID, turns); return sessions(d)[0]; };

test('hand-worked Antigravity session counts', () => {
  const long = [['run_command', { CommandLine: 'npm test' }, 'y'.repeat(9000), { exit_code: 0 }]]; long.ctx = 150000;
  const s = one(['go', [['read_file', { Path: '/big.js' }, lines(400)], ['edit_file', { Path: '/big.js' }]], long,
    [['run_command', { CommandLine: 'false' }, '', { exit_code: 1 }], ['read_file', { Path: '/none' }, 'no file', { status: 'ERROR' }]],
    [['invoke_subagent', {}], ['call_mcp_tool', { ServerName: 'paseo', ToolName: 'create_agent' }], ['call_mcp_tool', { ServerName: 'paseo', ToolName: 'list_agents' }]]]);
  assert.equal(s.turns, 4); assert.equal(s.humans, 1);
  assert.deepEqual(s.counts, { toolCalls: 8, errors: 2, edits: 1, delegations: 2, redundantReads: 0, wholeReads: 1, bigOutputs: 1, rewrites: 0, longTurns: 1, testRuns: 1, opens: 1, wastedOpens: 1, mistakes: 2, ctx: 150040, ctxPast: 10, ctxOutputs: 20, noise: 1, ctxNoise: 20, ctxAgain: 0, ctxWhole: 220, ctxRewrites: 0 });
});
test('Antigravity reads: 299 lines is not a whole read; ranges, edits, checkpoints and byte offsets', () => {
  const read = (a, r) => [['read_file', { Path: '/f.js', ...a }, r]];
  assert.equal(one([read({}, lines(299))]).counts.wholeReads, 0);
  assert.equal(one([read({ StartLine: 1, EndLine: 50 }), read({ StartLine: 51, EndLine: 90 })]).counts.redundantReads, 0);
  assert.equal(one([read({ StartLine: 1, EndLine: 50 }), read({ StartLine: 50 })]).counts.redundantReads, 1);
  assert.equal(one([read({}), [['edit_file', { Path: '/f.js' }]], read({})]).counts.redundantReads, 0);
  assert.equal(one([read({}), 'CHECKPOINT', read({})]).counts.redundantReads, 0);
  assert.equal(one([read({ ByteOffset: 10 }, lines(400)), read({ ByteOffset: 99 })]).counts.redundantReads, 0);
});
test('a turn cut off before its results does not shift later results', () => {
  const cut = [['read_file', { Path: '/a' }]], d = home();
  agy(d, ID, [cut, [['run_command', { CommandLine: 'x' }, 'bad', { exit_code: 2 }]]]);
  const f = join(d, '.gemini/antigravity-cli/brain', ID, '.system_generated/logs/transcript_full.jsonl');
  write(f, readFileSync(f, 'utf8').split('\n').filter((_, i) => i !== 1).join('\n'));
  assert.deepEqual([sessions(d)[0].counts.toolCalls, sessions(d)[0].counts.errors], [1, 1]);
});
test('prompts from other Paseo agents are not your messages, for either kind of agent', () => {
  const d = home(), turn = [['run_command', { CommandLine: 'x' }]];
  agy(d, ID, ['mine', turn]); agy(d, KID, ['from an agent', turn]);
  put(d, 'p/33333333-3333-4333-8333-333333333333.jsonl', log([{ say: 'from an agent' }, { bash: 'x' }]));
  put(d, 'p/44444444-4444-4444-8444-444444444444.jsonl', log([{ say: 'mine' }, { bash: 'x' }]));
  const wrap = (id) => `plugin:{"version":1,"data":{"sessionId":"${id}"}}`;
  record(d, wrap(ID), {}); record(d, wrap(KID), { 'paseo.parent-agent-id': 'x' });
  record(d, '33333333-3333-4333-8333-333333333333', { 'paseo.parent-agent-id': 'x' });
  const all = collect({ env: envFor(d), days: 3650 }).sessions, sum = (f) => all.reduce((n, s) => n + f(s), 0);
  assert.equal(all.length, 4); assert.equal(sum(s => s.turns), 4);
  assert.equal(sum(s => s.humans), 2); assert.equal(sum(s => s.hours.reduce((a, b) => a + b)), 2);
});
test('nothing private from an Antigravity log leaves the local report', () => {
  const d = home(), turns = ['MARKPROMPT'];
  for (let i = 0; i < 60; i++) turns.push([['read_file', { Path: '/MARKPATH/MARKFILE.js' }, lines(400)], ['run_command', { CommandLine: 'echo MARKCMD' }, 'MARKOUT']]);
  agy(d, ID, turns);
  const { model, historyFile } = run({ env: envFor(d) });
  assert.ok(model.quest);
  assert.doesNotMatch(JSON.stringify(model.share) + readFileSync(historyFile, 'utf8'), /MARK/);
  assert.doesNotMatch(page(model), /MARKPROMPT|MARKCMD|MARKPATH|MARKOUT/);
});
test('with Antigravity present the rule reaches both agents, once', () => {
  const d = home(), env = envFor(d), has = (p) => existsSync(join(d, p)) && readFileSync(join(d, p), 'utf8').split('sidequest:start').length - 1;
  mkdirSync(join(d, '.gemini/antigravity-cli'), { recursive: true });
  save(historyPath(env), { quests: [{ id: 'rereads', startedAt: 1, status: 'active' }], checkins: [] });
  addRule({ dir: d, env }); assert.equal(addRule({ dir: d, env }).changed, false);
  assert.deepEqual([has('CLAUDE.md'), has('AGENTS.md')], [1, 1]);
  addRule({ global: true, env }); assert.equal(addRule({ global: true, env }).changed, false);
  assert.deepEqual([has('.claude/CLAUDE.md'), has('.gemini/config/rules/sidequest.md')], [1, 1]);
  assert.match(readFileSync(join(d, '.gemini/config/rules/sidequest.md'), 'utf8'), /^---\ntrigger: always_on\n/);
  write(join(d, 'p/CLAUDE.md'), '@AGENTS.md\n');
  addRule({ dir: join(d, 'p'), env });
  assert.deepEqual([has('p/CLAUDE.md'), has('p/AGENTS.md')], [0, 1]);
});
