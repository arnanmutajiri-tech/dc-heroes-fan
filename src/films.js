/* Films drawn in code: moving clouds and cut-outs, camera moves over stills, and lightning. */
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = v => (v = clamp(v), v * v * (3 - 2 * v)), mix = (a, b, t) => a + (b - a) * t;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function puff(rgb) { // soft cloud sprite built from overlapping blobs
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const a = rnd() * 6.28, d = Math.sqrt(rnd()), px = 256 + Math.cos(a) * d * 170, py = 170 + Math.sin(a) * d * 70, r = 30 + rnd() * 60 * (1 - d * .5);
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},.12)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  return c;
}
class Film {
  constructor(c, small, o) { this.c = c; this.x = c.getContext('2d', { alpha: false }); this.small = small; this.o = o; this.flash = 0; }
  glow(px, py, r, rgb, a) { if (r <= 0 || a <= 0) return; const x = this.x, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.35, `rgba(${rgb},${a * .35})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  add(fn) { const x = this.x; x.globalCompositeOperation = 'lighter'; fn(); x.globalCompositeOperation = 'source-over'; }
  puffs(p, t, W, H, front, dir = 1) { // clouds stream past the camera as you scroll
    const x = this.x; this.cl.forEach((q, i) => {
      if ((i % 3 === 0) !== !!front) return; let z = (q.z + dir * p * 1.7 + t / 60000) % 1; if (z < 0) z += 1; const sc = Math.pow(z, 2.4) * 2.6 + .12, d = q.r * (.2 + z * z * 1.5);
      const px = W * .55 + Math.cos(q.a) * d * W, py = H * .62 + Math.sin(q.a) * d * H * .75, w = W * .42 * sc * q.s, a = Math.sin(z * Math.PI) * (front ? .55 : .7);
      if (a < .02) return; x.globalAlpha = a; x.drawImage(this.sprites[q.k], px - w / 2, py - w * .31, w, w * .625); }); x.globalAlpha = 1;
  }
  rays(sx, sy, g, W, H, t) { if (g <= 0) return; const x = this.x, R = Math.max(W, H); this.add(() => {
    this.glow(sx, sy, R * .55 * g, '255,190,110', .75 * g); this.glow(sx, sy, R * .12 * g, '255,246,225', g);
    for (let i = 0; i < 9; i++) { const a = i * .698 + t / 26000, l = R * (.3 + .16 * Math.sin(i * 2.4)) * g, w = .022, gr = x.createRadialGradient(sx, sy, 0, sx, sy, l); gr.addColorStop(0, `rgba(255,226,170,${.4 * g})`); gr.addColorStop(1, 'rgba(255,200,130,0)');
      x.fillStyle = gr; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a - w) * l, sy + Math.sin(a - w) * l); x.lineTo(sx + Math.cos(a + w) * l, sy + Math.sin(a + w) * l); x.fill(); } }); }
}

/* A cut-out hero coming at the camera over a scrubbed clip */
class Approach extends Film {
  async load() { const o = this.o, n = this.small ? 9 : 16; this.cl = Array.from({ length: n }, (_, i) => ({ a: rnd() * 6.28, r: .35 + rnd() * .8, z: i / n, s: .7 + rnd() * .7, k: i % 3 }));
    [this.bg, this.fig] = await Promise.all([img(`img/${o.name}-bg.webp`), img(`img/${o.name}-figure.webp`)]); this.sprites = o.puffs.map(puff); this.ready = true;
    fetch(`media/${o.name}${this.small ? '-m' : ''}.mp4`).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.addEventListener('loadeddata', () => { this.vid = v; }, { once: true }); v.src = URL.createObjectURL(b); v.load(); this.keep = v; }).catch(() => {}); }
  draw(p, t) {
    const { c, x, o } = this, W = c.width, H = c.height, tall = W < H; if (!W) return;
    if (this.vid && !this.vid.seeking) { const q = p * (this.vid.duration - .06); if (Math.abs(this.vid.currentTime - q) > .02) this.vid.currentTime = q; }
    const src = this.vid && this.vid.readyState > 1 ? this.vid : this.bg, sw = src.videoWidth || src.width, sh = src.videoHeight || src.height, s = Math.max(W / sw, H / sh) * (1.02 + p * .08), bw = sw * s, bh = sh * s;
    x.drawImage(src, clamp(W * .5 - bw * (tall ? .7 : .5 + p * .06), W - bw, 0), clamp((H - bh) * (.5 - p * .15), H - bh, 0), bw, bh);
    const e = smooth(p / .96), hx = W * (tall ? .5 : .7) + Math.sin(t / 1700) * W * .004 * (1 - e), hy = H * (.2 + e * (tall ? .16 : .24)) + Math.sin(t / 1100) * H * .008;
    const fh = H * (tall ? .3 : .38) * Math.pow(o.grow[tall ? 1 : 0], Math.pow(e, 1.25)), k = fh / this.fig.height, sun = o.sun ? smooth((p - .6) / .35) : 0;
    this.add(() => this.glow(hx, hy + fh * .06, H * (.35 + e * .75), o.back, .3 + e * .35 + this.flash * .4)); this.puffs(p, t, W, H, 0);
    this.rays(W * .93, H * .4, sun, W, H, t); x.drawImage(this.fig, hx - o.head[0] * k, hy - o.head[1] * k, this.fig.width * k, fh);
    if (sun) this.add(() => this.glow(W * .93, H * .4, Math.max(W, H) * .4 * sun, '255,170,90', .28 * sun)); // light spills over his shoulder
    this.puffs(p, t, W, H, 1); this.flash *= .9;
  }
}

/* Superman, second film: the cape fills the screen, then he is a spark on the horizon */
class Depart extends Film {
  async load() { this.cl = Array.from({ length: 12 }, (_, i) => ({ a: rnd() * 6.28, r: .35 + rnd() * .8, z: i / 12, s: .7 + rnd() * .7, k: i % 3 })); this.sprites = ['58,66,92', '104,96,112', '34,40,60'].map(puff); [this.bg, this.fig] = await Promise.all([img('img/superman-dusk.webp'), img('img/superman-figure.webp')]); this.ready = true; }
  draw(p, t) {
    const { c, x } = this, W = c.width, H = c.height, tall = W < H; if (!W) return; const s = Math.max(W / this.bg.width, H / this.bg.height) * (1.2 - p * .16), bw = this.bg.width * s, bh = this.bg.height * s;
    x.drawImage(this.bg, (W - bw) * .5, (H - bh) * .5, bw, bh); const e = smooth(p / .86), sx = W * (tall ? .5 : .56), sy = H * (tall ? .5 : .44), go = smooth((p - .8) / .14);
    this.rays(sx, sy, .4 + .22 * e - .12 * go, W, H, t); this.puffs(p, t, W, H, 0, -1);
    const hx = mix(W * (tall ? .5 : .43), sx, e) + Math.sin(t / 1500) * W * .003, hy = mix(H * .36, sy - H * .05, e) + Math.sin(t / 1000) * H * .005, fh = H * 2.5 * Math.pow(.05, Math.pow(e, .8)) * (1 - go * .8), k = fh / this.fig.height;
    x.globalAlpha = 1 - smooth((p - .86) / .08); x.drawImage(this.fig, hx - 254 * k, hy - 99 * k, this.fig.width * k, fh); x.globalAlpha = 1;
    if (go > 0) this.add(() => { const f = Math.sin(go * Math.PI * .5), l = W * .5 * f, g = x.createLinearGradient(sx - l, 0, sx + l, 0); g.addColorStop(0, 'rgba(255,200,140,0)'); g.addColorStop(.5, `rgba(255,240,215,${.85 * f})`); g.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = g; x.fillRect(sx - l, sy - H * .0016, l * 2, H * .0032); this.glow(sx, sy, H * .11 * f, '255,244,225', .8 * f); });
    this.puffs(p, t, W, H, 1, -1);
  }
}

/* A camera move over one still, with its own light, weather and sparks */
class Still extends Film {
  async load() { const n = this.small ? 60 : 120; this.im = await img(this.o.src); this.bits = Array.from({ length: n }, () => [rnd(), rnd(), .3 + rnd() * .7, rnd() * 6.28]); this.ready = true; }
  at(p, i) { const k = this.o.cam; let j = 0; while (j < k.length - 2 && p > k[j + 1][0]) j++; return mix(k[j][i], k[j + 1][i], smooth((p - k[j][0]) / (k[j + 1][0] - k[j][0]))); }
  draw(p, t) {
    const { c, x, o, im } = this, W = c.width, H = c.height, tall = W < H; if (!W) return;
    // cam: [progress, focus x, focus y, visible width]; the focus point sits at `o.spot` on screen
    const fx = this.at(p, 1), fy = this.at(p, 2), vw = this.at(p, 3) * (tall ? .46 : 1), s = Math.max(W / (vw * im.width), H / im.height, W / im.width), w = im.width * s, h = im.height * s;
    const ox = clamp(W * (tall ? .5 : o.spot[0]) - fx * w + Math.sin(t / 2300) * W * .003, W - w, 0), drop = tall ? H * .25 : 0, oy = clamp(H * (tall ? .56 : o.spot[1]) - fy * h + Math.sin(t / 1700) * H * .003, H - h, drop), P = (a, b) => [ox + a * w, oy + b * h];
    if (tall) { x.fillStyle = '#050608'; x.fillRect(0, 0, W, H); }
    x.drawImage(im, ox, oy, w, h);
    if (oy > 0) { const g = x.createLinearGradient(0, oy, 0, oy + H * .2); g.addColorStop(0, '#050608'); g.addColorStop(1, 'rgba(5,6,8,0)'); x.fillStyle = g; x.fillRect(0, oy - 1, W, H * .2 + 1); } // phones: title sits above the face
    if (o.lamp) { const a = p * Math.PI * 1.5 - .5, [lx, ly] = P(fx + Math.cos(a) * vw * .3, fy - .05 + Math.sin(a) * .1), g = x.createRadialGradient(lx, ly, 0, lx, ly, W * (tall ? .9 : .62)), d = o.lamp * (1 - .75 * smooth((p - .1) / .5)) * (1 - clamp(this.flash)); g.addColorStop(0, 'rgba(2,3,6,0)'); g.addColorStop(1, `rgba(2,3,6,${clamp(d)})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (o.eyes) { const g = smooth((p - .3) / .25) * (.9 + .1 * Math.sin(t / 45) * Math.sin(t / 130)) + this.flash * .25, u = h / 1440; if (g > 0) this.add(() => o.eyes.forEach(([a, b]) => { const [px, py] = P(a, b), z = 1 + smooth((p - .7) / .3) * .7; this.glow(px, py, 190 * u * z, o.eye, Math.min(1, g * .75)); this.glow(px, py, 44 * u * z, '235,244,255', Math.min(1, g)); x.save(); x.translate(px, py); x.scale(1, .16); this.glow(0, 0, 330 * u * z, o.eye, Math.min(1, g * .8)); x.restore(); })); }
    if (o.spark) { const g = smooth((p - .45) / .5), f = .85 + .15 * Math.sin(t / 60) * Math.sin(t / 170), [px, py] = P(...o.spark); this.add(() => { this.glow(px, py, H * (.12 + g * 1.25), '255,190,90', (.35 + .55 * g) * f); this.glow(px, py, H * (.04 + g * .42), '255,246,220', g); x.save(); x.translate(px, py); x.scale(1, .05); this.glow(0, 0, W * .75 * g, '255,220,150', g); x.restore(); }); }
    if (o.release && p > .84) { const q = smooth((p - .84) / .1), [px, py] = P(...o.release); this.add(() => { const l = W * q, g = x.createLinearGradient(px - l, 0, px + W * .05, 0); g.addColorStop(0, 'rgba(120,255,170,0)'); g.addColorStop(1, `rgba(220,255,230,${.9 * (1 - smooth((p - .94) / .06) * .6)})`); x.fillStyle = g; x.fillRect(px - l, py - H * .002, l + W * .05, H * .004); this.glow(px, py, H * .22 * q, '150,255,190', .8 * q); }); }
    const B = o.bits, S = H / 900; if (B) this.add(() => this.bits.forEach(([a, b, z, r]) => {
      if (B === 'rain') { const yy = ((b + t / 520 * z + p * 1.5) % 1) * 1.2 - .1, xx = (a + yy * .06) % 1; x.strokeStyle = `rgba(170,200,225,${.2 * z})`; x.lineWidth = 1.1 * S; x.beginPath(); x.moveTo(xx * W, yy * H); x.lineTo(xx * W + 3 * S, yy * H + 46 * z * S); x.stroke(); }
      else { const yy = 1 - ((b + t / 9000 * z + p * .9) % 1), xx = (a + Math.sin(t / 1800 + r) * .02 + (B === 'dust' ? p * .5 + t / 14000 : 0)) % 1; x.fillStyle = B === 'dust' ? `rgba(210,170,120,${.3 * z})` : `rgba(255,${150 + 60 * z},70,${.75 * z * (.6 + .4 * Math.sin(t / 200 + r))})`; x.beginPath(); x.arc(xx * W, yy * H, (B === 'dust' ? 1.8 : 2.2) * z * S, 0, 6.3); x.fill(); } }));
    if (this.flash > .02) { x.fillStyle = `rgba(190,215,255,${this.flash * .16})`; this.add(() => x.fillRect(0, 0, W, H)); } this.flash *= .92;
  }
}
const films = {
  'superman-a': (c, s) => new Approach(c, s, { name: 'superman', head: [254, 99], grow: [4.6, 4.6], sun: true, back: '255,180,100', puffs: ['214,170,130', '240,206,172', '176,132,100'] }),
  'superman-b': (c, s) => new Depart(c, s, {}),
  'adam-a': (c, s) => new Approach(c, s, { name: 'adam', head: [1053, 188], grow: [4.4, 4.2], back: '150,160,255', puffs: ['120,96,76', '92,80,92', '164,130,98'] }),
  'adam-b': (c, s) => new Still(c, s, { src: 'img/adam-hood.webp', spot: [.44, .4], bits: 'dust', eye: '110,160,255', eyes: [[.3808, .2622], [.315, .2474]], cam: [[0, .36, .42, 1], [.55, .35, .3, .8], [1, .348, .26, .5]] }),
  'wonder-b': (c, s) => new Still(c, s, { src: 'img/wonder-b.webp', spot: [.42, .46], bits: 'ember', spark: [.262, .592], cam: [[0, .262, .27, .46], [.3, .262, .33, .54], [.75, .262, .55, .74], [1, .262, .52, .98]] }),
  'batman-b': (c, s) => new Still(c, s, { src: 'img/batman-b.webp', spot: [.22, .42], bits: 'rain', lamp: 1.25, cam: [[0, .17, .5, .98], [.5, .17, .42, .8], [1, .172, .42, .56]] }),
  'arrow-b': (c, s) => new Still(c, s, { src: 'img/arrow-b.webp', spot: [.42, .46], bits: 'rain', release: [.055, .37], cam: [[0, .345, .32, .5], [.35, .345, .33, .44], [.78, .16, .38, .46], [1, .2, .4, .94]] })
};
export const makeFilm = (id, c, small) => films[id](c, small);

export function bolt(x0, y0, x1, y1, w) {
  const mk = (ax, ay, bx, by, n) => { let pts = [[ax, ay], [bx, by]], d = Math.hypot(bx - ax, by - ay) * .16;
    for (let i = 0; i < n; i++) { const o = [pts[0]]; for (let j = 1; j < pts.length; j++) { const [a, b] = pts[j - 1], [c, e] = pts[j]; o.push([(a + c) / 2 + (Math.random() - .5) * d, (b + e) / 2 + (Math.random() - .5) * d], [c, e]); } pts = o; d *= .55; } return pts; };
  const main = mk(x0, y0, x1, y1, 6), kids = [];
  for (let i = 0; i < 5; i++) { const j = 8 + Math.floor(Math.random() * 44), [a, b] = main[j], L = Math.hypot(x1 - x0, y1 - y0) * (.12 + Math.random() * .16), an = Math.atan2(y1 - y0, x1 - x0) + (Math.random() - .5) * 1.7; kids.push(mk(a, b, a + Math.cos(an) * L, b + Math.sin(an) * L, 4)); }
  return { main, kids, w, life: 1 };
}
export function drawBolts(x, bolts, color, dt) {
  const S = x.canvas.height / 900; x.save(); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round';
  const path = (p, w) => { x.lineWidth = w * S; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
  bolts.forEach(b => { const a = b.life * (.75 + Math.random() * .25);
    [[26, .1], [11, .28], [4, .7]].forEach(([w, o]) => { x.strokeStyle = color; x.globalAlpha = a * o; path(b.main, w); b.kids.forEach(k => path(k, w * .5)); });
    x.strokeStyle = '#fff'; x.globalAlpha = a; path(b.main, 2.2); b.kids.forEach(k => path(k, 1)); b.life -= dt / 520; });
  x.restore();
}
