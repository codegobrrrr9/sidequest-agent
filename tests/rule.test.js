import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { addRule } from '../skills/sidequest/src/rule.js';
import { save, historyPath } from '../skills/sidequest/src/history.js';
import { log, put, home, envFor } from './helpers.js';

const withQuest = (id) => { const d = home(); save(historyPath(envFor(d)), { quests: [{ id, startedAt: 1, baseline: 5, target: 3.5, status: 'active' }], checkins: [] }); return d; };
const count = (s, x) => s.split(x).length - 1;

test('adds one block, keeps the rest, and a new quest replaces the old one', () => {
  const d = withQuest('rereads'), file = join(d, 'CLAUDE.md');
  writeFileSync(file, '# Mine\r\nkeep this');
  assert.equal(addRule({ dir: d, env: envFor(d) }).changed, true);
  assert.equal(addRule({ dir: d, env: envFor(d) }).changed, false);
  save(historyPath(envFor(d)), { quests: [{ id: 'rewrites', startedAt: 2, status: 'active' }], checkins: [] });
  addRule({ dir: d, env: envFor(d) });
  const text = readFileSync(file, 'utf8');
  assert.ok(text.startsWith('# Mine\r\nkeep this\r\n'));
  assert.equal(count(text, 'sidequest:start'), 1);
  assert.match(text, /targeted edits/);
  assert.doesNotMatch(text, /Do not re-read/);
});
test('global goes to the user file; no quest writes nothing', () => {
  const d = withQuest('rereads');
  assert.equal(addRule({ global: true, env: envFor(d) }).file, join(d, '.claude', 'CLAUDE.md'));
  const empty = home();
  assert.equal(addRule({ dir: empty, env: envFor(empty) }), null);
  assert.equal(existsSync(join(empty, 'CLAUDE.md')), false);
});
test('the command prints the rule and nothing from the logs', () => {
  const d = home();
  const steps = [{ say: 'MARKPROMPT' }];
  for (let i = 0; i < 60; i++) steps.push({ read: ['/MARKPATH/MARKFILE.js'], lines: 400 });
  put(d, 'MARKPROJECT/a.jsonl', log(steps, { at: Date.now() - 3600000 }));
  const cli = join(process.cwd(), 'skills/sidequest/bin/sidequest.js');
  const env = { ...process.env, SIDEQUEST_HOME: d, CLAUDE_CONFIG_DIR: '' };
  const out = execFileSync(process.execPath, [cli, '--no-open'], { env, encoding: 'utf8' });
  assert.match(out, /Rule:\n/);
  assert.doesNotMatch(out, /MARK/);
  assert.match(execFileSync(process.execPath, [cli, 'add-rule'], { env, cwd: d, encoding: 'utf8' }), /Added "/);
});
