/* The entrance: six coloured strokes fold into one mark, it bursts, and the shutters open on the heroes.
   Plays once per visit; a click or key ends it early. */
import { bolt, drawBolts, clamp, smooth } from './films.js';
import { keys } from './keys.js';
const $ = s => document.querySelector(s), intro = $('.intro'), gate = $('.gate'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const colors = ['255,74,48', '255,190,60', '255,214,0', '63,224,122', '143,196,232', '143,150,255'];
document.documentElement.classList.add('js'); keys(() => true);
let seen = false; try { seen = sessionStorage.getItem('sixfold-in') === '1'; sessionStorage.setItem('sixfold-in', '1'); } catch {}

const BURST = 1.95, OPEN = 3.35, END = 4.15;
function play() {
  const c = $('.intro canvas'), x = c.getContext('2d'), word = $('.intro p'), sparks = []; let bolts = [], prev = 0, start = 0, done = false, burst = false;
  for (let i = 0; i < 230; i++) { const a = Math.random() * 6.283, v = .15 + Math.pow(Math.random(), 2) * 1.5; sparks.push([Math.cos(a) * v, Math.sin(a) * v, i % 6, .5 + Math.random() * .7]); }
  const finish = () => { if (done) return; done = true; removeEventListener('pointerdown', early); removeEventListener('keydown', early); gate.classList.add('open'); intro.remove(); };
  const early = () => { if (start) start = Math.min(start, performance.now() - OPEN * 1000); };
  addEventListener('pointerdown', early); addEventListener('keydown', early);
  const draw = t => {
    const d = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(innerWidth * d), H = Math.round(innerHeight * d), dt = Math.min(60, Math.max(0, (t - prev) * 1000)); prev = t;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const u = Math.min(W, H) / 900, cx = W / 2, cy = H / 2, zoom = t > BURST ? 1 + Math.pow((t - BURST) * 2.6, 2.2) : 1 + .05 * smooth(t / BURST), R = 175 * u * zoom, V = i => { const a = -Math.PI / 2 + i * Math.PI / 3; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; };
    const open = smooth((t - OPEN) / (END - OPEN - .08)); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.fillStyle = '#050506';
    // shutters: one per hero, sliding apart in turn
    const tall = innerWidth <= 800; for (let i = 0; i < 6; i++) { const q = smooth(open * 1.6 - i * .12), s = i % 2 ? 1 : -1; if (q >= 1) continue;
      if (tall) { const y = H / 6 * i; x.fillRect(s * q * W, y - 1, W, H / 6 + 2); if (q > 0) { x.fillStyle = `rgb(${colors[i]})`; x.fillRect(s > 0 ? q * W : W - q * W - 4 * u, y, 5 * u, H / 6); x.fillStyle = '#050506'; } }
      else { const X = W / 6 * i; x.fillRect(X - 1, s * q * H, W / 6 + 2, H); if (q > 0) { x.fillStyle = `rgb(${colors[i]})`; x.fillRect(X, s > 0 ? q * H : H - q * H - 4 * u, W / 6, 5 * u); x.fillStyle = '#050506'; } } }
    if (t > OPEN) { word.style.opacity = 1 - smooth((t - OPEN) / .3); return; }
    x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    const glow = (a, b, r, rgb, o) => { if (o <= 0) return; const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${rgb},${o})`); g.addColorStop(.3, `rgba(${rgb},${o * .35})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
    const line = (p, w, col) => { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); };
    const fade = t > BURST ? Math.max(0, 1 - (t - BURST) / .55) : 1, L = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
    for (let i = 0; i < 6; i++) {
      const rgb = colors[i], a = V(i), b = V(i + 1), at = t - i * .07, far = Math.hypot(W, H) * .6, an = -Math.PI / 2 + i * Math.PI / 3 - .9;
      const trail = q => { if (q <= 1) { const k = 1 - smooth(q), z = far * k; return [a[0] + Math.cos(an + k * 1.5) * z, a[1] + Math.sin(an + k * 1.5) * z]; } return L(a, b, Math.min(1, q - 1)); }, head = at < .85 ? at / .85 : 1 + smooth((at - .85) / .4);
      if (at > 0 && fade > 0) {
        const pts = Array.from({ length: 22 }, (_, k) => trail(Math.max(0, head - (21 - k) * .016))), edge = head > 1 ? [a, L(a, b, head - 1)] : null;
        if (head < 2) { [[22, .1], [9, .28], [3, .9]].forEach(([w, o]) => line(pts, w * u, `rgba(${rgb},${o})`)); glow(...pts[21], 90 * u, rgb, .9); glow(...pts[21], 16 * u, '255,255,255', 1); }
        if (edge) [[30, .1], [13, .3], [5.5, 1]].forEach(([w, o]) => line(edge, w * u * Math.min(3, zoom), `rgba(${rgb},${o * fade})`));
      }
      const q = smooth((t - 1.4) / .3); if (q > 0 && fade > 0) { const m = V(i), s = L([cx, cy], m, .55 * q); [[16, .16], [5, .95]].forEach(([w, o]) => line([[cx, cy], s], w * u * Math.min(3, zoom), `rgba(${rgb},${o * fade})`)); }
    }
    const charge = smooth((t - 1.35) / .6) * fade; glow(cx, cy, 420 * u, '255,235,215', charge * .5);
    if (t > 1.3 && t < BURST && Math.random() < .6) { const a = V(Math.floor(Math.random() * 6)), z = Math.random() * 6.283, l = (90 + Math.random() * 200) * u; bolts.push(Object.assign(bolt(a[0], a[1], a[0] + Math.cos(z) * l, a[1] + Math.sin(z) * l, 1), { life: .5 })); }
    if (t > BURST) {
      if (!burst) { burst = true; for (let i = 0; i < 6; i++) { const z = i * Math.PI / 3 + .3; bolts.push(bolt(cx, cy, cx + Math.cos(z) * W * .7, cy + Math.sin(z) * W * .7, 1)); } word.classList.add('on'); }
      const b = t - BURST, ring = Math.min(1, b / .9), rr = Math.hypot(W, H) * .62 * (1 - Math.pow(1 - ring, 3));
      if (ring < 1) { x.lineWidth = (46 * (1 - ring) + 1) * u; x.strokeStyle = `rgba(255,232,205,${.55 * (1 - ring)})`; x.beginPath(); x.arc(cx, cy, rr, 0, 6.3); x.stroke(); x.lineWidth = 3 * u; x.strokeStyle = `rgba(255,255,255,${1 - ring})`; x.beginPath(); x.arc(cx, cy, rr * .82, 0, 6.3); x.stroke(); }
      sparks.forEach(([vx, vy, k, life]) => { const q = b / life / 1.3; if (q >= 1) return; const e = 1 - Math.pow(1 - q, 3), f = 1 - Math.pow(1 - Math.max(0, q - .05), 3), S = Math.max(W, H) * .55; line([[cx + vx * f * S, cy + vy * f * S], [cx + vx * e * S, cy + vy * e * S + b * b * 40 * u]], 2.6 * u, `rgba(${colors[k]},${(1 - q) * .95})`); });
      glow(cx, cy, Math.max(W, H) * .62, '255,190,140', .34 * Math.max(0, 1 - b / 1.3)); x.fillStyle = `rgba(255,248,238,${Math.max(0, 1 - b / .28)})`; x.fillRect(0, 0, W, H);
    }
    drawBolts(x, bolts, '#c9d4ff', dt); bolts = bolts.filter(b => b.life > 0);
  };
  window.__intro = draw;
  const loop = t => { if (done) return; start = start || t; const s = (t - start) / 1000; if (s >= END) { draw(END); finish(); return; } if (s > OPEN) gate.classList.add('open'); draw(s); requestAnimationFrame(loop); };
  if (!window.__hold) document.fonts.ready.then(() => requestAnimationFrame(loop));
}
if (seen || reduced) { intro.remove(); gate.classList.add('open'); } else play();

/* the pictures lean a little towards the pointer */
if (!reduced && matchMedia('(hover: hover)').matches) gate.addEventListener('pointermove', e => gate.style.setProperty('--mx', ((e.clientX / innerWidth - .5) * -26).toFixed(1) + 'px'));
document.addEventListener('click', e => { const a = e.target.closest('.slat'); if (!a || reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); a.classList.add('chosen'); document.body.classList.add('out'); setTimeout(() => { location.href = a.href; }, 280); });
addEventListener('pageshow', e => { if (e.persisted) { document.body.classList.remove('out'); document.querySelectorAll('.chosen').forEach(a => a.classList.remove('chosen')); } });
