// Sums sessions into totals, then stats, class and level. Pure functions.
const KEYS = ['toolCalls', 'errors', 'edits', 'delegations', 'redundantReads', 'wholeReads', 'bigOutputs', 'rewrites', 'longTurns', 'testRuns', 'ctx', 'ctxPast', 'ctxOutputs', 'opens', 'wastedOpens', 'mistakes', 'noise', 'ctxNoise', 'ctxAgain', 'ctxWhole', 'ctxRewrites'];
export const MIN_TURNS = 50;
export const BIG_SESSION = 50; // turns of its own, subagents' turns left out

export function totals(sessions) {
  const t = { sessions: sessions.length, turns: 0, humans: 0, editSessions: 0, testedSessions: 0, bigSessions: 0, sharedSessions: 0, hours: new Array(24).fill(0) };
  for (const k of KEYS) t[k] = 0;
  for (const s of sessions) {
    t.turns += s.turns; t.humans += s.humans;
    for (const k of KEYS) t[k] += s.counts[k] || 0;
    s.hours.forEach((n, h) => { t.hours[h] += n; });
    if (s.lastEdit) { t.editSessions++; if (s.lastCheck >= s.lastEdit) t.testedSessions++; }
    if (!s.byAgent && (s.own ?? s.turns) >= BIG_SESSION) { t.bigSessions++; if (s.counts.delegations) t.sharedSessions++; }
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
    longTurnPct: per100(t.longTurns, t.turns), // the long-sessions quest uses this
    noisePer100: per100(t.noise, t.turns),
    // what each habit takes up, as % of all context sent; quests are picked by these
    noiseCost: per100(t.ctxNoise, t.ctx), againCost: per100(t.ctxAgain, t.ctx), wholeCost: per100(t.ctxWhole, t.ctx), rewriteCost: per100(t.ctxRewrites, t.ctx), pastCost: per100(t.ctxPast, t.ctx),
    wastedPct: t.opens ? (100 * t.wastedOpens) / t.opens : null,
    pastPct: t.ctx ? (100 * t.ctxPast) / t.ctx : null,
    outputsPct: t.ctx ? (100 * t.ctxOutputs) / t.ctx : null,
    mistakePct: t.toolCalls ? (100 * t.mistakes) / t.toolCalls : 0,
    delegationPct: t.bigSessions ? (100 * t.sharedSessions) / t.bigSessions : null,
    testedPct: t.editSessions ? (100 * t.testedSessions) / t.editSessions : null,
    nightPct: t.humans ? (100 * [22, 23, 0, 1, 2, 3, 4].reduce((a, h) => a + t.hours[h], 0)) / t.humans : 0,
  };
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
export const STATS = [
  { id: 'focus', name: 'Focus', formula: '100 - (% of file opens that were wasted: lines mostly already in context and unchanged, or a whole code file of 300+ lines)', calc: (r) => r.wastedPct === null ? null : clamp(100 - r.wastedPct) },
  { id: 'economy', name: 'Economy', formula: '100 - (% of all context sent that was past 150K in a chat) - (% that was command outputs over 8K characters, estimated)', calc: (r) => r.pastPct === null ? null : clamp(100 - r.pastPct - r.outputsPct) },
  { id: 'precision', name: 'Precision', formula: '100 - 5 x (% of actions that failed by mistake: not failing tests, empty searches or things you declined) - 10 x (large rewrites, per 100 turns)', calc: (r) => clamp(100 - 5 * r.mistakePct - 10 * r.rewritesPer100) },
  { id: 'rigor', name: 'Rigor', formula: '% of sessions that changed code (not notes or scratch files) and ran a test or check after the last change', calc: (r) => r.testedPct === null ? null : clamp(r.testedPct) },
  { id: 'delegation', name: 'Delegation', formula: `% of sessions of ${BIG_SESSION}+ turns, not started by another agent, that handed work to another agent`, calc: (r) => r.delegationPct === null ? null : clamp(r.delegationPct) },
];
export const statsFor = (r) => STATS.map(s => ({ id: s.id, name: s.name, value: s.calc(r), formula: s.formula }));

export function classFor(t, r, stats) {
  const v = Object.fromEntries(stats.map(s => [s.id, s.value]));
  if (t.turns < MIN_TURNS) return { id: 'apprentice', name: 'Apprentice', why: `Fewer than ${MIN_TURNS} turns logged, so no class yet.` };
  if (r.nightPct >= 40) return { id: 'nightowl', name: 'Night Owl', why: `${Math.round(r.nightPct)}% of your messages were sent between 10 pm and 5 am.` };
  if (v.rigor !== null && t.editSessions >= 3 && v.rigor <= 20) return { id: 'risktaker', name: 'Risk Taker', why: `Only ${t.testedSessions} of ${t.editSessions} sessions that changed code checked it afterwards.` };
  if (v.focus !== null && v.focus >= 75 && v.precision >= 75) return { id: 'sniper', name: 'Sniper', why: `Focus ${v.focus} and Precision ${v.precision}: you read little twice and miss rarely.` };
  if (v.rigor !== null && v.rigor >= 70) return { id: 'guardian', name: 'Guardian', why: `${v.rigor}% of your sessions that changed code checked it afterwards.` };
  if (v.delegation !== null && v.delegation >= 60) return { id: 'commander', name: 'Commander', why: `${v.delegation}% of your bigger sessions handed work to another agent.` };
  if ((v.focus !== null && v.focus < 40) || (v.economy !== null && v.economy < 40)) return { id: 'hoarder', name: 'Hoarder', why: `Focus ${v.focus ?? 'n/a'} and Economy ${v.economy ?? 'n/a'}: a lot goes into context.` };
  return { id: 'adventurer', name: 'Adventurer', why: 'No single habit stands out.' };
}

export function levelFor(history) {
  const cleared = history.quests.filter(q => q.status === 'cleared').length;
  const xp = cleared * 100 + history.checkins.length * 10;
  return { level: 1 + Math.floor(xp / 100), xp, into: xp % 100, cleared, checkins: history.checkins.length };
}
