// Puts the active quest's rule into a CLAUDE.md, inside markers, so a new quest replaces the old one and nothing else changes.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { QUESTS } from './quests.js';
import { historyPath, load } from './history.js';

const START = '<!-- sidequest:start -->', END = '<!-- sidequest:end -->';

export function addRule({ global = false, dir = process.cwd(), env = process.env } = {}) {
  const active = load(historyPath(env)).quests.find(q => q.status === 'active');
  const quest = active && QUESTS.find(q => q.id === active.id);
  if (!quest) return null;
  const file = global ? join(env.CLAUDE_CONFIG_DIR || join(env.SIDEQUEST_HOME || homedir(), '.claude'), 'CLAUDE.md') : resolve(dir, 'CLAUDE.md');
  let text = ''; try { text = readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const block = [START, '## Current quest: ' + quest.title, quest.rule, END].join(eol);
  const a = text.indexOf(START), b = text.indexOf(END);
  const next = a >= 0 && b > a ? text.slice(0, a) + block + text.slice(b + END.length)
    : text + (text && !text.endsWith('\n') ? eol : '') + (text ? eol : '') + block + eol;
  if (next !== text) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, next); }
  return { file, title: quest.title, changed: next !== text };
}
