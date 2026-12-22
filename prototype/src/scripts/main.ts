import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPaper } from './gl';
import { grain, creases, snapshot, leaves, skyline } from './textures';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

// Total scroll length in screens. Scene positions in the page use the same units.
const LEN = 10;

const tile = grain();
const paper = (name: string, c: HTMLCanvasElement) => c.toBlob(b => b && root.style.setProperty(name, `url(${URL.createObjectURL(b)})`));
paper('--grain', tile);
paper('--creases', creases());
root.style.setProperty('--len', String(LEN));

/** Eased, but held on a few frames, like paper moved by hand. */
const frames = (n: number, ease = 'power3.out') => { const e = gsap.parseEase(ease); return (t: number) => (t >= 1 ? 1 : e(Math.floor(t * n) / n)); };

const cv = $<HTMLCanvasElement>('.gl'), stage = $('.stage'), disc = $('.disc'), sheet = $('.sheet'), film = $<HTMLVideoElement>('.film video');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let gl: ReturnType<typeof createPaper> = null;
try { gl = createPaper(cv); } catch (e) { console.warn('Paper effects unavailable', e); }

let master: gsap.core.Timeline | null = null, intro: gsap.core.Timeline | null = null, introDone = false;
const S = { rip: 0, leaf: 0, city: 0, night: 0, drift: 0 };
let last = '';
const nightPic = $('.city .night');

function paint() {
  if (!gl) return;
  const key = [S.rip, S.leaf, S.city, S.night, S.drift].map(n => n.toFixed(4)).join();
  if (key === last) return;
  last = key;
  const ripping = S.rip > 0 && S.rip < 1, city = S.leaf > 0;
  cv.style.visibility = ripping || city ? 'visible' : 'hidden';
  if (ripping) gl.rip(S.rip); else if (city) gl.skyline(S.city, S.leaf, S.night, S.drift);
  nightPic.style.opacity = String(gsap.utils.clamp(0, 1, S.night * 1.15 - 0.1));
}

const place = (sel: string) => {
  const el = $(sel), b = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return { x: b.left + b.width / 2 - s.left, y: b.top + b.height / 2 - s.top, w: el.offsetWidth };
};

function build() {
  const at = master?.scrollTrigger ? master.progress() : 0;
  master?.scrollTrigger?.kill(); master?.revert(); intro?.revert(); master = intro = null;
  gsap.set('.disc,.disc>*', { clearProps: 'all' });
  const staged = !!gl && !calm.matches && innerHeight >= 460;
  root.classList.toggle('staged', staged);
  if (!staged || !gl) return;

  const W = stage.clientWidth, H = stage.clientHeight, k = Math.min(devicePixelRatio || 1, W < 800 ? 2 : 1.5);
  // measure everything at rest, before anything moves
  const A = { dial: place('.a-dial'), dot: place('.a-dot'), seal: place('.a-seal'), seal2: place('.a-seal2'), high: place('.a-high'), low: place('.a-low') };
  A.seal2.y -= H; // the second table sits one screen lower until the camera pans down
  gl.size(W, H, k);
  gl.sheet(snapshot(sheet, W, H, k, tile));
  gl.city(leaves(W, H), ...skyline(W, H, k));
  // draw each effect once now, so nothing compiles in the middle of a scroll
  gl.rip(0.5); gl.skyline(0.5, 1, 0.5, 0); gl.clear();
  root.style.setProperty('--disc', A.dial.w + 'px');
  const D = A.dial.w, sunScale = 720 / 1000, to = (p: { x: number; y: number; w: number }, grow = 1) => ({ x: p.x, y: p.y, scale: (p.w / D) * grow });
  last = '';

  gsap.set('.d-sun', { scale: 0.76 });
  gsap.set('.d-dot,.d-seal', { autoAlpha: 0 });
  gsap.set(disc, { x: A.dial.x, y: A.dial.y, scale: 1 });
  gsap.set('.tirana', { autoAlpha: 0 });

  const T = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: paint });
  T.set({}, {}, LEN);

  // 1 → 2: the blue sheet comes up over the collage, and the dial becomes the dot
  T.to('.d-dial', { rotation: 70, duration: 1.3 }, 0)
    .to('.lead', { yPercent: -16, duration: 1.4 }, 0.15)
    .fromTo('.dict', { y: H + 90 }, { y: 0, duration: 1.05, ease: 'power2.inOut' }, 0.4)
    .to('.d-sun', { scale: 0, rotation: -80, duration: 0.55, ease: frames(9, 'power2.in') }, 0.45)
    .to(disc, { ...to(A.dot), duration: 0.95, ease: 'power3.inOut' }, 0.5)
    .to('.d-dot', { autoAlpha: 1, duration: 0.05 }, 1.33)
    .set('.d-dial,.d-sun', { autoAlpha: 0 }, 1.4)
    .set('.collage', { autoAlpha: 0 }, 1.47)
    .fromTo('.senses li', { x: () => W * 0.12, rotation: 2.5, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.16, stagger: 0.09, ease: frames(4) }, 1.18);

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
    .set(disc, { autoAlpha: 0, zIndex: 6 }, 3.66); // the printed seal takes over

  // the table: pan down, then the posters land one by one
  const from = [[-1.1, 0.2, -30], [-0.4, 1.2, 22], [0.4, 1.2, -26], [1.1, 0.2, 32], [-1.1, 0.4, 26], [1.1, 0.4, -24], [0, 1.2, 20]];
  T.to('.pan', { y: -H, duration: 0.85, ease: 'power1.inOut' }, 4.25);
  $$('.loose').forEach((el, i) => T.from(el, { x: from[i][0] * W, y: from[i][1] * H, rotation: from[i][2], duration: 0.24, ease: frames(5) }, 4.72 + i * 0.12));

  // 3 → 4: leaf shadows harden into the city, and the seal rises as the sun
  T.to(S, { leaf: 1, duration: 0.7 }, 5.15)
    .to(S, { drift: 1, duration: LEN - 5.15 }, 5.15)
    .to(S, { city: 1, duration: 1.35 }, 6.05)
    .set(disc, { x: A.seal2.x, y: A.seal2.y, scale: A.seal2.w / D, autoAlpha: 1 }, 5.95)
    .to(disc, { x: A.high.x, duration: 1.15, ease: 'power1.inOut' }, 6.0)
    .to(disc, { y: A.high.y, scale: A.high.w / D / sunScale, duration: 1.15, ease: 'power2.inOut' }, 6.0)
    .set('.d-sun', { autoAlpha: 1, scale: 0.2, rotation: -90 }, 6.1)
    .to('.d-sun', { scale: sunScale, rotation: 0, duration: 0.6, ease: frames(9, 'back.out(1.5)') }, 6.3)
    .to('.d-seal', { scale: 0, duration: 0.35, ease: frames(5, 'power2.in') }, 6.42)
    .to('.myrea', { backgroundColor: '#e2a069', duration: 0.9 }, 6.15);
  $$('.loose').forEach((el, i) => T.to(el, { x: from[i][0] * W * 0.7, y: -H * (1.0 + (i % 3) * 0.2), rotation: from[i][2] * 1.2, duration: 0.6, ease: 'power2.in' }, 6.0 + ((i * 3) % 7) * 0.055));
  T.set('.tirana', { autoAlpha: 1 }, 6.8)
    .fromTo('.city', { y: H * 1.15, rotation: 13 }, { y: 0, rotation: 2, duration: 0.6, ease: frames(9) }, 6.85)
    .fromTo('.tirana .about>*', { x: -W * 0.7, rotation: -4 }, { x: 0, rotation: 0, duration: 0.42, stagger: 0.1, ease: frames(7) }, 6.9);

  // golden hour to night
  T.to(S, { night: 1, duration: 1.5, ease: 'power1.inOut' }, 7.95)
    .to(disc, { x: A.low.x, y: A.low.y + D * 0.3, duration: 1.3, ease: 'power1.in' }, 7.95)
    .to('.d-sun', { rotation: 46, duration: 1.3 }, 7.95)
    .to('.myrea', { backgroundColor: '#b8615a', duration: 0.55 }, 7.95).to('.myrea', { backgroundColor: '#1b2136', duration: 0.8 }, 8.5)
    .to('.myrea .paper', { opacity: 0.4, duration: 0.8 }, 8.3)
    .to('.tirana', { color: '#f4e3c4', duration: 0.3 }, 8.45);

  // the header follows whatever paper is under it
  const bar = (t: number, inv: number) => T.to('.bar', { color: inv ? '#f1e6d0' : '#231b12', duration: 0.06 }, t).to('.mark img', { filter: `invert(${inv})`, duration: 0.06 }, t);
  gsap.set('.mark img', { filter: 'invert(0)' });
  bar(1.36, 1); bar(3.12, 0); bar(8.6, 1);

  // film runs only while it can be seen; it starts during the still moment on the dictionary page,
  // because waking the video decoder costs a few frames
  T.call(() => watch(), [], 2.3).call(() => watch(), [], 5.05).call(() => watch(), [], 1.72);

  master = gsap.timeline({ scrollTrigger: { trigger: '#theatre', start: 'top top', end: 'bottom bottom', scrub: 0.35 } });
  master.add(T.paused(false), 0);
  ScrollTrigger.refresh();
  if (at) master.progress(at);

  // opening: the pieces are put down one after another, once
  if (!introDone && scrollY < 20) {
    const drop = frames(6), I = (intro = gsap.timeline({ onComplete: () => { introDone = true; } }));
    I.from('.s-olive', { y: -H * 0.4, rotation: -40, duration: 0.45, ease: drop }, 0.1)
      .from('.s-sage', { x: W * 0.5, rotation: 30, duration: 0.45, ease: drop }, 0.2)
      .from('.s-clay', { y: H * 0.5, rotation: 24, duration: 0.45, ease: drop }, 0.3)
      .from('.d-dial', { scale: 0, duration: 0.6, ease: frames(7, 'back.out(1.3)') }, 0.4)
      .from('.s-news', { x: W * 0.5, rotation: -20, duration: 0.45, ease: drop }, 0.75)
      .from('.d-sun', { scale: 0, rotation: -120, duration: 0.7, ease: frames(8, 'back.out(1.6)') }, 0.95)
      .from('.c3,.c2,.c1', { x: W * 0.5, y: H * 0.15, duration: 0.5, stagger: 0.13, ease: drop }, 1.15)
      .from('.st1,.st2,.st3', { scale: 0, rotation: 90, duration: 0.3, stagger: 0.1, ease: frames(4, 'back.out(2)') }, 1.7);
    addEventListener('scroll', () => intro?.progress(1), { once: true, passive: true });
  }
}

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

// posters, full size
const viewer = $<HTMLDialogElement>('.viewer'), loose = $$<HTMLButtonElement>('.loose');
let current = 0;
const show = (i: number) => {
  current = (i + loose.length) % loose.length;
  const b = loose[current], im = viewer.querySelector('img')!;
  im.src = b.dataset.full!; im.alt = b.querySelector('img')!.alt;
  viewer.querySelector('p')!.textContent = b.dataset.name!;
};
loose.forEach((b, i) => b.addEventListener('click', () => { show(i); viewer.showModal(); }));
viewer.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t === viewer || 'close' in t.dataset) viewer.close();
  else if (t.dataset.step) show(current + Number(t.dataset.step));
});
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(current - 1); if (e.key === 'ArrowRight') show(current + 1); });

document.fonts.ready.then(() => {
  build();
  // fetch and decode the later pictures while the visitor is still on the opening
  const early = () => $$<HTMLImageElement>('.stage img').forEach(im => { im.loading = 'eager'; im.decode().catch(() => {}); });
  setTimeout(early, 2600);
  let w = innerWidth, h = innerHeight, t = 0;
  addEventListener('resize', () => {
    // phone address bars change only the height, a little: not worth rebuilding
    if (innerWidth === w && Math.abs(innerHeight - h) < 130) return;
    clearTimeout(t); t = window.setTimeout(() => { w = innerWidth; h = innerHeight; build(); }, 180);
  });
  calm.addEventListener('change', build);
});
if (import.meta.env.DEV) Object.assign(window, { S, seek: (v: number) => { scrollTo({ top: v * innerHeight, behavior: 'instant' }); ScrollTrigger.update(); master?.scrollTrigger?.getTween()?.progress(1); } });
