import gsap from 'gsap';

// Motion blur for page elements. It follows real speed on screen: nothing at rest or on a slow scroll,
// more the faster something moves. A fixed set of filters is switched, never rebuilt, so it stays cheap.
const LEVELS = [1.2, 2, 3.2, 5, 7.5, 11, 16], EXPOSURE = 0.0052; // blur in px, and px of blur per px/s of speed
const HEADROOM = 0.45; // screens of scrolling in which an element gets its own layer before it is needed
export const FILTERS = LEVELS.flatMap((_, i) => [`mbx${i}`, `mby${i}`, `mbd${i}`]);

export type Moving = [selector: string, from: number, to: number];
type Item = { el: HTMLElement; from: number; to: number; x: number; y: number; sx: number; sy: number; now: string; near: boolean };

export function motionBlur() {
  const ua = navigator.userAgent, webkit = /AppleWebKit/.test(ua) && !/Chrom|Edg/.test(ua);
  // Safari draws these filters on the processor, and phones have little to spare: there the movement stays, without blur
  let able = !webkit && matchMedia('(pointer:fine)').matches, items: Item[] = [], last = 0, slow = 0;

  if (able) {
    const one = (id: string, d: string, mx: number, my: number) => `<filter id="${id}" x="${-mx}%" y="${-my}%" width="${100 + mx * 2}%" height="${100 + my * 2}%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${d}"/></filter>`;
    const svg = LEVELS.map((v, i) => one(`mbx${i}`, `${v} 0`, 30, 5) + one(`mby${i}`, `0 ${v}`, 5, 60) + one(`mbd${i}`, `${v * 0.72} ${v * 0.72}`, 40, 40)).join('');
    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${svg}</svg>`);
  }
  const at = (el: HTMLElement) => [Number(gsap.getProperty(el, 'x')), Number(gsap.getProperty(el, 'y'))];
  const wear = (m: Item, f: string) => { if (m.now !== f) { m.now = f; m.el.style.filter = f ? `url(#${f})` : ''; } };
  const rest = (m: Item) => { wear(m, ''); m.sx = m.sy = 0; };

  return {
    /** Whether this browser gets the blur at all. */
    on: () => able,
    /** Which elements move, and between which points of the timeline. */
    track(list: Moving[]) {
      items = list.flatMap(([sel, from, to]) => [...document.querySelectorAll<HTMLElement>(sel)].map(el => ({ el, from, to, x: 0, y: 0, sx: 0, sy: 0, now: '', near: false })));
      last = -1;
    },
    clear() { for (const m of items) { rest(m); m.el.style.willChange = ''; } items = []; },
    /** Call once per frame with the timeline position and the frame time in seconds. */
    tick(t: number, dt: number) {
      if (t === last && !items.some(m => m.now)) return;
      const jump = last < 0 || Math.abs(t - last) > 0.8 || dt > 0.12;
      last = t;
      let busy = false;
      for (const m of items) {
        const near = t > m.from - HEADROOM && t < m.to + HEADROOM;
        if (near !== m.near) { m.near = near; m.el.style.willChange = near ? 'transform' : ''; if (near) [m.x, m.y] = at(m.el); else rest(m); }
        if (!near || !able) continue;
        const [x, y] = at(m.el), vx = jump ? 0 : Math.abs(x - m.x) / dt, vy = jump ? 0 : Math.abs(y - m.y) / dt;
        m.x = x; m.y = y;
        m.sx += (vx * EXPOSURE - m.sx) * 0.5; m.sy += (vy * EXPOSURE - m.sy) * 0.5; // a little inertia, so it swells and fades
        const big = Math.max(m.sx, m.sy);
        if (big < LEVELS[0] * 0.7) { wear(m, ''); continue; }
        let i = 0; while (i < LEVELS.length - 1 && LEVELS[i + 1] < big * 1.15) i++;
        wear(m, (m.sx > m.sy * 2 ? 'mbx' : m.sy > m.sx * 2 ? 'mby' : 'mbd') + i); busy = true;
      }
      // a computer that cannot keep up gets plain movement for the rest of the visit
      if (busy) { slow = slow * 0.94 + (dt > 0.028 ? 0.06 : 0); if (slow > 0.4) { able = false; items.forEach(rest); } }
    },
  };
}
