// Header showcase on every page: real photos of the six jet types Flexjet flies, one slide each.
// Photos are real Flexjet aircraft from Wikimedia Commons (CC BY-SA 4.0), resized and cropped for display.
// A photo marked whole is shown uncropped over a blurred copy of itself, so a very wide jet keeps its nose and tail.
// Specs and fleet counts come from data.js. Slides sit in a native horizontal scroller, so phones can swipe.

const ORDER = ['Phenom 300', 'Praetor 500', 'Praetor 600', 'Challenger 350/3500', 'Gulfstream G450', 'Gulfstream G650'];
const HOLD = 6;   // seconds each photo stays up while the slideshow plays
const C = 'https://commons.wikimedia.org/wiki/File:';
const PHOTOS = {
  'Phenom 300': {src: 'img/phenom-300.webp', w: 1200, h: 663, reg: 'N387FX', by: 'Acroterion', file: 'Flexjet_Embraer_Phenom_300_N387FX_BWI_MD1.jpg', pos: '50% 50%'},
  'Praetor 500': {src: 'img/praetor-500.webp', w: 1186, h: 606, reg: 'N345FX', by: 'Tomás Del Coro', file: 'N345FX_Flexjet_Embraer_EMB-545_Praetor_500_s_n_55010105_(54816014182).jpg', pos: '50% 50%'},
  'Praetor 600': {src: 'img/praetor-600.webp', w: 1200, h: 797, reg: '9H-JFX', by: 'André Gerwing', file: 'Embraer_EMB-550_Praetor_600_(cn_55020151,_9H-JFX)_2024-07-14_Andre_Gerwing_Collection_ID_021152.jpg', pos: '50% 46%'},
  'Challenger 350/3500': {src: 'img/challenger-3500.webp', w: 1200, h: 797, reg: 'N220FX', by: 'Liam Thompson', file: 'N220FX_(55181966412).jpg', pos: '50% 50%'},
  'Gulfstream G450': {src: 'img/g450.webp', w: 1060, h: 462, reg: 'N457FX', by: 'Acroterion', file: 'Flexjet_Gulfstream_G450_NN457FX_BWI_MD1.jpg', pos: '50% 50%', whole: true},
  'Gulfstream G650': {src: 'img/g650.webp', w: 1200, h: 798, reg: 'N652FX', by: 'Dltl2010', file: 'N652FX_(20_Jan_2022).jpg', pos: '50% 56%'},
};
// One YouTube video per type of a Flexjet jet in the air. Played through YouTube's embed player (or opened on YouTube).
const VIDEOS = {
  'Phenom 300': {id: '_pB4v_lz_SY', by: 'planesguy', len: '0:41', title: 'Flexjet Phenom 300 (N375FX) takes off from Van Nuys'},
  'Praetor 500': {id: 'T_xQ7Q0DaUE', by: 'Flexjet', len: '0:23', title: 'Flexjet Praetor 500 over the Mojave'},
  'Praetor 600': {id: 'n4jitvXQUMQ', by: 'Flexjet', len: '1:29', title: 'Experience the Praetor 600, only with Flexjet'},
  'Challenger 350/3500': {id: 'QoWX-yjLMrE', by: 'Omar‘s IDA Aviation', len: '0:31', title: 'Flexjet Challenger 350 (N579FX) takes off from Idaho Falls'},
  'Gulfstream G450': {id: 'Q5H6SyTm2QQ', by: 'planesguy', len: '0:51', title: 'Flexjet Gulfstream G450 (N451FX) takes off from Portland'},
  'Gulfstream G650': {id: 'cAEv6_slrJg', by: 'Flexjet', len: '1:20', title: 'Boston to Dubai on a Flexjet Gulfstream G650'},
};
const YT = 'https://www.youtube.com/watch?v=';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initShowcase(root) {
  const SP = (window.FX && window.FX.specs) || {};
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = (v) => Number(v).toLocaleString('en-US');
  const $ = (s) => root.querySelector(s);
  const track = $('.sc-track'), dotsBox = $('.sc-dots'), info = $('.sc-info'), playBtn = $('.sc-play');

  // On the GitHub site the video plays in a pop-up; where embeds are blocked (data-video="link") it opens on YouTube.
  const linkOnly = root.dataset.video === 'link';
  const watch = (t) => {
    const v = VIDEOS[t]; if (!v) return '';
    const inner = `<i aria-hidden="true">▶</i>Watch it fly <span>${esc(v.len)}</span>`;
    return linkOnly
      ? `<a class="sc-watch" href="${YT}${v.id}" target="_blank" rel="noopener" aria-label="Watch the ${esc(t)} fly on YouTube">${inner}</a>`
      : `<button class="sc-watch" type="button" data-t="${esc(t)}" aria-label="Watch the ${esc(t)} fly">${inner}</button>`;
  };
  track.innerHTML = ORDER.map((t, i) => {
    const p = PHOTOS[t];
    return `<figure class="sc-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${ORDER.length}: ${esc(t)}">
      ${p.whole ? `<img class="sc-blur" src="${p.src}" alt="" aria-hidden="true">` : ''}<img class="${p.whole ? 'sc-whole' : ''}" src="${p.src}" width="${p.w}" height="${p.h}" style="object-position:${p.pos}" alt="Flexjet ${esc(t)}, registration ${esc(p.reg)}, in flight" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async">
      <a class="sc-cred" href="${C}${encodeURIComponent(p.file)}" target="_blank" rel="noopener">${esc(p.reg)} · Photo: ${esc(p.by)}, CC BY-SA 4.0</a>
      ${watch(t)}</figure>`;
  }).join('');
  dotsBox.innerHTML = ORDER.map((t, i) => `<button type="button" data-i="${i}" aria-label="Show the ${esc(t)}"><i><b></b></i></button>`).join('');
  const dots = [...dotsBox.children];

  // video pop-up: one dialog for the page, the player is created on open and removed on close
  let dlg = null, wasPlaying = false;
  function openVideo(t) {
    const v = VIDEOS[t]; if (!v) return;
    if (linkOnly || !window.HTMLDialogElement) { window.open(YT + v.id, '_blank', 'noopener'); return; }
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'sc-video';
      dlg.innerHTML = `<header><h3></h3><button class="vx" type="button" aria-label="Close the video">×</button></header><div class="frame"></div><footer></footer>`;
      document.body.append(dlg);
      dlg.querySelector('.vx').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { dlg.querySelector('.frame').innerHTML = ''; setPlay(wasPlaying); });
    }
    wasPlaying = playing; setPlay(false);
    dlg.querySelector('h3').textContent = v.title;
    dlg.querySelector('footer').innerHTML = `Video: ${esc(v.by)} on YouTube · <a href="${YT}${v.id}" target="_blank" rel="noopener">Watch on YouTube ↗</a>`;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1`;
    f.title = v.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    dlg.querySelector('.frame').append(f);
    dlg.showModal();
  }
  track.addEventListener('click', (e) => {
    const b = e.target.closest('button.sc-watch');
    if (b) { openVideo(b.dataset.t); return; }
    if (e.target.matches('.sc-slide img:not(.sc-blur)')) {
      const t = ORDER[at()];
      if (linkOnly) window.open(YT + VIDEOS[t].id, '_blank', 'noopener'); else openVideo(t);
    }
  });

  function paint(i) {
    const t = ORDER[i], s = SP[t] || {};
    const pax = /up to (\d+)/i.exec(s.pax || '');
    $('.sc-cat').textContent = `${s.cat || 'Business jet'} · ${i + 1} of ${ORDER.length}`;
    $('.sc-name').textContent = t;
    $('.sc-specs').innerHTML = [
      ['Range', s.range ? `${nf(s.range)} nm` : '—'],
      ['Passengers', pax ? `Up to ${pax[1]}` : (s.pax || '—')],
      ['In the fleet', s.count != null ? nf(s.count) : 'Not reported'],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    dots.forEach((d, j) => { d.setAttribute('aria-current', j === i ? 'true' : 'false'); d.querySelector('b').style.width = '0%'; });
    info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
  }

  // which slide is showing follows the scroller, so swipes, arrows and autoplay all agree
  let cur = 0, held = 0, playing = !reduce, hover = false, keyFocus = false, onScreen = true, settle = 0;
  const N = ORDER.length;
  const at = () => Math.max(0, Math.min(N - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
  function go(i) {
    i = (i + N) % N; held = 0;
    track.scrollTo({left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth'});
  }
  track.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => { const i = at(); if (i !== cur) { cur = i; held = 0; paint(cur); } }, 90);
  }, {passive: true});
  track.addEventListener('pointerdown', () => { held = 0; });
  window.addEventListener('resize', () => track.scrollTo({left: cur * track.clientWidth}));

  // autoplay with a filling progress dot; holds while hovered, keyboard-focused, off screen or paused
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (playing && !hover && !keyFocus && onScreen && !document.hidden) {
      held += dt;
      if (held >= HOLD) go(cur + 1);
    }
    dots[cur].querySelector('b').style.width = (playing ? Math.min(1, held / HOLD) * 100 : 100).toFixed(1) + '%';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  $('.sc-prev').addEventListener('click', () => go(cur - 1));
  $('.sc-next').addEventListener('click', () => go(cur + 1));
  dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.i)));
  function setPlay(v) {
    playing = v; held = 0;
    playBtn.textContent = v ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', v ? 'Pause the slideshow' : 'Play the slideshow');
  }
  playBtn.addEventListener('click', () => setPlay(!playing)); setPlay(playing);
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', () => { hover = false; });
  root.addEventListener('focusin', (e) => { keyFocus = e.target.matches(':focus-visible'); });
  root.addEventListener('focusout', () => { keyFocus = false; });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
  });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(root);

  paint(0);
  root.classList.add('live');
  return {go};
}
