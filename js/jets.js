// Stylized business jets, built from simple shapes. Generic designs, not any operator's livery.
// Nose points to +x, up is +y. Sizes are in metres; scale the group to fit a scene.
import * as THREE from 'three';

export const TYPES = {
  'Phenom 300':          {L: 15.6, span: 16.2, R: 0.82, fin: 1.9, sweep: 0.18},
  'Praetor 500':         {L: 19.7, span: 20.3, R: 0.98, fin: 2.2, sweep: 0.22},
  'Praetor 600':         {L: 20.7, span: 21.5, R: 1.0,  fin: 2.3, sweep: 0.22},
  'Challenger 350/3500': {L: 20.9, span: 21.0, R: 1.08, fin: 2.4, sweep: 0.26},
  'Gulfstream G450':     {L: 27.2, span: 23.7, R: 1.22, fin: 2.8, sweep: 0.3},
  'Gulfstream G650':     {L: 30.4, span: 30.4, R: 1.32, fin: 3.0, sweep: 0.34},
};

const M = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.42, metalness: 0.08, ...o});

function chevron(rootX, rootC, tipC, half, sweepX) {
  // planform in XY: x along fuselage, y spanwise; both halves
  const s = new THREE.Shape();
  s.moveTo(rootX - sweepX, -half);
  s.lineTo(rootX, 0);
  s.lineTo(rootX - sweepX, half);
  s.lineTo(rootX - sweepX - tipC, half);
  s.lineTo(rootX - rootC, 0);
  s.lineTo(rootX - sweepX - tipC, -half);
  s.closePath();
  return s;
}
function slab(shape, t) {
  const g = new THREE.ExtrudeGeometry(shape, {depth: t, bevelEnabled: false});
  g.translate(0, 0, -t / 2);
  return g;
}

export function makeJet(type, opts = {}) {
  const T = TYPES[type] || TYPES['Praetor 500'];
  const {L, span, R, fin, sweep} = T;
  const ghost = !!opts.ghost;
  const body = ghost ? null : M(opts.body ?? 0xf4f2ee);
  const dark = ghost ? null : M(opts.tail ?? 0x23272e, {roughness: 0.5});
  const accent = ghost ? null : M(opts.stripe ?? 0xb08d4c, {metalness: 0.45, roughness: 0.3});
  const grey = ghost ? null : M(0xcfd3d8, {metalness: 0.3});
  const glass = ghost ? null : M(0x1b2230, {roughness: 0.15, metalness: 0.6});
  const gm = new THREE.MeshBasicMaterial({color: opts.ghostColor ?? 0xd9473c, transparent: true, opacity: 0.38, depthWrite: false});
  const pick = (m) => (ghost ? gm : m);
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, pick(mat)); m.position.set(x, y, z); m.castShadow = !ghost; m.receiveShadow = !ghost; g.add(m); return m; };

  // fuselage: lathe profile from tail (0) to nose (L), turned to lie along +x
  const prof = [[0.05, 0], [0.32, 0.07], [0.68, 0.17], [0.95, 0.3], [1, 0.4], [1, 0.8], [0.93, 0.88], [0.72, 0.945], [0.38, 0.985], [0.02, 1]]
    .map(([r, a]) => new THREE.Vector2(r * R, a * L));
  const fg = new THREE.LatheGeometry(prof, 28);
  fg.translate(0, -L / 2, 0); fg.rotateZ(-Math.PI / 2);
  add(fg, body);
  const X = (a) => a * L - L / 2; // axial fraction -> x

  if (!ghost) {
    // cheatline and windows
    for (const z of [-1, 1]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(L * 0.62, R * 0.08, 0.02), accent);
      line.position.set(X(0.6), -R * 0.12, z * R * 0.985); g.add(line);
      const n = Math.round(L / 3.2);
      for (let i = 0; i < n; i++) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(R * 0.32, R * 0.26, 0.02), glass);
        w.position.set(X(0.42 + (i / Math.max(1, n - 1)) * 0.36), R * 0.22, z * R * 0.965); g.add(w);
      }
    }
    const ws = new THREE.Mesh(new THREE.BoxGeometry(R * 0.55, R * 0.28, R * 1.2), glass);
    ws.position.set(X(0.905), R * 0.42, 0); ws.rotation.z = -0.55; g.add(ws);
  }

  // wings, low on the fuselage, with winglets
  const half = span / 2, rootC = L * 0.2, tipC = rootC * 0.4, sw = half * sweep;
  const wing = slab(chevron(X(0.6), rootC, tipC, half, sw), R * 0.14);
  wing.rotateX(-Math.PI / 2);
  add(wing, body, 0, -R * 0.55, 0);
  const wlS = new THREE.Shape();
  wlS.moveTo(0, 0); wlS.lineTo(-tipC * 0.5, R * 1.2); wlS.lineTo(-tipC * 0.95, R * 1.2); wlS.lineTo(-tipC, 0); wlS.closePath();
  for (const z of [-1, 1]) add(slab(wlS, R * 0.08), dark, X(0.6) - sw, -R * 0.5, z * half);

  // rear-mounted engines on pylons
  for (const z of [-1, 1]) {
    const nac = new THREE.CylinderGeometry(R * 0.38, R * 0.32, L * 0.17, 18); nac.rotateZ(Math.PI / 2);
    add(nac, grey, X(0.25), R * 0.32, z * R * 1.55);
    const intake = new THREE.CylinderGeometry(R * 0.39, R * 0.39, L * 0.012, 18); intake.rotateZ(Math.PI / 2);
    add(intake, dark, X(0.25) + L * 0.088, R * 0.32, z * R * 1.55);
    add(new THREE.BoxGeometry(L * 0.08, R * 0.12, R * 0.6), body, X(0.25), R * 0.3, z * R * 1.05);
  }

  // T-tail: swept fin with a stabilizer on top
  const fs = new THREE.Shape();
  fs.moveTo(X(0.0) + L * 0.02, R * 0.3); fs.lineTo(X(0.0) + L * 0.17, R * 0.3);
  fs.lineTo(X(0.0) + L * 0.07, R * 0.3 + fin * R * 1.25); fs.lineTo(X(0.0) - L * 0.03, R * 0.3 + fin * R * 1.25); fs.closePath();
  add(slab(fs, R * 0.12), dark);
  if (!ghost) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(L * 0.1, R * 0.12, 0.02), accent);
    for (const z of [-1, 1]) { const s2 = st.clone(); s2.position.set(X(0.05), R * 0.3 + fin * R * 0.7, z * R * 0.065); g.add(s2); }
  }
  const hs = slab(chevron(X(0.03), L * 0.085, L * 0.04, span * 0.19, span * 0.06), R * 0.08);
  hs.rotateX(-Math.PI / 2);
  add(hs, body, -L * 0.03, R * 0.3 + fin * R * 1.25, 0);

  if (opts.gear && !ghost) { // simple landing gear for jets parked on the ground
    const strut = M(0x9aa0a8, {metalness: 0.5}), tyre = M(0x16181d, {roughness: 0.8});
    const gear = (x, z, len) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.06, R * 0.06, len, 8), strut); st.position.set(x, -R * 0.55 - len / 2, z); g.add(st);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.2, R * 0.2, R * 0.16, 16), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, -R * 0.55 - len, z); w.castShadow = true; g.add(w);
    };
    gear(X(0.86), 0, R * 0.95); gear(X(0.52), -R * 1.35, R * 1.05); gear(X(0.52), R * 1.35, R * 1.05);
  }
  g.userData.ground = R * 0.55 + R * 1.05 + R * 0.2; // distance from fuselage axis to the bottom of the tyres
  g.userData.L = L; g.userData.span = span; g.userData.type = type;
  return g;
}
