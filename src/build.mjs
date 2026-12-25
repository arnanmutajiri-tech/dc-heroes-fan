import { heroes } from './heroes.mjs';
import { writeFileSync, readFileSync } from 'fs';
import { createHash } from 'crypto';
import { buildSync } from 'esbuild';
buildSync({ entryPoints:['src/app.js'], bundle:true, minify:true, format:'iife', target:'es2019', outfile:'site/js/app.js' });
const hash = f => createHash('md5').update(readFileSync('site/'+f)).digest('hex').slice(0,8);
const css = hash('style.css'), js = hash('js/app.js');
const url = h => '#' + h.id;
const mark = '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75z"/><path d="M12 7v10M7.7 9.5l8.6 5M16.3 9.5l-8.6 5"/></svg>';
const title = (t,c,tag) => `<${tag} class="${c}">${t.filter(Boolean).map((l,i,a)=>`<span${i===a.length-1?' class="hot"':''}>${l}</span>`).join(' ')}</${tag}>`;
const brackets = '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>';
const alt = { superman:['','Superman flies off across a dusk sky, then returns in silhouette against the sun, eyes glowing red'], adam:['Black Adam walking out of a desert storm','A hooded figure in a storm with two glowing eyes'], wonder:['','Wonder Woman close up, bracers crossed and sparking'], arrow:['','Green Arrow at full draw'], batman:['','Batman close up in the rain'] };

// official trailers, from Warner Bros.' own YouTube channel; heroes without one get no button
const play = h => h.trailer ? `<button type="button" class="play mono" data-play="${h.trailer[0]}" aria-label="Watch the official ${h.trailer[1]} trailer">▶ Official trailer</button>` : '';

const film = (h,k,last) => { const f = h[k], A = k === 'a';
  return `<section class="film film-${k}" id="${h.id}-${A?'film':'archive'}" data-film="${h.id}-${k}" data-gauge="${h.gauge}" aria-label="${h.name}, ${A?'first':'second'} film"><div class="stage">
  ${f.kind==='video' ? `<img class="plate" loading="lazy" src="img/${h.id}${A?'':'-b'}-poster.webp" alt="${A?h.name+', seen from far away':alt[h.id][1]}"><video muted playsinline preload="none" tabindex="-1" aria-hidden="true" data-src="media/${h.id}${A?'':'-b'}"></video>` : `<canvas class="pic" role="img" aria-label="${alt[h.id][A?0:1]}"></canvas>`}
  <canvas class="fx" aria-hidden="true"></canvas><div class="shade"></div>
  <div class="hud" aria-hidden="true">${brackets}<span class="r1">${f.feed} – ${A?'live':'archived'}</span><span class="r2">${A?`${h.gauge} <b data-gauge-n>98.2</b>%`:'Seq <b data-seq>001</b> / 192'} <i class="dot"></i></span>
    <span class="r3">${A?'Seq <b data-seq>001</b> / 192':h.brand[1]+' // Archive'}</span><span class="r5">${A?h.system:h.brand[1]+' // Playback'}</span><span class="r4">${A?'Scroll ↓':''}</span><span class="bar"><i data-bar></i></span></div>
  ${A ? `<div class="title t1"><p class="mono"><i class="dot"></i>${f.tag}</p>${title(f.t1,'h','h2')}<p class="sub">${f.sub}</p></div>
  <div class="title t2"><p class="mono"><i class="dot"></i>${f.kick}</p>${title(f.t2,'h big','p')}<p class="caps">${f.line}</p>${last?play(h):''}</div>`
      : `<div class="title right"><p class="pill mono"><i class="dot"></i>${f.pill}</p><div class="swap">${title(f.t1,'h t1','h3')}${title(f.t2,'h t2','p')}</div><p class="sub">${f.sub}</p>${play(h)}</div>`}
  <div class="cards">${f.cards.map(([l,t,a,b])=>`<blockquote class="card">${l?`<p class="mono">${l}</p>`:''}<p>${t}</p><footer><span>${a}</span><span class="mono">${b}</span></footer></blockquote>`).join('')}</div>
</div></section>`; };

const mask = h => `<div class="hold"><section class="mask" aria-label="Under the mask"><div class="mask-pic" data-smear><img loading="lazy" src="img/flash-on.webp" alt="The Flash facing the camera in his scarlet mask"><canvas aria-hidden="true" data-under="img/flash-off.webp"></canvas></div>
  <div class="mask-text"><p class="wide">${h.hero.kick}</p><h2><span>${h.hero.h[0]}</span> <em>${h.hero.h[1]}</em></h2><p class="caps">${h.hero.text}</p><a class="box" href="#flash-film">${h.hero.cta}</a></div></section></div>
<section class="dual" id="flash-about" aria-label="${h.about.h.join(' ')}"><div class="frame" data-lens><img loading="lazy" src="img/flash-off.webp" alt="Barry Allen without the mask, in black and white"><img class="lens" loading="lazy" src="img/flash-on.webp" alt=""></div>
  <div class="dual-text" data-write><h2>${h.about.h.map(l=>`<span>${[...l].map(c=>c===' '?' ':`<i>${c}</i>`).join('')}</span>`).join(' ')}</h2><p class="caps">${h.about.text.split(' ').map(w=>`<i>${w}</i>`).join(' ')}</p><hr><ul class="caps">${h.about.tags.map(t=>`<li>${t}</li>`).join('')}</ul></div></section>`;

// the hands-on scene: the pointer or a finger lights the hero up
const moment = h => { const m = h.moment;
  return `<section class="moment ${m.side}" id="${h.id}-moment" data-moment="${h.id}" aria-label="${m.tag}"><div class="stage"><canvas role="img" aria-label="${m.alt}"></canvas><div class="shade"></div>
  <div class="hud" aria-hidden="true">${brackets}<span class="r1">${h.brand[1]} – live</span><span class="r2">Your move <i class="dot"></i></span></div>
  <div class="mo-text"><p class="mono"><i class="dot"></i>${m.tag}</p>${title(m.h,'h','h2')}<p class="sub mouse">${m.text}</p><p class="sub finger">${m.touch}</p></div></div></section>`; };

const game = `<div class="game"><div><p class="mono"><i class="dot"></i>Reaction test</p><h3>Are you faster than a blink?</h3><p>A blink takes between 100 and 400 milliseconds. Wait for gold, then hit it.</p></div>
  <button type="button" class="pad" data-pad aria-live="polite"><b data-pad-big>Start</b><small data-pad-small>Click, tap or press Space</small></button></div>`;
const file = h => `<section class="file" id="${h.id}-file" aria-label="${h.name}, the file"><div><p class="mono"><i class="dot"></i>The file // ${h.name}</p><p class="lead">${h.file.text}</p></div>
  <div><p class="year" data-year="${h.file.year}">${h.file.year}</p><p class="mono">First year in print</p><dl>${h.file.facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
  ${h.mask?game:''}</section>`;
const foot = '<footer class="foot"><p>SIXFOLD, an arnan-project. Fan-made and not affiliated with DC Comics or Warner Bros. Character names belong to their owners.</p></footer>';
const slats = later => `<div class="slats">${heroes.map((o,j)=>`<a class="slat ${o.id}" href="${url(o)}"><img src="img/pick-${o.id}.webp" alt=""${later?' loading="lazy"':''}><span class="mono">0${j+1}</span><b>${o.name}</b>${later?'':`<em>${o.a.line}</em>`}</a>`).join('')}</div>`;


// the wide picture each hero arrives on, and where the face is in it
const wide = { wonder:['wonder-b-poster',.262], flash:['flash-on',.5], arrow:['arrow-b',.345], batman:['batman-b-poster',.215], adam:['adam-hood',.35] };
const pass = h => `<section class="pass ${h.id}" data-src="img/${wide[h.id][0]}.webp" data-focus="${wide[h.id][1]}"${h.id==='adam'?' data-eyes="[[0.3808,0.2622],[0.315,0.2474]]"':''} aria-hidden="true"><div class="stage"><canvas></canvas><div class="pass-text"><p class="mono"><i class="dot"></i>Next signal</p><b>${h.name}</b></div></div></section>`;
const links = h => h.mask ? [['','Home'],['-about','About'],['-film','Film'],['-file','File']] : [['','Arrival'],['-archive','Archive'],['-moment',h.moment.nav],['-file','File']];
// `.at` marks where a hero really starts: after the strips have parted
const chapter = h => `<article class="chapter ${h.id}" data-chapter="${h.id}"><i class="at" id="${h.id}"></i>
${h.mask ? mask(h)+film(h,'a',true) : film(h,'a')+film(h,'b')+moment(h)}
${file(h)}</article>`;

// the old address of each hero still works
heroes.forEach(h => writeFileSync(`site/${h.id}.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${h.name} | SIXFOLD</title><meta name="description" content="${h.name} in SIXFOLD, a fan-made scroll film for six DC heroes."><link rel="icon" href="favicon.svg" type="image/svg+xml"><meta http-equiv="refresh" content="0;url=./#${h.id}"><link rel="canonical" href="https://dc-heroes-fan.vercel.app/"></head>
<body><a href="./#${h.id}">${h.name} in SIXFOLD</a></body></html>`));
writeFileSync('site/index.html', `<!doctype html>
<html lang="en" class="home">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SIXFOLD | Six heroes, six scroll films</title>
<meta name="description" content="SIXFOLD is a fan-made set of scroll films for Superman, Wonder Woman, The Flash, Green Arrow, Batman and Black Adam.">
<meta name="theme-color" content="#050506"><link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="img/app/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="SIXFOLD">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="preload" href="fonts/title.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css?v=${css}">
</head>
<body>
<a class="skip" href="#superman">Skip to the first hero</a>
<header class="nav mono away"><a class="brand" href="#top" aria-label="SIXFOLD, back to all six heroes">${mark}<span data-place></span></a>${heroes.map(h=>`<nav class="${h.id}" data-nav="${h.id}" data-place="${h.brand[0]} / ${h.brand[1]}" aria-label="${h.name}" hidden>${links(h).map(([a,b])=>`<a href="#${h.id}${a}">${b}</a>`).join('')}</nav>`).join('')}<button type="button" class="go" data-open>Heroes ↗</button><div class="path" aria-hidden="true">${heroes.map(h=>`<i class="${h.id}"></i>`).join('')}</div></header>
<main>
<section class="gate" id="top" aria-label="Choose a hero"><div class="gate-stage"><header class="gate-head"><h1>${mark}SIXFOLD</h1><p>Six heroes. <span class="hot">Pick a signal,</span> <small>or just keep scrolling ↓</small></p></header>
${slats()}</div></section>
${heroes.map((h,i)=>(i?pass(h):'')+chapter(h)).join('\n')}
<section class="finale" aria-label="The end"><h2 class="h"><span>Six signals.</span> <span class="hot">All answered.</span></h2><p class="sub">See one of them again, or go back to the start.</p>${slats(true)}<a class="box" href="#top">Back to the start ↑</a></section>
</main>
${foot}
<dialog class="roster" aria-label="Choose a hero"><button type="button" class="go mono" data-close>Close ×</button>${slats(true)}</dialog>
<dialog class="cinema" aria-label="Official trailer"><div class="screen"></div><p class="mono"><a href="https://www.youtube.com/" target="_blank" rel="noopener">Open on YouTube ↗</a><button type="button" class="go" data-shut>Close ×</button></p></dialog>
<div class="intro" aria-hidden="true"><canvas></canvas><p>${[...'SIXFOLD'].map(c=>`<b>${c}</b>`).join('')}</p></div>
<script src="vendor/lenis.min.js" defer></script>
<script src="js/app.js?v=${js}" defer></script>
</body></html>`);
console.log('built the journey and', heroes.length, 'short addresses');
