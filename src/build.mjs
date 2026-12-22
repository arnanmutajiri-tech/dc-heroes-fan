import { heroes } from './heroes.mjs';
import { writeFileSync, readFileSync } from 'fs';
import { createHash } from 'crypto';
import { buildSync } from 'esbuild';
buildSync({ entryPoints:['src/app.js'], bundle:true, minify:true, format:'iife', target:'es2019', outfile:'site/js/app.js' });
const hash = f => createHash('md5').update(readFileSync('site/'+f)).digest('hex').slice(0,8);
const n2 = i => String(i+1).padStart(2,'0');
const head = (h,c,tag='p') => `<${tag} class="${c}">${h.map((l,i)=>`<span${i===h.length-1?' class="hot"':''}>${l}</span>`).join(' ')}</${tag}>`;
const hud = (h,i) => `
      <div class="hud" aria-hidden="true"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
        <span class="r1"><b class="live"></b>${h.feed} / live</span><span class="r2">${h.place}</span>
        <span class="r3">Frame <b data-frame>001</b> / 192</span><span class="r4">${n2(i)} of 06</span><span class="bar"><i data-bar></i></span></div>`;
const reveal = {
  flash:`<section class="reveal" data-reveal id="flash-mask" aria-label="Under the mask"><div class="rv-stage" data-cursor="Look">
    <img src="img/flash-on.webp" alt="The Flash facing the camera in his scarlet mask" loading="lazy"><img class="rv-top" src="img/flash-off.webp" alt="" loading="lazy">
    <div class="rv-text"><p class="mono">Under the mask</p><h3 class="disp">Who is<br><span class="hot">he, really?</span></h3><p>Move across his face to take the mask off. On a phone, drag your finger.</p></div></div></section>`,
  arrow:`<section class="reveal" data-reveal id="arrow-scan" aria-label="Target vision"><div class="rv-stage" data-cursor="Scan">
    <img src="img/arrow-on.webp" alt="Green Arrow facing the camera in his hood and mask" loading="lazy"><img class="rv-top" src="img/arrow-scan.webp" alt="" loading="lazy">
    <div class="rv-text"><p class="mono">Target vision</p><h3 class="disp">See what<br><span class="hot">he sees.</span></h3><p>Move the scope to pick out every edge in the dark.</p></div></div></section>`,
  batman:`<section class="reveal dark" data-reveal id="batman-light" aria-label="Searchlight"><div class="rv-stage" data-cursor="Search">
    <img class="rv-top" src="img/batman-dark.webp" alt="Batman standing in the rain, visible only in the searchlight" loading="lazy">
    <div class="rv-text"><p class="mono">Searchlight</p><h3 class="disp">Find him<br><span class="hot">first.</span></h3><p>He is standing right in front of you. Move the light.</p></div></div></section>`
};
const game = `<div class="game" data-game><div><p class="mono">Your turn</p><h4 class="disp">Beat the lightning</h4><p>Press start, wait for the bolt, then hit the panel as fast as you can.</p></div>
      <button type="button" class="pad" data-pad><b data-pad-big>Start</b><small data-pad-small>Click, tap or press Space</small></button></div>`;
const chapter = (h,i) => `
<article class="chapter ${h.id}" id="${h.id}" data-hero="${i}" aria-label="${h.name}">
  ${h.id==='batman'?reveal.batman:''}
  <section class="film" data-film="${h.id}" data-kind="${h.kind}">
    <div class="stage">
      ${h.kind==='video'
        ? `<img class="plate" src="img/${h.id}-poster.webp" alt="${h.name}, seen from far away" loading="lazy"><video muted playsinline preload="none" tabindex="-1" aria-hidden="true" data-src="media/${h.id}"></video>`
        : `<img class="plate" src="img/${h.id}-bg.webp" alt="" loading="lazy"><canvas role="img" aria-label="${h.id==='superman'?'Superman seen from behind, flying over the clouds into the sunrise':'Black Adam walking out of a desert storm, then a close view of his hood with two glowing eyes'}"></canvas>`}
      <canvas class="fx" aria-hidden="true"></canvas><div class="shade"></div>${hud(h,i)}
      <div class="title t1"><p class="mono">${n2(i)} / ${h.name}</p>${head(h.h1,'disp big','h2')}<p class="sub">${h.sub}</p></div>
      <div class="title t2" aria-hidden="true"><p class="mono">${h.name}</p>${head(h.h2,'disp big')}</div>
      <div class="notes">${h.notes.map(([t,s])=>`<blockquote class="note"><p>${t}</p><footer>${s}</footer></blockquote>`).join('')}</div>
    </div>
  </section>
  ${h.id!=='batman'&&reveal[h.id]||''}
  <section class="file">${h.id==='arrow'?'<svg class="shot" viewBox="0 0 600 24" aria-hidden="true"><path d="M20 12H560M560 4l32 8-32 8 8-8zM20 12 4 3M34 12 18 3M48 12 32 3M20 12 4 21M34 12 18 21M48 12 32 21"/></svg>':''}
    <div class="file-l"><p class="mono">Hero file ${n2(i)}</p><h3 class="disp">${h.line[0]}<br><span class="hot">${h.line[1]}</span></h3><p class="about">${h.about}</p></div>
    <div class="file-r"><p class="year disp" data-year="${h.year}">${h.year}</p><p class="mono">First year in print</p>
      <dl>${h.facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
    ${h.id==='flash'?game:''}
  </section>
</article>`;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SIXFOLD | Six DC heroes, one scroll</title>
<meta name="claude:search" content="SIXFOLD, a fan-made scroll film site for six DC heroes">
<meta name="description" content="A fan-made scroll film for six DC heroes: Superman, Wonder Woman, The Flash, Green Arrow, Batman and Black Adam.">
<meta name="theme-color" content="#050609"><link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css?v=${hash('style.css')}">
</head>
<body>
<div class="kit-loader" data-kit-loader aria-hidden="true"><div class="kit-l-in"><p class="kit-l-name"><span>SIXFOLD</span></p><p class="kit-l-row"><span>Calling six</span><span class="kit-l-bar"><i></i></span><b data-kit-num>000</b></p></div></div>
<a class="skip" href="#pick">Skip to the heroes</a>
<header class="nav"><a class="brand" href="#top" data-label="SIXFOLD"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75z"/><path d="M12 7v10M7.7 9.5l8.6 5M16.3 9.5l-8.6 5"/></svg>SIXFOLD</a>
<nav aria-label="Heroes">${heroes.map((h,i)=>`<a href="#${h.id}" data-dock="${i}"><b>${i+1}</b><span>${h.name}</span></a>`).join('')}</nav></header>
<main id="top">
<section class="pick" id="pick" aria-label="Choose a hero">
  <div class="pick-head"><h1 class="disp">Six heroes.<br><span class="hot">Pick a signal.</span></h1><p>Scroll to meet them in order, or jump straight to one.<span class="kb"> Keys 1 to 6 work too.</span></p></div>
  <div class="slats">${heroes.map((h,i)=>`<a class="slat s-${h.id}" href="#${h.id}" data-label="${h.name}" data-cursor="Enter"><img src="img/pick-${h.id}.webp" alt="" ${i>3?'loading="lazy"':''}><span class="num mono">${n2(i)}</span><span class="nm disp">${h.name}</span></a>`).join('')}</div>
</section>
${heroes.map(chapter).join('\n')}
<section class="end" id="end"><p class="mono">End of transmission</p><h2 class="disp">Six signals.<br><span class="hot">Who answers yours?</span></h2>
<div class="roll">${heroes.map((h,i)=>`<a class="disp s-${h.id}" href="#${h.id}" data-label="${h.name}">${h.name}</a>`).join('')}</div></section>
</main>
<footer class="foot"><p>arnan-project. Fan-made and not affiliated with DC Comics or Warner Bros. Character names belong to their owners.</p></footer>
<script src="vendor/gsap.min.js" defer></script><script src="vendor/ScrollTrigger.min.js" defer></script><script src="vendor/lenis.min.js" defer></script>
<script src="js/app.js?v=${hash('js/app.js')}" defer></script>
</body></html>`;
writeFileSync('site/index.html', html); console.log('built', html.length);
