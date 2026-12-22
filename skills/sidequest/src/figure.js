// The 3D figure. These three functions are inlined into the page with String(fn), so each must stay self-contained.

// Pure data: bevelled boxes in named groups. Positions are relative to the group's pivot; +z faces the viewer.
export function figureModel(id) {
  const LOOKS = {
    apprentice: { coat: '#9a9fb0', trim: '#c3c7d4', shirt: '#e6dcc6', pants: '#7b7f8c', hair: '#8a5a36', streak: '#a8743f', head: 'hair', item: 'book' },
    adventurer: { coat: '#3f7fd0', trim: '#7fbdee', shirt: '#9a6a47', pants: '#85878f', hair: '#3a2b26', streak: '#c9b552', head: 'hair', item: 'sword', pack: 1 },
    sniper: { coat: '#3e7d55', trim: '#69ab78', shirt: '#8b6b45', pants: '#5d5a50', hair: '#6b3f26', streak: '#8a5530', head: 'hood', item: 'bow', pack: 1 },
    guardian: { coat: '#b9c2d3', trim: '#4f7fd8', shirt: '#4f7fd8', pants: '#6d7486', hair: '#4a352a', streak: '#6b4c38', head: 'helm', item: 'sword', shield: 1 },
    commander: { coat: '#b8434a', trim: '#f0c55a', shirt: '#f2ead8', pants: '#3f4256', hair: '#2b2a33', streak: '#57566a', head: 'hair', item: 'flag', cape: 1 },
    hoarder: { coat: '#c98a2e', trim: '#f0c55a', shirt: '#7d5a3a', pants: '#7a6a55', hair: '#b5562b', streak: '#d97a3a', head: 'hair', item: 'sack', pack: 1.45 },
    nightowl: { coat: '#5b4a9e', trim: '#8f7be0', shirt: '#3a3166', pants: '#38345a', hair: '#26243a', streak: '#6a5acd', head: 'hood', item: 'lantern', cape: 1 },
    risktaker: { coat: '#34333d', trim: '#ff6b35', shirt: '#ece5d5', pants: '#4a4d5c', hair: '#d9362b', streak: '#ff8a3d', head: 'mohawk', item: 'dice' },
  };
  const L = LOOKS[id] || LOOKS.apprentice;
  const SKIN = '#f3c29c', LEATHER = '#8a4f30', DARK = '#1d1a22', WOOD = '#96704f', STEEL = '#aeb4bd', GOLD = '#e9b949';
  const groups = {
    world: { pivot: [0, 0, 0] },
    hero: { parent: 'world', pivot: [0, 0, 0] }, // everything that leaves the ground; the base stays in world
    body: { parent: 'hero', pivot: [0, 0, 0] },
    head: { parent: 'body', pivot: [0, 16.6, 0] },
    eyes: { parent: 'head', pivot: [0, 4.5, 4.55] },
    armL: { parent: 'body', pivot: [-5.4, 15.4, 0], rot: [0, 0, -0.2] },
    armR: { parent: 'body', pivot: [5.4, 15.4, 0], rot: [0, 0, 0.2] },
    item: { parent: 'armL', pivot: [0, -7.4, 1.2] },
  };
  const parts = [];
  const box = (g, p, s, c, o) => parts.push({ g, p, s, c, ...o });

  // base
  box('world', [0, -0.8, 0], [22, 1.6, 22], '#9db352', { round: 18, bevel: 0.35 });
  for (const [x, z] of [[-8, 4], [7.5, 5], [-5, -7], [8.5, -3], [1, 8.6], [-9, -2]]) {
    for (const k of [-0.6, 0, 0.6]) box('world', [x + k, 0.6, z], [0.55, 1.5 - Math.abs(k), 0.55], '#7d9638', { taper: 0.15, r: [0, 0, -k * 0.6], bevel: 0.08 });
  }

  // boots and legs
  for (const x of [-2.6, 2.6]) {
    box('hero', [x, 1.5, 0.5], [4.1, 3, 5], LEATHER);
    box('hero', [x, 3, 0.1], [4.3, 0.8, 4.2], '#6e3d25');
    box('hero', [x * 0.93, 4.6, 0], [3.5, 2.6, 3.5], L.pants);
    box('hero', [x * 0.9, 6.2, 0], [2.4, 0.9, 2.4], SKIN);
    box('hero', [x * 0.86, 8, 0], [3.6, 2.8, 3.6], L.pants);
  }

  // torso
  box('body', [0, 9.5, 0], [8, 1.4, 4.8], L.pants);
  box('body', [0, 13.1, 0], [8.8, 6.6, 5.2], L.coat, { taper: 0.93 });
  box('body', [0, 13.2, 2.5], [3.4, 6.2, 0.6], L.shirt, { bevel: 0.12 });
  for (const x of [-2.1, 2.1]) {
    box('body', [x, 13.2, 2.7], [1, 6.8, 0.8], L.trim, { bevel: 0.2 });
    box('body', [x * 1.62, 10.1, 2.3], [2.6, 0.9, 1.2], L.trim, { bevel: 0.2 });
  }
  box('body', [0, 16.8, 0], [3.6, 1.2, 3], SKIN);

  if (L.pack) {
    const k = L.pack;
    for (const x of [-3.1, 3.1]) box('body', [x, 14, 2.75], [1, 5.6, 0.55], LEATHER, { bevel: 0.15, r: [0, 0, x > 0 ? -0.08 : 0.08] });
    box('body', [0, 13, -2.7 - 1.7 * k], [7 * k, 6.6 * k, 3.4 * k], '#a2673a', { bevel: 0.8 });
    box('body', [0, 13 + 2.4 * k, -2.7 - 1.9 * k], [7.4 * k, 2 * k, 3.6 * k], LEATHER, { bevel: 0.5 });
    box('body', [0, 13 + 4.3 * k, -2.7 - 1.6 * k], [8.6 * k, 2.3, 2.3], '#c9a06a', { bevel: 0.7 });
  }
  if (L.cape) box('body', [0, 10.6, -3.6], [9.6, 12, 0.9], id === 'nightowl' ? '#3f3378' : '#8e2f38', { taper: 0.82, r: [0.14, 0, 0], bevel: 0.3 });

  // arms
  for (const g of ['armL', 'armR']) {
    box(g, [0, -0.3, 0], [3.6, 2.6, 3.8], L.coat, { bevel: 0.8 });
    box(g, [0, -3.2, 0], [3.1, 4.4, 3.3], L.coat);
    box(g, [0, -5.7, 0], [3.7, 1.2, 3.9], L.trim);
    box(g, [0, -7.4, 0], [2.7, 2.7, 3], SKIN, { bevel: 0.6 });
  }

  // head and face
  box('head', [0, 4.8, 0], [10, 9.2, 9], SKIN, { bevel: 0.7 });
  for (const x of [-5.2, 5.2]) box('head', [x, 4.2, 0.6], [0.9, 2.2, 1.8], SKIN, { bevel: 0.3 });
  for (const x of [-2.2, 2.2]) {
    box('eyes', [x, 0, 0], [1.15, 1.8, 0.35], DARK, { bevel: 0.14 });
    box('eyes', [x - 0.25, 0.45, 0.2], [0.35, 0.4, 0.1], '#ffffff', { bevel: 0.03, glow: 1 });
    box('head', [x, 6.2, 4.6], [1.9, 0.45, 0.35], L.hair, { bevel: 0.1, r: [0, 0, x > 0 ? -0.08 : 0.08] });
  }
  box('head', [0, 3.3, 4.8], [0.9, 1.1, 0.7], '#e9ad87', { bevel: 0.25 });
  box('head', [0, 1.7, 4.55], [1.6, 0.38, 0.25], '#a4554a', { bevel: 0.08 });
  for (const x of [-1.05, 1.05]) box('head', [x, 1.92, 4.55], [0.75, 0.36, 0.25], '#a4554a', { bevel: 0.08, r: [0, 0, x > 0 ? 0.55 : -0.55] });

  if (L.head === 'hair') {
    box('head', [-0.9, 9.3, -0.1], [8.8, 2.8, 10], L.hair, { bevel: 0.7 });
    box('head', [4.2, 9.1, -0.1], [2.4, 2.6, 10.1], L.streak, { bevel: 0.6 });
    box('head', [0, 5.8, -4.2], [10.8, 7.4, 2], L.hair);
    box('head', [-5.1, 6.6, -1], [1.4, 5.4, 6], L.hair);
    box('head', [5.1, 6.9, -1], [1.4, 4.8, 6], L.streak);
    box('head', [-3, 7.8, 4.5], [4.8, 1.9, 1.2], L.hair, { bevel: 0.4 });
    box('head', [3.9, 7.6, 4.4], [2.6, 2.2, 1], L.streak, { bevel: 0.35 });
  } else if (L.head === 'mohawk') {
    box('head', [0, 9.45, -0.4], [9.2, 0.55, 8.4], '#8a2f28', { bevel: 0.25 });
    [[3.6, 2.6], [1.3, 3.8], [-1.1, 4.2], [-3.5, 3.2]].forEach(([z, h], i) => box('head', [0, 9.6 + h / 2, z], [2.4, h, 2.5], i % 2 ? L.streak : L.hair, { taper: 0.6, bevel: 0.4 }));
    box('head', [0, 8.2, 4.55], [10.4, 0.8, 0.5], '#22202a', { bevel: 0.15 });
    for (const x of [-2.2, 2.2]) { // goggles pushed up on the forehead
      box('head', [x, 8.3, 4.9], [2.9, 2, 0.8], '#8b8f98', { bevel: 0.6 });
      box('head', [x, 8.3, 5.35], [2, 1.2, 0.3], '#6fd8e8', { bevel: 0.3 });
    }
    box('head', [3.3, 2.7, 4.6], [1.9, 0.7, 0.2], '#f4ecd8', { bevel: 0.08, r: [0, 0, 0.45] });
  } else {
    const c = L.head === 'helm' ? STEEL : L.coat, edge = L.head === 'helm' ? GOLD : L.trim;
    box('head', [0, 9.6, -0.2], [11.4, 2.4, 10.4], c, { bevel: 0.9 });
    box('head', [0, 5.2, -4.3], [11.4, 8.6, 2.2], c);
    for (const x of [-5.4, 5.4]) box('head', [x, 5.2, -0.8], [1.4, 8, 7.6], c);
    box('head', [0, 8.4, 4.6], [10.2, 0.9, 1.1], edge, { bevel: 0.25 });
    if (L.head === 'helm') box('head', [0, 11.3, -0.4], [1.6, 1.8, 7.4], L.trim, { bevel: 0.6 });
    else box('head', [0, 11.2, -2.6], [5, 1.8, 4.6], c, { taper: 0.5 });
  }

  // held item, in the figure's left hand as you face it
  const it = (p, s, c, o) => box('item', p, s, c, o);
  if (L.item === 'sword') {
    // forearm raised, handle through the fist, blade up and out: clear of the arm and body (tests/clip.js)
    groups.armL.rot = [-0.5, 0, -0.2];
    Object.assign(groups.item, { pivot: [0, -7.4, 0], rot: [1.2, -0.25, 0.35] });
    const blade = id === 'guardian' ? STEEL : WOOD;
    it([0, 0.3, 0], [0.9, 4, 0.9], '#6e4a33', { bevel: 0.2 });
    it([0, -2.1, 0], [1.4, 0.9, 1.4], '#8b8f98');
    it([0, 2.7, 0], [4.6, 1.1, 1.5], '#a5553f', { bevel: 0.3 });
    it([0, 6.8, 0], [2.2, 7.2, 0.7], blade, { bevel: 0.2 });
    it([0, 11.3, 0], [2.2, 1.8, 0.7], blade, { taper: 0.05, bevel: 0.1 });
    it([0, 6.8, 0.4], [0.35, 7, 0.15], '#6e4a33', { bevel: 0.05 });
  } else if (L.item === 'bow') {
    // held upright in front of the fist, string turned away from the body
    groups.armL.rot = [-0.5, 0, -0.2];
    Object.assign(groups.item, { pivot: [0, -7.4, 1.6], rot: [0.5, 0, 0.2] });
    it([0, 0, 0], [0.9, 3, 0.9], LEATHER, { bevel: 0.25 });
    for (const d of [1, -1]) {
      it([-0.6, d * 3.6, 0], [0.8, 4.8, 0.8], WOOD, { r: [0, 0, d * 0.28], bevel: 0.2 });
      it([-2, d * 6.7, 0], [0.7, 2.6, 0.7], WOOD, { r: [0, 0, d * 0.9], bevel: 0.2 });
    }
    it([-2.9, 0, 0], [0.16, 14.6, 0.16], '#efeadb', { bevel: 0.02 });
  } else if (L.item === 'book') {
    it([0, 0, 1], [4.4, 5.2, 1.4], '#7a4b8f', { r: [0.15, 0, -0.15], bevel: 0.25 });
    it([0.1, 0, 1.05], [4.5, 4.7, 0.9], '#f4ecd8', { r: [0.15, 0, -0.15], bevel: 0.1 });
    it([0, 0, 1.75], [1.5, 1.5, 0.2], GOLD, { r: [0.15, 0, 0.64], bevel: 0.05 });
  } else if (L.item === 'flag') {
    groups.item.rot = [0, 0, 0.45];
    it([0, 4, 0], [0.8, 20, 0.8], WOOD, { bevel: 0.2 });
    it([0, 14.5, 0], [1.6, 1.6, 1.6], GOLD, { bevel: 0.6 });
    it([-3.4, 11, 0], [6.2, 5, 0.5], '#b8434a', { bevel: 0.15 });
    it([-3.4, 11, 0.3], [2.2, 2.2, 0.25], GOLD, { r: [0, 0, 0.78], bevel: 0.08 });
  } else if (L.item === 'sack') {
    it([-0.8, -2.6, 0.8], [5.6, 5.2, 5], '#c9a06a', { taper: 0.6, bevel: 1.4 });
    it([-0.8, 0.3, 0.8], [2.2, 1.2, 2.2], LEATHER);
    for (const [x, z] of [[-6.5, 6], [-4.6, 7.4], [-7.6, 4.2]]) box('world', [x, 0.3, z], [2, 0.6, 2], GOLD, { round: 10, bevel: 0.12 });
  } else if (L.item === 'dice') {
    const die = (g, x, y, z, k, turn) => {
      box(g, [x, y, z], [k, k, k], '#f6f3ec', { bevel: k * 0.16, r: [0, turn, 0] });
      const c = Math.cos(turn), s = Math.sin(turn);
      for (const [u, v] of [[-0.24, 0.24], [0, 0], [0.24, -0.24]]) box(g, [x + u * k * c + 0.5 * k * s, y + v * k, z - u * k * s + 0.5 * k * c], [k * 0.17, k * 0.17, 0.18], DARK, { bevel: 0.05, r: [0, turn, 0] });
      box(g, [x, y + 0.5 * k, z], [k * 0.19, 0.18, k * 0.19], '#d9362b', { bevel: 0.05 });
    };
    die('item', -0.3, -1.6, 1, 3.6, 0.3);
    die('world', -7.2, 1, 5, 2, -0.5);
  } else if (L.item === 'lantern') {
    it([0, -1.4, 0.6], [0.5, 2, 0.5], DARK, { bevel: 0.1 });
    it([0, -2.6, 0.6], [3.6, 0.8, 3.6], '#3a3440');
    it([0, -4.4, 0.6], [2.8, 2.8, 2.8], '#ffd36b', { glow: 1, bevel: 0.5 });
    it([0, -6.1, 0.6], [3.4, 0.8, 3.4], '#3a3440');
  }
  if (L.shield) {
    box('armR', [1.4, -5.6, 2.4], [6.4, 7.6, 1], '#4f7fd8', { taper: 1.06, r: [0, 0.2, -0.2], bevel: 0.4 });
    box('armR', [1.5, -5.6, 3], [2.4, 2.4, 0.5], GOLD, { r: [0, 0.2, 0.58], bevel: 0.15 });
  }
  return { groups, parts };
}

// A tiny WebGL2 renderer: bevelled boxes, one key light with soft shadows.
export function figureRenderer(canvas, id, model) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;

  // 4x4 matrices, column major
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const RX = (a) => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
  const RY = (a) => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
  const RZ = (a) => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const rot = (r) => r ? mul(RZ(r[2]), mul(RY(r[1]), RX(r[0]))) : I();

  // A bevelled box (or bevelled prism when `round` is set), as triangles with flat normals.
  function mesh(part) {
    const [w, h, d] = part.s, b = Math.min(part.bevel ?? 0.45, w / 2.2, h / 2.2, d / 2.2), taper = part.taper ?? 1;
    const pts = [];
    if (part.round) {
      for (let i = 0; i < part.round; i++) {
        const a = (i / part.round) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        for (const [rr, y] of [[w / 2 - b, h / 2], [w / 2, h / 2 - b], [w / 2, -h / 2 + b], [w / 2 - b, -h / 2]]) pts.push([c * rr, y, s * rr]);
      }
    } else {
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const x = sx * w / 2, y = sy * h / 2, z = sz * d / 2;
        pts.push([x, y - sy * b, z - sz * b], [x - sx * b, y, z - sz * b], [x - sx * b, y - sy * b, z]);
      }
    }
    // convex hull: every shape here is convex, so find the supporting planes of the points
    const faces = new Map(), sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
    const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      let n = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i]));
      const len = Math.hypot(n[0], n[1], n[2]); if (len < 1e-7) continue;
      n = [n[0] / len, n[1] / len, n[2] / len];
      let off = dot(n, pts[i]); if (off < 0) { n = [-n[0], -n[1], -n[2]]; off = -off; }
      const key = n.map(v => Math.round(v * 500)).join(',');
      if (faces.has(key) || pts.some(p => dot(n, p) > off + 1e-5)) continue;
      faces.set(key, { n, on: pts.filter(p => Math.abs(dot(n, p) - off) < 1e-5) });
    }
    const data = [];
    const warp = (p) => { const t = taper + (1 - taper) * (0.5 - p[1] / h); return [p[0] * t, p[1], p[2] * (part.taper < 0.3 ? 1 : t)]; };
    for (const { n, on } of faces.values()) {
      const m = [0, 1, 2].map(i => on.reduce((a, p) => a + p[i], 0) / on.length);
      const u = sub(on[0], m), v = cross(n, u);
      on.sort((p, q) => Math.atan2(dot(sub(p, m), v), dot(sub(p, m), u)) - Math.atan2(dot(sub(q, m), v), dot(sub(q, m), u)));
      const poly = on.map(warp);
      let nn = cross(sub(poly[1], poly[0]), sub(poly[2], poly[0]));
      const len = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn = nn.map(x => x / len);
      if (dot(nn, n) < 0) nn = nn.map(x => -x);
      for (let i = 1; i + 1 < poly.length; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) data.push(p[0], p[1], p[2], nn[0], nn[1], nn[2]);
    }
    return data;
  }

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'n'); gl.linkProgram(p); return p; };
  const main = program(`#version 300 es
    in vec3 p; in vec3 n; uniform mat4 model, view, light; out vec3 vn; out vec4 ls;
    void main(){ vec4 w = model * vec4(p,1.); vn = normalize(mat3(model) * n); ls = light * (w + vec4(vn*.12,0.)); gl_Position = view * w; }`,
  `#version 300 es
    precision highp float; precision highp sampler2DShadow;
    in vec3 vn; in vec4 ls; uniform vec3 color; uniform float glow; uniform sampler2DShadow map; out vec4 o;
    void main(){
      vec3 n = normalize(vn), s = ls.xyz/ls.w*.5+.5;
      float lit = 0.;
      for (int x=-2; x<=2; x++) for (int y=-2; y<=2; y++) lit += texture(map, vec3(s.xy + vec2(x,y)/900., s.z-.0015));
      lit /= 25.;
      float key = max(dot(n, normalize(vec3(-.45,.75,.62))), 0.) * lit;
      vec3 sky = mix(vec3(.52,.47,.46), vec3(.74,.77,.84), n.y*.5+.5);
      float fill = max(dot(n, normalize(vec3(.8,.15,.3))), 0.) * .14;
      vec3 c = color * (sky*.86 + key*.56 + fill);
      o = vec4(mix(c, color*1.08, glow), 1.);
    }`);
  const depth = program(`#version 300 es
    in vec3 p; in vec3 n; uniform mat4 model, light; void main(){ gl_Position = light * model * vec4(p,1.); }`,
  `#version 300 es
    precision mediump float; out vec4 o; void main(){ o = vec4(1.); }`);
  const U = (p, name) => gl.getUniformLocation(p, name);

  const items = model.parts.map(part => {
    const data = mesh(part), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    return { part, vao, count: data.length / 6, color: [1, 3, 5].map(i => parseInt(part.c.slice(i, i + 2), 16) / 255) };
  });

  const SIZE = 1024, tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
  for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);

  // light: orthographic, from the upper front left
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map(x => x / l); };
  const f = norm([-0.45, 0.75, 0.62]), r = norm([f[2], 0, -f[0]]), up = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const lightView = [r[0], up[0], f[0], 0, r[1], up[1], f[1], 0, r[2], up[2], f[2], 0, 0, 0, 0, 1];
  const light = mul(S(1 / 22, 1 / 22, -1 / 40), mul(lightView, T(0, -13, 0)));

  // pose: { yaw, pitch, group: {name: {move:[x,y,z], rot:[x,y,z], scale:[x,y,z]}} }
  function draw(pose) {
    const extra = pose.group || {}, world = {};
    const matrix = (name) => {
      if (world[name]) return world[name];
      const g = model.groups[name], e = extra[name] || {}, mv = e.move || [0, 0, 0], sc = e.scale || [1, 1, 1];
      const base = g.rot || [0, 0, 0], add = e.rot || [0, 0, 0];
      let m = mul(T(g.pivot[0] + mv[0], g.pivot[1] + mv[1], g.pivot[2] + mv[2]), mul(rot([base[0] + add[0], base[1] + add[1], base[2] + add[2]]), S(sc[0], sc[1], sc[2])));
      if (name === 'world') m = mul(RY(pose.yaw), m);
      return (world[name] = g.parent ? mul(matrix(g.parent), m) : m);
    };
    const models = items.map(it => mul(matrix(it.part.g), mul(T(...it.part.p), rot(it.part.r))));
    gl.enable(gl.DEPTH_TEST);
    const pass = (prog, set) => items.forEach((it, i) => {
      gl.uniformMatrix4fv(U(prog, 'model'), false, models[i]); set(it);
      gl.bindVertexArray(it.vao); gl.drawArrays(gl.TRIANGLES, 0, it.count);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SIZE, SIZE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth); gl.uniformMatrix4fv(U(depth, 'light'), false, light); pass(depth, () => {});

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const aspect = canvas.width / canvas.height, k = 1 / Math.tan(0.21), tall = Math.min(1, aspect / 0.86), near = 10, far = 200;
    const proj = [k * tall / aspect, 0, 0, 0, 0, k * tall, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const view = mul(proj, mul(T(0, 0, -94), mul(RX(pose.pitch), T(0, -13.6, 0))));
    gl.useProgram(main);
    gl.uniformMatrix4fv(U(main, 'view'), false, view); gl.uniformMatrix4fv(U(main, 'light'), false, light);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U(main, 'map'), 0);
    pass(main, (it) => { gl.uniform3fv(U(main, 'color'), it.color); gl.uniform1f(U(main, 'glow'), it.part.glow || 0); });
  }
  return { draw };
}

// The animated, spinnable figure on the page. `lines` are what it says when poked.
export function stage(canvas, bubble, id, render, lines) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const fit = () => { const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio); if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; } };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOME = -0.42;
  let yaw = HOME, pitch = 0.2, spin = 0, drag = null, touched = 0, hop = -1e9, said = 0, hide = 0, look = [0, 0], head = [0, 0], shown = true, last = 0;
  let turntable = !calm, homing = false;

  function frame(t) {
    requestAnimationFrame(frame);
    if (!shown) return;
    fit();
    const dt = Math.min(64, t - last); last = t;
    const h = (t - hop) / 900, jumping = h >= 0 && h < 1;
    if (!drag) {
      yaw += spin; spin *= 0.94;
      if (turntable && t - touched > 1500 && Math.abs(spin) < 0.01) { yaw += dt * 0.00045; pitch += (0.2 - pitch) * 0.03; } // slow turntable, one turn in about 14 s
      else if (homing) { yaw += Math.atan2(Math.sin(HOME - yaw), Math.cos(HOME - yaw)) * 0.07; pitch += (0.2 - pitch) * 0.07; } // switched off: turn to face the viewer
    }
    const breath = calm ? 0 : Math.sin(t / 620);
    // crouch, leave the ground, land and settle
    const air = jumping && h > 0.16 && h < 0.82 ? Math.sin(Math.PI * (h - 0.16) / 0.66) : 0;
    const crouch = !jumping || calm ? 0 : h < 0.16 ? Math.sin(Math.PI * h / 0.16) : h > 0.82 ? Math.sin(Math.PI * (h - 0.82) / 0.18) : 0;
    const wave = jumping ? Math.sin(Math.min(1, h * 1.4) * Math.PI) : 0;
    head = [head[0] + (look[0] - head[0]) * 0.08, head[1] + (look[1] - head[1]) * 0.08];
    const idleTurn = calm ? 0 : Math.sin(t / 3100) * 0.18 + Math.sin(t / 1300) * 0.04;
    render.draw({ yaw, pitch, group: {
      hero: { move: [0, air * 3, 0], scale: [1 + crouch * 0.07, 1 - crouch * 0.11 + air * 0.03, 1 + crouch * 0.07] },
      body: { move: [0, breath * 0.14, 0] },
      head: { move: [0, breath * 0.1, 0], rot: [head[1], head[0] + idleTurn, calm ? 0 : Math.sin(t / 2300) * 0.035] },
      eyes: { scale: [1, !calm && t % 3900 < 130 ? 0.12 : 1, 1] },
      armL: { rot: [-wave * 0.8, 0, -breath * 0.04 - wave * 0.35] },
      armR: { rot: [Math.sin(t / 900) * (calm ? 0 : 0.07), 0, breath * 0.04 + wave * 1.1] },
    } });
  }

  function poke() {
    touched = hop = performance.now();
    if (turntable) spin = 0.39; // about one full turn before it settles
    bubble.textContent = lines[said++ % lines.length];
    bubble.classList.add('on');
    clearTimeout(hide); hide = setTimeout(() => bubble.classList.remove('on'), 3200);
  }
  canvas.onpointerdown = (e) => { homing = false; drag = { x: e.clientX, y: e.clientY, moved: 0 }; spin = 0; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => {
    const b = canvas.getBoundingClientRect();
    look = drag ? [0, 0] : [((e.clientX - b.left) / b.width - 0.5) * 0.9, ((e.clientY - b.top) / b.height - 0.35) * 0.45];
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    yaw += dx * 0.012; spin = dx * 0.012; pitch = Math.max(-0.05, Math.min(0.75, pitch + dy * 0.008));
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    touched = performance.now();
  };
  canvas.onpointerleave = () => { look = [0, 0]; };
  canvas.onpointerup = () => { const tap = drag && drag.moved < 6; drag = null; touched = performance.now(); if (tap) { spin = 0; poke(); } };
  canvas.onpointercancel = () => { drag = null; };
  canvas.onkeydown = (e) => {
    const turn = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
    if (turn) { e.preventDefault(); homing = false; yaw += turn; touched = performance.now(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); }
  };
  if (window.IntersectionObserver) new IntersectionObserver((es) => { shown = es[0].isIntersecting; }).observe(canvas);
  requestAnimationFrame(frame);
  return {
    spinning: () => turntable,
    setSpin(on) { turntable = on; homing = !on; spin = 0; touched = -1e9; },
  };
}
