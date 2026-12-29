// Stand-in cut-out art, drawn in code at build time.
// Replace with the layered originals from the "love you." reel when they arrive.

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const f = (n: number) => n.toFixed(1);
const polar = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const;

/** Ragged line from a to b: slow wander plus small bites. */
function ragged(ax: number, ay: number, bx: number, by: number, amp: number, r: () => number) {
  const len = Math.hypot(bx - ax, by - ay);
  const n = Math.max(6, Math.round(len / 7));
  const nx = -(by - ay) / len, ny = (bx - ax) / len;
  const p1 = r() * 9, p2 = r() * 9;
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const o = amp * (0.55 * Math.sin(t * len * 0.021 + p1) + 0.3 * Math.sin(t * len * 0.067 + p2) + (r() - 0.5) * 0.9);
    out.push([ax + (bx - ax) * t + nx * o, ay + (by - ay) * t + ny * o]);
  }
  return out;
}
const toPath = (pts: (readonly [number, number])[]) => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';

/** A torn scrap: pale fibre underneath, coloured face on top. */
export function scrap(w: number, h: number, seed: number, amp = 5) {
  const make = (inset: number, s: number) => {
    const r = rng(s), i = inset + amp;
    return toPath([
      ...ragged(i, i, w - i, i, amp, r), ...ragged(w - i, i, w - i, h - i, amp, r),
      ...ragged(w - i, h - i, i, h - i, amp, r), ...ragged(i, h - i, i, i, amp, r),
    ]);
  };
  return { under: make(0, seed), face: make(4, seed) };
}

/** Torn top edge for a full-width sheet. */
export function tornEdge(w: number, h: number, seed: number) {
  const line = (y: number, s: number) => {
    const pts = ragged(0, y, w, y, h * 0.24, rng(s));
    return 'M0 ' + h + 'L' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'L' + w + ' ' + h + 'Z';
  };
  return { under: line(h * 0.34, seed), face: line(h * 0.56, seed + 1) };
}

export function dial() {
  const r = rng(11);
  const gold = '#d9b661';
  let s = '<circle r="494" fill="#efdcae"/><circle r="482" fill="#232923"/>';
  s += `<g fill="none" stroke="${gold}">`;
  for (const [rad, w] of [[470, 3], [398, 2.4], [388, 1], [300, 1], [206, 1.6], [198, 1]]) s += `<circle r="${rad}" stroke-width="${w}"/>`;
  let ticks = '';
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2, [x1, y1] = polar(398, a), [x2, y2] = polar(i % 15 === 0 ? 424 : i % 3 === 0 ? 412 : 405, a);
    ticks += `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
  }
  s += `<path d="${ticks}" stroke-width="1.6"/>`;
  let web = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = ((i + 5) / 12) * Math.PI * 2;
    const [x1, y1] = polar(388, a), [x2, y2] = polar(388, b);
    web += `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
  }
  s += `<path d="${web}" stroke-width=".9" opacity=".7"/>`;
  let con = '', stars = '';
  for (let i = 0; i < 13; i++) {
    let a = r() * 6.28, rad = 220 + r() * 140, [x, y] = polar(rad, a);
    con += `M${f(x)} ${f(y)}`;
    for (let k = 0; k < 4; k++) {
      stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.4 + r() * 3.4)}"/>`;
      a += 0.1 + r() * 0.17; rad = Math.min(376, Math.max(214, rad + (r() - 0.5) * 90)); [x, y] = polar(rad, a);
      con += `L${f(x)} ${f(y)}`;
    }
  }
  s += `<path d="${con}" stroke-width="1.3"/></g><g fill="${gold}">${stars}</g>`;
  s += `<g fill="${gold}" font-family="'Old Standard TT',serif" font-size="44" text-anchor="middle">`;
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => (s += `<text transform="rotate(${i * 30}) translate(0 -431)">${n}</text>`));
  return s + '</g>';
}

export function sun() {
  const ink = '#3a2410';
  const rays: string[] = [], etch: string[] = [];
  const R0 = 146;
  for (let i = 0; i < 20; i++) {
    const wavy = i % 2 === 0, a0 = (i / 20) * Math.PI * 2 - Math.PI / 2, R1 = wavy ? 345 : 296;
    const at = (t: number, side: number) => {
      const bend = wavy ? 0.095 * Math.sin(t * Math.PI * 2.1) * (0.4 + t) : 0;
      const half = (wavy ? 0.165 : 0.14) * Math.pow(1 - t, 0.86);
      return polar(R0 - 12 + (R1 - R0 + 12) * t, a0 + bend + half * side * (R0 / (R0 + (R1 - R0) * t * 0.6)));
    };
    const L: (readonly [number, number])[] = [], Q: (readonly [number, number])[] = [];
    for (let k = 0; k <= 16; k++) { L.push(at(k / 16, -1)); Q.unshift(at(k / 16, 1)); }
    rays.push(toPath([...L, ...Q]));
    for (const side of [-0.45, 0.1, 0.4, 0.62, 0.8]) {
      const end = side < 0 ? 9 : 14 - Math.round(side * 4);
      let d = '';
      for (let k = 1; k <= end; k++) { const p = at(k / 16, side); d += (k === 1 ? 'M' : 'L') + f(p[0]) + ' ' + f(p[1]); }
      etch.push(d);
    }
  }
  const body = rays.join('');
  // shading that follows the round of the cheek
  let hatch = '';
  for (let i = 0; i < 15; i++) hatch += `M${f(58 + i * 6)} ${f(-128 + i * 5)}Q${f(98 + i * 5)} ${f(4)} ${f(34 + i * 6)} ${f(132 - i * 3)}`;
  for (let i = 0; i < 8; i++) hatch += `M${f(-60 + i * 4)} ${f(98 + i * 5)}Q0 ${f(126 + i * 4)} ${f(66 - i * 3)} ${f(96 + i * 5)}`;
  for (let i = 0; i < 6; i++) hatch += `M${f(-136 + i * 6)} -44Q${f(-146 + i * 8)} 6 ${f(-124 + i * 7)} 56`;
  return `
  <g fill="#f3e2b3" stroke="#f3e2b3" stroke-width="17" stroke-linejoin="round"><path d="${body}"/><circle r="${R0}"/></g>
  <path d="${body}" fill="#cf9c34" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="${etch.join('')}" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" opacity=".8"/>
  <circle r="${R0}" fill="#e0b24a" stroke="${ink}" stroke-width="3"/>
  <clipPath id="sunface"><circle r="${R0 - 3}"/></clipPath>
  <g clip-path="url(#sunface)" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    <path d="${hatch}" stroke-width="1.7" opacity=".72"/>
    <path d="M-88 -44C-70 -70 -34 -70 -17 -46C-11 -20 -17 6 -27 25C-23 38 -10 34 -2 40C8 35 20 38 25 26M88 -44C70 -70 38 -70 20 -48" stroke-width="5"/>
    <path d="M-80 -20Q-54 -42 -26 -18Q-54 -5 -80 -20Z M28 -18Q56 -42 82 -20Q56 -5 28 -18Z" fill="#f6e6ba" stroke-width="3.4"/>
    <circle cx="-51" cy="-22" r="9.5" fill="${ink}"/><circle cx="57" cy="-22" r="9.5" fill="${ink}"/>
    <path d="M-84 -32Q-54 -54 -22 -30M24 -30Q56 -54 86 -32M-74 -8Q-54 2 -32 -8M36 -8Q56 2 76 -8" stroke-width="2.2"/>
    <path d="M-38 68Q-17 57 -3 64Q4 67 11 64Q24 57 42 68Q22 73 2 73Q-20 73 -38 68Z" fill="#b5642c" stroke-width="2.6"/>
    <path d="M-29 73Q2 97 34 73" fill="#c67a3a" stroke-width="2.6"/>
    <path d="M-15 102Q2 109 19 102M-7 48Q-10 54 -7 58M9 48Q12 54 9 58" stroke-width="2.4"/>
  </g>`;
}

/** Cut-paper cloud with engraved contour lines. */
export function cloud(seed: number, fill: string, line: string) {
  const r = rng(seed), blobs: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, hump = Math.sin(t * Math.PI);
    blobs.push([60 + t * 480, 235 - hump * 105 - r() * 26, 48 + hump * 34 + r() * 16]);
  }
  for (let i = 0; i < 6; i++) blobs.push([92 + i * 83, 268, 84]);
  const circles = (d: number) => blobs.map(b => `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(Math.max(2, b[2] + d))}"/>`).join('');
  let curls = '';
  blobs.slice(0, 9).forEach(b => {
    for (let k = 0; k < 5; k++) {
      const rad = b[2] - 9 - k * 9; if (rad < 8) break;
      const a = -2.75 + r() * 0.25, e = a + 2.1 - k * 0.16;
      const [x1, y1] = polar(rad, a), [x2, y2] = polar(rad, e);
      curls += `M${f(b[0] + x1)} ${f(b[1] + y1)}A${f(rad)} ${f(rad)} 0 0 1 ${f(b[0] + x2)} ${f(b[1] + y2)}`;
    }
  });
  return `<g fill="#f3e4bd">${circles(7)}</g><g fill="${line}">${circles(1.5)}</g><g fill="${fill}">${circles(-1.5)}</g><path d="${curls}" fill="none" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>`;
}

export function star() {
  const pts = (R: number, q: number, off: number, n: number) =>
    Array.from({ length: n * 2 }, (_, i) => polar(i % 2 ? q : R, (i / (n * 2)) * Math.PI * 2 + off));
  const long = pts(92, 15, -Math.PI / 2, 4), short = pts(48, 14, -Math.PI / 4, 4);
  let facets = '';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 - Math.PI / 2, [x, y] = polar(92, a), [u, v] = polar(15, a + Math.PI / 4);
    facets += `M0 0L${f(x)} ${f(y)}L${f(u)} ${f(v)}Z`;
  }
  return `<g fill="#f3e2b3" stroke="#f3e2b3" stroke-width="12" stroke-linejoin="round"><path d="${toPath(short)}"/><path d="${toPath(long)}"/></g>
  <path d="${toPath(short)}" fill="#8c6a2a"/><path d="${toPath(long)}" fill="#2b2115"/><path d="${facets}" fill="#c69a43"/>`;
}

/** The olive sprig on the Myréa seal. */
export function sprig() {
  let leaves = '';
  for (let i = 0; i < 7; i++) {
    const x = -200 + i * 58, y = 60 - i * 17, up = i % 2 ? 1 : -1;
    leaves += `<path transform="translate(${x} ${y}) rotate(${up < 0 ? -62 : 34})" d="M0 0C26 -30 84 -32 116 0C84 22 26 24 0 0Z"/>`;
  }
  return `<circle r="484" fill="#2c3a38" stroke="#e3d6bd" stroke-width="18"/><g fill="none" stroke="#e9dcc4" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M-300 90Q-60 60 240 -60"/>${leaves}</g><g fill="#e9dcc4"><ellipse cx="60" cy="100" rx="34" ry="44" transform="rotate(-20 60 100)"/><ellipse cx="128" cy="84" rx="34" ry="44" transform="rotate(-20 128 84)"/></g>`;
}

/** A football: twelve ink pentagons and the seams between them, seen on a sphere of radius 500. */
export function ball() {
  type V = [number, number, number];
  const g = (1 + Math.sqrt(5)) / 2, unit = (v: V): V => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const turn = ([x, y, z]: V): V => { const a = 0.42, b = 0.3, y1 = y * Math.cos(a) - z * Math.sin(a), z1 = y * Math.sin(a) + z * Math.cos(a); return [x * Math.cos(b) + z1 * Math.sin(b), y1, -x * Math.sin(b) + z1 * Math.cos(b)]; };
  const pts: V[] = [];
  for (const s of [-1, 1]) for (const t of [-g, g]) pts.push([0, s, t], [s, t, 0], [t, 0, s]);
  const P = pts.map(p => turn(unit(p))), mix = (a: V, b: V, t: number) => unit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  const near = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.1;
  // points behind the ball are pushed out to its rim, so shapes that go round the edge end there
  const xy = (v: V) => { const k = v[2] < 0 ? 1 / Math.hypot(v[0], v[1]) : 1; return [v[0] * k * 496, v[1] * k * 496] as const; };
  let dark = '', seams = '';
  P.forEach((p, i) => {
    const ring = P.filter((q, j) => j !== i && near(p, q)).map(q => mix(p, q, 0.345));
    const e1 = unit([ring[0][0] - p[0], ring[0][1] - p[1], ring[0][2] - p[2]]), e2: V = [p[1] * e1[2] - p[2] * e1[1], p[2] * e1[0] - p[0] * e1[2], p[0] * e1[1] - p[1] * e1[0]];
    const at = (v: V) => { const d = [v[0] - p[0], v[1] - p[1], v[2] - p[2]]; return Math.atan2(d[0] * e2[0] + d[1] * e2[1] + d[2] * e2[2], d[0] * e1[0] + d[1] * e1[1] + d[2] * e1[2]); };
    ring.sort((a, b) => at(a) - at(b));
    const edge = ring.flatMap((a, k) => [0, 0.25, 0.5, 0.75].map(t => mix(a, ring[(k + 1) % 5], t)));
    if (edge.some(v => v[2] > 0)) dark += toPath(edge.map(xy));
    P.forEach((q, j) => { if (j > i && near(p, q)) { const l = [0.34, 0.45, 0.55, 0.66].map(t => mix(p, q, t)); if (l.every(v => v[2] > 0)) seams += 'M' + l.map(v => xy(v).map(f).join(' ')).join('L'); } });
  });
  let hatch = '';
  for (let r = 300; r < 486; r += 15) { const w = (r - 280) / 200; hatch += `<path d="M${polar(r, 1.0 - w * 0.95).map(f).join(' ')}A${r} ${r} 0 0 1 ${polar(r, 1.0 + w * 0.95).map(f).join(' ')}" stroke-width="${f(2 + w * 4)}"/>`; }
  return `<circle r="497" fill="#f6eeda" stroke="#1d1a16" stroke-width="6"/><path d="${dark}" fill="#1d1a16"/><path d="${seams}" fill="none" stroke="#1d1a16" stroke-width="9" stroke-linecap="round"/><g fill="none" stroke="#1d1a16" opacity=".5" stroke-linecap="round">${hatch}</g>`;
}
