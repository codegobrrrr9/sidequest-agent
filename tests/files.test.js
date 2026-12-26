import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shellFiles, isCode } from '../skills/sidequest/src/files.js';
import { expectedFailure } from '../skills/sidequest/src/checks.js';
import { analyze } from '../skills/sidequest/src/meter.js';
import { home } from './helpers.js';

const opens = (c) => shellFiles(c, '/w').opens.map(o => [o.file, o.start, o.end, o.known]);
const edits = (c) => shellFiles(c, '/w').edits;
const all = Infinity;
for (const [c, want] of [
  ['cat a.js', [['/w/a.js', 1, all, true]]], ['cd /x && cat a.js ../b.js', [['/x/a.js', 1, all, true], ['/b.js', 1, all, true]]],
  ["sed -n '10,20p' a.js", [['/w/a.js', 10, 20, true]]], ['sed -n 5p a.js', [['/w/a.js', 5, 5, true]]], ["sed -n '/x/,/y/p' a.js", [['/w/a.js', 1, all, false]]],
  ['head -30 a.js', [['/w/a.js', 1, 30, true]]], ['cat a.js | head -5', [['/w/a.js', 1, 5, true]]], ['tail -5 a.js', [['/w/a.js', 1, all, false]]],
  ['cat a.js | grep x', []], ['cat > a.js <<E\ncat b.js\nE', []], ['cat a > b', []], ['cat *.js', []], ['grep x a.js', []], ['echo "cat a.js"', []],
]) test('opens: ' + JSON.stringify(c), () => assert.deepEqual(opens(c), want));
for (const [c, want] of [
  ["sed -i 's/a/b/' src/a.ts", ['/w/src/a.ts']], ['cat > a.py <<E\nx > y.py\nE', ['/w/a.py']], ['x 2>&1 >/dev/null', []], ['x | tee out.py', ['/w/out.py']], ["grep 'a > b.ts' c", []],
  ["python3 - <<'E'\np='a/b.py'\nopen(p,'w').write(s)\nE", ['/w/a/b.py']], ["python3 - <<'E'\nprint(open('a.py').read())\nE", []],
]) test('changes: ' + JSON.stringify(c), () => assert.deepEqual(edits(c), want));
test('what counts as code', () => {
  assert.deepEqual(['/w/a.ts', '/w/a.md', '/tmp/a.py', '/w/data.json', '/w/Dockerfile'].map(f => isCode(f, true)), [true, false, false, false, true]);
  assert.deepEqual(['/w/package.json', '/w/notes.md'].map(f => isCode(f)), [true, false]);
});
test('failures that are no mistake', () => {
  assert.equal(expectedFailure('pytest -q', 'Exit code 1\n1 failed'), true);
  assert.equal(expectedFailure('ls; grep x a', 'Exit code 1\nfiles'), true);
  assert.equal(expectedFailure('grep x nofile', 'Exit code 2\nno such file'), false);
  assert.equal(expectedFailure('grep x a; node b.js', 'Exit code 1'), false);
});

function run(steps) { // [tool, input, result, is_error]
  const out = []; let n = 0;
  for (const [name, input, content = 'ok', is_error = false] of steps) {
    const id = 't' + (++n), timestamp = new Date(Date.UTC(2026, 0, 1) + n * 1000).toISOString();
    out.push({ type: 'assistant', timestamp, requestId: 'r' + n, message: { model: 'm', usage: { input_tokens: 1 }, content: [{ type: 'tool_use', id, name, input }] } },
      { type: 'user', timestamp, cwd: '/w', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] } });
  }
  const f = join(home(), 'a.jsonl'); writeFileSync(f, out.map(o => JSON.stringify(o)).join('\n'));
  const r = analyze([f]); return { ...r.counts, checked: r.lastEdit ? r.lastCheck >= r.lastEdit : null };
}
const sh = (command, ...r) => ['Bash', { command }, ...r], read = (file_path) => ['Read', { file_path }];
const wasted = (...s) => { const r = run(s); return [r.opens, r.wastedOpens]; };
test('a repeat is seen across Read and shell, and cleared by any kind of change', () => {
  assert.deepEqual(wasted(read('/w/a.js'), sh('cat a.js')), [2, 1]);
  assert.deepEqual(wasted(sh("sed -n '1,9p' a.js"), sh("sed -n '10,20p' a.js")), [2, 0]);
  assert.deepEqual(wasted(sh('cat a.js'), sh("sed -i 's/a/b/' a.js"), read('/w/a.js')), [2, 0]);
  assert.deepEqual(wasted(sh('cat a.js'), sh('git pull'), sh('cat a.js')), [2, 0]);
  assert.deepEqual(wasted(sh('cat a.js', 'x\n'.repeat(400)), sh('cat a.md', 'x\n'.repeat(400))), [2, 1]);
});
test('reading on, and logs that change by themselves, are not repeats', () => {
  assert.deepEqual(wasted(sh("sed -n '1,480p' a.js"), sh("sed -n '480,892p' a.js")), [2, 0]);
  assert.deepEqual(wasted(sh("sed -n '1,100p' a.js"), sh("sed -n '40,110p' a.js")), [2, 1]);
  assert.deepEqual(wasted(sh('cat a.js'), sh("sed -n '5,9p' a.js")), [2, 1]);
  assert.deepEqual(wasted(sh('cat x.log'), sh('cat x.log'), sh('cat /tmp/a.js'), sh('cat /tmp/a.js')), [4, 0]);
});
test('a check counts only after the last code change', () => {
  assert.equal(run([sh('npm test'), sh("sed -i 's/a/b/' a.js")]).checked, false);
  assert.equal(run([sh("sed -i 's/a/b/' a.js"), sh('npm test', 'Exit code 1', true)]).checked, true);
  assert.equal(run([['Write', { file_path: '/w/a.md', content: '' }]]).checked, null);
});
test('mistakes leave out failing tests and things you declined', () => {
  assert.equal(run([sh('npm test', 'Exit code 1', true), sh('rm x', "The user doesn't want to proceed with this tool use.", true), sh('foo', 'Exit code 127', true)]).mistakes, 1);
});

// The same file as the Read and Edit tools name it on Windows, and as Git Bash names it.
const WIN = 'C:\\w\\app';
function windows(steps) {
  const out = []; let n = 0;
  for (const [name, input] of steps) {
    const id = 't' + (++n), timestamp = new Date(Date.UTC(2026, 0, 1) + n * 1000).toISOString();
    out.push({ type: 'assistant', timestamp, requestId: 'r' + n, message: { model: 'm', usage: { input_tokens: 1 }, content: [{ type: 'tool_use', id, name, input }] } },
      { type: 'user', timestamp, cwd: WIN, message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } });
  }
  const f = join(home(), 'a.jsonl'); writeFileSync(f, out.map(o => JSON.stringify(o)).join('\n'));
  const r = analyze([f]).counts; return [r.opens, r.wastedOpens];
}
const win = WIN + '\\a.js', edit = ['Edit', { file_path: win }];
test('Windows: every spelling of a path is one file', () => {
  for (const other of ['cat a.js', 'cat ./a.js', 'cat /c/w/app/a.js', 'cat C:/w/app/a.js', 'cat c:/w/app/a.js', 'cd /c/w && cat app/a.js']) {
    assert.deepEqual(windows([read(win), sh(other)]), [2, 1], other);
  }
});
test('Windows: a change through one spelling clears what was read through another', () => {
  assert.deepEqual(windows([sh('cat a.js'), edit, sh('cat a.js')]), [2, 0]);
  assert.deepEqual(windows([read(win), sh("sed -i 's/a/b/' a.js"), read(win)]), [2, 0]);
});
test('Windows: files in the temp folder are not code and not repeats', () => {
  const f = 'C:\\Users\\x\\AppData\\Local\\Temp\\s\\a.js';
  assert.deepEqual(windows([read(f), read(f)]), [2, 0]);
});

test('Windows: a cd to an unknown folder does not lose the spelling', () => {
  assert.deepEqual(windows([read(win), sh('cd "$S" && cat /c/w/app/a.js')]), [2, 1]);
});
test('a failing test run through PowerShell is no mistake', () => {
  assert.equal(run([['PowerShell', { command: 'npm test' }, 'Exit code 1', true]]).mistakes, 0);
});
