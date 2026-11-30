// Colourful Moonlit Clay sets sized for the rigged character (stands ~1.15 tall).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, clamp, easeOut } from './engine.js';
import { clayMat } from './character.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, canvas: c };
}
const RB = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, r);
function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}

// floating dust motes, alive in every shot
export function makeMotes(count, box, color = '#ffe7b0', seed = 4) {
  const r = rng(seed); const pos = new Float32Array(count * 3); const base = [];
  for (let i = 0; i < count; i++) base.push([box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), box[4] + r() * (box[5] - box[4]), r() * 6]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.012, transparent: true, opacity: 0.7, depthWrite: false }));
  pts.update = (t) => {
    for (let i = 0; i < count; i++) { const b = base[i];
      pos[i * 3] = b[0] + Math.sin(t * 0.3 + b[3]) * 0.05; pos[i * 3 + 1] = b[1] + Math.sin(t * 0.21 + b[3] * 2) * 0.06; pos[i * 3 + 2] = b[2] + Math.cos(t * 0.25 + b[3]) * 0.05; }
    geo.attributes.position.needsUpdate = true;
  };
  pts.update(0); return pts;
}

// ---------- kid bedroom: bed runs along -z, foot at z=+0.2, lamp on a stand to the right of the foot ----------
export function makeKidBedroom() {
  const g = new THREE.Group();
  const floor = add(g, new THREE.PlaneGeometry(12, 12), clayMat('#5e3c2e'), 0, 0, 0, false); floor.rotation.x = -Math.PI / 2;
  // floor planks
  for (let i = -6; i < 6; i++) { const p = add(g, new THREE.BoxGeometry(0.012, 0.004, 12), clayMat('#3e271e'), i * 0.32, 0.003, 0, false); }
  const wall = add(g, new THREE.PlaneGeometry(12, 6), clayMat('#1B2A5C'), 0, 3, -1.9, false);
  const wallL = add(g, new THREE.PlaneGeometry(12, 6), clayMat('#16224d'), -2.2, 3, 0, false); wallL.rotation.y = Math.PI / 2;
  // skirting
  add(g, RB(12, 0.12, 0.04, 0.01), clayMat('#f2c14e'), 0, 0.06, -1.88);
  // rug
  const rug = add(g, new THREE.CircleGeometry(0.85, 48), clayMat('#5b44c4'), 0.1, 0.008, 0.75, false); rug.rotation.x = -Math.PI / 2;
  const rug2 = add(g, new THREE.RingGeometry(0.62, 0.7, 48), clayMat('#F5B544'), 0.1, 0.011, 0.75, false); rug2.rotation.x = -Math.PI / 2;

  // window with big moon
  const win = new THREE.Group(); win.position.set(0.95, 1.55, -1.88); g.add(win);
  add(win, RB(1.0, 0.9, 0.06), clayMat('#f2c14e'));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.78), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 228, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a5fd0'); gr.addColorStop(1, '#1a2a78'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const r = rng(8); c.fillStyle = '#fff6d0'; for (let i = 0; i < 45; i++) { c.beginPath(); c.arc(r() * w, r() * h, r() * 1.6 + 0.4, 0, 7); c.fill(); }
    const m = c.createRadialGradient(w * 0.68, h * 0.32, 4, w * 0.68, h * 0.32, 70); m.addColorStop(0, '#fff7da'); m.addColorStop(0.42, '#ffe9a8'); m.addColorStop(0.47, 'rgba(255,220,140,0.35)'); m.addColorStop(1, 'rgba(255,220,140,0)');
    c.fillStyle = m; c.fillRect(0, 0, w, h);
  }).tex }));
  sky.position.z = 0.035; win.add(sky);
  add(win, new THREE.BoxGeometry(0.035, 0.8, 0.04), clayMat('#f2c14e'), 0, 0, 0.04);
  add(win, new THREE.BoxGeometry(0.9, 0.035, 0.04), clayMat('#f2c14e'), 0, 0, 0.04);
  const curtains = [];
  for (const s of [-1, 1]) { const c = add(win, RB(0.22, 1.05, 0.05, 0.02), clayMat('#7a5bd8'), s * 0.6, -0.02, 0.07); curtains.push(c); }
  // star poster + shelf
  add(g, RB(0.42, 0.55, 0.02, 0.01), clayMat('#9b6bff'), -0.75, 1.65, -1.88);
  add(g, new THREE.TorusGeometry(0.09, 0.03, 10, 5), clayMat('#ffd166', { emissive: '#ffb300', emissiveIntensity: 0.25 }), -0.75, 1.68, -1.86);
  add(g, RB(0.7, 0.04, 0.18, 0.01), clayMat('#f2c14e'), -1.3, 1.15, -1.8);
  const bookC = ['#ff4d5e', '#4FE3FF', '#7ed957', '#ffd166', '#9b6bff'];
  bookC.forEach((c, i) => add(g, RB(0.06, 0.2 + (i % 2) * 0.04, 0.13, 0.01), clayMat(c), -1.55 + i * 0.08, 1.28 + (i % 2) * 0.02, -1.8));

  // bed
  const bed = new THREE.Group(); g.add(bed);
  add(bed, RB(1.0, 0.18, 1.6, 0.05), clayMat('#d9773a'), 0, 0.2, -0.55);
  add(bed, RB(1.04, 0.75, 0.1, 0.05), clayMat('#d9773a'), 0, 0.42, -1.38);  // headboard
  for (const x of [-0.45, 0.45]) for (const z of [0.2, -1.3]) add(bed, new THREE.CylinderGeometry(0.04, 0.04, 0.2, 12), clayMat('#a8552a'), x, 0.1, z);
  add(bed, RB(0.94, 0.14, 1.5, 0.06), clayMat('#fbf3e4'), 0, 0.35, -0.55); // mattress, top ~0.42
  const pillow = add(bed, RB(0.6, 0.12, 0.32, 0.06), clayMat('#fff8ec'), 0, 0.48, -1.12);
  // duvet with moons and stars
  const duvetTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#6a3fd6'; c.fillRect(0, 0, w, h); const r = rng(31);
    for (let i = 0; i < 34; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 14;
      c.fillStyle = i % 3 ? '#ffd166' : '#8fe8ff';
      if (i % 2) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = '#6a3fd6'; c.beginPath(); c.arc(x + s * 0.45, y - s * 0.2, s * 0.85, 0, 7); c.fill(); }
      else { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? s * 0.42 : s; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); } }
  }).tex;
  const duvetMat = clayMat('#ffffff', { map: duvetTex });
  const duvetFlat = add(bed, RB(0.98, 0.08, 1.05, 0.04), duvetMat, 0, 0.45, -0.38);   // flat, for sitting/flop
  const duvetUp = add(bed, RB(1.02, 0.4, 0.98, 0.15), duvetMat, 0, 0.66, -0.3);       // over a sleeper
  duvetUp.visible = false;

  // nightstand + lamp to the right of the foot
  const stand = add(g, RB(0.32, 0.46, 0.32, 0.04), clayMat('#e0a040'), 0.72, 0.23, 0.0);
  add(g, new THREE.SphereGeometry(0.025, 12, 10), clayMat('#a8552a'), 0.72, 0.3, 0.165);
  add(g, new THREE.CylinderGeometry(0.035, 0.06, 0.2, 18), clayMat('#4FE3FF'), 0.72, 0.56, -0.02);
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb347', emissiveIntensity: 1.2, roughness: 0.8, side: THREE.DoubleSide });
  add(g, new THREE.CylinderGeometry(0.08, 0.13, 0.15, 24, 1, true), shadeMat, 0.72, 0.72, -0.02, false);
  const lamp = new THREE.PointLight('#ffae55', 2.2, 5, 1.4); lamp.position.set(0.74, 0.8, -0.04); lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); g.add(lamp);
  // alarm clock on the stand
  const clockCv = canvasTex(256, 100, () => {});
  const drawClock = (text, color = '#FF4D5E') => {
    const c = clockCv.canvas, x = c.getContext('2d'); x.fillStyle = '#120a14'; x.fillRect(0, 0, c.width, c.height);
    x.font = 'bold 70px "DejaVu Sans Mono"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = color; x.shadowBlur = 18; x.fillStyle = color; x.fillText(text, c.width / 2, c.height / 2 + 4);
    clockCv.tex.needsUpdate = true;
  };
  const clock = add(g, RB(0.16, 0.08, 0.06, 0.015), clayMat('#ff4d5e'), 0.66, 0.5, 0.1); clock.rotation.y = -0.4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.055), new THREE.MeshBasicMaterial({ map: clockCv.tex, toneMapped: false })); face.position.z = 0.031; clock.add(face);
  drawClock('11:58');

  // lights: warm lamp + cool moon + coloured fill so it never goes muddy
  const moon = new THREE.DirectionalLight('#9db8ff', 1.5); moon.position.set(1.5, 3, 1.2); moon.target.position.set(0, 0.4, -0.5);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); moon.shadow.bias = -0.0008;
  g.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight('#8fb0ff', '#5a2e1c', 0.85); g.add(hemi);
  const key = new THREE.SpotLight('#ffd9b0', 6, 7, 0.6, 0.6, 1.2); key.position.set(-0.8, 2.4, 2.0); key.target.position.set(0, 0.6, 0); g.add(key, key.target);
  const rim = new THREE.DirectionalLight('#4FE3FF', 0.8); rim.position.set(-2, 1.6, -2); g.add(rim);
  const motes = makeMotes(90, [-1, 1.4, 0.3, 1.8, -1.4, 1.0]); g.add(motes);
  // soft volumetric moonbeam from the window
  const beamTex = canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(170,195,255,0.55)'); gr.addColorStop(1, 'rgba(170,195,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const sg = c.createLinearGradient(0, 0, w, 0); sg.addColorStop(0, 'rgba(0,0,0,1)'); sg.addColorStop(0.5, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = sg; c.fillRect(0, 0, w, h); }).tex;
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35, side: THREE.DoubleSide });
  for (const [dx, rw] of [[0, 0.9], [0.15, 0.6]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(rw, 2.6), beamMat); b.position.set(0.85 + dx, 1.05, -0.95); b.rotation.set(-0.62, 0.0, 0.28); g.add(b); }
  // warm lamp halo
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,190,110,0.8)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }).tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(0.7, 0.7, 1); halo.position.set(0.72, 0.72, 0.0); g.add(halo);
  // foreground layer: potted plant + stool near camera (falls out of focus)
  add(g, new THREE.CylinderGeometry(0.12, 0.09, 0.22, 18), clayMat('#e0a040'), -0.95, 0.11, 1.35);
  for (let k = 0; k < 7; k++) { const l = add(g, new THREE.SphereGeometry(0.09, 16, 12), clayMat('#2f7f6a'), -0.95 + Math.sin(k * 1.7) * 0.1, 0.32 + k * 0.07, 1.35 + Math.cos(k * 1.7) * 0.07); l.scale.set(0.8, 1.5, 0.6); }
  add(g, RB(0.3, 0.32, 0.3, 0.05), clayMat('#5b44c4'), 1.25, 0.16, 1.2);

  return {
    group: g, lamp, drawClock, duvetFlat, duvetUp, pillow, curtains, motes, moon, hemi, key,
    setLamp(v) { lamp.intensity = 2.2 * v; shadeMat.emissiveIntensity = 0.06 + 1.14 * v; key.intensity = 2.5 + 3.5 * v; halo.material.opacity = v; },
    tick(t) { motes.update(t); curtains.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.8 + i) * 0.025; }); },
  };
}

// ---------- bright daytime flashback set ----------
export function makeDaySet() {
  const g = new THREE.Group();
  const floor = add(g, new THREE.PlaneGeometry(16, 12), clayMat('#5a5f9a'), 0, 0, 0, false); floor.rotation.x = -Math.PI / 2;
  const wall = add(g, new THREE.PlaneGeometry(16, 6), clayMat('#4656a8'), 0, 3, -1.6, false);
  // road stripe + pavement
  add(g, RB(16, 0.04, 0.5, 0.01), clayMat('#f6efe2'), 0, 0.02, -1.1);
  // sunny window + clouds
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(320, 200, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5b4fc4'); gr.addColorStop(0.6, '#e88a5a'); gr.addColorStop(1, '#ffc46b'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff0c0'; c.beginPath(); c.arc(w * 0.78, h * 0.62, 30, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,214,170,0.85)'; for (const [x, y] of [[60, 70], [150, 110], [220, 60]]) { for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + k * 14, y - (k % 2) * 8, 16, 0, 7); c.fill(); } }
  }).tex }));
  sky.position.set(-0.4, 1.7, -1.58); g.add(sky);
  add(g, RB(1.72, 0.08, 0.06, 0.02), clayMat('#F5B544'), -0.4, 1.17, -1.56);
  add(g, RB(1.72, 0.08, 0.06, 0.02), clayMat('#F5B544'), -0.4, 2.23, -1.56);
  // plants, bus stop sign, bench
  for (const [x, z, s] of [[-1.8, -1.1, 1], [1.9, -1.2, 1.2]]) {
    add(g, new THREE.CylinderGeometry(0.12 * s, 0.09 * s, 0.2 * s, 16), clayMat('#d98a3a'), x, 0.1 * s, z);
    for (let k = 0; k < 5; k++) { const l = add(g, new THREE.SphereGeometry(0.1 * s, 16, 12), clayMat('#2f8f6a'), x + Math.sin(k * 1.3) * 0.08 * s, 0.32 * s + k * 0.06 * s, z + Math.cos(k * 1.3) * 0.05); l.scale.set(1, 1.4, 0.7); }
  }
  add(g, new THREE.CylinderGeometry(0.025, 0.025, 1.3, 12), clayMat('#4a4a5a'), 1.25, 0.65, -1.15);
  const sign = add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.04, 28), clayMat('#2f5bd3'), 1.25, 1.35, -1.15); sign.rotation.x = Math.PI / 2;
  add(g, RB(0.7, 0.06, 0.25, 0.02), clayMat('#F5B544'), 0.6, 0.3, -1.2);
  for (const x of [0.32, 0.88]) add(g, RB(0.05, 0.3, 0.2, 0.01), clayMat('#4a4a5a'), x, 0.15, -1.2);
  // phone prop (to be parented to a hand)
  const phone = new THREE.Group();
  add(phone, RB(0.06, 0.11, 0.012, 0.008), clayMat('#222034'));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.09), new THREE.MeshBasicMaterial({ color: '#8fe8ff', toneMapped: false })); scr.position.z = 0.007; phone.add(scr);

  const sun = new THREE.DirectionalLight('#ffc27a', 3.6); sun.position.set(2, 4, 3); sun.target.position.set(0, 0.5, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight('#b8c4ff', '#8a5a40', 1.5));
  const rim = new THREE.DirectionalLight('#4FE3FF', 0.8); rim.position.set(-2, 2, -2); g.add(rim);
  const motes = makeMotes(60, [-2, 2, 0.3, 2, -1.2, 1], '#ffffff', 6); g.add(motes);
  return { group: g, phone, tick(t) { motes.update(t); } };
}

// ---------- lab set ----------
export function makeLab() {
  const g = new THREE.Group();
  const floor = add(g, new THREE.PlaneGeometry(12, 12), clayMat('#28305e'), 0, 0, 0, false); floor.rotation.x = -Math.PI / 2;
  const wall = add(g, new THREE.PlaneGeometry(12, 6), clayMat('#1B2A5C'), 0, 3, -1.4, false);
  // tiles
  for (let i = -8; i < 8; i++) add(g, new THREE.BoxGeometry(0.01, 6, 0.005), clayMat('#24387a'), i * 0.3, 3, -1.39, false);
  // bench
  add(g, RB(2.4, 0.08, 0.7, 0.02), clayMat('#F2F0EA'), 0, 0.62, -0.55);
  add(g, RB(2.3, 0.56, 0.6, 0.03), clayMat('#5b44c4'), 0, 0.3, -0.58);
  // microscope
  const mic = new THREE.Group(); mic.position.set(0.05, 0.66, -0.4); g.add(mic);
  add(mic, RB(0.22, 0.04, 0.18, 0.015), clayMat('#3a3f55'), 0, 0.02, 0);
  add(mic, RB(0.05, 0.3, 0.06, 0.015), clayMat('#3a3f55'), 0, 0.17, -0.06).rotation.x = 0.25;
  const tube = add(mic, new THREE.CylinderGeometry(0.03, 0.035, 0.2, 18), clayMat('#f2f0ea'), 0, 0.3, 0.0); tube.rotation.x = -0.5;
  add(mic, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 14), clayMat('#3a3f55'), 0, 0.4, 0.06).rotation.x = -0.5;
  add(mic, RB(0.14, 0.015, 0.12, 0.005), clayMat('#cfd6ff'), 0, 0.12, 0.03);
  // flasks with glowing cyan fluid
  const fluid = new THREE.MeshStandardMaterial({ color: '#4FE3FF', emissive: '#4FE3FF', emissiveIntensity: 0.9, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: '#dff6ff', roughness: 0.1, transparent: true, opacity: 0.35 });
  for (const [x, s] of [[-0.7, 1], [-0.5, 0.8], [0.7, 1.1], [0.9, 0.7]]) {
    add(g, new THREE.SphereGeometry(0.07 * s, 20, 16), glass, x, 0.72 + 0.06 * s, -0.6, false);
    add(g, new THREE.SphereGeometry(0.058 * s, 20, 16), fluid, x, 0.71 + 0.05 * s, -0.6, false);
    add(g, new THREE.CylinderGeometry(0.018 * s, 0.018 * s, 0.1 * s, 12), glass, x, 0.8 + 0.1 * s, -0.6, false);
  }
  // brain poster
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#0B1530'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff8fb1'; c.lineWidth = 6;
    c.beginPath(); c.ellipse(w / 2, h / 2, 90, 70, 0, 0, 7); c.stroke();
    for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(w / 2 - 60 + k * 20, h / 2 + Math.sin(k) * 15, 22, 0.5, 2.6); c.stroke(); }
    c.fillStyle = '#F5B544'; c.font = 'bold 26px "DejaVu Serif"'; c.textAlign = 'center'; c.fillText('BRAIN', w / 2, h - 22);
  }).tex }));
  poster.position.set(-0.85, 1.55, -1.38); g.add(poster);
  const key = new THREE.SpotLight('#ffd7a0', 9, 8, 0.65, 0.5, 1.2); key.position.set(1.2, 2.8, 2.0); key.target.position.set(0, 0.7, -0.2);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); g.add(key, key.target);
  g.add(new THREE.HemisphereLight('#8fa8ff', '#3a2a4a', 0.9));
  const cy = new THREE.PointLight('#4FE3FF', 1.2, 2.5); cy.position.set(0, 0.9, -0.4); g.add(cy);
  const motes = makeMotes(50, [-1.5, 1.5, 0.3, 1.8, -1, 1], '#e8fbff', 9); g.add(motes);
  return { group: g, fluid, tick(t) { motes.update(t); fluid.emissiveIntensity = 0.75 + 0.25 * Math.sin(t * 3); } };
}

// ---------- grey "waste" puffs that pop out of the head ----------
export function makePuffs(maxPuffs = 6, per = 12) {
  const group = new THREE.Group();
  const mat = clayMat('#8d8279', { roughness: 0.95 });
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const r = rng(77); const balls = [];
  for (let p = 0; p < maxPuffs; p++) for (let i = 0; i < per; i++) {
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.visible = false; group.add(m);
    const a = r() * Math.PI * 2, el = 0.3 + r() * 1.1;
    balls.push({ m, p, dir: new THREE.Vector3(Math.cos(a) * Math.sin(el), Math.cos(el) * 0.9 + 0.3, Math.sin(a) * Math.sin(el)), size: 0.012 + r() * 0.02, spin: r() * 6 });
  }
  // shots: list of [t0, worldPos]
  function update(t, shots) {
    for (const b of balls) {
      const s = shots[b.p]; b.m.visible = false; if (!s) continue;
      const age = t - s[0]; if (age < 0 || age > 1.6) continue;
      const k = easeOut(clamp(age / 0.6));
      b.m.position.copy(s[1]).addScaledVector(b.dir, 0.18 * k + 0.05 * age); b.m.position.y += 0.06 * age;
      const sc = b.size * (age < 0.12 ? age / 0.12 : 1) * (1 - clamp((age - 1.0) / 0.6));
      b.m.scale.setScalar(Math.max(sc, 1e-4)); b.m.rotation.set(b.spin * age, b.spin, 0); b.m.visible = sc > 1e-4;
    }
  }
  return { group, update };
}
