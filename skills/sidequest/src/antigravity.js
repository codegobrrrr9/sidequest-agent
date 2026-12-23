// Antigravity agents (the ones Paseo runs) log to ~/.gemini/antigravity-cli/brain/<session>/. This turns such a log into the
// Claude Code row shape, so meter.js counts both kinds of agent with the same rules.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export const antigravityHome = (env = process.env) => join(env.SIDEQUEST_HOME || homedir(), '.gemini');

export function listAntigravityLogs(env = process.env, since = 0) {
  const root = join(antigravityHome(env), 'antigravity-cli', 'brain'), out = [];
  let ids; try { ids = readdirSync(root); } catch { return out; }
  for (const id of ids) {
    const file = join(root, id, '.system_generated', 'logs', 'transcript_full.jsonl');
    let st; try { st = statSync(file); } catch { continue; }
    if (st.size > 0 && st.mtimeMs >= since) out.push({ file, id, mtime: st.mtimeMs, size: st.size });
  }
  return out;
}

function readInput(a) {
  // A byte offset cannot be compared with line ranges: it only repeats an identical read, and is never a whole read.
  if (a.ByteOffset) return { file_path: a.Path, pages: 'byte ' + a.ByteOffset, offset: 1, limit: 1 };
  const start = Number(a.StartLine) || 0, end = Number(a.EndLine) || 0;
  return { file_path: a.Path, offset: start || (end ? 1 : undefined), limit: end ? Math.max(1, end - (start || 1) + 1) : undefined };
}
function toolUse({ name, args }) {
  const a = args || {};
  switch (name) {
    case 'read_file': return ['Read', readInput(a)];
    case 'edit_file': return ['Edit', { file_path: a.Path }];
    case 'write_file': return ['Write', { file_path: a.Path, content: a.Content }];
    case 'run_command': return ['Bash', { command: a.CommandLine }];
    case 'invoke_subagent': return ['Agent', {}];
    case 'call_mcp_tool': return [`mcp__${a.ServerName}__${a.ToolName}`, {}];
    default: return [String(name), {}];
  }
}
// Drop the lines Antigravity puts in front of a result, so sizes and line counts match what the tool returned.
const body = (s) => String(s || '').replace(/^Created At:.*\r?\nCompleted At:.*\r?\n/, '').replace(/^Showing lines .*\r?\n/, '');

export function toRows(raw, id) {
  const rows = [];
  let waiting = []; // calls of the latest turn that have no result yet; results are logged in call order
  for (const line of raw.split('\n')) {
    if (!line) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    const key = `agy:${id}:${o.step_index}`, timestamp = o.created_at;
    if (o.type === 'USER_INPUT') {
      const text = String(o.content || ''), m = text.match(/<USER_REQUEST>\n?([\s\S]*?)\n?<\/USER_REQUEST>/);
      rows.push({ type: 'user', uuid: key, timestamp, message: { content: m ? m[1] : text } });
    } else if (o.type === 'PLANNER_RESPONSE') {
      waiting = [];
      const content = (o.tool_calls || []).map((t, i) => { const [name, input] = toolUse(t); waiting.push(`${key}:${i}`); return { type: 'tool_use', id: `${key}:${i}`, name, input }; });
      if (o.content) content.unshift({ type: 'text', text: o.content });
      rows.push({ type: 'assistant', requestId: key, timestamp, message: { model: o.model, content,
        usage: { input_tokens: o.input_tokens || 0, cache_read_input_tokens: o.cache_read_tokens || 0, output_tokens: o.output_tokens || 0 } } });
    } else if (o.type === 'GENERIC' && waiting.length) {
      rows.push({ type: 'user', timestamp, message: { content: [{ type: 'tool_result', tool_use_id: waiting.shift(), content: body(o.content), is_error: o.status === 'ERROR' || !!o.exit_code }] } });
    } else if (o.type === 'CHECKPOINT') rows.push({ type: 'system', subtype: 'compact_boundary' });
  }
  return rows;
}
