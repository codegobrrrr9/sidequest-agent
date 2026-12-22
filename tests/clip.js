// How far a held item sinks into the body in the idle pose. Samples points on every item box and looks for them inside another box.
const R = ([x, y, z] = [0, 0, 0]) => (p) => {
  let [a, b, c] = p;
  [b, c] = [b * Math.cos(x) - c * Math.sin(x), b * Math.sin(x) + c * Math.cos(x)];
  [a, c] = [a * Math.cos(y) + c * Math.sin(y), c * Math.cos(y) - a * Math.sin(y)];
  [a, b] = [a * Math.cos(z) - b * Math.sin(z), a * Math.sin(z) + b * Math.cos(z)];
  return [a, b, c];
};
const add = (p, q) => p.map((v, i) => v + q[i]);

export function clipping(model) {
  const toBody = (g, p) => { while (g !== 'body' && g !== 'hero' && g !== 'world') { const G = model.groups[g]; p = add(R(G.rot)(p), G.pivot); g = G.parent; } return p; };
  const corners = (part) => {
    const out = [], n = 6;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) {
      if (![i, j, k].some(v => v === 0 || v === n)) continue;
      out.push(toBody(part.g, add(part.p, R(part.r)([(i / n - 0.5) * part.s[0], (j / n - 0.5) * part.s[1], (k / n - 0.5) * part.s[2]]))));
    }
    return out;
  };
  const hand = (p) => (p.g === 'armL' || p.g === 'armR') && p.p[1] === -7.4 && p.s[1] === 2.7; // the fists, which are meant to hold things
  const solid = model.parts.filter(p => ['body', 'head', 'armL', 'armR'].includes(p.g) && !hand(p));
  // inside = deeper than 0.35 units in all three directions (box axes); inverse of the box transform is found numerically
  const inside = (q, part) => {
    const o = toBody(part.g, part.p);
    const axes = [0, 1, 2].map(i => { const e = [0, 0, 0]; e[i] = 1; return toBody(part.g, add(part.p, R(part.r)(e))).map((v, k) => v - o[k]); });
    return axes.every((ax, i) => Math.abs(ax.reduce((s, v, k) => s + v * (q[k] - o[k]), 0)) < part.s[i] / 2 - 0.35);
  };
  let hits = 0;
  for (const part of model.parts.filter(p => p.g === 'item')) for (const q of corners(part)) if (solid.some(s => inside(q, s))) hits++;
  return hits;
}
