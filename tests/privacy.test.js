import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from '../skills/sidequest/src/run.js';
import { page } from '../skills/sidequest/src/page.js';
import { log, put, home, envFor } from './helpers.js';

test('planted secrets reach neither the share data nor history; only file names reach the local report', () => {
  const d = home();
  const steps = [{ say: 'MARKPROMPT please' }];
  for (let i = 0; i < 60; i++) steps.push({ read: ['/MARKPATH/MARKFILE.js'], lines: 400 }, { bash: 'echo MARKCMD' });
  put(d, 'MARKPROJECT/a.jsonl', log(steps, { at: Date.now() - 3600000 }));
  const { model, historyFile } = run({ env: envFor(d) });
  assert.ok(model.quest, 'a quest should start');
  for (const text of [JSON.stringify(model.share), readFileSync(historyFile, 'utf8')]) assert.doesNotMatch(text, /MARK/);
  const html = page(model);
  assert.doesNotMatch(html, /MARKPROMPT|MARKCMD|MARKPROJECT|MARKPATH/);
  assert.match(html, /MARKFILE\.js/);
});
