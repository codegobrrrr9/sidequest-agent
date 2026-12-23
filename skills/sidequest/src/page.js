// One self-contained HTML file. The CSP blocks every request; all text is set with textContent.
// Layout: a showroom. The character stands on the left and only the panel on the right scrolls.
import { figureModel, figureRenderer, stage } from './figure.js';

const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');

export function page(model) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">
<title>Sidequest: your agent character</title>
<style>${CSS}</style>
</head>
<body>
<main id="app"></main>
<script type="application/json" id="data">${json(model)}</script>
<script>${figureModel}
${figureRenderer}
${stage}
${CLIENT}</script>
</body>
</html>
`;
}

const CSS = `
:root{color-scheme:light;--fg:#17182b;--muted:#666b84;--line:#eae8e4;--soft:#f6f5f2;--gold:#ffc857;--green:#14794a;--red:#c0353c;--violet:#6b5cf0;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
*{box-sizing:border-box}
html,body{height:100%;overflow:hidden}
body{margin:0;color:var(--fg);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(58% 80% at 34% 40%,#fff,transparent 70%),linear-gradient(#f5f4f1 0 68%,#e9e7e3)}
main{height:100vh;height:100dvh;display:grid;grid-template-columns:minmax(0,1fr) 400px;grid-template-rows:auto minmax(0,1fr);column-gap:clamp(16px,4vw,64px);padding:0 clamp(16px,3vw,40px) 24px}
header{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:20px 0 16px}
.logo{font:700 14px var(--mono);letter-spacing:4px}
.right{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:4px 18px}
.pill{font:11px var(--mono);color:var(--muted);white-space:nowrap}
.by{font-size:13px;color:var(--muted);white-space:nowrap}.by a{color:var(--fg);font-weight:700;text-underline-offset:3px}.by a:hover{color:var(--violet)}.by a:focus-visible{outline:2px solid var(--violet);outline-offset:3px}
.show{position:relative;display:flex;flex-direction:column;min-height:0;text-align:center}
.pod{position:relative;flex:1;min-height:0}
.stage{position:absolute;left:0;top:11%;width:100%;height:85%;cursor:grab;touch-action:none;user-select:none;background:radial-gradient(min(30%,230px) 4.5% at 50% 87.5%,rgba(52,44,32,.24),transparent)}
.stage:active{cursor:grabbing}.stage:focus-visible{outline:2px solid var(--violet);outline-offset:-2px;border-radius:20px}
.bubble{position:absolute;left:50%;top:2%;width:max-content;max-width:min(320px,90%);background:var(--fg);color:#fff;border-radius:12px;padding:8px 14px;font:600 13px/1.35 system-ui,sans-serif;opacity:0;transform:translate(-50%,-4px);transition:opacity .2s,transform .2s;pointer-events:none}
.bubble.on{opacity:1;transform:translate(-50%,0)}
.name .level{font:700 11px var(--mono);letter-spacing:3px;color:var(--muted);text-transform:uppercase}
h1{margin:2px 0;font-size:clamp(1.8rem,4.6vh,2.8rem);line-height:1.1;letter-spacing:-1px}
p{margin:6px 0;color:var(--muted)}
.name p{margin:0 auto;max-width:42ch}
.xp{width:180px;height:5px;margin:10px auto 6px;background:#dedbd5;border-radius:99px;overflow:hidden}.xp i{display:block;height:100%;background:var(--violet)}
.hint{font:10.5px var(--mono);color:#8d8f9e}
.panel{min-height:0;overflow-y:auto;overscroll-behavior:contain;background:rgba(255,255,255,.88);border:1px solid #fff;border-radius:22px;box-shadow:0 24px 60px -24px rgba(40,34,70,.28);padding:6px 26px 20px;scrollbar-width:thin;scrollbar-color:#d6d3cd transparent}
section{padding:22px 0;border-bottom:1px solid var(--line)}
h2{margin:0 0 10px;font:700 11px var(--mono);letter-spacing:2.5px;text-transform:uppercase;color:var(--muted)}
h3{margin:0 0 4px;font-size:1.4rem;letter-spacing:-.3px}
.stat{display:grid;grid-template-columns:88px 1fr 34px;gap:12px;align-items:center;margin:11px 0;font:12px var(--mono)}
.bar{height:8px;background:var(--line);border-radius:99px;overflow:hidden}
.bar i{display:block;height:100%;background:var(--violet);border-radius:99px}
.stat b{text-align:right;font-size:13px}
.rule{background:var(--soft);border-radius:12px;padding:14px;font:13px/1.6 var(--mono);margin:10px 0 14px;overflow-wrap:anywhere}
.nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}
.num{background:var(--soft);border-radius:12px;padding:10px 12px}.num b{display:block;font-size:1.45rem}.num span{display:block;font:10px/1.4 var(--mono);color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
button{font:600 14px system-ui,sans-serif;border:0;border-radius:99px;padding:10px 18px;background:var(--gold);color:#241a00;cursor:pointer}
button:hover{filter:brightness(1.05)}
.toggle{align-self:center;display:inline-flex;align-items:center;gap:8px;margin-top:8px;padding:5px 12px 5px 6px;background:#fff;border:1px solid var(--line);color:var(--muted);font:700 11px var(--mono);letter-spacing:1.5px;text-transform:uppercase}
.knob{width:28px;height:16px;border-radius:99px;background:#cfccc5;position:relative;transition:background .2s}.knob::after{content:'';position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:transform .2s}
.toggle[aria-checked=true] .knob{background:var(--violet)}.toggle[aria-checked=true] .knob::after{transform:translateX(12px)}
button:focus-visible,summary:focus-visible{outline:2px solid var(--violet);outline-offset:3px}
.log{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:.92rem}.log:first-of-type{border-top:0}
.cleared{color:var(--green)}.missed{color:var(--red)}.nodata{color:var(--muted)}
summary{cursor:pointer;font:700 11px var(--mono);letter-spacing:2.5px;text-transform:uppercase;color:var(--muted)}
table{width:100%;border-collapse:collapse;font-size:.85rem;margin-top:10px}td{padding:6px 0;border-top:1px solid var(--line);vertical-align:top;color:var(--muted)}td:last-child{text-align:right;color:var(--fg);padding-left:12px;white-space:nowrap}
.note{font-size:.78rem;margin-top:16px}
@media (max-width:860px){main{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 46% minmax(0,1fr);row-gap:10px;padding:0 12px 12px}header{padding:12px 4px 4px}.name p,.hint{display:none}h1{font-size:1.6rem}.xp{margin-bottom:0}.panel{padding:2px 18px 14px}}
@media (max-height:520px){.name p,.hint{display:none}}
`;

const CLIENT = `
const M = JSON.parse(document.getElementById('data').textContent);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const app = document.getElementById('app');
const framed = window.parent !== window; // inside Paseo: a sealed frame with no clipboard or downloads
const panel = el('aside', 'panel'); panel.tabIndex = 0; panel.setAttribute('aria-label', 'Quest, stats, quest log and receipts');
const box = (title) => { const s = el('section'); if (title) s.append(el('h2', null, title)); panel.append(s); return s; };

const head = el('header'), right = el('div', 'right'), by = el('span', 'by', 'Built by '), me = el('a', null, 'Neil');
me.href = 'https://x.com/neil_xbt'; me.target = '_blank'; me.rel = 'noopener noreferrer'; by.append(me);
right.append(el('span', 'pill', M.isDemo ? 'demo data' : 'last ' + M.days + ' days · stays on this machine'), by);
head.append(el('span', 'logo', 'SIDEQUEST'), right); app.append(head);

const show = el('div', 'show'), pod = el('div', 'pod'), canvas = el('canvas', 'stage'), bubble = el('div', 'bubble');
canvas.tabIndex = 0; canvas.setAttribute('role', 'button');
canvas.setAttribute('aria-label', M.cls.name + ' character. Drag or use arrow keys to turn it, press Enter to poke it.');
bubble.setAttribute('aria-live', 'polite');
pod.append(canvas, bubble);
const name = el('div', 'name'), xp = el('div', 'xp'), fill = el('i'); fill.style.width = M.level.into + '%'; xp.append(fill); xp.title = M.level.into + ' of 100 XP to the next level';
name.append(el('div', 'level', 'Level ' + M.level.level), el('h1', null, M.cls.name), el('p', null, M.cls.why), xp, el('div', 'hint', 'drag to spin · tap to poke'));
show.append(pod, name); app.append(show, panel);
// the page itself never scrolls: a wheel anywhere else moves the panel
window.addEventListener('wheel', (e) => { if (!panel.contains(e.target) && !e.ctrlKey) panel.scrollTop += e.deltaY * (e.deltaMode === 1 ? 32 : 1); }, { passive: true });

const scored = M.stats.filter(s => s.value !== null).sort((a, b) => a.value - b.value);
const lines = ['Level ' + M.level.level + ' ' + M.cls.name + ', reporting in.'];
if (M.quest) lines.push('Quest: ' + M.quest.title + '. ' + M.quest.daysLeft + (M.quest.daysLeft === 1 ? ' day' : ' days') + ' to go.');
if (scored.length) lines.push('My weakest stat is ' + scored[0].name + ' (' + scored[0].value + ').', 'My best is ' + scored[scored.length - 1].name + '. Just saying.');
lines.push(M.level.cleared ? M.level.cleared + (M.level.cleared === 1 ? ' quest' : ' quests') + ' cleared so far.' : 'Clear a quest and I level up.');
const render = figureRenderer(canvas, M.cls.id, figureModel(M.cls.id));
if (render) {
  const figure = stage(canvas, bubble, M.cls.id, render, lines);
  const toggle = el('button', 'toggle'); toggle.type = 'button'; toggle.setAttribute('role', 'switch');
  toggle.append(el('span', 'knob'), el('span', null, 'Spin'));
  const set = (on) => { figure.setSpin(on); toggle.setAttribute('aria-checked', String(on)); };
  let saved = null; try { saved = localStorage.getItem('sidequest-spin'); } catch {} // remembered between visits where the browser allows it
  if (saved === null) toggle.setAttribute('aria-checked', String(figure.spinning())); else set(saved === 'on');
  toggle.onclick = () => { const on = !figure.spinning(); set(on); try { localStorage.setItem('sidequest-spin', on ? 'on' : 'off'); } catch {} };
  name.append(toggle);
} else pod.replaceChildren(el('p', null, 'This browser cannot draw the 3D character.'));

const qs = box('Your quest');
if (M.quest) {
  const q = M.quest;
  qs.append(el('h3', null, q.title), el('p', null, q.daysLeft + (q.daysLeft === 1 ? ' day' : ' days') + ' left. Target: ' + q.target + ' or fewer (' + q.unit + '). Judged when the days are up, if there are at least ' + q.minTurns.toLocaleString() + ' turns in ' + q.minChats + ' new chats.'));
  const nums = el('div', 'nums');
  const num = (v, l) => { const d = el('div', 'num'); d.append(el('b', null, v), el('span', null, l)); return d; };
  nums.append(num(q.baseline, 'you started at'), num(q.target, 'target'), num(q.soFar === null ? '-' : q.soFar, q.soFar === null ? 'too early to tell' : 'so far'));
  qs.append(nums);
  if (q.soFar === null) qs.append(el('p', null, 'So far: ' + q.turnsSoFar.toLocaleString() + ' of ' + q.showTurns.toLocaleString() + ' turns and ' + q.chatsSoFar + ' of ' + q.minChats + ' new chats needed before the number means anything.'));
  qs.append( el('p', null, 'Paste this into your CLAUDE.md (AGENTS.md for Antigravity):'), el('div', 'rule', q.rule));
  const copy = el('button', null, 'Copy rule');
  copy.onclick = () => framed ? window.parent.postMessage({ sidequestCopy: q.rule }, '*') : navigator.clipboard.writeText(q.rule).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Select the text above'; });
  qs.append(copy);
  qs.append(el('p', null, 'Or tell your agent: "add my sidequest rule".'));
  if (q.files.length) qs.append(el('p', null, 'Where it happened: ' + q.files.join(', ')));
} else qs.append(el('p', null, M.totals.turns < M.minTurns ? 'Log at least ' + M.minTurns + ' turns to get your first quest.' : 'No quest: nothing is over its worry line. Clean run.'));

const st = box('Stats');
for (const s of M.stats) {
  const row = el('div', 'stat'), bar = el('div', 'bar'), i = el('i'); i.style.width = (s.value ?? 0) + '%'; bar.append(i);
  row.append(el('span', null, s.name), bar, el('b', null, s.value === null ? 'n/a' : s.value)); st.append(row);
}
const share = el('button', null, 'Save share card'); share.style.marginTop = '10px'; share.onclick = saveCard; if (!framed) st.append(share);

const lg = box('Quest log');
if (!M.log.length) lg.append(el('p', null, 'Finished quests show up here. Run this again after the quest ends.'));
const WORD = { cleared: 'Cleared', missed: 'Not cleared', nodata: 'Not enough data' };
for (const q of M.log) {
  const row = el('div', 'log');
  row.append(el('span', null, q.title + (q.isNew ? '  (new)' : '')), el('span', q.status, WORD[q.status] + (q.result === null ? '' : ': ' + q.baseline + ' to ' + q.result)));
  lg.append(row);
}

const rc = box(), d = el('details'); d.append(el('summary', null, 'The receipts'));
const tbl = el('table');
const tr = (a, b) => { const r = el('tr'); r.append(el('td', null, a), el('td', null, b)); tbl.append(r); };
const T = M.totals;
tr('Sessions / turns', T.sessions + ' / ' + T.turns); tr('Actions / failed / of those, mistakes', T.toolCalls + ' / ' + T.errors + ' / ' + T.mistakes); tr('Files opened / wasted', T.opens + ' / ' + T.wastedOpens); tr('Repeat reads', T.redundantReads); tr('Whole reads of 300+ lines', T.wholeReads);
tr('Command outputs over 8K characters', T.bigOutputs); tr('Large rewrites', T.rewrites); tr('Turns past 150K context', T.longTurns); tr('Context past 150K / from long outputs', T.pastPct + '% / ' + T.outputsPct + '%'); tr('Sessions that changed code / checked it afterwards', T.editSessions + ' / ' + T.testedSessions); tr('Agents started', T.delegations); tr('Bigger sessions that handed work off', T.sharedSessions + ' of ' + T.bigSessions);
for (const s of M.stats) tr(s.name + ' = ' + s.formula, s.value === null ? 'n/a' : s.value);
d.append(tbl); rc.append(d);

panel.append(el('p', 'note', 'These are habits counted from your logs, not a measure of how good your work is. File names appear only in this local file, never on the share card.'));

// the tab icon is your character's head: draw only the head, then crop to what was drawn
(function favicon() {
  const model = figureModel(M.cls.id);
  model.parts = model.parts.filter(p => p.g === 'head' || p.g === 'eyes');
  const shot = document.createElement('canvas'); shot.width = shot.height = 1024;
  const once = figureRenderer(shot, M.cls.id, model);
  if (!once) return;
  once.draw({ yaw: -0.3, pitch: 0.12 });
  const flat = document.createElement('canvas'); flat.width = flat.height = 1024;
  const f = flat.getContext('2d'); f.drawImage(shot, 0, 0);
  const d = f.getImageData(0, 0, 1024, 1024).data;
  let l = 1024, r = 0, t = 1024, b = 0;
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (d[(y * 1024 + x) * 4 + 3] > 8) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r <= l) return;
  const side = Math.max(r - l, b - t) + 1, icon = document.createElement('canvas'); icon.width = icon.height = 128;
  icon.getContext('2d').drawImage(flat, (l + r - side) / 2, (t + b - side) / 2, side, side, 0, 0, 128, 128);
  const link = document.createElement('link'); link.rel = 'icon'; link.type = 'image/png'; link.href = icon.toDataURL('image/png'); document.head.append(link);
})();

function saveCard() {
  const S = M.share, c = document.createElement('canvas'); c.width = 1200; c.height = 675;
  const x = c.getContext('2d'), sans = 'system-ui, "Segoe UI", sans-serif', mono = 'Consolas, Menlo, monospace';
  const wall = x.createRadialGradient(240, 300, 40, 340, 320, 900); wall.addColorStop(0, '#ffffff'); wall.addColorStop(1, '#e9e7e3');
  x.fillStyle = wall; x.fillRect(0, 0, 1200, 675);
  x.fillStyle = '#17182b'; x.font = 'bold 26px ' + mono; x.fillText('SIDEQUEST', 70, 92);
  x.fillStyle = 'rgba(52,44,32,.14)'; x.beginPath(); x.ellipse(238, 452, 140, 16, 0, 0, 7); x.fill();
  const shot = document.createElement('canvas'); shot.width = shot.height = 720;
  const once = figureRenderer(shot, M.cls.id, figureModel(M.cls.id));
  if (once) { once.draw({ yaw: -0.42, pitch: 0.2 }); x.drawImage(shot, 58, 112, 360, 360); }
  x.fillStyle = '#17182b'; x.font = 'bold 56px ' + sans; x.fillText(S.cls, 70, 540);
  x.fillStyle = '#666b84'; x.font = '26px ' + mono; x.fillText('LEVEL ' + S.level + ' · ' + S.cleared + (S.cleared === 1 ? ' QUEST CLEARED' : ' QUESTS CLEARED'), 70, 588);
  S.stats.forEach((s, i) => {
    const y = 160 + i * 84;
    x.fillStyle = '#666b84'; x.font = '24px ' + mono; x.fillText(s.name.toUpperCase(), 480, y);
    x.fillStyle = '#17182b'; x.textAlign = 'right'; x.fillText(s.value === null ? 'n/a' : String(s.value), 1130, y); x.textAlign = 'left';
    x.fillStyle = '#dedbd5'; x.fillRect(480, y + 14, 650, 20);
    x.fillStyle = '#6b5cf0'; x.fillRect(480, y + 14, 6.5 * (s.value ?? 0), 20);
  });
  x.fillStyle = '#666b84'; x.font = '22px ' + mono; x.fillText(S.turns.toLocaleString() + ' turns · ' + S.sessions + ' sessions · last ' + S.days + ' days' + (M.isDemo ? ' · demo' : ''), 480, 610);
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'sidequest-card.png'; a.click();
}
`;
