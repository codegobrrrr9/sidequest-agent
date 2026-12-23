// Puts the active quest's rule into CLAUDE.md, and where Antigravity is used into the file it reads too, inside markers, so a new quest replaces the old one and nothing else changes.
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { QUESTS } from './quests.js';
import { historyPath, load } from './history.js';
import { antigravityHome } from './antigravity.js';

const START = '<!-- sidequest:start -->', END = '<!-- sidequest:end -->';

const read = (file) => { try { return readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; return ''; } };
const real = (file) => { try { return realpathSync(file); } catch { return file; } };

function targets({ global, dir, env }) {
  const agy = antigravityHome(env), both = existsSync(join(agy, 'antigravity-cli'));
  if (global) {
    const claude = join(env.CLAUDE_CONFIG_DIR || join(env.SIDEQUEST_HOME || homedir(), '.claude'), 'CLAUDE.md');
    return both ? [claude, join(agy, 'config', 'rules', 'sidequest.md')] : [claude];
  }
  const claude = resolve(dir, 'CLAUDE.md'), agents = resolve(dir, 'AGENTS.md');
  if (!both) return [claude];
  // One file is enough when CLAUDE.md is a link to AGENTS.md or imports it.
  if (real(claude) === real(agents) || /^@(\.\/)?AGENTS\.md\s*$/m.test(read(claude))) return [agents];
  return [claude, agents];
}

function write(file, quest) {
  let text = read(file);
  if (!text && file.endsWith('sidequest.md')) text = '---\ntrigger: always_on\ndescription: "Current Sidequest rule"\n---\n';
  const before = text;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const block = [START, '## Current quest: ' + quest.title, quest.rule, END].join(eol);
  const a = text.indexOf(START), b = text.indexOf(END);
  const next = a >= 0 && b > a ? text.slice(0, a) + block + text.slice(b + END.length)
    : text + (text && !text.endsWith('\n') ? eol : '') + (text ? eol : '') + block + eol;
  if (next !== before) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, next); }
  return { file, changed: next !== before };
}

export function addRule({ global = false, dir = process.cwd(), env = process.env } = {}) {
  const active = load(historyPath(env)).quests.find(q => q.status === 'active');
  const quest = active && QUESTS.find(q => q.id === active.id);
  if (!quest) return null;
  const files = targets({ global, dir, env }).map(f => write(f, quest));
  return { file: files[0].file, files, title: quest.title, changed: files.some(f => f.changed) };
}
