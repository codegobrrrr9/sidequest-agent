// Puts it together: collect -> totals -> stats and class -> quest and history -> model for the page.
import { collect } from './collect.js';
import { totals, rates, statsFor, classFor, levelFor, MIN_TURNS } from './character.js';
import { advance, QUESTS } from './quests.js';
import { historyPath, load, save } from './history.js';
import { shareData } from './card.js';

export function build(sessions, history, { days = 30, now = Date.now() } = {}) {
  const t = totals(sessions), r = rates(t), stats = statsFor(r);
  const { view, finished } = advance(history, sessions, r, t.turns, now);
  const info = (id) => QUESTS.find(q => q.id === id);
  let quest = null;
  if (view) {
    const q = info(view.id);
    const names = q.files ? [...new Set(sessions.flatMap(s => s.top[q.files]))].slice(0, 3) : [];
    quest = { title: q.title, unit: q.unit, rule: q.rule, baseline: view.baseline, target: view.target, soFar: view.soFar, turnsSoFar: view.turnsSoFar, daysLeft: view.daysLeft, chatsSoFar: view.chatsSoFar, minTurns: view.minTurns, showTurns: view.showTurns, minChats: view.minChats, files: names };
  }
  const log = history.quests.filter(q => q.status !== 'active').slice().reverse().map(q => ({ title: info(q.id)?.title || q.id, status: q.status, baseline: q.baseline, target: q.target, result: q.result ?? null, when: new Date(q.endedAt || q.startedAt).toLocaleDateString('en-CA'), isNew: q === finished }));
  const model = { days, cls: classFor(t, r, stats), level: levelFor(history), stats, quest, log, totals: { sessions: t.sessions, turns: t.turns, humans: t.humans, toolCalls: t.toolCalls, errors: t.errors, mistakes: t.mistakes, opens: t.opens, wastedOpens: t.wastedOpens, redundantReads: t.redundantReads, wholeReads: t.wholeReads, bigOutputs: t.bigOutputs, rewrites: t.rewrites, longTurns: t.longTurns, pastPct: Math.round(r.pastPct ?? 0), outputsPct: Math.round(r.outputsPct ?? 0), editSessions: t.editSessions, testedSessions: t.testedSessions, delegations: t.delegations, bigSessions: t.bigSessions, sharedSessions: t.sharedSessions }, minTurns: MIN_TURNS };
  model.share = shareData(model);
  return model;
}

export function run({ env = process.env, days = 30, now = Date.now() } = {}) {
  const got = collect({ env, days, now });
  const path = historyPath(env);
  const history = load(path);
  const model = build(got.sessions, history, { days, now });
  if (got.sessions.length) save(path, history);
  return { model, got, historyFile: path };
}

export function demo() {
  const now = Date.parse('2026-01-20T12:00:00Z'), day = 86400000;
  const session = (ago, extra, repeats = 9) => ({ lastEdit: 1, lastCheck: extra ? 2 : 0, first: now - ago * day, last: now - ago * day + 3600000, turns: 140, humans: 12, hours: Object.assign(new Array(24).fill(0), { 10: 5, 15: 7 }), top: { rereads: ['app.js', 'routes.js'], wholeReads: ['server.js'], rewrites: [] },
    counts: { toolCalls: 120, errors: 4, edits: 20, delegations: 1, redundantReads: repeats, wholeReads: 2, bigOutputs: 2, rewrites: 0, longTurns: 6, testRuns: extra ? 3 : 0, ctx: 1e7, ctxPast: 4e5, ctxOutputs: 12e5, opens: 40, wastedOpens: repeats, mistakes: 3 } });
  const sessions = [session(20, true), session(12, false), session(3, true, 5), session(1, true, 4)];
  const history = { version: 1, checkins: ['2026-01-05', '2026-01-12'], quests: [
    { id: 'big-outputs', startedAt: now - 15 * day, baseline: 3.1, target: 2.2, status: 'cleared', result: 1.4, endedAt: now - 8 * day },
    { id: 'rereads', startedAt: now - 4 * day, baseline: 6.4, target: 4.5, minTurns: 200, showTurns: 200, minChats: 2, v: 2, status: 'active' }] };
  return { ...build(sessions, history, { now }), isDemo: true };
}
