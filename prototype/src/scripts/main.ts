import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPaper } from './gl';
import { motionBlur, type Moving } from './blur';
import { effects, prepare } from './warm';
import { grain, creases, snapshot, leaves, skyline } from './textures';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

// Total scroll length in screens. Scene positions in the page use the same units.
// MORE is the room made for the Maradona and logo scenes; what follows them was timed without it and is moved down.
const MORE = 6.3, LEN = 23.6 + MORE;

const tile = grain();
const paper = (name: string, c: HTMLCanvasElement) => c.toBlob(b => b && root.style.setProperty(name, `url(${URL.createObjectURL(b)})`));
paper('--grain', tile);
paper('--creases', creases());
root.style.setProperty('--len', String(LEN));

const cv = $<HTMLCanvasElement>('.gl'), stage = $('.stage'), disc = $('.disc'), sheet = $('.sheet'), film = $<HTMLVideoElement>('.film video');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let gl: ReturnType<typeof createPaper> = null;
try { gl = createPaper(cv); } catch (e) { console.warn('Paper effects unavailable', e); }

let master: gsap.core.Timeline | null = null, intro: gsap.core.Timeline | null = null, introDone = false;
const S = { rip: 0, leaf: 0, city: 0, night: 0, drift: 0, blur: 0, gather: 0, back: 0, second: 0, lines: 0, done: 0 };
const E = { x: 0, y: 0, r: 1, off: 2.6, dark: 0, cor: 0, lit: 1, on: 0 };
const lean = { x: 0, y: 0 };
let last = '';
const blur = motionBlur(), was = { t: 0, gather: 0, off: 2.6, frame: -1 };
const clamp = gsap.utils.clamp;
let rush = 0, smear = 0;
const nightPic = $('.city .night');

function paint() {
  if (!gl || !root.classList.contains('staged')) return;
  // how far the lights and the moon travel while the shutter is open; worked out once per frame
  if (gsap.ticker.frame !== was.frame) {
    const t = master ? master.progress() * LEN : 0, cut = Math.abs(t - was.t) > 0.8, open = 1 / 38 / Math.max(gsap.ticker.deltaRatio(60) / 60, 1 / 240);
    rush = cut ? 0 : clamp(-0.09, 0.09, (S.gather - was.gather) * open); smear = cut ? 0 : clamp(-0.4, 0.4, (E.off - was.off) * open);
    Object.assign(was, { t, gather: S.gather, off: E.off, frame: gsap.ticker.frame });
  }
  const key = [rush, smear, S.rip, S.leaf, S.city, S.night, S.drift, S.blur, S.gather, S.back, S.second, S.lines, S.done, lean.x, lean.y, E.x, E.y, E.r, E.off, E.dark, E.cor, E.lit, E.on].map(n => n.toFixed(4)).join();
  if (key === last) return;
  last = key;
  const ripping = S.rip > 0 && S.rip < 1, city = S.leaf > 0 && !S.done, dream = S.blur > 0 && !S.done;
  cv.style.visibility = ripping || city || E.on ? 'visible' : 'hidden';
  if (E.on) gl.eclipse(E.x, E.y, E.r, E.off, E.dark, E.cor, E.lit, -smear);
  else if (ripping) gl.rip(S.rip);
  else if (city) {
    if (S.back < 1) gl.skyline(S.city, S.leaf, S.night, S.drift);
    if (dream) gl.dream(S, [lean.x, lean.y], S.back >= 1, rush);
  }
  nightPic.style.opacity = String(gsap.utils.clamp(0, 1, S.night * 1.15 - 0.1));
}

const place = (sel: string) => {
  const el = $(sel), b = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return { x: b.left + b.width / 2 - s.left, y: b.top + b.height / 2 - s.top, w: el.offsetWidth };
};

// once, after the opening: get the canvas, the effects and the later scenes ready while nothing moves
let warmed = false;
function warm() {
  if (warmed || !root.classList.contains('staged')) return;
  warmed = true;
  let ready = false;
  Promise.all($$<HTMLImageElement>('.stage img').map(im => { im.loading = 'eager'; return im.decode().catch(() => {}); })).then(() => { ready = true; });
  prepare([
    () => { if (cv.style.visibility !== 'visible') cv.style.visibility = 'visible'; return () => { last = ''; paint(); }; },
    ...(blur.on() ? effects(film) : []),
    // paint the later scenes once, too faint to see: otherwise that work lands on the frame in which each one appears
    () => {
      if (!ready) return null;
      const scenes = $$('.yume,.album,.icon,.over,.logo,.founder,.end').filter(el => el.style.opacity === '0');
      scenes.forEach(el => { el.style.opacity = '0.001'; });
      return () => scenes.forEach(el => { if (el.style.opacity === '0.001') el.style.opacity = '0'; });
    },
  ]);
}

function build() {
  const at = master?.scrollTrigger ? master.progress() : 0;
  blur.clear(); master?.scrollTrigger?.kill(); master?.revert(); intro?.revert(); master = intro = null;
  nightPic.style.opacity = '';
  gsap.set('.disc,.disc>*,.tirana,.yume,.album,.icon,.bands i,.ten span,.over,.over .about,.legend,.legend .done,.logo,.logo .about,.guides,.lines path,.glyphs path,.r-ball,.r-ink,.founder,.portrait,.f-cloud,.f-star,.founder .about,.founder .about>*,.word,.call,.end,.last,.rec,.e-sun,.gl', { clearProps: 'all' });
  gsap.set('.tape i,.wash,.bars div', { clearProps: 'transform,translate,rotate,scale,clipPath' }); // these carry their own colours
  const staged = !!gl && !calm.matches && innerHeight >= 460;
  root.classList.toggle('staged', staged);
  if (!staged || !gl) return;

  const W = stage.clientWidth, H = stage.clientHeight, k = Math.min(devicePixelRatio || 1, W < 800 ? 2 : 1.5);
  // measure everything at rest, before anything moves
  const A = { dial: place('.a-dial'), dot: place('.a-dot'), seal: place('.a-seal'), seal2: place('.a-seal2'), high: place('.a-high'), low: place('.a-low'), rec: place('.a-rec'), halo: place('.a-halo'), zero: place('.a-zero'), ring: place('.a-ring'), ecl: place('.a-ecl') };
  A.seal2.y -= H; // the second table sits one screen lower until the camera pans down
  gl.size(W, H, k);
  gl.sheet(snapshot(sheet, W, H, k, tile));
  gl.city(leaves(W, H), ...skyline(W, H, k));
  // draw each effect once now, so nothing compiles in the middle of a scroll
  gl.rip(0.5); gl.skyline(0.5, 1, 0.5, 0);
  const wide = W > H, h1 = wide ? H * 1.45 : W * 1.69, h2 = wide ? H * 1.15 : W * 1.65, y2 = wide ? H * 0.5 : H * 0.87;
  const G = { b1: [-8, H * 1.1 - h1, h1 * 0.8, h1], b2: [-8, y2 - h2 * 0.48, h2 * 0.8, h2], c1: [h1 * 0.133, H * 1.1 - h1 * 0.187, h1 * 0.274, 0], c2: [h2 * 0.04 - 8, y2, h2 * 0.374, 0] };
  gl.worlds(G);
  gl.dream({ blur: 1, gather: 0.5, back: 1, second: 0.5, lines: 0.5 }, [0, 0], true); gl.eclipse(W / 2, H / 2, 100, 1, 0.5, 0.5, 1); gl.clear();
  root.style.setProperty('--disc', A.dial.w + 'px');
  const D = A.dial.w, sunScale = 720 / 1000, to = (p: { x: number; y: number; w: number }, grow = 1) => ({ x: p.x, y: p.y, scale: (p.w / D) * grow });
  last = '';

  gsap.set('.d-sun', { scale: 0.76 });
  gsap.set('.d-dot,.d-seal', { autoAlpha: 0 });
  gsap.set(disc, { x: A.dial.x, y: A.dial.y, scale: 1 });
  gsap.set('.tirana', { autoAlpha: 0 });
  // hidden with opacity, not visibility, so their links and buttons can still be reached with Tab
  gsap.set('.yume,.album,.icon,.over,.logo,.founder,.end,.last', { opacity: 0, pointerEvents: 'none' });
  const R2 = G.c2[2] * 2, face = 720 / 146; // the sun drawing is 720 wide and its face has a radius of 146
  const recTo = (p: { x: number; y: number; w: number }) => ({ x: p.x, y: p.y, scale: p.w / R2 });
  root.style.setProperty('--rec', R2 + 'px');
  gsap.set('.rec', { x: G.c2[0], y: G.c2[1], scale: 1, autoAlpha: 0, zIndex: 9 });
  const er = A.ecl.w / 2;
  gsap.set('.e-sun', { x: A.ecl.x, y: A.ecl.y, width: er * face, height: er * face, margin: -er * face / 2, autoAlpha: 0 });
  Object.assign(E, { x: A.ecl.x, y: A.ecl.y, r: er, off: 2.6, dark: 0, cor: 0, lit: 1, on: 0 });
  Object.assign(S, { blur: 0, gather: 0, back: 0, second: 0, lines: 0, done: 0 });

  const T = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: paint });

  // 1 → 2: the blue sheet comes up over the collage, and the dial becomes the dot
  T.to('.d-dial', { rotation: 70, duration: 1.3 }, 0)
    .to('.lead', { yPercent: -16, duration: 1.4 }, 0.15)
    .fromTo('.dict', { y: H + 90 }, { y: 0, duration: 1.05, ease: 'power2.inOut' }, 0.4)
    .to('.d-sun', { scale: 0, rotation: -80, duration: 0.55, ease: 'power2.in' }, 0.45)
    .to(disc, { ...to(A.dot), duration: 0.95, ease: 'power3.inOut' }, 0.5)
    .to('.d-dot', { autoAlpha: 1, duration: 0.05 }, 1.33)
    .set('.d-dial', { autoAlpha: 0 }, 1.4).set('.d-sun', { opacity: 0 }, 1.4) // the sun returns over the city: see-through keeps its drawing, hidden would throw it away; the same for the whole disc below
    .set('.collage', { autoAlpha: 0 }, 1.47)
    .fromTo('.senses li', { x: () => W * 0.12, rotation: 2.5, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.42, stagger: 0.08, ease: 'power3.out' }, 1.08);

  // 2 → 3: the page rips down the middle
  T.set('.dict', { autoAlpha: 0 }, 2.2)
    .set(disc, { zIndex: 9 }, 2.2)
    .fromTo(S, { rip: 0.0001 }, { rip: 1, duration: 1.45, ease: 'power1.in', immediateRender: false }, 2.2)
    .to(disc, { x: A.seal.x, y: A.seal.y, duration: 1.1, ease: 'power2.inOut' }, 2.42)
    .to(disc, { keyframes: [{ scale: (A.seal.w / D) * 3.4, duration: 0.6, ease: 'power2.out' }, { scale: A.seal.w / D, duration: 0.5, ease: 'power2.in' }] }, 2.42)
    .set('.d-seal', { autoAlpha: 1 }, 2.62).set('.d-dot', { autoAlpha: 0 }, 2.66)
    .to('.d-seal', { rotation: 360, duration: 0.9, ease: 'power1.out' }, 2.62)
    .fromTo('.film', { rotation: -5, y: H * 0.07 }, { rotation: -1.2, y: 0, duration: 1.1, ease: 'power2.out' }, 2.45)
    .fromTo('.pack', { rotation: 2.4 }, { rotation: 2.4, duration: 0.1 }, 2.45)
    .set(disc, { opacity: 0, zIndex: 6 }, 3.66); // the printed seal takes over

  // the table: pan down, then the posters land one by one
  const from = [[-1.1, 0.2, -30], [-0.4, 1.2, 22], [0.4, 1.2, -26], [1.1, 0.2, 32], [-1.1, 0.4, 26], [1.1, 0.4, -24], [0, 1.2, 20]];
  T.to('.pan', { y: -H, duration: 0.85, ease: 'power1.inOut' }, 4.25);
  // they answer the pointer only while they lie still: a hover shadow on a flying print has to be redrawn every frame
  $$('.loose').forEach((el, i) => T.set(el, { pointerEvents: 'none' }, 0.01)
    .from(el, { x: from[i][0] * W, y: from[i][1] * H, rotation: from[i][2], duration: 0.5, ease: 'power3.out' }, 4.62 + i * 0.08)
    .set(el, { pointerEvents: 'auto' }, 5.05 + i * 0.08).set(el, { pointerEvents: 'none' }, 6 + ((i * 3) % 7) * 0.055));

  // 3 → 4: leaf shadows harden into the city, and the seal rises as the sun
  T.to(S, { leaf: 1, duration: 0.7 }, 5.15)
    .to(S, { drift: 1, duration: LEN - 5.15 }, 5.15)
    .to(S, { city: 1, duration: 1.35 }, 6.05)
    .set(disc, { x: A.seal2.x, y: A.seal2.y, scale: A.seal2.w / D, opacity: 1 }, 5.95)
    .to(disc, { x: A.high.x, duration: 1.15, ease: 'power1.inOut' }, 6.0)
    .to(disc, { y: A.high.y, scale: A.high.w / D / sunScale, duration: 1.15, ease: 'power2.inOut' }, 6.0)
    .set('.d-sun', { opacity: 1, scale: 0.2, rotation: -90 }, 6.1)
    .to('.d-sun', { scale: sunScale, rotation: 0, duration: 0.6, ease: 'back.out(1.5)' }, 6.3)
    .to('.d-seal', { scale: 0, duration: 0.35, ease: 'power2.in' }, 6.42)
    .to('.myrea', { backgroundColor: '#e2a069', duration: 0.9 }, 6.15);
  $$('.loose').forEach((el, i) => T.to(el, { x: from[i][0] * W * 0.7, y: -H * (1.0 + (i % 3) * 0.2), rotation: from[i][2] * 1.2, duration: 0.6, ease: 'power2.in' }, 6.0 + ((i * 3) % 7) * 0.055));
  T.set('.tirana', { autoAlpha: 1 }, 6.8)
    .fromTo('.city', { y: H * 1.15, rotation: 13 }, { y: 0, rotation: 2, duration: 0.72, ease: 'power3.out' }, 6.82)
    .fromTo('.tirana .about>*', { x: -W * 0.7, rotation: -4 }, { x: 0, rotation: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, 6.88);

  // golden hour to night
  T.to(S, { night: 1, duration: 1.5, ease: 'power1.inOut' }, 7.95)
    .to(disc, { x: A.low.x, y: A.low.y + D * 0.3, duration: 1.3, ease: 'power1.in' }, 7.95)
    .to('.d-sun', { rotation: 46, duration: 1.3 }, 7.95)
    .to('.myrea', { backgroundColor: '#b8615a', duration: 0.55 }, 7.95).to('.myrea', { backgroundColor: '#1b2136', duration: 0.8 }, 8.5)
    .to('.myrea .paper', { opacity: 0.4, duration: 0.8 }, 8.3)
    .to('.tirana', { color: '#f4e3c4', duration: 0.3 }, 8.45);

  const on = (sel: string, t: number) => T.set(sel, { opacity: 1, pointerEvents: 'auto' }, t), off = (sel: string, t: number) => T.set(sel, { opacity: 0, pointerEvents: 'none' }, t);

  // 4 → 5: the lit windows lose focus, drift up and gather into the planet
  T.to('.city', { y: H * 1.2, rotation: -9, duration: 0.5, ease: 'power2.in' }, 9.95)
    .to('.tirana .about', { x: -W * 0.7, rotation: 4, duration: 0.4, ease: 'power2.in' }, 9.95)
    .set('.tirana', { autoAlpha: 0 }, 10.5).set(disc, { autoAlpha: 0 }, 10.5)
    .to(S, { blur: 1, duration: 0.8, ease: 'power1.inOut' }, 9.9)
    .to(S, { city: 0.42, duration: 0.7 }, 10.0)
    .to(S, { back: 1, duration: 0.7 }, 10.15)
    .to(S, { gather: 1, duration: 1.05, ease: 'power1.inOut' }, 10.45);
  on('.yume', 11.1);
  T.from('.dream.one span', { x: W * 0.8, duration: 0.55, stagger: 0.07, ease: 'power3.out' }, 11.1)
    .from('.yume .about', { y: H * 0.6, duration: 0.5, ease: 'power3.out' }, 11.22);
  // the type wall slams shut; behind it the planet changes
  $$('.wall p').forEach((el, i) => {
    const right = W * 1.1, left = -el.offsetWidth * 1.05, k = ((i * 4) % 11) * 0.028; // a row can be far wider than a phone
    T.fromTo(el, { x: i % 2 ? right : left }, { x: 0, duration: 0.42, ease: 'power3.out' }, 12.2 + k).to(el, { x: i % 2 ? left : right, duration: 0.46, ease: 'power2.in' }, 13.05 + k);
  });
  T.set(S, { second: 1 }, 12.95).set('.dream.one', { opacity: 0 }, 12.95).fromTo('.dream.two', { opacity: 0 }, { opacity: 1, duration: 0.001 }, 12.95);

  // 5 → 6: the glow is redrawn as engraved lines, and the disc turns to gold
  T.to(S, { lines: 1, duration: 0.95 }, 14.05)
    .to('.dream.two', { x: W * 0.7, duration: 0.4, ease: 'power2.in' }, 14.35)
    .to('.yume .about', { x: W * 0.7, duration: 0.4, ease: 'power2.in' }, 14.4);
  off('.yume', 14.85);
  T.set('.rec', { autoAlpha: 1 }, 15.0)
    .fromTo('.rec', { scale: 0 }, { scale: 1, duration: 0.3, ease: 'power1.inOut', immediateRender: false }, 15.0);
  on('.album', 15.32);
  T.set(S, { done: 1 }, 15.33)
    .fromTo('.frame', { scale: 1.35 }, { scale: 1, duration: 0.6, ease: 'power3.out' }, 15.34)
    .to('.rec', { ...recTo(A.rec), duration: 0.75, ease: 'power2.inOut' }, 15.36)
    .fromTo('.rec img', { rotation: 0 }, { rotation: 250, duration: 0.75, ease: 'power2.inOut' }, 15.36)
    .from('.hl', { x: -W * 0.75, duration: 0.75, ease: 'power3.out' }, 15.5)
    .from('.hr', { x: W * 0.75, duration: 0.8, ease: 'power3.out' }, 15.53)
    .from('.year', { y: -H * 0.5, duration: 0.5, ease: 'power3.out' }, 15.68)
    .from('.album .about', { y: H * 0.5, duration: 0.5, ease: 'power3.out' }, 15.78);

  // 6 → 7: parchment comes down, and the record stops behind the founder's picture as a halo
  on('.founder', 17.0); on('.end', 17.0); off('.album', 17.85);
  T.set('.rec', { zIndex: 12, x: A.halo.x, y: -H * 0.6, scale: A.halo.w / R2, autoAlpha: 1 }, 17.0).set('.r-ball,.r-ink', { opacity: 0 }, 17.0)
    .fromTo('.sky', { y: -H - 90 }, { y: 0, duration: 0.75, ease: 'power2.inOut' }, 17.0)
    .to('.rec', { ...recTo(A.halo), duration: 0.8, ease: 'power2.inOut' }, 17.05)
    .from('.portrait', { y: H * 1.1, rotation: 16, duration: 0.65, ease: 'power3.out' }, 17.5)
    .from('.founder .about>*', { x: W * 0.6, rotation: 4, duration: 0.55, stagger: 0.06, ease: 'power3.out' }, 17.75)
    .from('.f-cloud', { y: H * 0.6, duration: 0.5, ease: 'power3.out' }, 17.85)
    .from('.f-star', { scale: 0, rotation: 90, duration: 0.35, ease: 'back.out(1.6)' }, 18.1);

  // 7 → 8: the picture is lifted away and the record wakes as the sun
  T.to('.portrait', { x: -W * 0.9, rotation: -14, duration: 0.5, ease: 'power2.in' }, 19.3)
    .to('.founder .about', { x: W * 0.6, rotation: 5, duration: 0.45, ease: 'power2.in' }, 19.35)
    .to('.f-cloud', { y: H * 0.6, duration: 0.4, ease: 'power2.in' }, 19.35)
    .to('.f-star', { scale: 0, duration: 0.2 }, 19.35)
    .to('.rec', { ...recTo(A.ecl), duration: 0.7, ease: 'power2.inOut' }, 19.45);
  off('.founder', 19.85);
  // the clouds sit on the parchment, so keep them out of sight while it slides down; see-through, so their drawing is kept
  T.set('.e1,.e2,.e3', { opacity: 0 }, 17.0).set('.e1,.e2,.e3', { opacity: 1 }, 19.89);
  T.set('.e-sun', { autoAlpha: 1 }, 20.1)
    .fromTo('.e-sun', { scale: 0, rotation: -80 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(1.4)' }, 20.1)
    .set('.rec', { autoAlpha: 0 }, 20.54)
    .from('.e1,.e2,.e3', { y: H * 0.7, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, 19.9)
    .from('.e4,.e5', { scale: 0, rotation: 90, duration: 0.35, stagger: 0.06, ease: 'back.out(1.6)' }, 20.2);

  // the moon crosses and the corona holds for a moment
  T.set(cv, { zIndex: 14 }, 20.6).set(E, { on: 1 }, 20.6)
    .to(E, { off: 0, duration: 1.05, ease: 'power1.inOut' }, 20.6)
    .to(E, { dark: 1, duration: 0.7, ease: 'power2.in' }, 20.95)
    .to(E, { cor: 1, duration: 0.3 }, 21.5)
    .to(E, { r: er * 1.16, duration: 0.9 }, 21.6)
    .set('.e-sun', { autoAlpha: 0 }, 21.7);
  // then the light goes out completely, and only after that the white name fades in on black
  T.to(E, { lit: 0, duration: 0.5, ease: 'power1.inOut' }, 22);
  on('.last', 22.55);
  T.fromTo('.word', { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.inOut' }, 22.6)
    .fromTo('.call', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 23.05);

  // the two scenes below go in front of the parchment
  T.shiftChildren(MORE, false, 17.0);

  // 6 → Maradona: Argentina's stripes drop in and the record is kicked up as a football
  on('.icon', 17.0); on('.over', 17.0); off('.album', 17.95);
  $$('.bands i').forEach((el, i) => T.fromTo(el, { y: -H * 1.1 }, { y: 0, duration: 0.5, ease: 'power3.out' }, 17.02 + ((i * 3) % 7) * 0.05));
  const bs = A.zero.w / R2;
  T.set('.rec', { zIndex: 12 }, 17.0)
    .to('.r-ball', { opacity: 1, duration: 0.12 }, 17.2)
    .fromTo('.r-ball', { rotation: 0 }, { rotation: 760, duration: 1.15, ease: 'power1.out' }, 17.2)
    .to('.rec', { x: W * 0.62, duration: 0.55 }, 17.2).to('.rec', { x: W * 0.2, duration: 0.3 }, 17.75).to('.rec', { x: A.zero.x, duration: 0.3 }, 18.05)
    .to('.rec', { y: H * 0.16, duration: 0.27, ease: 'power2.out' }, 17.2).to('.rec', { y: H * 0.9, duration: 0.28, ease: 'power2.in' }, 17.47)
    .to('.rec', { y: H * 0.12, duration: 0.33, ease: 'power2.out' }, 17.75).to('.rec', { y: A.zero.y, duration: 0.27, ease: 'power2.in' }, 18.08)
    .to('.rec', { scale: bs * 0.55, duration: 0.55 }, 17.2).to('.rec', { scale: bs * 1.35, duration: 0.33, ease: 'power2.out' }, 17.75).to('.rec', { scale: bs, duration: 0.27, ease: 'power2.in' }, 18.08)
    .fromTo('.ten span', { y: -H * 1.2, rotation: -14 }, { y: 0, rotation: 0, duration: 0.3, ease: 'power2.in' }, 17.72)
    // the ball lands and everything jumps
    .to('.ten span', { keyframes: [{ x: -W * 0.018, rotation: -5, duration: 0.05 }, { x: W * 0.006, rotation: 2, duration: 0.05 }, { x: 0, rotation: 0, duration: 0.06 }] }, 18.35)
    .fromTo('.legend', { y: H * 1.15, rotation: 16 }, { y: 0, rotation: -2, duration: 0.46, ease: 'power3.out' }, 18.3)
    // the photo becomes the finished poster
    .fromTo('.legend .done', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'power1.inOut' }, 18.78)
    .fromTo('.over .about', { y: H * 0.6, rotation: 8 }, { y: 0, rotation: 0, duration: 0.45, ease: 'power3.out' }, 18.65);
  $$('.tape i').forEach((el, i) => T.fromTo(el, { y: -H * 0.08, x: 0, rotation: i * 47 }, { y: H * 1.08, x: ((i % 5) - 2) * W * 0.05, rotation: i * 47 + (i % 2 ? 1 : -1) * (300 + i * 9), duration: 1.2 + (i % 6) * 0.13 }, 17.75 + ((i * 7) % 46) * 0.018));

  // Maradona → logo: the ball goes black, the light comes round its edge, and the logo is drawn from it
  on('.logo', 19.72); off('.icon', 20.4); off('.over', 20.4);
  const hole = (r: number) => `circle(${r}px at ${A.zero.x}px ${A.zero.y}px)`;
  T.set('.rec', { zIndex: 15 }, 19.6)
    .to('.r-ink', { opacity: 1, duration: 0.14 }, 19.6)
    .fromTo('.logo', { clipPath: hole(0) }, { clipPath: hole(Math.hypot(W, H)), duration: 0.6, ease: 'power2.in' }, 19.72)
    .to('.rec', { ...recTo(A.ring), duration: 0.55, ease: 'power3.inOut' }, 19.9)
    .set('.logo', { clipPath: 'none' }, 20.35)
    .fromTo('.guides:not(.twin) path', { scaleX: 0, transformOrigin: '50% 50%' }, { scaleX: 1, duration: 0.25, ease: 'power2.out' }, 20.3)
    .fromTo('.guides', { opacity: 0 }, { opacity: 1, duration: 0.01 }, 20.3)
    .set('.rec', { autoAlpha: 0 }, 20.47)
    .fromTo('.guides:not(.twin) ellipse', { x: 74.7 }, { x: 0, duration: 0.3, ease: 'power2.inOut' }, 20.47)
    .fromTo('.lines path', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.42, stagger: 0.03, ease: 'power1.inOut' }, 20.62)
    .fromTo('.glyphs path', { opacity: 0 }, { opacity: 1, duration: 0.14, stagger: 0.03 }, 20.98)
    .to('.guides,.lines', { opacity: 0, duration: 0.1 }, 21.42)
    .fromTo('.logo .about', { y: H * 0.5 }, { y: 0, duration: 0.45, ease: 'power3.out' }, 20.9);
  // eclipses of colour cross it, then it lands in all seven
  const R = Math.hypot(W, H) * 1.02;
  [[W * 1.05, H * 0.2], [-W * 0.05, H * 0.8], [A.ring.x, A.ring.y]].forEach(([x, y], i) => T.fromTo($$('.wash')[i], { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 0.5, ease: 'power1.in' }, 21.75 + i * 0.27));
  $$('.bars div').forEach((el, i) => T.fromTo(el, { x: (i % 2 ? 1 : -1) * W * 1.05 }, { x: 0, duration: 0.4, ease: 'power3.out' }, 22.58 + ((i * 3) % 7) * 0.035));
  T.set('.logo', { zIndex: 10 }, 17.0 + MORE); // under the parchment that comes down next
  off('.logo', 17.8 + MORE);
  T.set({}, {}, LEN);

  // the header follows whatever paper is under it
  const bar = (t: number, inv: number) => T.to('.bar', { color: inv ? '#f1e6d0' : '#231b12', duration: 0.06 }, t).to('.mark img', { filter: `invert(${inv})`, duration: 0.06 }, t);
  gsap.set('.mark img', { filter: 'invert(0)' });
  bar(1.36, 1); bar(3.12, 0); bar(8.6, 1); bar(15.4, 0); bar(22.05, 1); bar(22.4, 0); bar(22.58, 1); bar(17.38 + MORE, 0); bar(21.35 + MORE, 1);

  // what blurs when it moves fast, and when it moves
  const fast: Moving[] = [
    ['.dict', 0.4, 1.45], ['.senses li', 1.08, 1.8], ['.loose', 4.62, 6.95],
    ['.city', 6.82, 10.45], ['.tirana .about>*', 6.88, 7.7], ['.tirana .about', 9.95, 10.35],
    ['.dream.one span', 11.1, 11.85], ['.yume .about', 11.22, 14.8], ['.wall p', 12.2, 13.8], ['.dream.two', 14.35, 14.75],
    ['.rec', 15.36, 20.15 + MORE], ['.hl,.hr', 15.5, 16.35], ['.year,.album .about', 15.68, 16.3],
    ['.bands i', 17.02, 17.85], ['.ten span', 17.72, 18.05], ['.legend', 18.3, 18.78], ['.over .about', 18.65, 19.12], ['.logo .about', 20.9, 21.37], ['.bars div', 22.58, 23.2],
    ['.sky', 17 + MORE, 17.75 + MORE],
    ['.portrait', 17.5 + MORE, 19.8 + MORE], ['.founder .about>*', 17.75 + MORE, 18.6 + MORE], ['.founder .about', 19.35 + MORE, 19.8 + MORE], ['.f-cloud', 17.85 + MORE, 19.75 + MORE], ['.e1,.e2,.e3', 19.9 + MORE, 20.55 + MORE],
  ];
  blur.track(fast);

  // film runs only while it can be seen; it starts during the still moment on the dictionary page,
  // because waking the video decoder costs a few frames
  T.call(() => watch(), [], 2.3).call(() => watch(), [], 5.05).call(() => watch(), [], 1.72);

  master = gsap.timeline({ scrollTrigger: { trigger: '#theatre', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  master.add(T.paused(false), 0);
  ScrollTrigger.refresh();
  if (at) master.progress(at);

  // opening: the pieces are put down one after another, once
  if (!introDone && scrollY < 20) {
    const drop = 'power3.out', I = (intro = gsap.timeline({ onComplete: () => { introDone = true; warm(); } }));
    I.from('.s-olive', { y: -H * 0.4, rotation: -40, duration: 0.45, ease: drop }, 0.1)
      .from('.s-sage', { x: W * 0.5, rotation: 30, duration: 0.45, ease: drop }, 0.2)
      .from('.s-clay', { y: H * 0.5, rotation: 24, duration: 0.45, ease: drop }, 0.3)
      .from('.d-dial', { scale: 0, duration: 0.6, ease: 'back.out(1.3)' }, 0.4)
      .from('.s-news', { x: W * 0.5, rotation: -20, duration: 0.45, ease: drop }, 0.75)
      .from('.d-sun', { scale: 0, rotation: -120, duration: 0.7, ease: 'back.out(1.6)' }, 0.95)
      .from('.c3,.c2,.c1', { x: W * 0.5, y: H * 0.15, duration: 0.5, stagger: 0.13, ease: drop }, 1.15)
      .from('.st1,.st2,.st3', { scale: 0, rotation: 90, duration: 0.3, stagger: 0.1, ease: 'back.out(2)' }, 1.7);
    addEventListener('scroll', () => intro?.progress(1), { once: true, passive: true });
  } else warm();
}

gsap.ticker.add((_, ms) => { if (master) blur.tick(master.progress() * LEN, Math.max(ms, 1) / 1000); });

let wantFilm = true;
const button = $('.play');
function watch() {
  const t = master ? master.progress() * LEN : -1;
  const near = root.classList.contains('staged') ? t > 1.7 && t < 5.1 : false;
  if (near && wantFilm) film.play().catch(() => {});
  else if (!film.paused) film.pause(); // pausing an unloaded video would start loading it
}
film.addEventListener('play', () => { button.textContent = 'Pause film'; });
film.addEventListener('pause', () => { button.textContent = 'Play film'; });
button.addEventListener('click', () => { wantFilm = film.paused; if (wantFilm) film.play().catch(() => {}); else film.pause(); });
document.addEventListener('visibilitychange', () => (document.hidden ? film.pause() : watch()));
ScrollTrigger.addEventListener('scrollEnd', watch);

// keyboard: bring the scene that holds the focused control into view
stage.addEventListener('focusin', e => {
  const el = e.target as HTMLElement;
  if (!root.classList.contains('staged') || !el.matches(':focus-visible')) return;
  stage.scrollTop = 0;
  const id = el.closest<HTMLElement>('[data-stop]')?.dataset.stop;
  if (id) scrollTo({ top: Number(document.getElementById(id)!.dataset.at) * innerHeight, behavior: 'instant' });
});
stage.addEventListener('scroll', () => { stage.scrollTop = 0; });

// menu links: cross-fade to the scene instead of racing through everything in between
const leap = (id: string) => {
  const top = Number(document.getElementById(id)!.dataset.at) * innerHeight;
  location.hash = id; scrollTo({ top, behavior: 'instant' });
  ScrollTrigger.update(); master?.scrollTrigger?.getTween()?.progress(1); intro?.progress(1); paint();
};
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.hash.slice(1);
  if (!root.classList.contains('staged') || e.metaKey || e.ctrlKey || e.shiftKey || !document.getElementById(id)?.dataset.at) return;
  e.preventDefault();
  if (document.startViewTransition) document.startViewTransition(() => leap(id)); else leap(id);
}));

// posters, full size
const viewer = $<HTMLDialogElement>('.viewer'), loose = $$<HTMLButtonElement>('.loose');
type Pic = { full: string; name: string; alt: string };
const myrea: Pic[] = loose.map(b => ({ full: b.dataset.full!, name: b.dataset.name!, alt: b.querySelector('img')!.alt }));
let current = 0, set = myrea;
const show = (i: number) => {
  current = (i + set.length) % set.length;
  const b = set[current], im = viewer.querySelector('img')!;
  im.src = b.full; im.alt = b.alt;
  viewer.querySelector('p')!.textContent = b.name;
  viewer.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { s.hidden = set.length < 2; });
};
loose.forEach((b, i) => b.addEventListener('click', () => { set = myrea; show(i); viewer.showModal(); }));
$$('[data-set]').forEach(b => b.addEventListener('click', () => { set = JSON.parse(b.dataset.set!); show(0); viewer.showModal(); }));
viewer.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t === viewer || 'close' in t.dataset) viewer.close();
  else if (t.dataset.step) show(current + Number(t.dataset.step));
});
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(current - 1); if (e.key === 'ArrowRight') show(current + 1); });

// the planet leans towards the pointer
if (matchMedia('(pointer:fine)').matches) {
  const lx = gsap.quickTo(lean, 'x', { duration: 0.9, ease: 'power2.out', onUpdate: paint }), ly = gsap.quickTo(lean, 'y', { duration: 0.9, ease: 'power2.out' });
  addEventListener('pointermove', e => { if (S.back > 0 && !S.done) { lx((e.clientX / innerWidth - 0.5) * 2); ly((e.clientY / innerHeight - 0.5) * 2); } }, { passive: true });
}

// spin the record: drag it, let go, and it runs on for a while
const rec = $('.rec'), spin = { a: 0, v: 0 };
let grip = 0, held = false;
const turn = () => rec.style.setProperty('--spin', spin.a + 'deg');
const angle = (e: PointerEvent) => { const b = rec.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 57.2958; };
rec.addEventListener('pointerdown', e => { held = true; grip = angle(e); spin.v = 0; gsap.killTweensOf(spin); rec.setPointerCapture(e.pointerId); });
rec.addEventListener('pointermove', e => { if (!held) return; const a = angle(e), d = ((a - grip + 540) % 360) - 180; grip = a; spin.a += d; spin.v = spin.v * 0.6 + d * 0.4; turn(); });
const drop = () => { if (!held) return; held = false; gsap.to(spin, { a: spin.a + spin.v * 45, duration: 2.6, ease: 'power3.out', onUpdate: turn }); };
rec.addEventListener('pointerup', drop); rec.addEventListener('pointercancel', drop);

// planet pictures, or a plain glow when they are not there
const glow = (a: string, b: string, x: number, y: number, r: number) => {
  const c = document.createElement('canvas'); c.width = 480; c.height = 600;
  const k = c.getContext('2d')!, g = k.createRadialGradient(x, y, r * 0.2, x, y, r * 1.12);
  k.fillStyle = '#19181a'; k.fillRect(0, 0, 480, 600); g.addColorStop(0, a); g.addColorStop(0.85, b); g.addColorStop(1, '#19181a');
  k.fillStyle = g; k.beginPath(); k.arc(x, y, r * 1.12, 0, 7); k.fill(); return c;
};
if (gl) {
  const g = gl, plain = [glow('#7a7bff', '#ff2f90', 80, 488, 164), glow('#f4e6a8', '#a06bf0', 24, 288, 225)];
  g.planets(plain[0], plain[1]);
  Promise.all([document.body.dataset.p1, document.body.dataset.p2].map(async (src, i) => { if (!src) return plain[i]; const im = new Image(); im.src = src; await im.decode(); return im; }))
    .then(([a, b]) => { g.planets(a, b); last = ''; paint(); }).catch(() => {});
}

document.fonts.ready.then(() => {
  build();
  let w = innerWidth, h = innerHeight, t = 0;
  addEventListener('resize', () => {
    // phone address bars change only the height, a little: not worth rebuilding
    if (innerWidth === w && Math.abs(innerHeight - h) < 130) return;
    clearTimeout(t); t = window.setTimeout(() => { w = innerWidth; h = innerHeight; build(); }, 180);
  });
  calm.addEventListener('change', build);
});
if (import.meta.env.DEV) Object.assign(window, { S, gsap, seek: (v: number) => { scrollTo({ top: v * innerHeight, behavior: 'instant' }); ScrollTrigger.update(); master?.scrollTrigger?.getTween()?.progress(1); } });
