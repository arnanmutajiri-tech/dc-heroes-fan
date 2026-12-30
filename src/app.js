import { prime, makeFilm, bolt, drawBolts, clamp, smooth } from './films.js';
import { makeMoment } from './moments.js';
import { keys } from './keys.js';
import { Pass, gatePass } from './pass.js';
import { entrance } from './home.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 800px)').matches || document.documentElement.classList.contains('tv'); // a TV gets the light films too
document.documentElement.classList.add('js');
const lenis = reduced ? null : new Lenis({ lerp: .1 });
if (reduced) document.documentElement.classList.add('still');
/* near places glide; far ones fade out and in, so the films in between are never loaded */
const jump = (el, near) => {
  const far = Math.abs(el.getBoundingClientRect().top) > innerHeight * 3 && !near, go = () => { if (lenis) lenis.scrollTo(el, { immediate: true, force: true }); else el.scrollIntoView(); };
  if (reduced) return go(); if (!far) return lenis.scrollTo(el, { duration: 1.4, force: true });
  document.body.classList.add('out'); setTimeout(() => { go(); setTimeout(() => document.body.classList.remove('out'), 180); }, 280);
};

/* ---- films: a sticky stage each; scroll drives picture, titles and cards ---- */
const films = $$('.film').map(sec => {
  const f = { sec, id: sec.dataset.film, a: sec.classList.contains('film-a'), at: sec.classList.contains('film-a') && !sec.closest('.flash') ? $('.at', sec.parentElement) : null, shown: 0, last: -1, bolts: [], flash: 0, struck: 0 };
  Object.assign(f, { video: $('video', sec), plate: $('.plate', sec), fx: $('.fx', sec), t1: $('.t1', sec), t2: $('.t2', sec), cards: $$('.card', sec), bar: $('[data-bar]', sec), seq: $('[data-seq]', sec), gauge: $('[data-gauge-n]', sec) });
  const c = $('.pic', sec); if (c) f.scene = makeFilm(f.id, c, small);
  return f;
});
const mate = f => { const n = films[films.indexOf(f) - 1]; return n && n.sec.parentElement === f.sec.parentElement ? n : null; };
const load = f => {
  if (f.loaded) return; f.loaded = true;
  if (f.scene) { const s = f.scene; s.load().then(() => { if (f.scene === s) paint(f, true); }).catch(() => { f.loaded = false; }); return; }
  // the whole clip is fetched first, so seeking never waits on the network
  const stop = f.stop = new AbortController();
  fetch(f.video.dataset.src + (small ? '-m.mp4' : '.mp4'), { signal: stop.signal }).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => {
    if (stop.signal.aborted) return; f.video.onloadeddata = () => { f.ready = true; f.video.classList.add('on'); paint(f, true); }; f.video.src = f.url = URL.createObjectURL(b); f.video.load(); prime(f.video);
  }).catch(() => { if (f.stop === stop) f.loaded = false; });
};
const drop = f => { // far behind or far ahead: hand the memory back
  if (!f.loaded) return; f.loaded = false;
  if (f.scene) { const v = f.scene.keep, c = f.scene.c; if (v) { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); } c.width = c.height = 1; f.scene = makeFilm(f.id, c, small); return; }
  f.stop.abort(); f.stop = null; f.ready = false; f.video.classList.remove('on'); if (f.url) { URL.revokeObjectURL(f.url); f.url = null; f.video.removeAttribute('src'); f.video.load(); }
};

const band = (p, a, b, c, d) => smooth((p - a) / (b - a)) * (1 - smooth((p - c) / (d - c)));
const set = (el, o, y = 0) => { el.style.opacity = o; el.style.transform = y ? `translate3d(0,${y.toFixed(1)}px,0)` : ''; el.style.visibility = o < .01 ? 'hidden' : 'visible'; };
const strikes = { 'adam-a': [.22, .5, .8], 'adam-b': [.12, .4, .72], 'flash-a': [.55] };
const pan = { 'superman-a': [66, 78], 'wonder-a': [75, 85], 'flash-a': [83, 87], 'arrow-a': [73, 72], 'batman-a': [73, 72, 65, 66, 85, 96], 'wonder-b': [17, 27], 'batman-b': [5, 26] }; // phones: keep the hero centred, stops spread evenly over the scroll
const push = { 'wonder-b': 1.5, 'batman-b': 1.45 }; // these open tight on the eyes, then ease back to the full frame
function paint(f, force) {
  const p = f.shown;
  if (f.ready) { const t = p * (f.video.duration - .06); if (!f.video.seeking && Math.abs(f.video.currentTime - t) > .02) f.video.currentTime = t; }
  if (small && f.video && pan[f.id]) { const k = pan[f.id], q = p * (k.length - 1), i = Math.min(k.length - 2, Math.floor(q)); f.video.style.objectPosition = `${k[i] + (k[i + 1] - k[i]) * (q - i)}% 50%`; }
  if (push[f.id]) { const z = `scale(${(1 + (push[f.id] - 1) * (1 - smooth(p / .4))).toFixed(4)})`; f.video.style.transform = z; f.plate.style.transform = z; }
  if (!force && Math.abs(p - f.last) < .0004) return; f.last = p;
  if (f.a) { const o = 1 - smooth((p - .1) / .05); set(f.t1, o); set(f.t2, smooth((p - .13) / .06)); } // the first line hands over early and the second stays
  else { const o = smooth((p - .62) / .07); set(f.t1, 1 - o); set(f.t2, o); }
  const w = f.a ? [[.14, .19, .32, .37], [.42, .47, .6, .65], [.71, .76, .93, .97]] : [[.12, .17, .3, .35], [.39, .44, .57, .62], [.67, .72, .86, .9]];
  f.cards.forEach((n, i) => { const o = band(p, ...w[i]); set(n, o, (1 - o) * (p < w[i][1] ? 18 : -18)); });
  f.bar.style.transform = `scaleX(${p})`; f.seq.textContent = String(1 + Math.round(p * 191)).padStart(3, '0');
  if (f.gauge) f.gauge.textContent = (98.2 - p * 37 + Math.sin(p * 40) * .8).toFixed(1);
  (strikes[f.id] || []).forEach(m => { if (p > m && f.struck < m) strike(f, f.id === 'flash-a'); }); f.struck = p;
}
function size(c) { const d = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
function strike(f, across) {
  if (reduced) return; size(f.fx); const W = f.fx.width, H = f.fx.height;
  if (across) for (let i = 0; i < 3; i++) f.bolts.push(bolt(-20, H * (.3 + i * .16), W + 20, H * (.35 + i * .13), 1));
  else { const x = W * (.1 + Math.random() * .45); f.bolts.push(bolt(x + (Math.random() - .5) * W * .2, -10, x, H * .8, 1)); }
  f.flash = .5; if (f.scene) f.scene.flash = 1;
}

/* ---- mask: the pointer smears the mask away and it grows back ---- */
const smear = $('[data-smear]'); let smearTick = null;
if (smear) {
  const c = $('canvas', smear), x = c.getContext('2d'), m = document.createElement('canvas'), k = m.getContext('2d'), under = new Image();
  c.width = small ? 1024 : 1600; c.height = c.width * 9 / 16; m.width = 480; m.height = 270; under.src = c.dataset.under;
  let tx = .5, ty = .35, px = .5, py = .35, used = 0, on = true; new IntersectionObserver(e => { on = e[0].isIntersecting; }).observe(smear);
  const move = e => { const r = smear.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; if (performance.now() - used > 2600) { px = tx; py = ty; } used = performance.now(); };
  smear.parentElement.addEventListener('pointermove', move); smear.parentElement.addEventListener('pointerdown', move);
  const dab = (a, b, r) => { const g = k.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.55, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(a - r, b - r, r * 2, r * 2); };
  smearTick = (t, dt) => {
    if (!on || !under.complete || !under.naturalWidth) return; const idle = performance.now() - used > 2600;
    if (idle && !reduced) { tx = .5 + .085 * Math.sin(t / 1100); ty = .36 + .13 * Math.sin(t / 1700); }
    k.globalCompositeOperation = 'destination-out'; k.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt / 420)})`; k.fillRect(0, 0, 480, 270); k.globalCompositeOperation = 'source-over';
    const e = 1 - Math.exp(-dt / 70), qx = px, qy = py; px += (tx - px) * e; py += (ty - py) * e; const n = Math.ceil(Math.hypot((px - qx) * 480, (py - qy) * 270) / 8) + 1;
    for (let i = 1; i <= n; i++) dab((qx + (px - qx) * i / n) * 480, (qy + (py - qy) * i / n) * 270, idle ? 34 : 42);
    x.globalCompositeOperation = 'copy'; x.drawImage(m, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.drawImage(under, 0, 0, c.width, c.height);
  };
}
/* ---- portrait: a clean round lens that shows the mask in colour ---- */
const frame = $('[data-lens]'); let lensTick = null;
if (frame) {
  let x = .5, y = .3, tx = .5, ty = .3, r = 0, over = false;
  const move = e => { const b = frame.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height; if (!over) { x = tx; y = ty; } over = true; };
  frame.addEventListener('pointermove', move); frame.addEventListener('pointerdown', move); frame.addEventListener('pointerleave', () => { over = false; });
  const lens = $('.lens', frame);
  lensTick = dt => { if (gap(frame) > 0) return; const k = 1 - Math.exp(-dt / 80); x += (tx - x) * k; y += (ty - y) * k; r += ((over ? .19 : 0) - r) * k; const b = frame.getBoundingClientRect(), l = lens.offsetLeft - lens.offsetWidth / 2;
    lens.style.setProperty('--x', (x * b.width - l).toFixed(1) + 'px'); lens.style.setProperty('--y', (y * b.height - lens.offsetTop).toFixed(1) + 'px'); lens.style.setProperty('--r', (r * b.width).toFixed(1) + 'px'); };
}
$$('[data-write]').forEach(w => { $$('h2, .caps', w).forEach(g => $$('i, li', g.tagName === 'UL' ? g : g).forEach((e, i) => e.style.setProperty('--i', i)));
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { w.classList.add('on'); o.disconnect(); } }, { threshold: .25 }).observe(w); });

/* ---- the hands-on scene, the file and the reaction test ---- */
const moments = $$('.moment').map(m => makeMoment(m, small, reduced)), passes = $$('.pass').map(p => new Pass(p, small, reduced));
if (!reduced) $$('.year').forEach(year => { const born = +year.dataset.year; new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(), step = t => { const p = clamp((t - t0) / 1700); year.textContent = Math.round(born + (2026 - born) * Math.pow(1 - p, 4)); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, { threshold: .4 }).observe(year); });
const pad = $('[data-pad]');
if (pad) {
  const big = $('[data-pad-big]'), sm = $('[data-pad-small]'); let st = 'idle', t0 = 0, timer = 0, best = 0;
  try { best = +localStorage.getItem('sixfold-best') || 0; } catch {}
  const show = (s, a, b) => { st = s; pad.dataset.state = s; big.textContent = a; sm.textContent = b; };
  const hit = () => {
    if (st === 'wait') { clearTimeout(timer); show('idle', 'Too soon', 'Even he waits for the gun. Try again'); return; }
    if (st === 'go') { const ms = Math.round(performance.now() - t0); if (!best || ms < best) { best = ms; try { localStorage.setItem('sixfold-best', ms); } catch {} }
      show('done', ms + ' ms', (ms < 150 ? 'Faster than a blink. Barry is worried' : ms < 230 ? 'Quick. He still had time for lunch' : ms < 320 ? 'Human. He has crossed the city twice' : 'He has already gone home') + `. Best ${best} ms`); return; }
    show('wait', 'Wait', 'Hit it when it turns gold'); timer = setTimeout(() => requestAnimationFrame(t => { t0 = t; show('go', 'Now', ''); }), 1300 + Math.random() * 2600);
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.focus({ preventScroll: true }); hit(); });
  pad.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } });
}

/* ---- one loop for everything ---- */
const bar = $('.nav'), gate = $('.gate'), openGate = gatePass(gate, $$('.gate .slat'), reduced), segs = $$('.path i');
const chapters = $$('.chapter').map(el => { const nav = $(`[data-nav=${el.dataset.chapter}]`), links = $$('a', nav); return { id: el.dataset.chapter, el, nav, links, at: $('.at', el), spots: links.map(a => $(a.hash)) }; });
/* what is close gets loaded, what is far is let go; checked a few times a second, so a quick flick past a hero loads nothing */
const gap = el => { const r = el.getBoundingClientRect(); return Math.max(0, r.top - innerHeight, -r.bottom) / innerHeight; };
function tend() {
  if (document.body.classList.contains('out')) return;
  films.forEach(f => { const d = gap(f.sec), m = mate(f); if (d < 2 || (d < 6 && m && (m.ready || (m.scene && m.scene.ready)))) load(f); else if (d > 7) drop(f); });
  [...moments, ...passes].forEach(m => { const d = gap(m.sec); if (d < 2) m.load(); else if (d > 7) m.drop(); });
}
setInterval(tend, 250); tend();
let last = 0;
function loop(t) {
  requestAnimationFrame(loop); if (lenis) lenis.raf(t); const dt = Math.min(60, t - last || 16); last = t;
  films.forEach(f => {
    const r = f.sec.getBoundingClientRect(); if (r.bottom < -10 || r.top > innerHeight + 10) return;
    const lead = f.at ? f.at.offsetTop : 0, span = r.height - innerHeight - lead, p = span > 10 ? clamp((-r.top - lead) / span) : .5; // the first film waits while the strips part
     f.shown = reduced || Math.abs(p - f.shown) > .5 ? p : f.shown + (p - f.shown) * (1 - Math.exp(-dt / 90)); paint(f);
    if (f.scene && f.scene.ready) { size(f.scene.c); f.scene.draw(f.shown, reduced ? 0 : t); }
    if (f.bolts.length || f.flash > .01) {
      const x = f.fx.getContext('2d'), gold = f.id === 'flash-a'; size(f.fx); x.clearRect(0, 0, f.fx.width, f.fx.height); x.fillStyle = gold ? `rgba(255,214,120,${f.flash * .5})` : `rgba(200,212,255,${f.flash * .5})`; x.fillRect(0, 0, f.fx.width, f.fx.height);
      drawBolts(x, f.bolts, gold ? '#ffc84a' : '#8fa8ff', dt); f.bolts = f.bolts.filter(b => b.life > 0); f.flash *= Math.exp(-dt / 110); if (!f.bolts.length && f.flash <= .01) x.clearRect(0, 0, f.fx.width, f.fx.height);
    }
  });
  openGate(); passes.forEach(p => p.draw(size)); moments.forEach(m => m.tick(t, dt));
  const mid = innerHeight * .5; let now = null; chapters.forEach((c, i) => { const a = c.at.getBoundingClientRect().top, b = c.el.getBoundingClientRect().bottom; if (a <= mid) now = c; segs[i].style.transform = `scaleX(${clamp((mid - a) / (b - a)).toFixed(4)})`; });
  bar.classList.toggle('away', !now || chapters[0].at.getBoundingClientRect().top > innerHeight * .1);
  if (now) {
    if (now !== loop.now) { chapters.forEach(c => { c.nav.hidden = c !== now; }); bar.dataset.hero = now.id; $('[data-place]', bar).textContent = now.nav.dataset.place; $$('.roster .slat').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + now.id)); }
    let here = 0; now.spots.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) here = i; }); if (now !== loop.now || here !== loop.here) now.links.forEach((a, i) => a.toggleAttribute('aria-current', i === here)); loop.here = here;
    bar.classList.toggle('clear', now.id === 'flash' && now.spots[1].getBoundingClientRect().top > innerHeight * .1);
  }
  if (now !== loop.now) { loop.now = now; const h = now ? '#' + now.id : ' '; if (location.hash !== h.trim() && !document.body.classList.contains('out')) history.replaceState(history.state, '', now ? h : location.pathname); }
  if (smearTick) smearTick(t, dt); if (lensTick) lensTick(dt);
}
requestAnimationFrame(loop);

/* ---- links, hero picker, page change, F for full view ---- */
const picker = $('.roster');
$('[data-open]').addEventListener('click', () => { picker.showModal(); if (lenis) lenis.stop(); });
$('[data-close]').addEventListener('click', () => picker.close()); picker.addEventListener('close', () => { if (lenis) lenis.start(); });
const visit = (id, near) => { const el = document.getElementById(id); if (!el) return; if (picker.open) picker.close(); if (location.hash !== '#' + id) history.pushState(null, '', id === 'top' ? location.pathname : '#' + id); jump(el, near); };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); visit(a.hash.slice(1), !!a.closest('nav, .mask'));
});
/* the trailer player is only built when someone asks for it, and taken away again on close */
const cinema = $('.cinema');
if (cinema) {
  $$('[data-play]').forEach(b => b.addEventListener('click', () => {
    const v = document.createElement('iframe'); v.src = `https://www.youtube-nocookie.com/embed/${b.dataset.play}?autoplay=1&rel=0&playsinline=1`; v.title = b.getAttribute('aria-label'); $('a', cinema).href = `https://www.youtube.com/watch?v=${b.dataset.play}`; cinema.setAttribute('aria-label', v.title); v.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; v.allowFullscreen = true;
    $('.screen', cinema).replaceChildren(v); cinema.showModal(); if (lenis) lenis.stop();
  }));
  $('[data-shut]').addEventListener('click', () => cinema.close()); cinema.addEventListener('click', e => { if (e.target === cinema) cinema.close(); });
  cinema.addEventListener('close', () => { $('.screen', cinema).replaceChildren(); if (lenis) lenis.start(); });
}
keys(() => !cinema.open && !$('.intro'), id => visit(id));
if (lenis) lenis.stop(); document.documentElement.classList.add('entering'); entrance(reduced).then(() => { document.documentElement.classList.remove('entering'); if (lenis) lenis.start(); });
window.__films = films; window.__moments = moments; window.__passes = passes;
