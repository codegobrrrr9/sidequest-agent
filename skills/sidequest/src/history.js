// The only file this tool keeps: quest numbers and check-in dates. Rebuilt field by field, so nothing else can ride along.
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';

export const historyPath = (env = process.env) => join(env.SIDEQUEST_HOME || homedir(), '.sidequest-agent', 'history-v2.json');
// Version 0.1 keeps its own history.json. It is read once to carry levels and the quest log over, and never written, so 0.1 still works.
const older = (path) => join(dirname(path), 'history.json');
const empty = () => ({ version: 1, quests: [], checkins: [] });
const FIELDS = ['id', 'startedAt', 'baseline', 'target', 'minTurns', 'showTurns', 'minChats', 'v', 'status', 'result', 'turns', 'endedAt'];

export function clean(h) {
  if (!h || !Array.isArray(h.quests) || !Array.isArray(h.checkins)) return empty();
  return {
    version: 1,
    quests: h.quests.filter(q => q && typeof q.id === 'string').map(q => Object.fromEntries(FIELDS.filter(k => q[k] !== undefined).map(k => [k, q[k]]))),
    checkins: h.checkins.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)),
  };
}
export function load(path) {
  let raw; try { raw = readFileSync(path, 'utf8'); }
  catch { try { return clean(JSON.parse(readFileSync(older(path), 'utf8'))); } catch { return empty(); } }
  try { return clean(JSON.parse(raw)); }
  catch { try { renameSync(path, path + '.broken'); } catch {} return empty(); }
}
export function save(path, h) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(clean(h), null, 1));
}
