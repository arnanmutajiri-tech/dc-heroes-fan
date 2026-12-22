/* Coded films for Superman and Black Adam, plus the lightning used across the site. */
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function puff(rgb) { // soft cloud sprite built from overlapping blobs
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const a = rnd() * 6.28, d = Math.sqrt(rnd()), px = 256 + Math.cos(a) * d * 170, py = 170 + Math.sin(a) * d * 70, r = 30 + rnd() * 60 * (1 - d * .5);
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},.12)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  return c;
}
class Scene {
  constructor(c, small, o) { this.c = c; this.x = c.getContext('2d', { alpha: false }); this.small = small; this.o = o; this.flash = 0;
    this.puffs = Array.from({ length: small ? 9 : 16 }, (_, i) => ({ a: rnd() * 6.28, r: .35 + rnd() * .8, z: i / (small ? 9 : 16), s: .7 + rnd() * .7, k: i % o.puffs.length })); }
  async load() { const n = this.o.name; [this.bg, this.fig, this.end] = await Promise.all([img(`img/${n}-bg.webp`), img(`img/${n}-figure.webp`), this.o.end && img(this.o.end)]); this.sprites = this.o.puffs.map(puff); this.ready = true;
    fetch(`media/${n}${this.small ? '-m' : ''}.mp4`).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.addEventListener('loadeddata', () => { this.vid = v; }, { once: true }); v.src = URL.createObjectURL(b); v.load(); this.keep = v; }).catch(() => {}); }
  glow(px, py, r, rgb, a) { const x = this.x, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.35, `rgba(${rgb},${a * .35})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  draw(p, t) {
    const { c, x, o } = this, W = c.width, H = c.height, tall = W < H; if (!W) return;
    if (this.vid && !this.vid.seeking) { const q = p * (this.vid.duration - .06); if (Math.abs(this.vid.currentTime - q) > .02) this.vid.currentTime = q; }
    const src = this.vid && this.vid.readyState > 1 ? this.vid : this.bg, sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
    const z = 1.02 + p * .08, s = Math.max(W / sw, H / sh) * z, bw = sw * s, bh = sh * s;
    const fx = tall ? .68 : .5, ox = clamp(W * (tall ? .5 : fx) - bw * (tall ? .7 : .5 + p * .06), W - bw, 0), oy = clamp((H - bh) * (.5 - p * .15), H - bh, 0);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(src, ox, oy, bw, bh);
    const cut = o.end ? smooth((p - .53) / .05) : 0; // Black Adam: a flash, then the hooded close-up
    if (cut < 1) {
    const e = smooth(p / o.arrive), hx = W * (tall ? .5 : .7) + Math.sin(t / 1700) * W * .004 * (1 - e), hy = H * (.2 + e * (tall ? .16 : .24)) + Math.sin(t / 1100) * H * .008;
    const fh = H * (tall ? .3 : .38) * Math.pow(o.grow[tall ? 1 : 0], Math.pow(e, 1.25)), k = fh / this.fig.height;
    x.globalCompositeOperation = 'lighter'; this.glow(hx, hy + fh * .06, H * (.35 + e * .75), o.back, .3 + e * .35 + this.flash * .4); x.globalCompositeOperation = 'source-over';
    this.clouds(p, t, W, H, 0);
    const sun = o.sun ? smooth((p - .6) / .35) : 0; this.flare(sun, W, H, t);
    x.drawImage(this.fig, hx - o.head[0] * k, hy - o.head[1] * k, this.fig.width * k, fh);
    if (o.sun) { x.globalCompositeOperation = 'lighter'; this.glow(W * .93, H * .4, Math.max(W, H) * .4 * sun, '255,170,90', .28 * sun); x.globalCompositeOperation = 'source-over'; } // light spills over his shoulder
    }
    if (cut > 0) this.closeUp(cut, p, t, W, H, tall);
    this.clouds(p, t, W, H, 1); this.flash *= .9;
  }
  flare(g, W, H, t) { // the sun breaks over his shoulder at the end
    if (g <= 0) return; const x = this.x, sx = W * .93, sy = H * .4, R = Math.max(W, H); x.globalCompositeOperation = 'lighter';
    this.glow(sx, sy, R * .55 * g, '255,190,110', .75 * g); this.glow(sx, sy, R * .12 * g, '255,246,225', g);
    for (let i = 0; i < 9; i++) { const a = i * .698 + t / 26000, l = R * (.3 + .16 * Math.sin(i * 2.4)) * g, w = .022; const gr = x.createRadialGradient(sx, sy, 0, sx, sy, l); gr.addColorStop(0, `rgba(255,226,170,${.4 * g})`); gr.addColorStop(1, 'rgba(255,200,130,0)');
      x.fillStyle = gr; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a - w) * l, sy + Math.sin(a - w) * l); x.lineTo(sx + Math.cos(a + w) * l, sy + Math.sin(a + w) * l); x.fill(); }
    x.globalCompositeOperation = 'source-over';
  }
  closeUp(cut, p, t, W, H, tall) { // hooded figure: slow push in, then the eyes light up
    const { x, o, end } = this, q = smooth((p - .53) / .47), k = Math.max(W / end.width, H / end.height) * (1.02 + q * .14), w = end.width * k, h = end.height * k;
    const mx = (o.eyes[0][0] + o.eyes[1][0]) / 2, ox = clamp(W * (tall ? .52 : .69) - mx * w, W - w, 0), oy = clamp((H - h) * .25, H - h, 0);
    x.globalAlpha = cut; x.drawImage(end, ox, oy, w, h); x.globalAlpha = 1;
    const g = smooth((p - .62) / .16) * (.9 + .1 * Math.sin(t / 45) * Math.sin(t / 130)) + this.flash * .25; if (g <= 0) return;
    x.globalCompositeOperation = 'lighter'; const u = h / 1440;
    o.eyes.forEach(([a, b]) => { const px = ox + a * w, py = oy + b * h; this.glow(px, py, 190 * u, o.eye, Math.min(1, g * .75)); this.glow(px, py, 44 * u, '235,244,255', Math.min(1, g));
      x.save(); x.translate(px, py); x.scale(1, .16); this.glow(0, 0, 330 * u, o.eye, Math.min(1, g * .8)); x.restore(); });
    x.globalCompositeOperation = 'source-over';
  }
  clouds(p, t, W, H, front) { // puffs stream past the camera as you scroll
    const x = this.x; this.puffs.forEach((q, i) => {
      if ((i % 3 === 0) !== !!front) return; const z = (q.z + p * 1.7 + t / 60000) % 1, sc = Math.pow(z, 2.4) * 2.6 + .12, d = q.r * (.2 + z * z * 1.5);
      const px = W * .55 + Math.cos(q.a) * d * W, py = H * .62 + Math.sin(q.a) * d * H * .75, w = W * .42 * sc * q.s, a = Math.sin(z * Math.PI) * (front ? .55 : .7);
      if (a < .02) return; x.globalAlpha = a; x.drawImage(this.sprites[q.k], px - w / 2, py - w * .31, w, w * .625); }); x.globalAlpha = 1;
  }
}
export class Superman extends Scene { constructor(c, s) { super(c, s, { name: 'superman', head: [254, 99], arrive: .92, grow: [4.4, 4.6], sun: true, back: '255,180,100', puffs: ['214,170,130', '240,206,172', '176,132,100'] }); } }
export class Adam extends Scene { constructor(c, s) { super(c, s, { name: 'adam', head: [1053, 188], arrive: .6, grow: [2.7, 2.6], end: 'img/adam-hood.webp', eyes: [[.6192, .2622], [.685, .2474]], eye: '110,160,255', back: '150,160,255', puffs: ['120,96,76', '92,80,92', '164,130,98'] }); } }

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
