import { rng } from '../lib/art';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!] as const;
};

/** Transparent speckle and fibres: works over any paper colour. */
export function grain() {
  const n = 420, [c, x] = canvas(n, n), r = rng(2), im = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = r();
    im.data.set(v > 0.5 ? [255, 246, 220, (v - 0.5) * 40] : [45, 25, 5, (0.5 - v) * 46], i * 4);
  }
  x.putImageData(im, 0, 0);
  for (let i = 0; i < 70; i++) {
    const px = r() * n, py = r() * n, a = r() * 6.3, l = 4 + r() * 13;
    x.strokeStyle = r() > 0.5 ? 'rgba(60,35,10,.13)' : 'rgba(255,248,225,.11)'; x.lineWidth = 0.7;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l, py + Math.sin(a) * l, px + Math.cos(a + 0.6) * l * 1.4, py + Math.sin(a + 0.6) * l * 1.4); x.stroke();
  }
  return c;
}

/** Fold lines and uneven light, stretched over a whole sheet. */
export function creases() {
  const w = 1200, h = 760, [c, x] = canvas(w, h), r = rng(7);
  for (let i = 0; i < 26; i++) {
    const px = r() * w, py = r() * h, R = 90 + r() * 260, g = x.createRadialGradient(px, py, 0, px, py, R);
    const col = r() > 0.5 ? '70,38,8' : '255,240,200';
    g.addColorStop(0, `rgba(${col},.085)`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  const fold = (x1: number, y1: number, x2: number, y2: number, s: number) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    x.save(); x.translate(x1, y1); x.rotate(a);
    const g = x.createLinearGradient(0, -16, 0, 16);
    g.addColorStop(0, 'rgba(70,38,8,0)'); g.addColorStop(0.47, `rgba(70,38,8,${0.15 * s})`);
    g.addColorStop(0.53, `rgba(255,244,212,${0.32 * s})`); g.addColorStop(1, 'rgba(255,244,212,0)');
    x.fillStyle = g; x.fillRect(0, -16, L, 32); x.restore();
  };
  fold(w * 0.335, -5, w * 0.33, h + 5, 1); fold(w * 0.668, -5, w * 0.672, h + 5, 0.9); fold(-5, h * 0.5, w + 5, h * 0.494, 1);
  for (let i = 0; i < 9; i++) { const a = r() * w, b = r() * h; fold(a, b, a + (r() - 0.5) * 300, b + (r() - 0.5) * 220, 0.3); }
  const v = x.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.68);
  v.addColorStop(0, 'rgba(84,46,10,0)'); v.addColorStop(1, 'rgba(84,46,10,.26)');
  x.fillStyle = v; x.fillRect(0, 0, w, h);
  return c;
}

/** Draw a DOM sheet into a canvas, word for word where the browser put it. */
export function snapshot(root: HTMLElement, W: number, H: number, k: number, grainTile: HTMLCanvasElement) {
  const [c, x] = canvas(W * k, H * k), o = root.getBoundingClientRect();
  x.scale(k, k);
  x.fillStyle = getComputedStyle(root).backgroundColor; x.fillRect(0, 0, W, H);
  x.fillStyle = x.createPattern(grainTile, 'repeat')!; x.fillRect(0, 0, W, H);
  for (const li of root.querySelectorAll<HTMLElement>('li')) {
    const b = li.getBoundingClientRect(), s = getComputedStyle(li);
    x.fillStyle = s.borderTopColor; x.fillRect(b.left - o.left, b.top - o.top, b.width, 1);
    if (parseFloat(s.borderBottomWidth)) x.fillRect(b.left - o.left, b.bottom - o.top - 1, b.width, 1);
  }
  const write = (t: string, el: Element, left: number, top: number, h: number) => {
    const s = getComputedStyle(el);
    x.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    x.fillStyle = s.color;
    const m = x.measureText(t), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent;
    x.fillText(t, left - o.left, top - o.top + (h - a - d) / 2 + a);
  };
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement!;
    if (el.classList.contains('a-dot')) continue;
    for (const m of n.nodeValue!.matchAll(/\S+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const b = range.getBoundingClientRect();
      if (b.width) write(m[0], el, b.left, b.top, b.height);
    }
  }
  root.querySelectorAll('h3').forEach((h, i) => { // list numbers are CSS counters
    const li = h.parentElement!.getBoundingClientRect(), b = h.getBoundingClientRect();
    write(String(i + 1), h, li.left, b.top, b.height);
  });
  return c;
}

/** Olive branches: one channel per depth. */
export function leaves(W: number, H: number) {
  const s = 0.5, [c, x] = canvas(W * s, H * s), r = rng(33), u = Math.max(W, H) * s;
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'lighter';
  const branch = (px: number, py: number, a: number, len: number, col: string) => {
    x.fillStyle = x.strokeStyle = col; x.lineWidth = u * 0.006;
    let cx = px, cy = py;
    for (let i = 0; i < 15; i++) {
      const nx = cx + Math.cos(a) * len / 15, ny = cy + Math.sin(a) * len / 15;
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(nx, ny); x.stroke();
      const L = u * (0.105 + r() * 0.045) * (1 - i / 34), b = a + (i % 2 ? 1 : -1) * (0.6 + r() * 0.4);
      x.save(); x.translate(nx, ny); x.rotate(b); x.beginPath(); x.moveTo(0, 0);
      x.bezierCurveTo(L * 0.3, -L * 0.2, L * 0.75, -L * 0.15, L, 0); x.bezierCurveTo(L * 0.75, L * 0.15, L * 0.3, L * 0.2, 0, 0); x.fill(); x.restore();
      cx = nx; cy = ny; a += (r() - 0.45) * 0.15;
    }
  };
  const w = c.width, h = c.height;
  branch(w * 1.04, h * 0.08, 2.75, u * 0.75, '#f00'); branch(w * -0.05, h * 0.3, 0.25, u * 0.6, '#f00');
  branch(w * -0.04, h * 0.75, -0.35, u * 0.7, '#0f0'); branch(w * 1.05, h * 0.55, 3.35, u * 0.62, '#0f0');
  branch(w * 0.2, h * 1.08, -0.75, u * 0.62, '#00f'); branch(w * 0.95, h * 1.05, -2.5, u * 0.6, '#00f');
  return c;
}

/** Paper Tirana. RGB = far, middle and near silhouettes. Second canvas holds the windows. */
export function skyline(W: number, H: number, k: number) {
  const [c, x] = canvas(W * k, H * k), [wc, wx] = canvas(W * k, H * k), r = rng(52);
  const u = Math.min(H, W * 1.25) / 100; // one unit is about 1% of the height
  for (const g of [x, wx]) { g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; }
  const box = (px: number, w: number, top: number, col: string, lean = 0) => { x.fillStyle = col; x.beginPath(); x.moveTo(px, H + 2); x.lineTo(px + lean, top); x.lineTo(px + w - lean, top); x.lineTo(px + w, H + 2); x.fill(); };
  const windows = (px: number, w: number, top: number, ch: 0 | 1, sx: number, sy: number, inset = 1.3 * u) => {
    const cols = Math.max(1, Math.floor((w - inset * 2 + sx * 0.4) / sx)), pad = (w - cols * sx + sx * 0.42) / 2;
    for (let y = top + inset * 1.2; y < H; y += sy) for (let i = 0; i < cols; i++) {
      if (r() < 0.2) continue;
      const t = Math.round(60 + r() * 195);
      wx.fillStyle = ch ? `rgb(0,${t},0)` : `rgb(${t},0,0)`; const q = (n: number) => Math.round(n * k) / k; // whole pixels, so a window lights all at once
      wx.fillRect(q(px + pad + i * sx), q(y), q(sx * 0.58), q(sy * 0.56));
    }
  };
  // far: rooftops and pale towers
  for (let px = -20; px < W; ) { const w = (3 + r() * 6) * u; box(px, w, H - (27 + r() * 6) * u, '#f00'); px += w * 0.86; }
  for (let px = 4 * u; px < W; px += (17 + r() * 16) * u) { const w = (3.4 + r() * 2) * u; box(px, w, H - (41 + r() * 11) * u, '#f00', 0.25 * u); }
  // middle: apartment blocks, the clock tower and a minaret
  const midTops: [number, number, number][] = [];
  for (let px = -3 * u; px < W; ) { const w = (8 + r() * 7) * u, top = H - (15 + r() * 11) * u; midTops.push([px, w, top]); box(px, w, top, '#0f0'); if (r() > 0.4) box(px + w * 0.25, 2 * u, top - 1.7 * u, '#0f0'); px += w + r() * 1.6 * u; }
  midTops.forEach(([a, w, t]) => windows(a, w, t, 0, 1.75 * u, 2.15 * u));
  const cx = W * 0.46, G = '#0f0'; // clock tower: shaft, gallery, belfry, pointed roof
  x.globalCompositeOperation = 'source-over';
  const g2 = (d: () => void) => { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = G; x.beginPath(); d(); x.fill(); x.restore(); };
  const y0 = H - 40 * u;
  g2(() => { x.rect(cx, y0, 5 * u, 41 * u); }); g2(() => { x.rect(cx - 0.8 * u, y0 - 0.4 * u, 6.6 * u, 1.3 * u); });
  g2(() => { x.rect(cx + 0.7 * u, y0 - 5 * u, 3.6 * u, 5 * u); }); g2(() => { x.moveTo(cx + 0.2 * u, y0 - 5 * u); x.lineTo(cx + 2.5 * u, y0 - 11 * u); x.lineTo(cx + 4.8 * u, y0 - 5 * u); });
  const mx = cx - 9 * u, m0 = H - 34 * u; // minaret of the Et'hem Bey mosque, and its dome
  g2(() => { x.rect(mx, m0, 1.5 * u, 35 * u); }); g2(() => { x.rect(mx - 0.6 * u, m0 + 4 * u, 2.7 * u, 0.9 * u); }); g2(() => { x.moveTo(mx - 0.2 * u, m0); x.lineTo(mx + 0.75 * u, m0 - 6 * u); x.lineTo(mx + 1.7 * u, m0); });
  g2(() => { x.arc(mx - 6 * u, H - 24 * u, 5 * u, Math.PI, 0); x.rect(mx - 11 * u, H - 24 * u, 10 * u, 25 * u); });
  // near: low roofs, trees and the Pyramid
  x.globalCompositeOperation = 'lighter';
  const near: [number, number, number][] = [];
  for (let px = -4 * u; px < W; ) { const w = (11 + r() * 11) * u, top = H - (5 + r() * 8) * u; near.push([px, w, top]); box(px, w, top, '#00f'); px += w + r() * 2 * u; }
  near.forEach(([a, w, t]) => windows(a, w, t, 1, 2.9 * u, 3.3 * u, 1.8 * u));
  x.fillStyle = '#00f';
  for (let px = 0; px < W; px += (6 + r() * 14) * u) { const R = (2.4 + r() * 2) * u; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(px + (i - 2.5) * R * 0.62, H - (2.5 + r() * 3.4) * u, R, 0, 7); x.fill(); } }
  const px = Math.min(W * 0.16, W - 40 * u), pw = 33 * u, ph = 15 * u;
  x.beginPath(); x.moveTo(px, H); x.lineTo(px + pw * 0.41, H - ph); x.lineTo(px + pw * 0.59, H - ph); x.lineTo(px + pw, H); x.fill();
  wx.globalCompositeOperation = 'source-over'; wx.fillStyle = '#000'; // no windows under the Pyramid or tower
  wx.beginPath(); wx.moveTo(px, H); wx.lineTo(px + pw * 0.41, H - ph); wx.lineTo(px + pw * 0.59, H - ph); wx.lineTo(px + pw, H); wx.fill();
  wx.fillRect(cx - 0.8 * u, y0 - 12 * u, 6.6 * u, 27 * u); wx.fillRect(mx - 11 * u, m0 - 7 * u, 12.6 * u, 20 * u);
  wx.fillStyle = 'rgb(90,0,0)'; wx.beginPath(); wx.arc(cx + 2.5 * u, y0 + 3.4 * u, 1.25 * u, 0, 7); wx.fill(); // clock face
  return [c, wc] as const;
}
