/* One hands-on scene per hero: the pointer (or a finger) lights the hero up in their own way. */
import { bolt, drawBolts, clamp, smooth } from './films.js';
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });

class Moment {
  constructor(sec, small, reduced) {
    Object.assign(this, { sec, small, reduced, c: sec.querySelector('canvas'), px: .5, py: .4, tx: .5, ty: .4, used: -1e9, on: false, speed: 0, flash: 0, bolts: [], shots: [] });
    this.x = this.c.getContext('2d', { alpha: false }); this.buf = document.createElement('canvas'); this.b = this.buf.getContext('2d');
    const at = (a, b) => { const r = this.c.getBoundingClientRect(); this.tx = clamp((a - r.left) / r.width); this.ty = clamp((b - r.top) / r.height); this.used = performance.now(); };
    sec.addEventListener('pointermove', e => at(e.clientX, e.clientY));
    sec.addEventListener('pointerdown', e => { at(e.clientX, e.clientY); });
    sec.addEventListener('touchmove', e => at(e.touches[0].clientX, e.touches[0].clientY), { passive: true }); // keeps following while the page scrolls
    sec.addEventListener('click', e => { at(e.clientX, e.clientY); this.px = this.tx; this.py = this.ty; if (this.hit) this.hit(this.tx, this.ty); });
    new IntersectionObserver(e => { this.on = e[0].isIntersecting; }).observe(sec);
  }
  load() { if (this.want) return; this.want = true; Promise.all(this.src.map(img)).then(l => { if (this.want) this.im = l; }).catch(() => { this.want = false; }); }
  drop() { this.want = false; this.im = null; this.c.width = this.c.height = this.buf.width = this.buf.height = 1; }
  /* image rectangle: covers the scene, keeps `focus` in view on tall screens, drifts a little against the pointer */
  fit(im, focus = .5) {
    const { W, H, tall } = this, room = tall ? H * .8 : H, s = Math.max(W / im.width, room / im.height) * 1.05, w = im.width * s, h = im.height * s;
    const want = tall ? W * .5 - focus * w : (W - w) / 2, ox = clamp(want - (this.px - .5) * W * .02, W - w, 0);
    return { ox, oy: -(this.py * .5 + .25) * (h - room), w, h };
  }
  put(im, r, a) { const x = this.x; x.globalAlpha = a; x.drawImage(im, r.ox, r.oy, r.w, r.h); x.globalAlpha = 1; }
  spot(r, u, v) { return [r.ox + u * r.w, r.oy + v * r.h]; }
  /* a soft round window onto an image */
  lens(im, r, cx, cy, rad, core = .3, a = 1) {
    const d = Math.max(2, Math.ceil(rad * 2)), b = this.b; if (this.buf.width !== d) this.buf.width = this.buf.height = d;
    b.globalCompositeOperation = 'copy'; b.fillStyle = '#000'; b.fillRect(0, 0, d, d); b.globalCompositeOperation = 'source-over'; b.drawImage(im, r.ox - cx + rad, r.oy - cy + rad, r.w, r.h);
    const g = b.createRadialGradient(rad, rad, rad * core, rad, rad, rad); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.globalCompositeOperation = 'destination-in'; b.fillStyle = g; b.fillRect(0, 0, d, d);
    this.x.globalAlpha = a; this.x.drawImage(this.buf, cx - rad, cy - rad); this.x.globalAlpha = 1;
  }
  glow(cx, cy, r, rgb, a) { if (a <= 0 || r <= 0) return; const x = this.x, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.35, `rgba(${rgb},${a * .35})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
  add(fn) { this.x.globalCompositeOperation = 'lighter'; fn(); this.x.globalCompositeOperation = 'source-over'; }
  line(pts, w, col) { const x = this.x; x.lineWidth = w; x.strokeStyle = col; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
  tick(t, dt) {
    if (!this.on || !this.im) return;
    const c = this.c, d = Math.min(devicePixelRatio || 1, this.small ? 1.25 : 1.5), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    Object.assign(this, { W, H, tall: W < H, idle: performance.now() - this.used > 3000 });
    if (this.idle) { const [a, b, e, f] = this.wander; this.tx = (this.tall ? .5 : a) + (this.tall ? .24 : e) * Math.sin(t / 1300); this.ty = (this.tall ? b * .8 : b) + f * Math.sin(t / 870); if (this.reduced) { this.tx = this.tall ? .5 : a; this.ty = b; } }
    const k = this.reduced ? 1 : 1 - Math.exp(-dt / (this.idle ? 300 : 85)), ax = this.px, ay = this.py; this.px += (this.tx - ax) * k; this.py += (this.ty - ay) * k;
    this.speed += (Math.min(1, Math.hypot(this.px - ax, this.py - ay) * 30) - this.speed) * .15;
    this.x.fillStyle = '#030304'; this.x.fillRect(0, 0, W, H); this.draw(t, dt, this.px * W, this.py * H, H / 900);
  }
}

/* Superman: his eyes follow the pointer and leave a burning line behind */
class Heat extends Moment {
  src = ['img/superman-front.webp']; wander = [.62, .5, .2, .22]; burn = []; sparks = [];
  draw(t, dt, X, Y, u) {
    const [im] = this.im, r = this.fit(im, .298), x = this.x, eyes = [this.spot(r, .275, .242), this.spot(r, .321, .242)], fl = this.reduced ? 1 : .86 + .14 * Math.sin(t / 31) * Math.sin(t / 47);
    this.put(im, r, .62); const last = this.burn[this.burn.length - 1];
    if (!last || Math.hypot(last.x - X, last.y - Y) > 5 * u) this.burn.push({ x: X, y: Y, life: 1 });
    this.burn.forEach(b => { b.life -= dt / 1700; }); this.burn = this.burn.filter(b => b.life > 0).slice(-160);
    if (!this.reduced && this.sparks.length < 90) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, v = (1 + Math.random() * 5) * u; this.sparks.push({ x: X, y: Y, a: Math.cos(a) * v, b: Math.sin(a) * v - 2 * u, life: 1 }); }
    x.lineCap = 'round';
    this.add(() => {
      this.glow(X, Y, 420 * u, '255,70,30', .34 * fl);
      for (let i = 1; i < this.burn.length; i++) { const a = this.burn[i - 1], b = this.burn[i], l = b.life; if (Math.hypot(a.x - b.x, a.y - b.y) > 160 * u) continue; const q = [[a.x, a.y], [b.x, b.y]]; this.line(q, 22 * u * l, `rgba(255,50,10,${.16 * l})`); this.line(q, 5 * u * l + 1, `rgba(255,${Math.round(70 + 150 * l * l)},${Math.round(130 * l * l * l)},${l})`); }
      eyes.forEach(e => { const q = [e, [X, Y]]; this.line(q, 30 * u * fl, 'rgba(255,20,5,.13)'); this.line(q, 12 * u * fl, 'rgba(255,40,15,.4)'); this.line(q, 4 * u * fl, 'rgba(255,215,190,.95)'); this.glow(e[0], e[1], 90 * u * fl, '255,40,16', .95); this.glow(e[0], e[1], 26 * u, '255,225,205', 1); });
      this.glow(X, Y, 95 * u * fl, '255,130,60', .95); this.glow(X, Y, 34 * u, '255,250,235', 1);
      this.sparks.forEach(s => { s.x += s.a * dt / 16; s.y += s.b * dt / 16; s.b += .22 * u * dt / 16; s.life -= dt / 620; if (s.life > 0) this.line([[s.x, s.y], [s.x - s.a * 2, s.y - s.b * 2]], 1.8 * u, `rgba(255,${Math.round(120 + 110 * s.life)},70,${s.life})`); });
    });
    this.sparks = this.sparks.filter(s => s.life > 0);
  }
}

/* Wonder Woman: a rope of light with real weight; whatever is inside the loop is shown as it is */
class Lasso extends Moment {
  src = ['img/wonder-b-poster.webp']; wander = [.42, .42, .22, .2];
  draw(t, dt, X, Y, u) {
    const [im] = this.im, r = this.fit(im, .262), x = this.x, A = this.spot(r, .262, .93), R = 235 * u * (this.tall ? .82 : 1) * (1 + this.speed * .12), n = 24, seg = Math.max(26 * u, Math.hypot(X - A[0], Y + R - A[1]) / n * 1.1);
    this.put(im, r, .17); this.lens(im, r, X, Y, R * 1.35, .55);
    if (!this.rope) this.rope = Array.from({ length: n + 1 }, (_, i) => ({ x: A[0] + (X - A[0]) * i / n, y: A[1] + (Y + R - A[1]) * i / n, ox: 0, oy: 0 })).map(p => ({ ...p, ox: p.x, oy: p.y }));
    const P = this.rope; P.forEach(p => { const vx = (p.x - p.ox) * .94, vy = (p.y - p.oy) * .94; p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + .55 * u; });
    for (let k = 0; k < 14; k++) { P[0].x = A[0]; P[0].y = A[1]; P[n].x = X; P[n].y = Y + R; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d / 2; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; } }
    P[0].x = A[0]; P[0].y = A[1]; P[n].x = X; P[n].y = Y + R;
    const loop = Array.from({ length: 73 }, (_, i) => { const a = Math.PI / 2 + i / 72 * 6.2832, w = this.reduced ? 0 : 5 * u * Math.sin(a * 5 + t / 210) + 9 * u * this.speed * Math.sin(a * 3 - t / 120); return [X + Math.cos(a) * (R + w), Y + Math.sin(a) * (R + w) * .97]; }), rope = P.map(p => [p.x, p.y]);
    x.lineCap = x.lineJoin = 'round';
    this.add(() => { this.glow(X, Y, R * 2.2, '255,170,50', .2); [rope, loop].forEach(q => { this.line(q, 34 * u, 'rgba(255,150,30,.09)'); this.line(q, 16 * u, 'rgba(255,170,50,.24)'); }); });
    [rope, loop].forEach(q => { this.line(q, 8 * u, '#b8731a'); this.line(q, 5.4 * u, '#ffc95a'); x.setLineDash([5 * u, 8 * u]); x.lineDashOffset = -t / 26; this.line(q, 2.6 * u, '#fff3cf'); x.setLineDash([]); });
  }
}

/* Green Arrow: a scope that picks out every edge; a click sends the arrow */
class Scope extends Moment {
  src = ['img/arrow-on.webp', 'img/arrow-scan.webp']; wander = [.5, .36, .12, .16];
  hit(a, b) { this.shots.push({ a, b, t: 0 }); }
  draw(t, dt, X, Y, u) {
    const [on, scan] = this.im, r = this.fit(on, .5), x = this.x, R = 190 * u * (this.tall ? .8 : 1);
    this.put(on, r, .8); this.lens(scan, r, X, Y, R, .97); x.strokeStyle = '#3fe07a'; x.fillStyle = '#3fe07a'; x.lineWidth = 2 * u;
    x.beginPath(); x.arc(X, Y, R, 0, 6.3); x.stroke(); x.globalAlpha = .55; x.beginPath(); x.arc(X, Y, R * 1.09, t / 2600, t / 2600 + 1.2); x.stroke(); x.beginPath(); x.arc(X, Y, R * 1.09, t / 2600 + 3.14, t / 2600 + 4.34); x.stroke(); x.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); this.line([[X + c * R * .14, Y + s * R * .14], [X + c * R * .42, Y + s * R * .42]], 2 * u, '#3fe07a'); this.line([[X + c * R, Y + s * R], [X + c * R * 1.18, Y + s * R * 1.18]], 2 * u, '#3fe07a'); }
    x.beginPath(); x.arc(X, Y, 3 * u, 0, 6.3); x.fill();
    if (!this.tall) { x.font = `700 ${13 * u}px Hud, monospace`; x.fillText(`RANGE ${(41 + this.px * 9).toFixed(1)} M`, X + R * 1.24, Y - 8 * u); x.fillText(`DROP ${(this.py * 6).toFixed(1)} CM`, X + R * 1.24, Y + 14 * u); }
    this.shots.forEach(s => { s.t += dt / 1000; const sx = s.a * this.W, sy = s.b * this.H, f = clamp(s.t / .14), ring = clamp((s.t - .14) / .7), fx = this.W * 1.05 + (sx - this.W * 1.05) * f, fy = this.H * .82 + (sy - this.H * .82) * f;
      this.add(() => { if (f < 1) this.line([[fx, fy], [fx + (this.W * 1.05 - sx) * .3, fy + (this.H * .82 - sy) * .3]], 5 * u, 'rgba(210,255,225,.9)'); if (ring > 0 && ring < 1) { x.strokeStyle = `rgba(150,255,190,${1 - ring})`; x.lineWidth = 6 * u * (1 - ring) + 1; x.beginPath(); x.arc(sx, sy, (20 + 260 * smooth(ring)) * u, 0, 6.3); x.stroke(); this.glow(sx, sy, 200 * u, '110,255,160', .8 * (1 - ring)); } }); });
    this.shots = this.shots.filter(s => s.t < 1);
  }
}

/* Batman: a searchlight in the rain */
class Search extends Moment {
  src = ['img/batman-dark.webp']; wander = [.7, .4, .2, .2]; rain = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .4 + Math.random() * .6]);
  draw(t, dt, X, Y, u) {
    const [im] = this.im, r = this.fit(im, .81), x = this.x, R = 250 * u * (this.tall ? .78 : 1), S = [this.W * .04, this.H * 1.12], a = Math.atan2(Y - S[1], X - S[0]), n = [Math.cos(a + 1.571), Math.sin(a + 1.571)];
    this.put(im, r, .1); this.lens(im, r, X, Y, R * 1.25, .5); this.add(() => {
      const g = x.createLinearGradient(S[0], S[1], X, Y); g.addColorStop(0, 'rgba(170,205,235,.3)'); g.addColorStop(1, 'rgba(170,205,235,.05)'); x.fillStyle = g; x.beginPath(); x.moveTo(S[0] + n[0] * 14 * u, S[1] + n[1] * 14 * u); x.lineTo(X + n[0] * R, Y + n[1] * R); x.lineTo(X - n[0] * R, Y - n[1] * R); x.lineTo(S[0] - n[0] * 14 * u, S[1] - n[1] * 14 * u); x.fill();
      this.glow(X, Y, R * 1.5, '150,190,225', .13);
      this.rain.forEach(([p, q, z]) => { const yy = ((q + (this.reduced ? 0 : t / 620) * z) % 1) * this.H * 1.1, xx = p * this.W + yy * .05, near = clamp(1.25 - Math.hypot(xx - X, yy - Y) / (R * 1.5)); this.line([[xx, yy], [xx + 3 * u, yy + 44 * z * u]], 1.2 * u, `rgba(185,210,235,${.05 + .4 * near * z})`); });
    });
  }
}

/* Black Adam: he only shows himself in the flash */
class Storm extends Moment {
  src = ['img/adam-bg.webp', 'img/adam-cut.webp']; wander = [.66, .3, .22, .1]; wait = 500;
  hit(a, b) { const { W, H } = this; if (!W) return; const X = a * W, Y = b * H; for (let i = 0; i < 2; i++) this.bolts.push(bolt(X + (Math.random() - .5) * W * .35, -10, X, Y, 1)); this.flash = 1; this.at = [X, Y]; }
  draw(t, dt, X, Y, u) {
    const [bg, fig] = this.im, r = this.fit(bg, .5), x = this.x, L = this.flash;
    if (this.idle && !this.reduced && (this.wait -= dt) < 0) { this.wait = 2300 + Math.random() * 1500; this.hit(this.px, this.tall ? .55 : .8); }
    this.put(bg, r, .13 + .87 * L); if (this.at) this.add(() => this.glow(this.at[0], this.at[1], this.H * .8, '150,175,255', .5 * L));
    const fh = this.H * (this.tall ? .7 : 1.02), k = fh / fig.height, fx = this.W * (this.tall ? .5 : .7) - 790 * k - (this.px - .5) * this.W * .035, fy = this.H * (this.tall ? .1 : .13);
    this.add(() => this.glow(fx + 790 * k, fy + fh * .4, fh * .55, '120,145,255', .1 + .35 * L)); x.drawImage(fig, fx, fy, fig.width * k, fh); this.add(() => { x.globalAlpha = Math.min(1, L * 1.1); x.drawImage(fig, fx, fy, fig.width * k, fh); x.drawImage(fig, fx, fy, fig.width * k, fh); x.globalAlpha = 1; });
    this.add(() => { [-19.5, 19.5].forEach(d => { this.glow(fx + (790 + d) * k, fy + 147 * k, (30 + 60 * L) * u, '130,165,255', .9); this.glow(fx + (790 + d) * k, fy + 147 * k, 9 * u, '240,246,255', 1); }); this.glow(X, Y, 130 * u, '143,168,255', .4); });
    if (!this.reduced && Math.random() < .3) { const a = Math.random() * 6.28, l = (40 + Math.random() * 70) * u; this.bolts.push(Object.assign(bolt(X, Y, X + Math.cos(a) * l, Y + Math.sin(a) * l, 1), { life: .35 })); }
    drawBolts(x, this.bolts, '#8fa8ff', dt); this.bolts = this.bolts.filter(b => b.life > 0); this.flash *= Math.exp(-dt / 420); if (this.flash < .01) this.flash = this.reduced ? .5 : 0;
  }
}
const kinds = { superman: Heat, wonder: Lasso, arrow: Scope, batman: Search, adam: Storm };
export const makeMoment = (sec, small, reduced) => new kinds[sec.dataset.moment](sec, small, reduced);
