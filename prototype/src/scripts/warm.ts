import { FILTERS } from './blur';

// The first time a browser draws a new kind of effect it stops everything to prepare it, for a tenth of a second or more on a
// first visit. So small, all but invisible samples of each kind are drawn beforehand, a few at a time and only while
// the page is standing still, instead of in the middle of a scroll. Whatever is not ready in time just works as usual.
const TILT = 'transform:rotate(3deg);', FADE = 'opacity:.5;', DRAWN = 'background:linear-gradient(90deg,#777,#999);', FLAT = 'background:#888;';

let nth = 0; // spread out: a piece that is completely covered by others would be skipped
const sample = (css: string, inner = '') => `<div style="position:absolute;left:${(nth * 7) % 45}px;top:${(nth++ * 11) % 46}px;width:90px;height:60px;will-change:transform;${css}">${inner}</div>`;
const part = () => sample(DRAWN + 'left:8px;top:8px;width:30px;height:20px');
const each = <V>(list: V[], make: (v: V) => string) => list.map(make).join('');
const blurs = (axis: string, looks: string[]) => each(FILTERS.filter(f => f.startsWith(axis)), f => each(looks, t => sample(`${DRAWN}${t}filter:url(#${f})`) + sample(`${DRAWN}${t}filter:url(#${f})`, part())));
const sun = (px: number, k: number) => `<svg style="position:absolute;left:0;top:0;width:${px}px;height:${px}px;overflow:visible;filter:drop-shadow(0 ${3 * k}px ${k}px rgb(40 22 6/.4)) drop-shadow(${5 * k}px ${14 * k}px ${14 * k}px rgb(40 22 6/.3))"><use href="#a-sun"/></svg>`;
const SOFT = 'linear-gradient(90deg,transparent 1%,#000 17%,#000 83%,transparent 99%)', FADED = `-webkit-mask:${SOFT};mask:${SOFT};`;
const cut = '<div style="position:absolute;inset:0 40.3px 30.3px 0;overflow:hidden;border-radius:20px">';

const show = (inner: string) => {
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;left:0;top:0;width:140.3px;height:110.3px;opacity:.01;overflow:hidden;pointer-events:none;z-index:30';
  box.innerHTML = inner;
  return document.body.appendChild(box);
};

/** One step: put something on screen, and return how to take it away again. Null when it is not ready yet. */
export type Step = () => (() => void) | null;

/** Samples of the effects, in the order in which the scenes need them. */
export function effects(film: HTMLVideoElement): Step[] {
  const draw = (make: () => string): Step => () => { const box = show(make()); return () => box.remove(); };
  // the first picture of the film: tilted, larger than the view, and straight
  const clips = [TILT, TILT + 'left:-150px;top:-90px;width:480px;height:270px', ''].map(css => {
    const v = film.cloneNode() as HTMLVideoElement;
    v.removeAttribute('poster'); v.muted = true; v.preload = 'auto'; v.src = film.src;
    v.style.cssText = 'position:absolute;left:20px;top:20px;width:80px;height:45px;will-change:transform;' + css;
    return v;
  });
  const picture = (im: HTMLImageElement) => sample('', `<img src="${im.currentSrc || im.src}" alt="" style="width:100%;height:100%">`);
  return [
    // the dictionary page: solid, fading and tilted pieces side by side, as they are drawn together, and soft shadows
    draw(() => each(['', part()], c => each([DRAWN, FLAT], d => each([TILT, TILT + FADE, '', FADE], t => sample(d + t, c))))
      + each([[720, 1], [300, 0.4]], ([px, k]) => sample(`left:${px * -0.4}px;top:${px * -0.4}px;width:${px}px;height:${px}px`, sun(px, k)))
      + each([[60, 1], [50, 0.5], [40, 0.25], [24, 0.12]], ([px, k]) => sample('', sun(px, k)) + sample(TILT, sun(px, k)))
      + blurs('mby', ['']) + blurs('mbx', ['', TILT, TILT + FADE])),
    // Myréa: the film, two copies with a cut edge and one whole
    () => {
      if (!clips.every(v => v.readyState > 1)) return null;
      const box = show(sample(DRAWN) + (cut + '</div>').repeat(2) + '<div></div>');
      clips.forEach((v, i) => box.children[i + 1].append(v));
      return () => { clips.forEach(v => { v.removeAttribute('src'); v.load(); }); box.remove(); };
    },
    // the flying posters and Tirana
    draw(() => each([...document.querySelectorAll<HTMLImageElement>('.loose img,.city img,.legend img')], picture)
      + cut + sample(DRAWN + TILT) + sample(DRAWN + TILT, part()) + sample(DRAWN + TILT + 'filter:url(#mbx3)') + '</div>' + blurs('mbd', ['', TILT]) + blurs('mby', [TILT, TILT + FADE])),
    // 2006 and the ending: the record, the blend under the hands, blurs on shrunk pieces, the fading logo
    draw(() => sample('border-radius:50%;background:radial-gradient(circle at 60% 30%,#e3b84c,#5c3d0a)')
      + each([sample(DRAWN), sample(DRAWN) + sample(DRAWN + TILT, part()), sample('', `<div style="height:100%;${DRAWN}${FADED}"></div>`).repeat(2)], c => `<div style="position:absolute;inset:0;mix-blend-mode:difference">${c}</div>`)
      + sample(FLAT + FADE + FADED)
      + each(['.3', '.15'], b => sample(`${DRAWN}filter:blur(${b}px)`) + sample('', `<div style="${DRAWN}height:100%;filter:blur(${b}px)"></div>`))
      + each(['mbx', 'mby', 'mbd'], a => blurs(a, ['transform:scale(.3);', 'transform:scale(.15);']))),
  ];
}

const frames = (n: number, then: () => void) => { if (n) requestAnimationFrame(() => frames(n - 1, then)); else then(); };

/** Take the steps one by one while the page is at rest, and wait whenever the visitor scrolls. */
export function prepare(steps: Step[]) {
  const REST = 700; // ms without scrolling; the scenes run on for about that long
  let moved = -REST, tries = 0;
  const onScroll = () => { moved = performance.now(); };
  addEventListener('scroll', onScroll, { passive: true });
  const next = () => {
    if (!steps.length) return removeEventListener('scroll', onScroll);
    const wait = REST - (performance.now() - moved);
    if (wait > 0 || document.hidden) return void setTimeout(next, Math.max(wait, 100));
    const step = steps.shift()!, undo = step();
    if (undo) return frames(5, () => { undo(); setTimeout(next, 30); });
    if (tries++ < 40) steps.splice(1, 0, step); // not there yet: take another one first
    setTimeout(next, steps.length > 1 ? 0 : 250);
  };
  next();
}
