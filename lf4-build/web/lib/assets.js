// Moonlit Clay assets for Night Shift Brain.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, clamp } from './engine.js';

const clay = (color, rough = 0.82, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0, ...extra });

// ---------- value noise (deterministic) ----------
const PERM = (() => { const r = rng(1234); const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return p.concat(p); })();
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function grad(h, x, y, z) { const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
export function noise3(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = PERM[X] + Y, AA = PERM[A] + Z, AB = PERM[A + 1] + Z, B = PERM[X + 1] + Y, BA = PERM[B] + Z, BB = PERM[B + 1] + Z;
  const L = (a, b, t) => a + t * (b - a);
  return L(L(L(grad(PERM[AA] & 15, x, y, z), grad(PERM[BA] & 15, x - 1, y, z), u),
    L(grad(PERM[AB] & 15, x, y - 1, z), grad(PERM[BB] & 15, x - 1, y - 1, z), u), v),
  L(L(grad(PERM[AA + 1] & 15, x, y, z - 1), grad(PERM[BA + 1] & 15, x - 1, y, z - 1), u),
    L(grad(PERM[AB + 1] & 15, x, y - 1, z - 1), grad(PERM[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w);
}

// ---------- canvas textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, canvas: c };
}
export function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }).tex;
}

// ---------- bedroom ----------
export function makeBedroom() {
  const room = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), clay('#1a2142', 0.9));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), clay('#1c2a5e', 0.95));
  back.position.set(0, 3, -2.2); back.receiveShadow = true; room.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), clay('#18224d', 0.95));
  side.rotation.y = Math.PI / 2; side.position.set(-3.2, 3, 0); side.receiveShadow = true; room.add(side);

  // window on back wall with moon
  const win = new THREE.Group(); win.position.set(1.3, 2.1, -2.18);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.3, 0.08, 3, 0.03), clay('#2a3a78'));
  win.add(frame);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.16),
    new THREE.MeshBasicMaterial({ map: canvasTex(256, 220, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b4fa8'); gr.addColorStop(1, '#14275f');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = rng(5); g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r() * w, r() * h * 0.8, r() * 1.4 + 0.3, 0, 7); g.fill(); }
      const m = g.createRadialGradient(w * 0.7, h * 0.3, 2, w * 0.7, h * 0.3, 60);
      m.addColorStop(0, '#fffbe8'); m.addColorStop(0.35, '#f4f1dc'); m.addColorStop(0.4, 'rgba(190,210,255,0.35)'); m.addColorStop(1, 'rgba(190,210,255,0)');
      g.fillStyle = m; g.fillRect(0, 0, w, h);
    }).tex }));
  sky.position.z = 0.045; win.add(sky);
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.06), clay('#2a3a78')); barV.position.z = 0.05; win.add(barV);
  const barH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.06), clay('#2a3a78')); barH.position.z = 0.05; win.add(barH);
  room.add(win);

  // bed (head at -x)
  const bed = new THREE.Group();
  const frameB = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.35, 1.25, 4, 0.08), clay('#6b4a35', 0.7));
  frameB.position.y = 0.3; frameB.castShadow = frameB.receiveShadow = true; bed.add(frameB);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.0, 1.3, 4, 0.06), clay('#6b4a35', 0.7));
  head.position.set(-1.18, 0.75, 0); head.castShadow = true; bed.add(head);
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.22, 1.12, 5, 0.09), clay('#e9e4da', 0.9));
  mattress.position.y = 0.56; mattress.castShadow = mattress.receiveShadow = true; bed.add(mattress);
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.16, 0.8, 6, 0.08), clay('#f4f1ea', 0.9));
  pillow.position.set(-0.82, 0.73, 0); pillow.castShadow = pillow.receiveShadow = true; bed.add(pillow);
  room.add(bed);

  // nightstand, lamp, clock
  const stand = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.6, 0.5, 4, 0.05), clay('#5a3e2c', 0.7));
  stand.position.set(-1.65, 0.3, -0.55); stand.castShadow = stand.receiveShadow = true; room.add(stand);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.32, 20), clay('#d8c9a8', 0.6));
  lampBase.position.set(-1.72, 0.76, -0.62); room.add(lampBase);
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#f3d9a0', emissive: '#F5B544', emissiveIntensity: 1.2, roughness: 0.8, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 24, 1, true), shadeMat);
  shade.position.set(-1.72, 1.0, -0.62); room.add(shade);
  const lamp = new THREE.PointLight('#ffb35c', 3.0, 6, 1.6); lamp.position.set(-1.72, 0.98, -0.5); lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512); room.add(lamp);

  const clockCv = canvasTex(256, 100, () => {});
  const drawClock = (text, color = '#FF4D5E') => {
    const c = clockCv.canvas, g = c.getContext('2d');
    g.fillStyle = '#0a0a12'; g.fillRect(0, 0, c.width, c.height);
    g.font = 'bold 70px "DejaVu Sans Mono"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2 + 4);
    clockCv.tex.needsUpdate = true;
  };
  drawClock('11:58');
  const clockBody = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.13, 0.1, 3, 0.02), clay('#222', 0.5));
  clockBody.position.set(-1.52, 0.67, -0.42); clockBody.rotation.y = 0.5; room.add(clockBody);
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), new THREE.MeshBasicMaterial({ map: clockCv.tex, toneMapped: false }));
  clockFace.position.set(0, 0, 0.051); clockBody.add(clockFace);
  const clockGlow = new THREE.PointLight('#ff4d5e', 0.25, 1.2); clockGlow.position.set(-1.45, 0.72, -0.3); room.add(clockGlow);

  // lights
  const moon = new THREE.DirectionalLight('#8fb0ff', 1.6); moon.position.set(2.5, 4, 1.5); moon.target.position.set(-0.5, 0.5, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.camera.left = -3; moon.shadow.camera.right = 3;
  moon.shadow.camera.top = 3; moon.shadow.camera.bottom = -3; moon.shadow.bias = -0.0008; moon.shadow.radius = 4;
  room.add(moon, moon.target);
  const amb = new THREE.HemisphereLight('#6d84d6', '#141c3d', 0.9); room.add(amb);
  const key = new THREE.SpotLight('#cfdcff', 9, 7, 0.55, 0.6, 1.2); key.position.set(0.6, 3.2, 1.6); key.target.position.set(-0.85, 0.85, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); room.add(key, key.target);
  const rim = new THREE.DirectionalLight('#4FE3FF', 0.35); rim.position.set(-3, 2, 3); room.add(rim);

  return {
    group: room, lamp, shadeMat, drawClock, moon, amb,
    setLamp(v) { lamp.intensity = 3.0 * v; shadeMat.emissiveIntensity = 0.05 + 1.15 * v; },
  };
}

// ---------- sleeper (clay mascot "You") ----------
export function makeSleeper() {
  const s = new THREE.Group();
  const skin = clay('#dfa47c', 0.72), hair = clay('#2b1d16', 0.85), pj = clay('#24346e', 0.88);
  // body under blanket
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), clay('#24346e', 0.92));
  body.scale.set(0.82, 0.16, 0.36); body.position.set(0.15, 0.72, 0); body.castShadow = body.receiveShadow = true; s.add(body);
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.12, 1.14, 6, 0.06), clay('#2c3f86', 0.95));
  blanket.position.set(0.2, 0.72, 0); blanket.castShadow = blanket.receiveShadow = true; s.add(blanket);
  const fold = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.14, 1.16, 4, 0.06), clay('#f0ece2', 0.9));
  fold.position.set(-0.6, 0.76, 0); fold.castShadow = true; s.add(fold);
  // shoulders + crescent patch
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 16), pj);
  shoulders.rotation.x = Math.PI / 2; shoulders.position.set(-0.72, 0.78, 0); s.add(shoulders);
  const patch = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 24, Math.PI * 1.3),
    new THREE.MeshStandardMaterial({ color: '#F5B544', emissive: '#F5B544', emissiveIntensity: 0.6 }));
  patch.position.set(-0.7, 0.9, 0.15); patch.rotation.set(-Math.PI / 2, 0, 0.6); s.add(patch);

  // head (lying on back, face up toward +y, crown toward -x)
  const headG = new THREE.Group(); headG.position.set(-0.9, 0.95, 0); s.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 36), skin);
  head.scale.set(1.08, 1.0, 1.0); head.castShadow = true; headG.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.212, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hairCap.rotation.z = Math.PI / 2 + 0.25; hairCap.position.x = -0.015; hairCap.scale.set(1.08, 1.04, 1.04); headG.add(hairCap);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 16), skin); nose.position.set(0.06, 0.195, 0); headG.add(nose);
  for (const z of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), skin); ear.scale.set(0.6, 1, 0.5);
    ear.position.set(-0.01, 0.0, 0.2 * z); headG.add(ear);
  }
  // eyes: closed arcs + open variant
  const lidMat = clay('#3a2418', 0.6);
  const closed = new THREE.Group(), open = new THREE.Group(); headG.add(closed, open);
  for (const z of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 20, Math.PI), lidMat);
    arc.position.set(0.0, 0.192, 0.075 * z); arc.rotation.set(-Math.PI / 2, 0, Math.PI / 2); closed.add(arc);
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.048, 24, 18), clay('#fbfaf6', 0.4)); white.scale.set(1, 0.55, 1);
    white.position.set(0.0, 0.18, 0.075 * z); open.add(white);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), clay('#1a1410', 0.3)); pupil.position.set(0.0, 0.205, 0.075 * z); open.add(pupil);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.05, 4, 8), hair); brow.rotation.x = Math.PI / 2;
    brow.position.set(-0.06, 0.18, 0.075 * z); headG.add(brow);
  }
  open.visible = false;
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 16, Math.PI), lidMat);
  mouth.position.set(0.12, 0.17, 0); mouth.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); headG.add(mouth);

  s.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group: s, headG, body, blanket,
    setEyes(isOpen) { open.visible = isOpen; closed.visible = !isOpen; },
    breathe(t, rate = 0.25) { const k = Math.sin(t * Math.PI * 2 * rate); body.scale.y = 0.16 + 0.012 * k; blanket.position.y = 0.72 + 0.008 * k; },
  };
}

// ---------- the Night Brain ----------
const brainVS = /* glsl */`
  attribute float aRidge;
  varying vec3 vN; varying vec3 vP; varying vec3 vWorld; varying float vRidge;
  void main(){
    vN = normalize(normalMatrix * normal);
    vP = position; vRidge = aRidge;
    vec4 wp = modelMatrix * vec4(position,1.0); vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const brainFS = /* glsl */`
  uniform float uDirt, uWave, uWaveW, uWaveOn, uTime, uGlow, uRedTint;
  varying vec3 vN; varying vec3 vP; varying vec3 vWorld; varying float vRidge;
  void main(){
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 N = normalize(vN);
    float fres = pow(1.0 - abs(dot(N, V)), 2.2);
    // glass Night Brain: violet-blue glass, cyan crown glow; "dirt" clouds it murky
    vec3 clean = mix(vec3(0.30,0.16,0.85), vec3(0.12,0.34,0.95), smoothstep(-0.6,0.8,vP.y));
    vec3 dirty = mix(vec3(0.30,0.26,0.40), vec3(0.36,0.36,0.24), smoothstep(-0.2,0.9,vP.y)*0.6);
    float wave = uWaveOn * exp(-pow((vP.z - uWave)/uWaveW, 2.0));
    float dirt = uDirt;
    vec3 base = mix(clean, dirty, dirt*0.6);
    float diff = 0.5 + 0.5*max(dot(N, normalize(vec3(0.3,1.0,0.6))),0.0);
    float sulcus = mix(0.45, 1.0, smoothstep(0.0,0.55,vRidge));
    vec3 col = base * diff * sulcus * 0.75;
    float crown = smoothstep(0.35, 0.95, vP.y) * (1.0 - dirt*0.7);
    col += vec3(0.31,0.89,1.0) * crown * (0.55 + 0.25*sin(uTime*2.0));
    col += mix(vec3(0.45,0.38,1.0), vec3(0.42,0.40,0.45), dirt) * fres * (0.55 + uGlow*0.4);
    float spec = pow(max(dot(reflect(-V, N), normalize(vec3(0.4,0.9,0.5))),0.0), 40.0);
    col += vec3(0.8,0.9,1.0) * spec * 0.3;
    col += vec3(0.35,0.9,1.0) * wave * 1.3;
    col = mix(col, col*vec3(1.4,0.5,0.55), uRedTint);
    float alpha = mix(0.42, 0.8, dirt) + 0.45*fres + wave*0.2;
    gl_FragColor = vec4(col, clamp(alpha,0.0,1.0));
  }`;

export function makeBrain() {
  const geo = new THREE.SphereGeometry(1, 180, 140);
  const pos = geo.attributes.position, n = pos.count;
  const ridge = new Float32Array(n);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i);
    // gyri pattern
    const p = v.clone().multiplyScalar(4.6);
    const w = noise3(p.x * 0.35 + 7, p.y * 0.35, p.z * 0.35) * 2.2;
    const r1 = 1 - Math.abs(noise3(p.x + w, p.y + w * 0.7, p.z - w));
    const r2 = 1 - Math.abs(noise3(p.x * 2.1 - w, p.y * 2.1 + 3, p.z * 2.1 + w));
    const rr = clamp(Math.pow(clamp(r1), 2.2) * 0.8 + Math.pow(clamp(r2), 3) * 0.25);
    ridge[i] = rr;
    let d = 1 + 0.07 * rr;
    // longitudinal fissure (x ~ 0, upper half)
    const fis = Math.exp(-Math.pow(v.x / 0.07, 2)) * clamp((v.y + 0.25) / 0.6);
    d -= 0.16 * fis; ridge[i] *= 1 - 0.7 * fis;
    // flatten underside a little, temporal bulge low-front
    let x = v.x * 0.8, y = v.y * 0.7, z = v.z * 1.02;
    if (y < -0.25) y = -0.25 + (y + 0.25) * 0.65;
    const temporal = Math.exp(-Math.pow((v.y + 0.35) / 0.25, 2)) * Math.exp(-Math.pow((v.z - 0.15) / 0.5, 2));
    x *= 1 + 0.12 * temporal;
    pos.setXYZ(i, x * d, y * d, z * d);
  }
  geo.setAttribute('aRidge', new THREE.BufferAttribute(ridge, 1));
  geo.computeVertexNormals();
  const uniforms = { uDirt: { value: 1 }, uWave: { value: -3 }, uWaveW: { value: 0.18 }, uWaveOn: { value: 0 }, uTime: { value: 0 }, uGlow: { value: 0 }, uRedTint: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: brainVS, fragmentShader: brainFS, transparent: true, depthWrite: true });
  const group = new THREE.Group();
  const cortex = new THREE.Mesh(geo, mat); group.add(cortex);
  // cerebellum + stem
  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 32), mat); cere.scale.set(1.3, 0.6, 0.9); cere.position.set(0, -0.32, -0.72); group.add(cere);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.6, 24), mat); stem.position.set(0, -0.55, -0.42); stem.rotation.x = 0.35; group.add(stem);
  // inner glow core
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex('rgba(90,170,255,0.7)', 'rgba(90,170,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  core.scale.set(2.6, 2.2, 1); group.add(core);
  // tiny amber particle "neurons" inside the glass
  { const r = rng(17), n = 260, pp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const th = r() * 6.283, ph = Math.acos(2 * r() - 1), rr = Math.cbrt(r()) * 0.82;
      pp[i * 3] = Math.sin(ph) * Math.cos(th) * rr * 0.78; pp[i * 3 + 1] = Math.cos(ph) * rr * 0.62; pp[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * rr * 0.95; }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const neurons = new THREE.Points(gg, new THREE.PointsMaterial({ color: '#F5B544', size: 0.035, map: radialTex('rgba(255,220,140,1)', 'rgba(245,181,68,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    group.add(neurons); group.userData.neurons = neurons; }
  // thin cyan wave line behind the brain
  { const n = 160, lp = new Float32Array(n * 3); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#4FE3FF', transparent: true, opacity: 0.8 }));
    line.position.z = -1.4; group.add(line);
    group.userData.waveLine = (t, amp = 1) => { for (let i = 0; i < n; i++) { const x = -3 + 6 * i / (n - 1);
      lp[i * 3] = x; lp[i * 3 + 1] = 0.05 + amp * 0.14 * Math.sin(x * 3.2 - t * 2.2) * Math.exp(-x * x * 0.25); lp[i * 3 + 2] = 0; } lg.attributes.position.needsUpdate = true; };
    group.userData.waveLine(0); }
  return { group, uniforms, core, setDirt(d) { uniforms.uDirt.value = d; core.material.opacity = 0.03 + 0.1 * (1 - d); } };
}

// ---------- waste specks around/inside the brain ----------
export function makeSpecks(count = 320, seed = 11) {
  const r = rng(seed);
  const geo = new THREE.IcosahedronGeometry(0.034, 1);
  const mat = new THREE.MeshStandardMaterial({ color: '#7a6a5a', roughness: 0.9, flatShading: true, transparent: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const data = [];
  for (let i = 0; i < count; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), rad = 0.98 + r() * 0.28;
    const p = new THREE.Vector3(Math.sin(ph) * Math.cos(th) * 0.8, Math.cos(ph) * 0.65, Math.sin(ph) * Math.sin(th)).multiplyScalar(rad);
    data.push({ p, appear: r(), size: 0.6 + r() * 1.3, spin: new THREE.Vector3(r(), r(), r()), drift: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.06) });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), tp = new THREE.Vector3();
  // fill: 0..1 how many have appeared; waveZ: wave front (specks with z > waveZ are swept); t: time
  function update(t, fill, waveZ = -99, sweep = 1.6) {
    for (let i = 0; i < count; i++) {
      const d = data[i];
      let s = clamp((fill - d.appear) / 0.08) * d.size;
      tp.copy(d.p).addScaledVector(d.drift, Math.sin(t * 0.7 + i));
      const past = d.p.z - waveZ; // >0 means wave already passed (wave moves toward -z)
      if (past > 0) { const k = clamp(past / sweep); tp.z -= k * 1.4; tp.y += k * 0.3; s *= 1 - k; }
      e.set(d.spin.x * t, d.spin.y * t, d.spin.z * t); q.setFromEuler(e); sc.setScalar(Math.max(s, 0.0001));
      m.compose(tp, q, sc); mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);
  return { mesh, update };
}

// cyan wave sheet that sweeps along z
export function makeWaveSheet() {
  const tex = radialTex('rgba(150,240,255,1)', 'rgba(79,227,255,0)');
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  return sheet;
}

// background dust/stars for "inside the head" shots
export function makeVoid(count = 500, seed = 3) {
  const r = rng(seed); const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { pos[i * 3] = (r() - 0.5) * 14; pos[i * 3 + 1] = (r() - 0.5) * 9; pos[i * 3 + 2] = -2 - r() * 8; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#7fa6ff', size: 0.03, transparent: true, opacity: 0.6, depthWrite: false }));
}
