// One quest at a time. A quest is judged after 7 days, only on sessions that started after it did.
import { readFileSync, readdirSync } from 'node:fs';
import { totals, rates, MIN_TURNS } from './character.js';

const dir = new URL('../quests/', import.meta.url);
export const QUESTS = readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
export const QUEST_DAYS = 7;
const day = 86400000;
const round = (n) => Math.round(n * 10) / 10;

const VERSION = 2; // quests measured another way are dropped, not judged
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Your normal week, from the logs before the quest. A quarter of it must be in before "so far" is shown, half before it is judged.
// About five expected events at the starting rate are needed too, so zero events is unlikely to be luck.
export function needs(baseline, sessions, now) {
  const active = sessions.filter(s => s.turns), weeks = Math.max(1, (now - Math.min(now, ...active.map(s => s.first))) / (7 * day));
  const turns = active.reduce((n, s) => n + s.turns, 0) / weeks, rare = Math.ceil(500 / baseline);
  return { showTurns: Math.max(200, rare, Math.round(turns / 4)), minTurns: Math.max(200, rare, Math.round(turns / 2)), minChats: clamp(Math.ceil(active.length / weeks / 4), 5, 20) };
}

// 1.5 standard deviations of your last four weeks below the baseline: at least a 30% cut, at most 50%.
export function targetFor(q, baseline, sessions, now) {
  const weeks = [0, 1, 2, 3].map(w => totals(sessions.filter(s => s.first >= now - (w + 1) * 7 * day && s.first < now - w * 7 * day))).filter(t => t.turns >= 200).map(t => rates(t)[q.metric]);
  if (weeks.length < 2) return baseline * 0.7;
  const mean = weeks.reduce((a, b) => a + b, 0) / weeks.length, sd = Math.sqrt(weeks.reduce((a, b) => a + (b - mean) ** 2, 0) / (weeks.length - 1));
  return clamp(baseline - 1.5 * sd, baseline * 0.5, baseline * 0.7);
}

// A quest that ran before is measured only on sessions since it last started, so old habits cannot return as a new baseline.
function ratesFor(q, sessions, history, r) {
  const last = Math.max(0, ...history.quests.filter(x => x.id === q.id && x.status !== 'replaced').map(x => x.startedAt));
  if (!last) return r;
  const t = totals(sessions.filter(s => s.first >= last));
  return t.turns >= MIN_TURNS ? rates(t) : null;
}

export function pickQuest(r, sessions, history, avoid = null) {
  const ranked = QUESTS.map(q => { const own = ratesFor(q, sessions, history, r); return { q, baseline: own ? own[q.metric] : 0, score: own ? own[q.metric] / q.worry : 0, cost: own ? own[q.cost] || 0 : 0 }; }).filter(x => x.score > 1).sort((a, b) => b.cost - a.cost || b.score - a.score); // the habit that takes up most context first
  return ranked.find(x => x.q.id !== avoid) || ranked[0] || null;
}

function progress(entry, sessions) {
  const q = QUESTS.find(x => x.id === entry.id);
  const t = totals(sessions.filter(s => s.first >= entry.startedAt));
  return { turns: t.turns, chats: sessions.filter(s => s.first >= entry.startedAt && s.turns).length, value: q && t.turns ? round(rates(t)[q.metric]) : null };
}

// Mutates and returns history. `sessions` is the current window, `r` its rates.
export function advance(history, sessions, r, turns, now = Date.now()) {
  const today = new Date(now).toLocaleDateString('en-CA');
  if (!history.checkins.includes(today)) history.checkins.push(today);
  let active = history.quests.find(q => q.status === 'active');
  let view = null, finished = null;
  if (active && active.v !== VERSION && QUESTS.some(q => q.id === active.id)) { active.status = 'replaced'; active.endedAt = now; active = null; }
  if (active && !QUESTS.some(q => q.id === active.id)) { active.status = 'nodata'; active = null; }
  if (active) {
    const p = progress(active, sessions);
    if (now - active.startedAt >= QUEST_DAYS * day) {
      active.status = p.turns < active.minTurns || p.chats < active.minChats ? 'nodata' : p.value <= active.target ? 'cleared' : 'missed';
      active.result = p.value; active.turns = p.turns; active.endedAt = now;
      finished = active; active = null;
    } else view = { ...active, soFar: p.turns < active.showTurns || p.chats < active.minChats ? null : p.value, turnsSoFar: p.turns, chatsSoFar: p.chats, daysLeft: Math.ceil((active.startedAt + QUEST_DAYS * day - now) / day) };
  }
  if (!active && turns >= MIN_TURNS) {
    const pick = pickQuest(r, sessions, history, finished && finished.status === 'cleared' ? finished.id : null);
    if (pick) {
      const baseline = round(pick.baseline);
      const entry = { id: pick.q.id, startedAt: now, baseline, target: round(targetFor(pick.q, baseline, sessions, now)), ...needs(baseline, sessions, now), v: VERSION, status: 'active' };
      history.quests.push(entry);
      view = { ...entry, soFar: null, turnsSoFar: 0, chatsSoFar: 0, daysLeft: QUEST_DAYS };
    }
  }
  return { history, view, finished };
}
