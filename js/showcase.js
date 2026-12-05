// First-page header showcase: the six jet types Flexjet flies, one at a time on a 3D turntable.
// Generic shapes sized to each type (see jets.js), not Flexjet's livery. Specs and counts come from data.js.
import * as THREE from 'three';
import {createStage, reduce} from './stage.js';
import {makeJet} from './jets.js';

const ORDER = ['Phenom 300', 'Praetor 500', 'Praetor 600', 'Challenger 350/3500', 'Gulfstream G450', 'Gulfstream G650'];
const HOLD = 6;     // seconds each jet stays up while the slideshow plays
const FIT = 11.4;   // longest side of every jet on the turntable, in scene units

export function initShowcase(root) {
  const SP = (window.FX && window.FX.specs) || {};
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = (v) => Number(v).toLocaleString('en-US');
  const $ = (s) => root.querySelector(s);

  const S = createStage($('.sc-stage'), {home: [12.6, 5.9, 15.2], target: [0, -0.7, 0], dark: true, shadows: true, fov: 34, maxDist: 60});
  const {scene, controls, renderer} = S;
  controls.enableZoom = false; controls.enablePan = false;            // the page keeps its scroll wheel
  controls.minPolarAngle = 0.7; controls.maxPolarAngle = 1.45;
  renderer.domElement.style.touchAction = 'pan-y';                     // vertical swipes still scroll on phones

  // light: cool sky fill, warm key that casts the shadow, gold rim from behind
  scene.add(new THREE.HemisphereLight(0xe6ebf3, 0x15181e, 1.05));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.5); key.position.set(7, 15, 9); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40});
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe0b866, 1.7); rim.position.set(-9, 6, -11); scene.add(rim);

  // turntable with a gold edge and a soft pool of light on the floor
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 7.0, 0.4, 96), new THREE.MeshStandardMaterial({color: 0x1d2129, metalness: 0.45, roughness: 0.46}));
  disc.position.y = -0.2; disc.receiveShadow = true; scene.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.72, 0.06, 10, 160), new THREE.MeshStandardMaterial({color: 0xb08d4c, metalness: 0.85, roughness: 0.28, emissive: 0x3a2a0c}));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const inner = new THREE.Mesh(new THREE.RingGeometry(6.05, 6.1, 128), new THREE.MeshBasicMaterial({color: 0xc9a55c, transparent: true, opacity: 0.35}));
  inner.rotation.x = -Math.PI / 2; inner.position.y = 0.012; scene.add(inner);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, 'rgba(201,165,92,.34)'); gr.addColorStop(1, 'rgba(201,165,92,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -0.41; scene.add(pool);

  // one jet per type, all fitted to the same turntable, parked on their gear
  const turn = new THREE.Group(); turn.rotation.y = -0.5; scene.add(turn);
  const holders = ORDER.map((t) => {
    const jet = makeJet(t, {gear: true});
    const s = FIT / Math.max(jet.userData.L, jet.userData.span);
    jet.scale.setScalar(s); jet.position.y = jet.userData.ground * s;
    const h = new THREE.Group(); h.add(jet); h.visible = false; turn.add(h);
    return h;
  });

  // controls
  const dotsBox = $('.sc-dots'), info = $('.sc-info'), playBtn = $('.sc-play');
  dotsBox.innerHTML = ORDER.map((t, i) => `<button type="button" data-i="${i}" aria-label="Show the ${esc(t)}"><i><b></b></i></button>`).join('');
  const dots = [...dotsBox.children];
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

  // slideshow: shrink the current jet away, pop the next one up
  const easeIn = (x) => x * x * x;
  const outBack = (x) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  let cur = 0, want = 0, phase = 'in', t = 0, held = 0, from = 1;
  let playing = !reduce, hover = false, dragging = false, keyFocus = false;
  function swapNow() {
    holders[cur].visible = false;
    cur = want; holders[cur].visible = true; holders[cur].scale.setScalar(reduce ? 1 : 0.001);
    phase = reduce ? 'idle' : 'in'; t = 0; held = 0;
    paint(cur);
  }
  function go(i) {
    i = (i + ORDER.length) % ORDER.length;
    if (i === want) return;
    want = i; held = 0;
    if (phase !== 'out') { phase = 'out'; t = 0; from = holders[cur].scale.x; }
    if (reduce) swapNow();
  }
  holders[0].visible = true; holders[0].scale.setScalar(reduce ? 1 : 0.001); phase = reduce ? 'idle' : 'in'; paint(0);

  S.tickers.push((dt) => {
    if (!reduce && !dragging) turn.rotation.y += dt * 0.3;
    const h = holders[cur];
    if (phase === 'out') {
      t = Math.min(1, t + dt / 0.32); h.scale.setScalar(Math.max(0.001, from * (1 - easeIn(t))));
      if (t >= 1) swapNow();
    } else if (phase === 'in') {
      t = Math.min(1, t + dt / 0.7); h.scale.setScalar(Math.max(0.001, outBack(t)));
      if (t >= 1) phase = 'idle';
    } else if (playing && !hover && !dragging && !keyFocus) {
      held += dt; if (held >= HOLD) go(cur + 1);
    }
    const p = playing ? (phase === 'idle' ? Math.min(1, held / HOLD) : 0) : 1;
    dots[cur].querySelector('b').style.width = (p * 100).toFixed(1) + '%';
  });

  $('.sc-prev').addEventListener('click', () => go(want - 1));
  $('.sc-next').addEventListener('click', () => go(want + 1));
  dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.i)));
  const setPlay = (v) => {
    playing = v; held = 0;
    playBtn.textContent = v ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', v ? 'Pause the slideshow' : 'Play the slideshow');
  };
  playBtn.addEventListener('click', () => setPlay(!playing)); setPlay(playing);
  controls.addEventListener('start', () => { dragging = true; });
  controls.addEventListener('end', () => { dragging = false; });
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', () => { hover = false; });
  root.addEventListener('focusin', (e) => { keyFocus = e.target.matches(':focus-visible'); });
  root.addEventListener('focusout', () => { keyFocus = false; });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { go(want + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(want - 1); e.preventDefault(); }
  });

  // only draw while the card is on screen
  new IntersectionObserver(([e]) => (e.isIntersecting ? S.resume() : S.pause())).observe(root);
  root.classList.add('live');
  return {go};
}
