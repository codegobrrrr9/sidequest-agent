// Finds every Claude Code log (~/.claude/projects) and Antigravity log (~/.gemini/antigravity-cli) and analyses each once. Returns numbers per session; nothing is written here.
import { readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { homedir } from 'node:os';
import { analyze } from './meter.js';
import { listAntigravityLogs, toRows } from './antigravity.js';
import { agentStarted } from './paseo.js';

export const logsRoot = (env = process.env) => join(env.CLAUDE_CONFIG_DIR || join(env.SIDEQUEST_HOME || homedir(), '.claude'), 'projects');

export function listLogs(root, since = 0) {
  const out = [];
  const go = (dir, left) => {
    let names; try { names = readdirSync(dir); } catch { return; }
    for (const n of names) {
      const p = join(dir, n);
      let st; try { st = statSync(p); } catch { continue; }
      if (st.isDirectory()) { if (left > 0) go(p, left - 1); }
      else if (n.endsWith('.jsonl') && st.size > 0 && st.mtimeMs >= since) out.push({ file: p, mtime: st.mtimeMs, size: st.size });
    }
  };
  go(root, 6);
  return out.sort((a, b) => a.mtime - b.mtime);
}

// Subagent logs live at <project>/<session>/subagents/agent-*.jsonl and belong to that session.
export const parentOf = (file) => { const m = file.replace(/\\/g, '/').match(/^(.*)\/subagents\/.+\.jsonl$/); return m ? m[1] : file.replace(/\\/g, '/').replace(/\.jsonl$/, ''); };

function merge(into, s) {
  into.first = Math.min(into.first, s.first); into.last = Math.max(into.last, s.last);
  into.lastEdit = Math.max(into.lastEdit, s.lastEdit); into.lastCheck = Math.max(into.lastCheck, s.lastCheck);
  into.turns += s.turns; into.own += s.own; into.humans += s.humans;
  for (const k of Object.keys(s.counts)) into.counts[k] = (into.counts[k] || 0) + s.counts[k];
  s.hours.forEach((n, h) => { into.hours[h] += n; });
  for (const k of Object.keys(s.top)) into.top[k] = [...new Set([...into.top[k], ...s.top[k]])].slice(0, 3);
}

export function collect({ env = process.env, days = 30, now = Date.now() } = {}) {
  const since = now - days * 86400000;
  const seen = new Set();
  const byId = new Map();
  let skipped = 0, bytes = 0;
  const logs = [...listLogs(logsRoot(env), since), ...listAntigravityLogs(env, since)];
  const byAgents = agentStarted(env);
  for (const l of logs) {
    let r; try { r = analyze([l.file], { seen, rows: l.id && ((raw) => toRows(raw, l.id)) }); } catch { skipped++; continue; }
    if (r.unreadable) { skipped++; continue; }
    bytes += l.size;
    if (!r.turns) continue;
    const s = { first: Date.parse(r.span.first) || l.mtime, last: Date.parse(r.span.last) || l.mtime, turns: r.turns, own: /\/subagents\//.test(l.file.replace(/\\/g, '/')) ? 0 : r.turns, humans: r.humanMessages, lastEdit: r.lastEdit, lastCheck: r.lastCheck, counts: r.counts, hours: r.hours, top: r.top };
    const id = l.id || parentOf(l.file);
    if (byAgents.has(basename(id))) { s.humans = 0; s.hours.fill(0); s.byAgent = true; }
    if (byId.has(id)) merge(byId.get(id), s); else byId.set(id, s);
  }
  return { sessions: [...byId.values()], files: logs.length, skipped, bytes };
}
