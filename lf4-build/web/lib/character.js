// "You" — the Night Shift Brain clay character, rigged for animation.
// Units ~ metres. Stands ~1.0 tall. Root at feet centre, facing +z.
import * as THREE from 'three';
import { rng, clamp, lerp } from './engine.js';

// fingerprint-clay bump texture (shared)
let CLAY_BUMP = null;
function clayBump() {
  if (CLAY_BUMP) return CLAY_BUMP;
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  const r = rng(99);
  for (let i = 0; i < 2600; i++) { // smudges and thumb marks
    const x = r() * 512, y = r() * 512, rad = 3 + r() * 22, v = 100 + Math.floor(r() * 56);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(95,95,95,0.18)'; g.lineWidth = 1.2;
  for (let k = 0; k < 40; k++) { // fingerprint whorls
    const cx = r() * 512, cy = r() * 512;
    for (let j = 1; j < 9; j++) { g.beginPath(); g.ellipse(cx, cy, j * 3.2, j * 2.4, r() * 3, 0, 5.5); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  CLAY_BUMP = t; return t;
}
export function clayMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0, bumpMap: clayBump(), bumpScale: 0.6, ...opts });
}

const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const CAP = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 20);

export const LOOK = {
  skin: '#e8a37c', cheek: '#f07f7a', hair: '#3b2216', iris: '#5a3a22', pj: '#2f5bd3', pjDark: '#2448a8',
  stripe: '#8fb4ff', moon: '#F5B544', sock: '#f2c14e', lip: '#b8514a',
};

export function makeCharacter(look = LOOK) {
  const M = {
    skin: clayMat(look.skin), cheek: clayMat(look.cheek, { roughness: 0.75 }), hair: clayMat(look.hair, { roughness: 0.75 }),
    pj: clayMat(look.pj), pjDark: clayMat(look.pjDark), white: clayMat('#fbf8f2', { roughness: 0.35, bumpScale: 0.1 }),
    iris: new THREE.MeshStandardMaterial({ color: look.iris, roughness: 0.3 }), pupil: new THREE.MeshStandardMaterial({ color: '#120c08', roughness: 0.2 }),
    spec: new THREE.MeshBasicMaterial({ color: '#ffffff' }), mouth: clayMat('#4a1d1d', { roughness: 0.9 }), lip: clayMat(look.lip),
    moon: new THREE.MeshStandardMaterial({ color: look.moon, emissive: look.moon, emissiveIntensity: 0.35, roughness: 0.6 }),
    sock: clayMat(look.sock), tongue: clayMat('#e36d6d'),
  };
  const root = new THREE.Group();
  const J = {}; // joints
  const joint = (name, parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); J[name] = j; return j; };
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };

  // ---- hips / legs ----
  const hips = joint('hips', root, 0, 0.42, 0);
  mesh(S(0.13), M.pjDark, hips, 0, 0, 0, 1.25, 0.8, 0.95);
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'L' : 'R';
    const thigh = joint('thigh' + n, hips, 0.075 * side, -0.03, 0);
    mesh(CAP(0.062, 0.14), M.pj, thigh, 0, -0.1, 0);
    const knee = joint('knee' + n, thigh, 0, -0.2, 0);
    mesh(CAP(0.055, 0.12), M.pj, knee, 0, -0.08, 0);
    mesh(S(0.058), M.sock, knee, 0, -0.17, 0.01, 1, 0.8, 1);
    const ankle = joint('ankle' + n, knee, 0, -0.19, 0);
    mesh(S(0.06), M.sock, ankle, 0, -0.01, 0.045, 0.95, 0.65, 1.5);
  }
  // ---- torso ----
  const spine = joint('spine', hips, 0, 0.06, 0);
  const torso = mesh(S(0.16, 40, 30), M.pj, spine, 0, 0.14, 0, 1.0, 1.12, 0.82);
  // stripes on pajama top
  for (let i = 0; i < 3; i++) mesh(S(0.012, 12, 10), clayMat('#f2efe6'), spine, 0.0, 0.06 + i * 0.075, 0.133 - Math.abs(i - 1) * 0.006, 1, 1, 0.5);
  const collar = mesh(new THREE.TorusGeometry(0.065, 0.016, 10, 30), clayMat(look.stripe), spine, 0, 0.29, 0.0, 1, 1, 0.85); collar.rotation.x = Math.PI / 2;
  // crescent moon patch on chest
  const patch = mesh(new THREE.TorusGeometry(0.03, 0.011, 10, 24, Math.PI * 1.3), M.moon, spine, -0.06, 0.2, 0.128);
  patch.rotation.set(0, 0, 0.7);
  // ---- arms ----
  const chest = joint('chest', spine, 0, 0.24, 0);
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'L' : 'R';
    const sh = joint('shoulder' + n, chest, 0.15 * side, 0.0, 0);
    mesh(S(0.055), M.pj, sh);
    mesh(CAP(0.048, 0.1), M.pj, sh, 0, -0.08, 0);
    const el = joint('elbow' + n, sh, 0, -0.16, 0);
    mesh(CAP(0.043, 0.09), M.pj, el, 0, -0.065, 0);
    const wr = joint('wrist' + n, el, 0, -0.14, 0);
    mesh(S(0.048), M.skin, wr, 0, -0.03, 0, 0.9, 1.05, 0.7); // mitten hand
    const th = mesh(CAP(0.016, 0.025), M.skin, wr, 0.03 * -side, -0.02, 0.025); th.rotation.z = 0.6 * side;
  }
  // ---- neck / head ----
  const neck = joint('neck', chest, 0, 0.06, 0);
  mesh(CAP(0.045, 0.04), M.skin, neck, 0, 0.03, 0);
  const head = joint('head', neck, 0, 0.1, 0);
  mesh(S(0.165, 48, 40), M.skin, head, 0, 0.12, 0, 1.0, 1.02, 0.96);           // cranium
  mesh(S(0.12, 40, 30), M.skin, head, 0, 0.04, 0.04, 1.08, 0.9, 1.0);          // jaw / chin
  for (const side of [-1, 1]) {
    mesh(S(0.048), M.cheek, head, 0.092 * side, 0.06, 0.105, 1.0, 0.75, 0.6);  // rosy cheeks
    const ear = mesh(S(0.045), M.skin, head, 0.163 * side, 0.11, -0.005, 0.45, 0.85, 0.7);
    mesh(S(0.02), M.cheek, ear, -0.3 * side, 0, 0.01, 0.6, 0.7, 0.6);
  }
  mesh(S(0.036), M.skin, head, 0, 0.09, 0.165, 1.05, 0.9, 1.0);                // nose bulb
  // hair: clumped clay tufts
  const hr = rng(21);
  for (let i = 0; i < 22; i++) {
    const a = hr() * Math.PI * 2, b = 0.15 + hr() * 0.95;
    const x = Math.sin(b) * Math.cos(a) * 0.16, y = 0.14 + Math.cos(b) * 0.165, z = Math.sin(b) * Math.sin(a) * 0.15 - 0.02;
    if (z > 0.06 && y < 0.26) continue; // keep forehead clear
    mesh(S(0.06 + hr() * 0.03, 20, 16), M.hair, head, x, y, z, 1.1, 0.75, 1.0);
  }
  mesh(S(0.08, 24, 18), M.hair, head, 0.03, 0.27, 0.08, 1.4, 0.55, 0.9).rotation.z = -0.3; // fringe swoop

  // eyes
  const eyes = [];
  for (const side of [-1, 1]) {
    const e = joint('eye' + (side < 0 ? 'L' : 'R'), head, 0.058 * side, 0.15, 0.128);
    const ball = mesh(S(0.042, 32, 24), M.white, e, 0, 0, 0, 1, 1.1, 0.75);
    const look = new THREE.Group(); e.add(look);
    mesh(S(0.021, 24, 18), M.iris, look, 0, 0, 0.026, 1, 1, 0.5);
    mesh(S(0.012, 16, 12), M.pupil, look, 0, 0, 0.032, 1, 1, 0.5);
    mesh(S(0.0055, 8, 6), M.spec, look, 0.007, 0.008, 0.038);
    // eyelids: upper + lower shells that rotate to close
    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.046, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.skin);
    upper.scale.set(1, 1.1, 0.8); e.add(upper);
    const lower = new THREE.Mesh(new THREE.SphereGeometry(0.0455, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.skin);
    lower.scale.set(1, 1.1, 0.8); e.add(lower);
    const brow = mesh(CAP(0.009, 0.045), M.hair, head, 0.06 * side, 0.215, 0.15); brow.rotation.z = Math.PI / 2;
    eyes.push({ e, look, upper, lower, brow, side });
  }
  // mouth: dark opening + lip ring, plus smile arc
  const mouthG = joint('mouth', head, 0, 0.03, 0.148);
  const mouthHole = mesh(S(0.032, 24, 16), M.mouth, mouthG, 0, 0, 0, 1.1, 0.2, 0.4);
  const tongue = mesh(S(0.018, 16, 12), M.tongue, mouthG, 0, -0.008, 0.006, 1.3, 0.4, 0.5);
  const smile = mesh(new THREE.TorusGeometry(0.03, 0.0065, 8, 24, Math.PI), M.lip, mouthG, 0, 0.012, 0.012);
  smile.rotation.z = Math.PI;

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // ---------- expression + pose API ----------
  const state = { blink: 0, lid: 0.15, browUp: 0, browAngry: 0, mouthOpen: 0, smile: 0.4, gazeX: 0, gazeY: 0 };
  function applyFace() {
    for (const k of eyes) {
      const close = clamp(Math.max(state.lid, state.blink));
      k.upper.rotation.x = lerp(-1.25, 0.15, close);   // rotate the top shell down over the eye
      k.lower.rotation.x = lerp(0.35, -0.05, close * 0.6);
      k.look.position.set(state.gazeX * 0.012, state.gazeY * 0.01, 0);
      k.brow.position.y = 0.215 + state.browUp * 0.025;
      k.brow.rotation.z = Math.PI / 2 + k.side * (state.browAngry * 0.35 - state.browUp * 0.15);
    }
    const o = clamp(state.mouthOpen);
    mouthHole.scale.set(1.1 - 0.3 * o, 0.2 + 1.1 * o, 0.4);
    tongue.visible = o > 0.25;
    smile.visible = o < 0.35;
    smile.scale.set(1, lerp(-0.6, 1, (state.smile + 1) / 2), 1);
  }
  // pose: object of joint -> [rx, ry, rz]
  function setPose(p) {
    for (const [name, rot] of Object.entries(p)) { if (J[name]) J[name].rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); }
  }
  function resetPose() { for (const j of Object.values(J)) j.rotation.set(0, 0, 0); }

  return { root, J, state, applyFace, setPose, resetPose, M };
}

// blend two poses: a,b objects of joint->[x,y,z]
export function mixPose(a, b, t) {
  const out = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) { const x = a[k] || [0, 0, 0], y = b[k] || [0, 0, 0]; out[k] = [lerp(x[0], y[0], t), lerp(x[1] || 0, y[1] || 0, t), lerp(x[2] || 0, y[2] || 0, t)]; }
  return out;
}
// stop-motion time: hold poses on "twos" (12 fps)
export const onTwos = (t) => Math.floor(t * 12) / 12;
// natural blink schedule: returns 0..1 closure
export function blinkAt(t, seed = 1) {
  const period = 3.1 + (seed % 3) * 0.7; const ph = (t + seed * 0.37) % period;
  return ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0;
}
