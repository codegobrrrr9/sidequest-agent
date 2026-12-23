#!/usr/bin/env node
// sidequest-agent [--days 30] [--demo] [--out file.html] [--no-open] [--json] | add-rule [--global]
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { run, demo } from '../src/run.js';
import { historyPath } from '../src/history.js';
import { page } from '../src/page.js';
import { addRule } from '../src/rule.js';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
if (args.includes('--help')) { console.log('usage: sidequest-agent [--days 30] [--demo] [--out file.html] [--no-open] [--json]\n       sidequest-agent add-rule [--global]   put the current quest rule into CLAUDE.md, and AGENTS.md if you use Antigravity (here, or your user ones)\n  Reads your Claude Code and Antigravity logs on this machine and writes one HTML report. Nothing is sent anywhere.'); process.exit(0); }
if (args[0] === 'add-rule') {
  const r = addRule({ global: args.includes('--global') });
  if (!r) { console.error('sidequest-agent: no active quest. Run it without arguments first.'); process.exit(2); }
  for (const f of r.files) console.log(f.changed ? `Added "${r.title}" to ${f.file}` : `${f.file} already has "${r.title}"`);
  process.exit(0);
}
const days = Number(val('--days', 30)) || 30;

let model;
if (args.includes('--demo')) model = demo();
else {
  const r = run({ days });
  model = r.model;
  if (!r.got.sessions.length) { console.error(`sidequest-agent: no Claude Code or Antigravity sessions found in the last ${days} days. Try --days 90, or --demo to see it with made-up data.`); process.exit(2); }
}
if (args.includes('--json')) { console.log(JSON.stringify(model.share, null, 2)); process.exit(0); }

const out = resolve(val('--out', join(dirname(historyPath()), args.includes('--demo') ? 'demo.html' : 'report.html')));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page(model));
// Only class, level, quest and the report path are printed: an agent running this never sees anything from the logs.
console.log(`${model.cls.name}, level ${model.level.level}. Report: ${out}`);
if (model.quest) console.log(`\nQuest: ${model.quest.title}. Get to ${model.quest.target} or fewer (${model.quest.unit}), ${model.quest.daysLeft} days left.\nRule:\n${model.quest.rule}`);
else console.log('\nNo quest right now.');
if (!args.includes('--no-open')) {
  const [cmd, a] = process.platform === 'win32' ? ['explorer.exe', [out]] : process.platform === 'darwin' ? ['open', [out]] : ['xdg-open', [out]];
  try { spawn(cmd, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch {}
}
