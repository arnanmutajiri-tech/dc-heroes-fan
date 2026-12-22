/* The crossing between two heroes: six strips of the next hero slide together, hold, then slide apart onto the next film.
   Everything follows the scroll, so it runs backwards too. */
import { clamp, smooth } from './films.js';

/* six strips, one after the other: 0 = away, 1 = in place. Columns on wide screens, rows on tall ones. */
export const strip = (q, i) => smooth(q * 1.6 - i * .12);

export class Pass {
  constructor(sec, small, reduced) {
    Object.assign(this, { sec, small, reduced, stage: sec.querySelector('.stage'), c: sec.querySelector('canvas'), text: sec.querySelector('.pass-text'), focus: +sec.dataset.focus, eyes: sec.dataset.eyes && JSON.parse(sec.dataset.eyes), color: getComputedStyle(sec).getPropertyValue('--accent').trim() });
    this.x = this.c.getContext('2d');
  }
  load() { if (this.want) return; this.want = true; const i = new Image(); i.onload = () => { if (this.want) { this.im = i; this.last = null; } }; i.onerror = () => { this.want = false; }; i.src = this.sec.dataset.src; }
  drop() { this.want = false; this.im = null; this.c.width = this.c.height = 1; }
  draw(size) {
    const r = this.sec.getBoundingClientRect(), hold = r.height - this.stage.offsetHeight, s = this.reduced ? .4 : -r.top / hold; if (r.bottom < 0 || r.top > innerHeight) return;
    size(this.c); const { c, x, im } = this, W = c.width, H = c.height, key = `${s.toFixed(4)} ${W} ${H} ${!!im}`; if (!W || key === this.last) return; this.last = key;
    const close = clamp((s + .5) / .78), open = clamp((s - .5) / .47), tall = W < H, t = smooth((s - .02) / .2) * (1 - smooth((s - .5) / .14));
    x.clearRect(0, 0, W, H); if (s < .48) { x.fillStyle = '#030304'; x.fillRect(0, 0, W, H); } // the next film slides into place behind this before the strips part
    this.text.style.opacity = t; this.text.style.transform = `translate3d(0,${((1 - smooth((s + .05) / .27)) * 40).toFixed(1)}px,0)`;
    const zoom = 1.12 - .1 * smooth((s + .5) / 1), k = im ? Math.max(W / im.width, H / im.height) * zoom : 0, w = im ? im.width * k : 0, h = im ? im.height * k : 0, ox = tall ? clamp(W * .5 - this.focus * w, W - w, 0) : (W - w) / 2, oy = tall ? 0 : (H - h) * .3, line = Math.max(2, H / 260);
    const eyes = im && this.eyes ? this.eyes.map(([a, b]) => [ox + a * w, oy + b * h]) : [], glow = smooth((s - .1) / .2) * (1 - smooth((s - .46) / .05));
    for (let i = 0; i < 6; i++) {
      const a = strip(close, i), b = strip(open, i), dir = i % 2 ? -1 : 1, off = (1 - a) * dir - b * dir; if (a <= 0 || b >= 1) continue;
      const X = Math.round(tall ? 0 : W / 6 * i), Y = Math.round(tall ? H / 6 * i : 0), bw = tall ? W : Math.ceil(W / 6) + 1, bh = tall ? Math.ceil(H / 6) + 1 : H, dx = tall ? off * W : 0, dy = tall ? 0 : off * H;
      x.save(); x.beginPath(); x.rect(X + dx, Y + dy, bw, bh); x.clip(); x.fillStyle = '#0a0a0c'; x.fillRect(X + dx, Y + dy, bw, bh);
      if (im) x.drawImage(im, ox + dx * .55, oy + dy * .55, w, h); // the picture lags its strip a little, for depth
      const g = x.createLinearGradient(0, H * .45, 0, H); g.addColorStop(0, 'rgba(3,3,4,0)'); g.addColorStop(1, 'rgba(3,3,4,.86)'); x.fillStyle = g; x.fillRect(X + dx, Y + dy, bw, bh); x.restore();
      if (off) { x.fillStyle = this.color; x.globalAlpha = Math.min(1, Math.abs(off) * 6); const e = (a < 1 ? -dir : dir); if (tall) x.fillRect(X + dx + (off > 0 ? 0 : bw - line), Y, line, bh); else x.fillRect(X, Y + dy + (off > 0 ? 0 : bh - line), bw, line); x.globalAlpha = 1; }
    }
    if (glow > 0) { x.globalCompositeOperation = 'lighter'; eyes.forEach(([a, b]) => { const R = h * .07, g = x.createRadialGradient(a, b, 0, a, b, R); g.addColorStop(0, `rgba(240,246,255,${glow})`); g.addColorStop(.12, `rgba(130,170,255,${glow * .75})`); g.addColorStop(.4, `rgba(110,150,255,${glow * .2})`); g.addColorStop(1, 'rgba(110,150,255,0)'); x.fillStyle = g; x.fillRect(a - R, b - R, R * 2, R * 2); }); x.globalCompositeOperation = 'source-over'; } // Black Adam opens his eyes
  }
}

/* The opening choice parts the same way onto the first film */
export function gatePass(gate, slats, reduced) {
  const stage = gate.querySelector('.gate-stage'), head = gate.querySelector('.gate-head'); let last = -1;
  return () => {
    if (reduced) return; const r = gate.getBoundingClientRect(), s = clamp((-r.top / (r.height - stage.offsetHeight) - .14) / .84); if (s === last) return; last = s;
    const tall = innerWidth <= 800; stage.style.visibility = s >= 1 ? 'hidden' : ''; stage.style.pointerEvents = s > .15 ? 'none' : ''; head.style.opacity = s > 0 ? 1 - smooth(s / .25) : '';
    slats.forEach((el, i) => { const o = strip(s, i) * (i % 2 ? 101 : -101); el.style.transform = o ? (tall ? `translate3d(${o}%,0,0)` : `translate3d(0,${o}%,0)`) : ''; });
  };
}
