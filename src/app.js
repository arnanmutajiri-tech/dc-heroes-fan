import { initKit } from './kit.js';
import { Superman, Adam, bolt, drawBolts } from './films.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
gsap.registerPlugin(ScrollTrigger);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 800px)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: .1 }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
const kit = initKit({ lenis: () => lenis, topLabel: 'SIXFOLD', magnetic: '.brand, .pad' });

/* ---- films: one sticky stage per hero, progress drives picture, titles and notes ---- */
const visible = new Set();
const films = $$('.film').map(sec => {
  const f = { sec, id: sec.dataset.film, p: 0, shown: 0, bolts: [], flash: 0, struck: 0 };
  f.video = $('video', sec); f.fx = $('.fx', sec); f.t1 = $('.t1', sec); f.t2 = $('.t2', sec); f.notes = $$('.note', sec);
  f.bar = $('[data-bar]', sec); f.frame = $('[data-frame]', sec); f.stage = $('.stage', sec);
  f.accent = getComputedStyle(sec).getPropertyValue('--accent').trim();
  if (!f.video) f.scene = f.id === 'superman' ? new Superman($('.stage > canvas:not(.fx)', sec), small) : new Adam($('.stage > canvas:not(.fx)', sec), small);
  return f;
});
const load = f => {
  if (f.loaded) return; f.loaded = true;
  if (f.scene) { f.scene.load().then(() => paint(f, true)); return; }
  // the whole clip is fetched first, so seeking never waits on the network
  fetch(f.video.dataset.src + (small ? '-m.mp4' : '.mp4')).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => {
    f.video.src = URL.createObjectURL(b);
    f.video.addEventListener('loadeddata', () => { f.ready = true; f.video.classList.add('on'); paint(f, true); }, { once: true });
    f.video.load();
  }).catch(() => { f.loaded = false; });
};
const near = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load(films.find(f => f.sec === e.target))), { rootMargin: '150% 0px' });
const onscreen = new IntersectionObserver(es => es.forEach(e => { const f = films.find(f => f.sec === e.target); e.isIntersecting ? visible.add(f) : visible.delete(f); }));
films.forEach(f => { near.observe(f.sec); onscreen.observe(f.sec); });

const band = (p, a, b, c, d) => clamp((p - a) / (b - a)) * (1 - clamp((p - c) / (d - c)));
const set = (el, o, y) => { el.style.opacity = o; el.style.transform = `translate3d(0,${y}px,0)`; el.style.visibility = o < .01 ? 'hidden' : 'visible'; };
function paint(f, force) {
  const p = f.shown;
  if (f.ready) {
    const t = p * (f.video.duration - .06);
    if (!f.video.seeking && Math.abs(f.video.currentTime - t) > .02) f.video.currentTime = t;
  }
  if (!force && Math.abs(p - f.last) < .0004) return;
  f.last = p;
  const a = band(p, -.2, -.1, .3, .4), b = band(p, .52, .62, 2, 3);
  set(f.t1, a, (1 - a) * -40); set(f.t2, b, (1 - b) * 50);
  const w = [[.1, .16, .28, .34], [.38, .44, .56, .62], [.68, .74, .92, .98]];
  f.notes.forEach((n, i) => { const o = band(p, ...w[i]); set(n, o, (w[i][1] + .06 - p) * 260); });
  f.bar.style.transform = `scaleX(${p})`; f.frame.textContent = String(1 + Math.round(p * 191)).padStart(3, '0');
  if (f.id === 'flash' && p > .55 && f.struck < .55) strike(f, null, null, true);
  if (f.id === 'adam') [.2, .54, .8].forEach(m => { if (p > m && f.struck < m) strike(f); });
  f.struck = p;
}
function size(c) { const d = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
function strike(f, x, y, across) {
  if (reduced) return;
  size(f.fx); const W = f.fx.width, H = f.fx.height;
  if (across) for (let i = 0; i < 3; i++) f.bolts.push(bolt(-20, H * (.3 + i * .16), W + 20, H * (.35 + i * .13), 1));
  else { x = x == null ? W * (.25 + Math.random() * .6) : x; y = y == null ? H * .75 : y; f.bolts.push(bolt(x + (Math.random() - .5) * W * .25, -10, x, y, 1)); }
  f.flash = across ? .55 : .8; if (f.scene) f.scene.flash = 1;
}
$('.adam .stage').addEventListener('click', e => { const f = films.find(f => f.id === 'adam'), r = f.fx.getBoundingClientRect(), k = f.fx.width / r.width; strike(f, (e.clientX - r.left) * k, (e.clientY - r.top) * k); });

function frame(t, dt) {
  visible.forEach(f => {
    const r = f.sec.getBoundingClientRect(), span = r.height - innerHeight;
    f.p = span > 10 ? clamp(-r.top / span) : .5;
    const jump = Math.abs(f.p - f.shown) > .5;
    f.shown = reduced || jump ? f.p : f.shown + (f.p - f.shown) * (1 - Math.exp(-dt / 90));
    paint(f);
    if (f.scene && f.scene.ready && r.top < innerHeight && r.bottom > 0) { size(f.scene.c); f.scene.draw(f.shown, reduced ? 0 : t); }
    if (f.bolts.length || f.flash > .01) {
      const x = f.fx.getContext('2d'); size(f.fx); x.clearRect(0, 0, f.fx.width, f.fx.height);
      x.fillStyle = f.id === 'flash' ? `rgba(255,214,120,${f.flash * .5})` : `rgba(200,212,255,${f.flash * .55})`; x.fillRect(0, 0, f.fx.width, f.fx.height);
      drawBolts(x, f.bolts, f.id === 'flash' ? '#ffc84a' : '#8fa8ff', dt); f.bolts = f.bolts.filter(b => b.life > 0); f.flash *= Math.exp(-dt / 110);
      if (!f.bolts.length && f.flash <= .01) x.clearRect(0, 0, f.fx.width, f.fx.height);
    }
  });
  rv.forEach(v => v.live && v.tick(t, dt));
}

/* ---- reveals: an eased light follows the pointer, and wanders on its own until used ---- */
const rv = $$('[data-reveal]').map(sec => {
  const st = $('.rv-stage', sec), v = { live: false, x: .5, y: .4, tx: .5, ty: .4, r: 0, used: 0 };
  const move = e => { const b = st.getBoundingClientRect(); v.tx = (e.clientX - b.left) / b.width; v.ty = (e.clientY - b.top) / b.height; v.used = performance.now(); };
  st.addEventListener('pointermove', move); st.addEventListener('pointerdown', move);
  new IntersectionObserver(e => { v.live = e[0].isIntersecting; }).observe(sec);
  v.tick = (t, dt) => {
    if (!v.used || performance.now() - v.used > 3500) { const c = sec.classList.contains('dark') ? .74 : .5; v.tx = c + (small ? .22 : .16) * Math.sin(t / 1300); v.ty = .42 + .2 * Math.sin(t / 900); }
    const k = 1 - Math.exp(-dt / 110), px = v.x, py = v.y; v.x += (v.tx - v.x) * k; v.y += (v.ty - v.y) * k;
    const sp = Math.min(1, Math.hypot(v.x - px, v.y - py) * 25); v.r += ((1 + sp * .35) - v.r) * .1;
    st.style.setProperty('--x', (v.x * 100).toFixed(2) + '%'); st.style.setProperty('--y', (v.y * 100).toFixed(2) + '%'); st.style.setProperty('--r', v.r.toFixed(3));
  };
  if (reduced) { st.style.setProperty('--x', '50%'); st.style.setProperty('--y', '40%'); st.style.setProperty('--r', 1); }
  return v;
});

if (reduced) { films.forEach(f => { load(f); f.shown = .45; }); }
let lastT = 0; gsap.ticker.add(time => { const t = time * 1000, dt = Math.min(60, t - lastT || 16); lastT = t; frame(t, dt); });

/* ---- colour and dock follow the hero on screen ---- */
const dock = $$('[data-dock]'), root = document.documentElement;
const setHero = i => { dock.forEach((d, j) => d.toggleAttribute('aria-current', j === i)); const c = i < 0 ? '#ff4b3a' : getComputedStyle($$('.chapter')[i]).getPropertyValue('--accent').trim(); root.style.setProperty('--kit-accent', c); };
$$('.chapter').forEach((c, i) => ScrollTrigger.create({ trigger: c, start: 'top 50%', end: 'bottom 50%', onToggle: s => { if (s.isActive) setHero(i); else if (!$$('.chapter').some((x) => { const r = x.getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2; })) setHero(-1); } }));
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !/^[1-6]$/.test(e.key)) return;
  const c = $$('.chapter')[e.key - 1]; kit.jump(c, c.getAttribute('aria-label'));
});

/* ---- hero files ---- */
if (!reduced) $$('.file').forEach(sec => {
  gsap.from($$('.file-l > *, .file-r > *, .game', sec), { y: 50, opacity: 0, duration: .9, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 72%' } });
  const y = $('.year', sec), o = { v: +y.dataset.year + 88 };
  gsap.to(o, { v: +y.dataset.year, duration: 1.8, ease: 'power3.out', onUpdate: () => { y.textContent = Math.round(o.v); }, scrollTrigger: { trigger: sec, start: 'top 70%' } });
  const shot = $('.shot', sec); if (shot) gsap.fromTo(shot, { x: () => -innerWidth }, { x: () => innerWidth * 1.1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 85%', end: 'bottom 40%', scrub: .3 } });
});

/* ---- reaction game ---- */
{
  const pad = $('[data-pad]'), big = $('[data-pad-big]'), sm = $('[data-pad-small]'); let st = 'idle', t0 = 0, to = 0, best = 0;
  try { best = +localStorage.getItem('sixfold-best') || 0; } catch {}
  const show = (s, a, b) => { st = s; pad.dataset.state = s; big.textContent = a; sm.textContent = b; };
  if (best) sm.textContent = `Your best: ${best} ms`;
  const hit = () => {
    if (st === 'idle' || st === 'done') { show('wait', 'Wait', 'Not yet'); to = setTimeout(() => { show('go', 'Now!', 'Hit it'); t0 = performance.now(); }, 1200 + Math.random() * 2400); }
    else if (st === 'wait') { clearTimeout(to); show('done', 'Too early', 'Press to try again'); }
    else { const ms = Math.round(performance.now() - t0); if (!best || ms < best) { best = ms; try { localStorage.setItem('sixfold-best', ms); } catch {} }
      show('done', ms + ' ms', `${ms < 200 ? 'Speed Force confirmed.' : ms < 300 ? 'Quick. He is quicker.' : 'He has already been and gone.'} Best: ${best} ms`); }
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.focus({ preventScroll: true }); hit(); });
  pad.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } });
}
window.__films = films;
