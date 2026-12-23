import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS } from '../skills/sidequest/src/quests.js';
import { totals, rates, statsFor, classFor, levelFor, MIN_TURNS } from '../skills/sidequest/src/character.js';
import { advance, minTurnsFor } from '../skills/sidequest/src/quests.js';
import { NOW } from './helpers.js';

const day = 86400000;
const session = (at, turns, c = {}, lastEdit = 0, lastCheck = 0) => ({ lastEdit, lastCheck, first: at, last: at, turns, humans: 10, hours: Object.assign(new Array(24).fill(0), { 12: 10 }), top: { rereads: [], wholeReads: [], rewrites: [] },
  counts: { toolCalls: 100, errors: 0, edits: 0, delegations: 0, redundantReads: 0, wholeReads: 0, bigOutputs: 0, rewrites: 0, longTurns: 0, testRuns: 0, ...c } });
const fresh = () => ({ version: 1, quests: [], checkins: [] });
const step = (h, sessions, now) => { const t = totals(sessions); return advance(h, sessions, rates(t), t.turns, now); };

test('stats match hand-worked values', () => {
  const t = totals([session(NOW, 200, { toolCalls: 50, errors: 2, edits: 3, delegations: 1, redundantReads: 4, wholeReads: 2, bigOutputs: 6, longTurns: 20, testRuns: 1, ctx: 1000, ctxPast: 250, ctxOutputs: 100, opens: 20, wastedOpens: 6, mistakes: 2 }, 5, 5), session(NOW, 0, {}, 6, 5)]);
  const s = Object.fromEntries(statsFor(rates(t)).map(x => [x.id, x.value]));
  // focus 100-6/20; economy 100-25-10; precision 100-5*(2/150*100); rigor 1 of 2; delegation 1 of 1 session of 50+ turns
  assert.deepEqual(s, { focus: 70, economy: 65, precision: 93, rigor: 50, delegation: 100 });
});
test('too few turns means no class and no quest', () => {
  const t = totals([session(NOW, MIN_TURNS - 1, { redundantReads: 20 })]);
  assert.equal(classFor(t, rates(t), statsFor(rates(t))).id, 'apprentice');
  assert.equal(step(fresh(), [session(NOW, MIN_TURNS - 1, { redundantReads: 20 })], NOW).view, null);
});
test('editing without tests makes a Risk Taker, but not from one or two sessions', () => {
  const cls = (sessions) => { const t = totals(sessions); return classFor(t, rates(t), statsFor(rates(t))).id; };
  const untested = () => session(NOW, 100, {}, 9, 8);
  assert.equal(cls([untested(), untested(), untested()]), 'risktaker');
  assert.notEqual(cls([untested(), untested()]), 'risktaker');
  assert.notEqual(cls([untested(), untested(), session(NOW, 100, {}, 9, 9)]), 'risktaker');
});
test('level comes from cleared quests and check-ins only', () => {
  assert.equal(levelFor({ quests: [{ status: 'cleared' }, { status: 'missed' }], checkins: ['2026-01-01'] }).xp, 110);
});

function started() {
  const h = fresh();
  const before = [session(NOW - day, 100, { redundantReads: 8 })];
  step(h, before, NOW);
  assert.deepEqual([h.quests[0].id, h.quests[0].baseline, h.quests[0].target, h.quests[0].minTurns], ['rereads', 8, 5.6, 63]);
  return { h, before };
}
for (const [name, turns, repeats, want] of [['cleared', 100, 5, 'cleared'], ['missed', 100, 6, 'missed'], ['too quiet', 62, 0, 'nodata']]) {
  test('quest is ' + name, () => {
    const { h, before } = started();
    step(h, [...before, session(NOW + day, turns, { redundantReads: repeats })], NOW + 8 * day);
    assert.equal(h.quests[0].status, want);
  });
}
test('sessions from before the quest do not count towards it', () => {
  const { h, before } = started();
  step(h, before, NOW + 8 * day);
  assert.equal(h.quests[0].status, 'nodata');
});
test('a rare habit needs more turns, so zero events at 50 turns cannot clear it', () => {
  assert.equal(minTurnsFor(0.6), 834);
  const h = { ...fresh(), quests: [{ id: 'rewrites', startedAt: NOW, baseline: 0.6, target: 0.4, minTurns: 834, status: 'active' }] };
  step(h, [session(NOW + day, 50)], NOW + 8 * day);
  assert.equal(h.quests[0].status, 'nodata');
});
test('a cleared quest does not come back on the strength of old weeks', () => {
  const { h, before } = started();
  const after = session(NOW + day, 200, { redundantReads: 0 });
  step(h, [...before, after], NOW + 8 * day);
  step(h, [...before, after], NOW + 9 * day);
  assert.equal(h.quests.filter(q => q.id === 'rereads').length, 1);
});

test('every class has its own 3D figure with eyes, and every part belongs to a group', async () => {
  const { figureModel } = await import('../skills/sidequest/src/figure.js');
  const seen = new Set();
  for (const id of ['apprentice', 'adventurer', 'sniper', 'guardian', 'commander', 'hoarder', 'nightowl', 'risktaker']) {
    const m = figureModel(id);
    assert.equal(m.parts.filter(p => p.g === 'eyes').length, 4, id);
    for (const p of m.parts) { assert.ok(m.groups[p.g], id + ' ' + p.g); assert.match(p.c, /^#[0-9a-f]{6}$/); assert.ok(p.s.every(n => n > 0)); }
    const under = (name) => name === 'hero' || (!!m.groups[name].parent && under(m.groups[name].parent));
    assert.deepEqual(m.parts.filter(p => !under(p.g) && p.p[1] > 1 && Math.abs(p.p[0]) < 5), [], id + ': only the base and things lying on it stay on the ground');
    seen.add(JSON.stringify(m.parts));
  }
  assert.equal(seen.size, 8);
});

test('no held item sinks into the arm, body or head', async () => {
  const { figureModel } = await import('../skills/sidequest/src/figure.js');
  const { clipping } = await import('./clip.js');
  for (const id of ['apprentice', 'adventurer', 'sniper', 'guardian', 'commander', 'hoarder', 'nightowl', 'risktaker']) assert.equal(clipping(figureModel(id)), 0, id);
});

test('delegation: short sessions, subagent turns and agent-started sessions are left out; none is n/a', () => {
  const d = (...ss) => statsFor(rates(totals(ss))).find(x => x.id === 'delegation').value;
  assert.equal(d(session(NOW, 50, { delegations: 1 }), session(NOW, 50), session(NOW, 49), { ...session(NOW, 90), byAgent: true }, { ...session(NOW, 90), own: 20 }), 50);
  assert.equal(d(session(NOW, 49, { delegations: 3 })), null);
});

test('economy: nothing logged is n/a, and does not make a Hoarder', () => {
  const t = totals([session(NOW, 200, { errors: 50, edits: 0 })]), r = rates(t), s = statsFor(r);
  assert.equal(s.find(x => x.id === 'economy').value, null);
  assert.equal(classFor(t, r, s).id, 'adventurer');
});

test('every quest measures something that exists', () => {
  const r = rates(totals([session(NOW, 100, { longTurns: 40 })]));
  for (const q of QUESTS) assert.equal(typeof r[q.metric], 'number', q.id);
  assert.equal(r.longTurnPct, 40);
});
