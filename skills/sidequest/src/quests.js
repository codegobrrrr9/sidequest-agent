// One quest at a time. A quest is judged after 7 days, only on sessions that started after it did.
import { readFileSync, readdirSync } from 'node:fs';
import { totals, rates, MIN_TURNS } from './character.js';

const dir = new URL('../quests/', import.meta.url);
export const QUESTS = readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
export const QUEST_DAYS = 7;
const day = 86400000;
const round = (n) => Math.round(n * 10) / 10;

// About five expected events at the starting rate, so zero events is unlikely to be luck.
export const minTurnsFor = (baseline) => Math.max(MIN_TURNS, Math.ceil(500 / baseline));

// A quest that ran before is measured only on sessions since it last started, so old habits cannot return as a new baseline.
function ratesFor(q, sessions, history, r) {
  const last = Math.max(0, ...history.quests.filter(x => x.id === q.id).map(x => x.startedAt));
  if (!last) return r;
  const t = totals(sessions.filter(s => s.first >= last));
  return t.turns >= MIN_TURNS ? rates(t) : null;
}

export function pickQuest(r, sessions, history, avoid = null) {
  const ranked = QUESTS.map(q => { const own = ratesFor(q, sessions, history, r); return { q, baseline: own ? own[q.metric] : 0, score: own ? own[q.metric] / q.worry : 0 }; }).filter(x => x.score > 1).sort((a, b) => b.score - a.score);
  return ranked.find(x => x.q.id !== avoid) || ranked[0] || null;
}

function progress(entry, sessions) {
  const q = QUESTS.find(x => x.id === entry.id);
  const t = totals(sessions.filter(s => s.first >= entry.startedAt));
  return { turns: t.turns, value: q && t.turns ? round(rates(t)[q.metric]) : null };
}

// Mutates and returns history. `sessions` is the current window, `r` its rates.
export function advance(history, sessions, r, turns, now = Date.now()) {
  const today = new Date(now).toLocaleDateString('en-CA');
  if (!history.checkins.includes(today)) history.checkins.push(today);
  let active = history.quests.find(q => q.status === 'active');
  let view = null, finished = null;
  if (active && !QUESTS.some(q => q.id === active.id)) { active.status = 'nodata'; active = null; }
  if (active) {
    const p = progress(active, sessions);
    if (now - active.startedAt >= QUEST_DAYS * day) {
      active.status = p.turns < (active.minTurns || MIN_TURNS) ? 'nodata' : p.value <= active.target ? 'cleared' : 'missed';
      active.result = p.value; active.turns = p.turns; active.endedAt = now;
      finished = active; active = null;
    } else view = { ...active, soFar: p.value, turnsSoFar: p.turns, daysLeft: Math.ceil((active.startedAt + QUEST_DAYS * day - now) / day) };
  }
  if (!active && turns >= MIN_TURNS) {
    const pick = pickQuest(r, sessions, history, finished && finished.status === 'cleared' ? finished.id : null);
    if (pick) {
      const baseline = round(pick.baseline);
      const entry = { id: pick.q.id, startedAt: now, baseline, target: round(baseline * 0.7), minTurns: minTurnsFor(baseline), status: 'active' };
      history.quests.push(entry);
      view = { ...entry, soFar: null, turnsSoFar: 0, daysLeft: QUEST_DAYS };
    }
  }
  return { history, view, finished };
}
