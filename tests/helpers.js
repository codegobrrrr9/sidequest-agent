// Builds throwaway Claude Code logs in a temp home.
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

export const NOW = Date.parse('2026-03-20T12:00:00Z');
export const home = () => mkdtempSync(join(tmpdir(), 'sidequest-'));
let n = 0;

// steps: {say}, {read:[path, offset, limit], lines}, {edit:path}, {bash:cmd, chars, error}, {agent}, {compact}
export function log(steps, { at = NOW - 3600000 } = {}) {
  const out = [];
  let t = at;
  const push = (o) => out.push(JSON.stringify({ uuid: 'u' + (++n), timestamp: new Date(t += 1000).toISOString(), ...o }));
  for (const s of steps) {
    if (s.say) { push({ type: 'user', message: { content: s.say } }); continue; }
    if (s.compact) { push({ type: 'system', subtype: 'compact_boundary' }); continue; }
    const id = 't' + (++n);
    const [name, input] = s.read ? ['Read', { file_path: s.read[0], offset: s.read[1], limit: s.read[2] }]
      : s.edit ? ['Edit', { file_path: s.edit }] : s.bash ? ['Bash', { command: s.bash }] : ['Agent', { prompt: s.agent }];
    push({ type: 'assistant', requestId: 'req' + n, message: { model: 'claude-sonnet-5', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'tool_use', id, name, input }] } });
    const text = s.lines ? Array(s.lines).fill('x').join('\n') : 'y'.repeat(s.chars || 2);
    push({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: text, is_error: !!s.error }] } });
  }
  return out.join('\n') + '\n';
}

export function put(dir, rel, text) {
  const p = join(dir, '.claude', 'projects', rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
  return p;
}
export const envFor = (dir) => ({ SIDEQUEST_HOME: dir });
