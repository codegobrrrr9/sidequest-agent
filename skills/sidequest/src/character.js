// Sums sessions into totals, then stats, class and level. Pure functions.
const KEYS = ['toolCalls', 'errors', 'edits', 'delegations', 'redundantReads', 'wholeReads', 'bigOutputs', 'rewrites', 'longTurns', 'testRuns'];
export const MIN_TURNS = 50;

export function totals(sessions) {
  const t = { sessions: sessions.length, turns: 0, humans: 0, editSessions: 0, testedSessions: 0, hours: new Array(24).fill(0) };
  for (const k of KEYS) t[k] = 0;
  for (const s of sessions) {
    t.turns += s.turns; t.humans += s.humans;
    for (const k of KEYS) t[k] += s.counts[k] || 0;
    s.hours.forEach((n, h) => { t.hours[h] += n; });
    if (s.counts.edits) { t.editSessions++; if (s.counts.testRuns) t.testedSessions++; }
  }
  return t;
}

const per100 = (n, turns) => turns ? (100 * n) / turns : 0;
export function rates(t) {
  return {
    rereadsPer100: per100(t.redundantReads, t.turns),
    wholeReadsPer100: per100(t.wholeReads, t.turns),
    bigOutputsPer100: per100(t.bigOutputs, t.turns),
    rewritesPer100: per100(t.rewrites, t.turns),
    longTurnPct: per100(t.longTurns, t.turns),
    errorPct: t.toolCalls ? (100 * t.errors) / t.toolCalls : 0,
    delegationPct: t.toolCalls ? (100 * t.delegations) / t.toolCalls : 0,
    testedPct: t.editSessions ? (100 * t.testedSessions) / t.editSessions : null,
    nightPct: t.humans ? (100 * [22, 23, 0, 1, 2, 3, 4].reduce((a, h) => a + t.hours[h], 0)) / t.humans : 0,
  };
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
export const STATS = [
  { id: 'focus', name: 'Focus', formula: '100 - 10 x (reads of lines already in context and unchanged + whole reads of 300+ lines, per 100 turns)', calc: (r) => clamp(100 - 10 * (r.rereadsPer100 + r.wholeReadsPer100)) },
  { id: 'economy', name: 'Economy', formula: '100 - 10 x (command outputs over 8K characters, per 100 turns) - 0.5 x (% of turns past 150K context)', calc: (r) => clamp(100 - 10 * r.bigOutputsPer100 - 0.5 * r.longTurnPct) },
  { id: 'precision', name: 'Precision', formula: '100 - 5 x (% of tool calls that failed) - 10 x (large rewrites, per 100 turns)', calc: (r) => clamp(100 - 5 * r.errorPct - 10 * r.rewritesPer100) },
  { id: 'rigor', name: 'Rigor', formula: '% of sessions with edits that also ran tests', calc: (r) => r.testedPct === null ? null : clamp(r.testedPct) },
  { id: 'delegation', name: 'Delegation', formula: '20 x (% of tool calls that started a subagent)', calc: (r) => clamp(20 * r.delegationPct) },
];
export const statsFor = (r) => STATS.map(s => ({ id: s.id, name: s.name, value: s.calc(r), formula: s.formula }));

export function classFor(t, r, stats) {
  const v = Object.fromEntries(stats.map(s => [s.id, s.value]));
  if (t.turns < MIN_TURNS) return { id: 'apprentice', name: 'Apprentice', why: `Fewer than ${MIN_TURNS} turns logged, so no class yet.` };
  if (r.nightPct >= 40) return { id: 'nightowl', name: 'Night Owl', why: `${Math.round(r.nightPct)}% of your messages were sent between 10 pm and 5 am.` };
  if (v.rigor !== null && t.editSessions >= 3 && v.rigor <= 20) return { id: 'risktaker', name: 'Risk Taker', why: `Only ${t.testedSessions} of ${t.editSessions} editing sessions ran tests.` };
  if (v.focus >= 75 && v.precision >= 75) return { id: 'sniper', name: 'Sniper', why: `Focus ${v.focus} and Precision ${v.precision}: you read little twice and miss rarely.` };
  if (v.rigor !== null && v.rigor >= 70) return { id: 'guardian', name: 'Guardian', why: `${v.rigor}% of your editing sessions ran tests.` };
  if (v.delegation >= 60) return { id: 'commander', name: 'Commander', why: `${r.delegationPct.toFixed(1)}% of tool calls started a subagent.` };
  if (v.focus < 40 || v.economy < 40) return { id: 'hoarder', name: 'Hoarder', why: `Focus ${v.focus} and Economy ${v.economy}: a lot goes into context.` };
  return { id: 'adventurer', name: 'Adventurer', why: 'No single habit stands out.' };
}

export function levelFor(history) {
  const cleared = history.quests.filter(q => q.status === 'cleared').length;
  const xp = cleared * 100 + history.checkins.length * 10;
  return { level: 1 + Math.floor(xp / 100), xp, into: xp % 100, cleared, checkins: history.checkins.length };
}
