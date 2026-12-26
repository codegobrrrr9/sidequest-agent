// Which files a shell command opened or changed. Agents often use cat, sed and redirects instead of the Read and Edit tools.
import { pieces, wordsOf, bare, base, withoutBodies } from './checks.js';

const DOC = /\.(md|markdown|txt|rst|log|csv)$/i;
const SOURCE = /(\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|sh|css|scss|html|vue|svelte|java|kt|rb|php|c|h|cpp|hpp|cs|swift|sql|ya?ml|toml)|(^|\/)(Dockerfile|Makefile))$/;
const SCRATCH = /^\/(tmp|var\/tmp|private\/tmp)\/|\/scratch(pad)?\/|\/AppData\/Local\/Temp\//i;
// Logs, command output and throwaway files change by themselves, so opening one again can show something new.
export const isLive = (f) => SCRATCH.test(f) || /\.(log|output|out|jsonl)$/i.test(f);
// At least half of the lines asked for were already shown. Reading on from where the last look ended is not a repeat.
export const seenBefore = (start, end, prior) => prior.some(([a, b]) => end === Infinity ? b === Infinity : Math.min(end, b) - Math.max(start, a) + 1 >= (end - start + 1) / 2);
export const isDoc = (f) => DOC.test(f);
// Notes and throwaway files need no tests.
export const isCode = (f, shell = false) => !SCRATCH.test(f) && (shell ? SOURCE.test(f) : !DOC.test(f));

// On Windows the Read and Edit tools write C:\a\b.js while Git Bash writes /c/a/b.js or a/b.js. All of them become C:/a/b.js,
// or one file is counted as several. Paths from a Linux or macOS session are left as they are.
const DRIVE = /^[A-Za-z]:/;
function spelled(path, windows) {
  if (!windows && !DRIVE.test(path)) return path;
  return path.replace(/\\/g, '/').replace(/^\/([A-Za-z])(?=\/|$)/, '$1:').replace(DRIVE, d => d.toUpperCase());
}

export function absolute(path, dir, windows = DRIVE.test(dir || '')) {
  const p = spelled(bare(path), windows);
  if (/^(\/|~|[A-Za-z]:\/)/.test(p) || !dir) return p;
  const out = []; for (const x of (spelled(dir, windows) + '/' + p).split('/')) { if (x === '..' && out.length > 1) out.pop(); else if (x !== '.' && (x || !out.length)) out.push(x); }
  return out.join('/');
}

const plain = (w) => !/[$*?<>{}]/.test(w);
function opened(stages, dir, windows) {
  const words = wordsOf(stages[0]), cmd = base(words[0]), args = words.slice(1).filter(w => !/^\d?>/.test(w));
  let end = Infinity;
  for (const s of stages.slice(1)) { // only a plain cut to the first lines still counts as opening the file
    const m = s.match(/^head(?:\s+(?:-n\s*)?-?(\d+))?$/); if (!m) return [];
    end = Math.min(end, Number(m[1] || 10));
  }
  if (/(^|[^0-9&])>/.test(stages[0].replace(/"[^"]*"|'[^']*'/g, '')) || /<</.test(stages[0])) return [];
  let start = 1, files, known = true;
  if (/^(cat|less|bat)$/.test(cmd)) files = args.filter(w => !w.startsWith('-'));
  else if (cmd === 'head' || cmd === 'tail') {
    let n = 10; files = [];
    for (let i = 0; i < args.length; i++) { const m = args[i].match(/^-(?:n)?(\d+)$/); if (m) n = Number(m[1]); else if (args[i] === '-n') n = Number(args[++i]) || 10; else if (!args[i].startsWith('-')) files.push(args[i]); }
    if (cmd === 'tail') known = false; else end = Math.min(end, n);
  } else if (cmd === 'sed' && args.includes('-n')) {
    const rest = args.filter(w => !w.startsWith('-')), m = bare(rest[0]).match(/^(\d+)(?:,(\d+|\$))?p$/);
    files = rest.slice(1);
    if (m) { start = Number(m[1]); end = Math.min(m[2] === '$' ? Infinity : Number(m[2] || m[1]), start - 1 + end); } else known = false;
  } else return [];
  return files.filter(plain).map(f => ({ file: absolute(f, dir, windows), start, end, known }));
}

// { opens: [{file, start, end, known}], edits: [paths], lost: files may have changed in ways not seen here, only: it did nothing but open one file }
export function shellFiles(command, dir) {
  const opens = [], edits = []; let lost = false, others = 0;
  const windows = DRIVE.test(dir || ''); // kept when a cd to somewhere unknown loses the folder
  const text = withoutBodies(command);
  for (const piece of pieces(text, true)) {
    const stages = pieces(piece), words = wordsOf(stages[0] || ''), cmd = base(words[0]);
    if (cmd === 'cd') { dir = words[1] && plain(words[1]) ? absolute(words[1], dir, windows) : null; continue; }
    const got = opened(stages, dir, windows); if (got.length) { opens.push(...got); continue; }
    if (cmd !== 'echo') others++;
    if (cmd === 'git' && /\b(checkout|switch|merge|pull|reset|apply|stash|rebase|restore|cherry-pick|revert)\b/.test(piece)) lost = true;
    if (cmd === 'sed' && words.some(w => /^(-\w*i|--in-place)/.test(w))) edits.push(...words.slice(1).filter(w => !/^['"-]/.test(w) && plain(w) && /[./]/.test(w)).map(w => absolute(w, dir, windows)));
    const unquoted = piece.replace(/'[^']*'|"[^"]*\s[^"]*"/g, ' ');
    for (const m of unquoted.matchAll(/(?:^|[^0-9&>])>>?\s*("?[^\s"'&|;<>]+"?)|\btee\s+(?:-a\s+)?([^\s|;<>-]\S*)/g)) { const f = m[1] || m[2]; if (plain(f) && !/^"?\/dev\//.test(f)) edits.push(absolute(f, dir, windows)); }
  }
  // A script passed inline that writes files: the source files it names are the ones it can have changed.
  if (/\b(python3?|node)\b/.test(text) && /\.write\(|write_text\(|writeFileSync\(/.test(command)) {
    const named = [...String(command).matchAll(/["']([\w.~/-]+\.\w{1,6}|[\w.~/-]*Dockerfile)["']/g)].map(m => absolute(m[1], dir, windows));
    if (named.length) edits.push(...named); else lost = true;
  }
  return { opens, edits, lost, only: opens.length === 1 && !others };
}
