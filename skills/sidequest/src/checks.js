// Did this shell command run tests or a check? Only what is executed counts: opening, searching or writing a test file does not.

const READERS = /^(cat|sed|grep|egrep|rg|ugrep|awk|head|tail|less|wc|ls|find|diff|echo|printf|git|gh|cp|mv|rm|touch|chmod|pgrep|pkill|kill|which)$/;
const PREFIX = /^(?:[A-Za-z_]\w*=(?:"[^"]*"|'[^']*'|\S*)|do|then|else|if|while|until|!|\{|time|nohup|exec|command|env|npx|bunx|uvx|sudo|timeout(?:\s+-\S+)*\s+\S+|(?:pnpm|npm|yarn)\s+exec|(?:uv|poetry|pipx)\s+run|bundle\s+exec|coverage\s+run|--?[\w-]+(?:=\S*)?)\s+/;
// A script counts by its name: test_x.py, check.sh, x.test.ts, healthcheck.py, verify-build.sh. testbed.py does not.
const NAME = /(?:^|[._-])(?:tests?|checks?|verify)(?:[._-]|$)|(?:tests?|checks?|verify)\.\w+$/i;
const TAKES_VALUE = /^(--import|--require|-r|--loader|--experimental-loader|--env-file|-W|-X)$/;

// Split at ; & | newlines and brackets, but not inside quotes. With `pipes`, a | b stays in one piece.
export function pieces(cmd, pipes = false) {
  const out = []; let cur = '', quote = '';
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (c === '\\' && quote !== "'") { cur += cmd[i + 1] === '\n' ? ' ' : c + (cmd[i + 1] ?? ''); i++; continue; }
    if (quote) { if (c === quote) quote = ''; cur += c; continue; }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (pipes && c === '|' && cmd[i + 1] !== '|' && cmd[i - 1] !== '|') { cur += c; continue; }
    if (';&|\n()`'.includes(c)) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim()).filter(Boolean);
}
export const bare = (w) => (w || '').replace(/^["']|["']$/g, '');
// either slash, and without the Windows ending: .venv\Scripts\python.exe is python
export const base = (w) => bare(w).split(/[\\/]/).pop().replace(/\.(exe|cmd|bat)$/i, '');

export const wordsOf = (piece) => { let s = piece; for (let m; (m = s.match(PREFIX)); ) s = s.slice(m[0].length); return s.match(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g) || []; };

function ranScript(words) {
  let i = 0;
  while (i < words.length && words[i].startsWith('-')) {
    if (/^(-|-c|-e|-p|-m|--eval|--print|--check|-n)$/.test(words[i])) return false; // inline code, a module or a syntax check
    i += TAKES_VALUE.test(words[i]) ? 2 : 1;
  }
  return i < words.length && (NAME.test(base(words[i])) || /^(test|check|verify)$/.test(bare(words[i + 1])));
}

function pieceRuns(piece, depth) {
  const words = wordsOf(piece), cmd = base(words[0]), args = words.slice(1), rest = args.join(' ');
  if (!cmd || READERS.test(cmd) || /(^|\s)(--help|-h|--version)(\s|$)/.test(rest)) return false;
  if (/^(bash|sh|zsh|ssh|docker|podman|su|xargs|powershell|pwsh|cmd)$/i.test(cmd) || (/[\\/]/.test(bare(words[0])) && /\.sh$/.test(cmd))) { // things that run a command handed to them
    if (depth < 3 && args.some(a => /^["'].*\s/s.test(a) && ranCheck(bare(a), depth + 1))) return true;
    const inner = /^(docker|podman)$/.test(cmd) && rest.match(/\b((?:npm|pnpm|yarn|python3?|node|go|cargo)\s.*|pytest(?:\s.*)?)$/s);
    if (inner) return depth < 3 && pieceRuns(inner[1], depth + 1);
    return /^(bash|sh|zsh)$/.test(cmd) ? ranScript(args) : /\.sh$/.test(cmd) && ranScript(words);
  }
  if (/^(npm|pnpm|yarn|bun)$/.test(cmd)) return /^(?:-\S+\s+(?:(?!run\b|test\b)[^-\s]\S*\s+)?)*(?:run\s+)?(?:-\S+\s+)*(?:test|check|verify|typecheck)(?:[:-]\S*)?(?:\s|$)/.test(rest);
  if (/^(pytest|jest|vitest|tsc|vue-tsc|mypy|pyright|phpunit|rspec)$/.test(cmd)) return true;
  if (/^(go|deno|mvn|gradle|gradlew|dotnet|swift|playwright|make)$/.test(cmd)) return /(^|\s)(test|check|verify)(\s|$)/.test(rest);
  if (cmd === 'cargo') return /^(\+\S+\s+)?(test|nextest|check)(\s|$)/.test(rest);
  if (cmd === 'node' && /(^|\s)--test(\s|$)/.test(rest)) return true;
  if (/^(python[\d.]*|py)$/.test(cmd) && /(^|\s)-m\s+(pytest|unittest)(\s|$)/.test(rest)) return true;
  // the runner kept in a variable: & $node --test, "$PY" -m pytest
  if (cmd.startsWith('$') && /(^|\s)(--test|-m\s+(pytest|unittest))(\s|$)/.test(rest)) return true;
  if (/^(node|tsx|ts-node|python[\d.]*|py)$/.test(cmd)) return ranScript(args);
  return /[\\/]/.test(words[0]) && ranScript(words);
}

// The body of a here-document is text being written or fed in, not commands.
export const withoutBodies = (command) => String(command).replace(/<<-?\s*(["']?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$|["')])/g, ' $3\n');

export const ranCheck = (command, depth = 0) => pieces(withoutBodies(command)).some(p => pieceRuns(p, depth));

// Did it hand work to another agent from the shell?
export const startedAgent = (command) => pieces(withoutBodies(command)).some(p => {
  for (let m; (m = p.match(PREFIX)); ) p = p.slice(m[0].length);
  return /^(\S*\/)?(paseo\s+(agent\s+)?run|claude\s+(\S+\s+)*?(-p|--print)|agy\s+(\S+\s+)*?(-p|--print))(\s|$)/.test(p) && !/\s(--help|-h|--version)(\s|$)/.test(p);
});

// A failed command that is no mistake: a test or check that found something, or a search or comparison with no match.
export function expectedFailure(command, output) {
  if (ranCheck(command)) return true;
  const last = base(wordsOf(pieces(withoutBodies(command)).at(-1) || '')[0]);
  return /^(grep|egrep|rg|ugrep|diff|cmp|pgrep|test|\[|\[\[)$/.test(last) && /(^|\s)code 1\b/.test(output.slice(0, 60)) && !/error|no such file|traceback/i.test(output.slice(0, 600));
}
