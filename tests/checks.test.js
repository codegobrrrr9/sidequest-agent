import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ranCheck, startedAgent } from '../skills/sidequest/src/checks.js';

const YES = ['npm test', 'npm run test:unit -- x', 'npm --prefix ui run test', 'npm run check:release', 'pytest -q', 'go test ./...', 'cargo +1.80 test', 'npx jest', 'npx tsc --noEmit -p tsconfig.json | head',
  "cd a && python3 -I -m unittest discover -s tools -p 'test_x.py' 2>&1 | tail -4", 'timeout 120 node --import tsx --test --test-force-exit tests/unit/a.test.ts', 'node --test',
  'for t in a b; do node --import tsx --test "tests/unit/$t.test.ts"; done', 'python3 -I tools/healthcheck.py --all', 'python3 -I tools/linkcheck.py docs', 'python3 tools/run.py check --quick',
  'bash scripts/verify-build.sh', './check.sh', 'CI=1 release/check.sh', "ssh box 'cd app && npm test'", 'bash -c "pytest -q"', 'docker exec -it app npm test', 'docker run --rm img pytest', 'cat > a.py <<EOF\nx\nEOF\npytest', '/tmp/tp.sh "export A=b; npm run test:integration -- ui"', 'node --import tsx \\\n  --test a.ts'];
const NO = ['cat tests/test_a.py', "grep -rn 'npm test' docs", "grep -E 'a|npm test|b' x", 'git diff tools/healthcheck.py', 'git commit -m "x; npm test passes"', 'sed -n 1,9p check.sh', "python3 - <<'E'\nopen('test_a.py')\npytest\nE", 'cat > r.md <<EOF\nnpm test\nEOF',
  'python3 -I tools/testbed.py list', 'python3 -I tools/healthcheck.py --help', 'python3 -c "import test_a"', 'bash -n check.sh', 'node --check x.test.js', 'npm install', 'npm run build', 'echo "pytest"', 'git show x:tools/healthcheck.py | grep cause', "pgrep -f 'tools/loadtest.py'", 'cp a.test.ts b.test.ts', 'ls tests', '/tmp/tp.sh "git status"', 'python3 x.py "run npm test"', ''];
for (const c of YES) test('ran a check: ' + JSON.stringify(c), () => assert.equal(ranCheck(c), true));
for (const c of NO) test('did not: ' + JSON.stringify(c), () => assert.equal(ranCheck(c), false));

for (const c of ['cd a && timeout 300 claude --model opus -p "x"', 'paseo run "do it"', 'agy -p "x"']) test('started an agent: ' + c, () => assert.equal(startedAgent(c), true));
for (const c of ['cat ~/bin/claude', 'claude -p --help', 'claude mcp list', 'paseo ls', 'echo "claude -p x"', 'cat > a <<E\nclaude -p x\nE', 'mkdir -p x']) test('did not start one: ' + JSON.stringify(c), () => assert.equal(startedAgent(c), false));

for (const c of ['bundle exec rspec', 'coverage run -m pytest', '.venv/Scripts/python.exe -m pytest', String.raw`.\.venv\Scripts\pytest.exe`, 'py -m unittest', 'npm.cmd test', 'powershell -NoProfile -Command "node --test"', 'pwsh -c "npm test"', 'cmd /c "npm test"', '& $node --test', '"$PY" -m pytest -q']) test('ran a check on Windows or through a wrapper: ' + c, () => assert.equal(ranCheck(c), true));
for (const c of ['bundle exec rails s', 'coverage report', 'powershell -Command "Get-Content test.js"', 'echo "$node --test"', 'npm.cmd install vitest']) test('still not a check: ' + c, () => assert.equal(ranCheck(c), false));
