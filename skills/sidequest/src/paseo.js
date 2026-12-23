// Paseo keeps one record per agent. The only thing read from them is which sessions were started by another agent:
// the prompts in those came from an agent, so they are not the user's own messages.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/;

export function agentStarted(env = process.env) {
  const root = join(env.PASEO_HOME || join(env.SIDEQUEST_HOME || homedir(), '.paseo'), 'agents'), ids = new Set();
  let names; try { names = readdirSync(root, { recursive: true }); } catch { return ids; }
  for (const n of names) {
    if (!n.endsWith('.json')) continue;
    let d; try { d = JSON.parse(readFileSync(join(root, n), 'utf8')); } catch { continue; }
    const id = String(d?.persistence?.sessionId || '').match(UUID);
    if (id && d.labels?.['paseo.parent-agent-id']) ids.add(id[0]);
  }
  return ids;
}
