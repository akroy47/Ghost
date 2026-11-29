// LF4 cold open (0:00–0:35.2) — rigged clay character, constant motion. Timings from silencedetect on lf4-00-coldopen.mp3.
import { PAL, clamp, lerp, smooth, easeInOut, easeOut, hud } from '../lib/engine.js';
import { makeBrain, makeSpecks, makeWaveSheet, makeVoid } from '../lib/assets.js';
import { makeCharacter, mixPose, onTwos, blinkAt, clayMat, LOOK } from '../lib/character.js';
import { makeKidBedroom, makeDaySet, makeLab, makePuffs } from '../lib/sets.js';

const T = {
  dirty: 0.0, thought: 2.76, word: 4.37, step: 5.85, trash: 7.15, bins: 9.92, trucks: 11.98, nowhere: 13.31,
  tonight: 14.7, strange: 16.66, fluid: 18.76, scientists: 23.8, y2024: 27.0, backwards: 30.2, inside: 32.08, end: 35.16,
};
const DAY_X = 20, LAB_X = 40, BRAIN_X = 60;
const back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const wob = (t, f = 1, a = 1) => Math.sin(t * f) * a;

export async function build({ THREE, scene, camera, bloom }) {
  // ---- sets ----
  const room = makeKidBedroom(); scene.add(room.group);
  const day = makeDaySet(); day.group.position.x = DAY_X; scene.add(day.group); scene.add(day.phone);
  const lab = makeLab(); lab.group.position.x = LAB_X; scene.add(lab.group);
  const brainWorld = new THREE.Group(); brainWorld.position.set(BRAIN_X, 0, 0); scene.add(brainWorld);
  const brain = makeBrain(); brainWorld.add(brain.group);
  const specks = makeSpecks(340); brainWorld.add(specks.mesh);
  const sheet = makeWaveSheet(); brainWorld.add(sheet);
  brainWorld.add(makeVoid());
  const bl1 = new THREE.DirectionalLight('#bcd2ff', 1.4); bl1.position.set(2, 3, 2); brainWorld.add(bl1);
  brainWorld.add(new THREE.AmbientLight('#4a5a9a', 0.8));
  const pinkL = new THREE.PointLight('#ff7fb0', 6, 8, 1.5); pinkL.position.set(-2, 1.2, 2.2); brainWorld.add(pinkL);
  const violL = new THREE.PointLight('#9b6bff', 5, 8, 1.5); violL.position.set(2.2, -0.8, 1.5); brainWorld.add(violL);
  specks.mesh.material.color.set('#8a9a3a'); specks.mesh.material.emissive = new THREE.Color('#2a3300');
  const puffs = makePuffs(6, 12); scene.add(puffs.group);

  // ---- cast ----
  const you = makeCharacter(); scene.add(you.root);
  const sci = makeCharacter({ ...LOOK, skin: '#b8754f', cheek: '#e0806a', hair: '#141018', iris: '#2a1a10', pj: '#f4f2ee', pjDark: '#e4e2dc',
    stripe: '#4FE3FF', moon: '#ff4d5e', sock: '#3a3f55', lip: '#8a3b35' });
  scene.add(sci.root);
  { // glasses + bun for the scientist
    const rim = clayMat('#1b1b2a', { roughness: 0.4, bumpScale: 0.05 });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 10, 28), rim); r.position.set(0.058 * s, 0.15, 0.168); sci.J.head.add(r); }
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.03, 4, 8), rim); br.rotation.z = Math.PI / 2; br.position.set(0, 0.155, 0.175); sci.J.head.add(br);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 16), clayMat('#141018')); bun.position.set(0, 0.29, -0.09); sci.J.head.add(bun);
  }
  // props
  const bag = new THREE.Group(); scene.add(bag);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 18), clayMat('#5d5f6e', { roughness: 0.5 })); b.scale.set(1, 1.15, 1); b.position.y = -0.1; b.castShadow = true; bag.add(b);
    const k = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 12), clayMat('#5d5f6e')); k.position.y = 0.0; bag.add(k); }
  const board = new THREE.Group(); scene.add(board);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.008), clayMat('#c98a4a')); board.add(b);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.12), new THREE.MeshStandardMaterial({ color: '#fbf8f2' })); p.position.z = 0.005; board.add(p); }

  const bgRoom = new THREE.Color('#0d2a3a'), bgDay = new THREE.Color('#ffd166'), bgLab = new THREE.Color('#4fbfa8'), bgBrain = new THREE.Color('#060b1c');
  const v = new THREE.Vector3(), w = new THREE.Vector3(), headP = new THREE.Vector3(), handP = new THREE.Vector3();

  function show(which) {
    room.group.visible = which === 'room'; day.group.visible = which === 'day'; lab.group.visible = which === 'lab'; brainWorld.visible = which === 'brain';
    you.root.visible = which === 'room' || which === 'day'; sci.root.visible = which === 'lab';
    day.phone.visible = false; bag.visible = false; board.visible = false;
    scene.background = { room: bgRoom, day: bgDay, lab: bgLab, brain: bgBrain }[which];
  }
  function cam(eye, look, fov = 35, roll = 0) {
    camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(eye);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(look);
  }
  function brainShot(orbit, dist, height, fov = 32, roll = 0) {
    show('brain'); const c = brainWorld.position;
    cam(v.set(c.x + Math.sin(orbit) * dist, c.y + height, c.z + Math.cos(orbit) * dist), w.set(c.x, c.y - 0.05, c.z), fov, roll);
  }
  const headOf = (ch) => { ch.root.updateMatrixWorld(true); return ch.J.head.localToWorld(headP.set(0, 0.13, 0.05)); };
  const handOf = (ch, side = 'R') => { ch.root.updateMatrixWorld(true); return ch.J['wrist' + side].localToWorld(handP.set(0, -0.04, 0)); };

  // ---- poses ----
  const IDLE = { shoulderL: [0, 0, -0.14], shoulderR: [0, 0, 0.14], elbowL: [-0.25, 0, 0], elbowR: [-0.25, 0, 0] };
  const SIT = { ...IDLE, thighL: [-1.5, 0, 0.05], thighR: [-1.5, 0, -0.05], kneeL: [1.45, 0, 0], kneeR: [1.45, 0, 0], shoulderL: [-0.3, 0, -0.25], shoulderR: [-0.3, 0, 0.25], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0] };
  const STRETCH = { ...SIT, shoulderL: [0, 0, -2.7], shoulderR: [0, 0, 2.7], elbowL: [0, 0, -0.3], elbowR: [0, 0, 0.3], spine: [-0.12, 0, 0], neck: [-0.25, 0, 0] };
  const REACH = { ...SIT, spine: [0, 0, -0.32], shoulderR: [-0.35, 0, 1.45], elbowR: [-0.15, 0, 0.1], head: [0, 0.55, 0.1], shoulderL: [-0.2, 0, -0.5] };
  const FLOP = { ...SIT, spine: [-1.4, 0, 0], thighL: [-1.75, 0, 0.12], thighR: [-1.75, 0, -0.12], kneeL: [1.2, 0, 0], kneeR: [1.2, 0, 0], shoulderL: [-2.6, 0, -0.5], shoulderR: [-2.6, 0, 0.5], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] };
  const THINK = { ...IDLE, shoulderR: [-1.05, 0, 0.25], elbowR: [-2.25, 0, -0.25], wristR: [0.3, 0, 0], shoulderL: [-0.55, 0, -0.1], elbowL: [-1.6, 0, 0.7], head: [-0.15, 0, 0.18] };
  const PHONE = { ...IDLE, shoulderL: [-0.75, 0, -0.05], shoulderR: [-0.75, 0, 0.05], elbowL: [-1.15, 0, 0.35], elbowR: [-1.15, 0, -0.35], head: [0.42, 0, 0], neck: [0.15, 0, 0] };
  const HOLD = { ...IDLE, shoulderR: [-0.25, 0, 0.5], elbowR: [-0.4, 0, 0] };
  const SHRUG = { ...IDLE, shoulderL: [-0.2, 0, -0.75], shoulderR: [-0.2, 0, 0.75], elbowL: [-1.4, -0.5, 0], elbowR: [-1.4, 0.5, 0], head: [0, 0, 0.22], chest: [0, 0, 0] };
  const HUNCH = { ...IDLE, spine: [0.45, 0, 0], neck: [0.3, 0, 0], head: [0.35, 0, 0], shoulderL: [-0.9, 0, -0.1], shoulderR: [-0.9, 0, 0.1], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0] };
  const JOY = { ...IDLE, shoulderL: [0, 0, -2.75], shoulderR: [0, 0, 2.75], elbowL: [0, 0, -0.35], elbowR: [0, 0, 0.35], spine: [-0.1, 0, 0], head: [-0.2, 0, 0] };
  const READ = { ...IDLE, shoulderL: [-0.8, 0, -0.1], elbowL: [-1.1, 0, 0.4], head: [0.3, 0, 0], shoulderR: [0, 0, 0.14] };
  const SCRATCH = { ...READ, shoulderR: [0, 0, 2.55], elbowR: [0, 0, 1.55], head: [0.05, 0, -0.25] };
  const FLAIL = { ...IDLE, shoulderL: [0, 0, -2.2], shoulderR: [0, 0, 2.2], elbowL: [0, 0, -0.9], elbowR: [0, 0, 0.9], spine: [-0.15, 0, 0] };
  const LIE = { ...IDLE, shoulderL: [0, 0, -0.18], shoulderR: [0, 0, 0.18] };
  const SITUP = { ...LIE, spine: [1.45, 0, 0], neck: [-0.15, 0, 0], head: [0.05, 0, 0] };
  const BECKON = { ...SITUP, shoulderR: [-1.25, 0, 0.35], elbowR: [-1.0, 0, 0] };

  const face = (ch, o = {}) => { Object.assign(ch.state, { blink: 0, lid: 0.12, browUp: 0, browAngry: 0, mouthOpen: 0, smile: 0.45, gazeX: 0, gazeY: 0 }, o); ch.applyFace(); };
  const breathe = (p, st, a = 0.025) => ({ ...p, spine: [(p.spine ? p.spine[0] : 0) + a * Math.sin(st * 2.3), p.spine ? p.spine[1] : 0, p.spine ? p.spine[2] : 0] });

  // puff schedule (start time, which character head)
  const PUFFS = [[3.55, 'day'], [5.0, 'day'], [6.2, 'day'], [6.62, 'day'], [7.0, 'day']];

  function update(t) {
    const fx = {}; const st = onTwos(t);
    room.tick(t); day.tick(t); lab.tick(t);
    brain.uniforms.uTime.value = t; bloom.strength = 0.35;
    you.resetPose(); sci.resetPose(); you.root.rotation.set(0, 0, 0); sci.root.rotation.set(0, 0, 0);
    room.duvetFlat.visible = true; room.duvetUp.visible = false;
    room.setLamp(t < 1.45 ? 1 : Math.max(0.0, 1 - (t - 1.45) / 0.08));
    room.drawClock(t < T.tonight ? '11:58' : '12:40');

    // waste/brain state (used by brain shots)
    let fill = 0.12 + 0.18 * smooth(T.thought, T.thought + 0.6, t) + 0.2 * smooth(T.word, T.word + 0.6, t) + 0.2 * smooth(T.step, T.step + 0.6, t) + 0.3 * smooth(T.trash, T.bins, t);
    let dirt = 1, waveZ = -99, waveOn = 0;
    if (t >= T.fluid) { const k = easeInOut(clamp((t - T.fluid) / 4.2)); waveZ = lerp(1.5, -1.6, k); waveOn = 1 - smooth(T.fluid + 3.9, T.fluid + 4.6, t); dirt = lerp(1, 0.08, smooth(T.fluid + 0.4, T.fluid + 4.4, t)); }
    brain.setDirt(dirt); brain.uniforms.uWave.value = waveZ; brain.uniforms.uWaveOn.value = waveOn; brain.uniforms.uGlow.value = 0; brain.uniforms.uRedTint.value = 0;
    specks.update(t, fill, waveZ); sheet.position.set(0, 0, waveZ); sheet.material.opacity = 0.55 * waveOn;
    const puffShots = [];

    if (t < T.thought) {
      // ===== A: sits on the bed, yawns + stretches, clicks the lamp off, flops back. Dive into forehead.
      show('room'); you.root.position.set(0, 0.17, 0.08);
      let p = SIT;
      if (st < 0.95) p = mixPose(SIT, STRETCH, Math.sin(clamp(st / 0.95) * Math.PI));
      else if (st < 1.55) p = mixPose(SIT, REACH, smooth(0.95, 1.25, st) * (1 - smooth(1.45, 1.6, st)));
      if (st >= 1.55) { const k = clamp((st - 1.55) / 0.55); p = mixPose(SIT, FLOP, back(k)); }
      if (st >= 1.55) p.head = [0, 0, 0];
      you.setPose(breathe(p, st));
      const yawn = Math.sin(clamp(st / 0.95) * Math.PI);
      face(you, { mouthOpen: st < 0.95 ? 0.85 * yawn : 0, lid: st < 0.95 ? 0.15 + 0.6 * yawn : st > 1.7 ? 0.55 : 0.15, blink: blinkAt(st, 1),
        gazeX: st > 0.95 && st < 1.5 ? 0.8 : 0, smile: st > 1.7 ? 0.8 : 0.4, browUp: st < 0.95 ? 0.4 * yawn : 0 });
      // camera: slow push, tilt down for the flop, then dive into the forehead
      const k = easeInOut(clamp(t / 2.3));
      const eye = v.set(lerp(0.55, 0.25, k), lerp(1.05, 1.35, k), lerp(2.3, 1.55, k));
      const look = w.set(lerp(0.2, 0.0, k), lerp(0.75, 0.6, k), lerp(0.1, -0.35, k));
      if (t > 2.3) { const h = headOf(you).clone(); const d = easeInOut(clamp((t - 2.3) / 0.46)); eye.lerp(h.clone().add(new THREE.Vector3(0, 0.18, 0.04)), d); look.lerp(h, d); }
      cam(eye, look, lerp(36, 30, k) + 25 * smooth(2.45, 2.76, t));
      fx.fade = Math.max(1 - smooth(0, 0.35, t), smooth(2.62, 2.76, t));
    } else if (t < T.trash) {
      // ===== B/C/D: daytime flashback — thinking, reading, walking; each pops a grey puff of waste.
      show('day'); const lt = st - T.thought;
      if (t < T.word) {
        you.root.position.set(DAY_X - 0.1, 0, 0.1); you.root.rotation.y = 0.25;
        const k = smooth(0, 0.35, lt);
        const p = mixPose(IDLE, THINK, k); p.wristR = [0.3 + 0.15 * Math.sin(st * 9) * k, 0, 0];
        you.setPose(breathe(p, st));
        face(you, { gazeX: -0.6, gazeY: 0.9, browUp: 0.5 + 0.3 * Math.sin(st * 3), smile: 0.1, blink: blinkAt(st, 3), mouthOpen: st > 3.55 && st < 3.85 ? 0.4 : 0 });
        cam(v.set(DAY_X + lerp(0.9, 0.6, lt / 1.6), 1.0, lerp(2.0, 1.75, lt / 1.6)), w.set(DAY_X - 0.05, 0.8, 0), 34);
      } else if (t < T.step) {
        you.root.position.set(DAY_X + 0.2, 0, 0.2); you.root.rotation.y = -0.35;
        const p = PHONE; you.setPose(breathe(p, st));
        face(you, { gazeX: Math.sin(st * 5.5) * 0.7, gazeY: -0.9, lid: 0.3, smile: 0.2 + 0.4 * smooth(4.9, 5.1, st), blink: blinkAt(st, 5) });
        // phone in both hands, screen toward the face
        day.phone.visible = true; const hL = handOf(you, 'L').clone(), hR = handOf(you, 'R').clone();
        day.phone.position.copy(hL.add(hR).multiplyScalar(0.5)).add(v.set(0, 0.04, 0)); day.phone.lookAt(headOf(you));
        cam(v.set(DAY_X + lerp(-0.6, -0.35, (t - T.word) / 1.5), 1.1, 2.0), w.set(DAY_X + 0.15, 0.78, 0.2), 33);
      } else {
        const lw = t - T.step, ph = onTwos(lw) * 8.0, a = 0.55;
        you.root.position.set(DAY_X - 1.0 + lw * 1.15, Math.abs(Math.sin(onTwos(lw) * 8.0)) * 0.025, 0.25); you.root.rotation.y = Math.PI / 2 - 0.25;
        you.setPose({ ...IDLE, thighL: [Math.sin(ph) * a, 0, 0], thighR: [-Math.sin(ph) * a, 0, 0], kneeL: [Math.max(0, -Math.sin(ph)) * 0.9, 0, 0], kneeR: [Math.max(0, Math.sin(ph)) * 0.9, 0, 0],
          shoulderL: [-Math.sin(ph) * 0.5, 0, -0.14], shoulderR: [Math.sin(ph) * 0.5, 0, 0.14], spine: [0.08, 0, Math.sin(ph) * 0.05], head: [0, -0.5, 0] });
        face(you, { gazeX: -0.8, smile: 0.7, blink: blinkAt(st, 6) });
        const cx = DAY_X - 1.0 + lw * 1.15;
        cam(v.set(cx + 0.2, 0.95, 2.1), w.set(cx + 0.15, 0.7, 0.1), 36);
      }
      const vs = t < T.word ? T.thought : t < T.step ? T.word : T.step;
      for (const [pt] of PUFFS) if (pt >= vs) puffShots.push([pt, headOf(you).clone()]);
      // only puffs that started in the current vignette are meaningful; pass the live head for all
      fx.fade = 1 - smooth(T.thought, T.thought + 0.25, t);
    } else if (t < T.bins) {
      // ===== E: inside the head — waste piling up between the glowing folds
      const lt = t - T.trash;
      brainShot(0.9 + lt * 0.08, lerp(4.2, 3.6, easeInOut(lt / 2.8)), 0.6, 32);
      brain.uniforms.uGlow.value = -0.3 * smooth(T.trash, T.bins, t);
    } else if (t < T.tonight) {
      // ===== F: holding a bag of brain trash — looks left, right, nowhere to put it. Shrug.
      show('day'); bag.visible = true; const lt = st - T.bins;
      you.root.position.set(DAY_X + 0.1, 0, 0.3); you.root.rotation.y = -0.15;
      let p = HOLD, headY = 0;
      if (st < T.trucks) headY = 0.7 * smooth(T.bins, T.bins + 0.3, st) - 1.4 * smooth(T.bins + 1.0, T.bins + 1.4, st);
      else if (st < T.nowhere) headY = -0.7 + 0.7 * smooth(T.trucks + 0.4, T.trucks + 0.8, st);
      const shrug = smooth(T.nowhere, T.nowhere + 0.25, st);
      p = mixPose(HOLD, SHRUG, shrug);
      p.head = [shrug * 0.0, headY * (1 - shrug), shrug * 0.22];
      p.chest = [0, 0, 0]; you.J.chest.position.y = 0.24 + 0.03 * shrug;
      you.setPose(breathe(p, st));
      face(you, { gazeX: headY > 0.2 ? 0.8 : headY < -0.2 ? -0.8 : 0, browUp: 0.3 + 0.6 * shrug, smile: lerp(0.2, -0.4, shrug), mouthOpen: 0.25 * shrug, blink: blinkAt(st, 8) });
      // bag hangs from the hand, drops on the shrug
      const h = handOf(you, 'R').clone(); const drop = smooth(T.nowhere + 0.15, T.nowhere + 0.5, st);
      bag.position.set(h.x, lerp(h.y, 0.1, drop * drop), h.z); bag.rotation.z = Math.sin(st * 4) * 0.15 * (1 - drop);
      cam(v.set(DAY_X + lerp(0.3, -0.2, (t - T.bins) / 4.8), 1.0, lerp(2.2, 1.9, (t - T.bins) / 4.8)), w.set(DAY_X + 0.1, 0.65, 0.3), 36);
      fx.fade = 0;
    } else if (t < T.strange + 1.6) {
      // ===== G: 12:40 AM, fast asleep under the moon duvet; then the camera sinks toward his head
      show('room'); room.duvetFlat.visible = false; room.duvetUp.visible = true; room.setLamp(0);
      you.root.position.set(0, 0.69, 0.05); you.root.rotation.x = -Math.PI / 2;
      const snore = 0.5 + 0.5 * Math.sin(st * 1.9);
      you.setPose(breathe({ ...LIE, head: [0, 0, 0.25] }, st, 0.035));
      room.duvetUp.scale.y = 1 + 0.04 * snore;
      face(you, { lid: 1, mouthOpen: 0.15 + 0.2 * snore, smile: 0.2 });
      const lt = (t - T.tonight) / (T.strange + 1.6 - T.tonight);
      const h = headOf(you).clone();
      const eye = v.set(lerp(0.9, 0.25, easeInOut(lt)), lerp(1.4, 0.95, easeInOut(lt)), lerp(0.9, -0.75, easeInOut(lt)));
      cam(eye, w.copy(h).add(new THREE.Vector3(0, -0.02, 0)), lerp(38, 30, lt) + 30 * smooth(0.85, 1, lt));
      fx.fade = Math.max(1 - smooth(T.tonight, T.tonight + 0.3, t), smooth(T.strange + 1.4, T.strange + 1.6, t));
    } else if (t < T.scientists) {
      // ===== H: the cyan wave floods across the brain and sweeps the waste away
      const lt = t - T.strange;
      brainShot(1.9 - lt * 0.08, 4.1 - lt * 0.06, 0.5, 32);
      brain.uniforms.uGlow.value = 0.3 * smooth(T.strange, T.fluid, t) * (0.5 + 0.5 * Math.sin(t * 6));
      bloom.strength = 0.35 + 0.35 * waveOn;
      fx.fade = 1 - smooth(T.strange + 1.6, T.strange + 1.9, t) + smooth(T.scientists - 0.2, T.scientists, t);
    } else if (t < T.inside) {
      // ===== I/J: the lab. 2012: hunched at the microscope -> leaps for joy. 2024: reads, scratches head -> BACKWARDS (world flips)
      show('lab'); sci.root.position.set(LAB_X + 0.05, 0, 0.12);
      const lt = st - T.scientists;
      let p, f = {};
      if (st < 25.2) { p = breathe(HUNCH, st); f = { gazeY: -1, lid: 0.35, smile: 0.1, browAngry: 0.3 }; }
      else if (st < T.y2024) {
        const k = clamp((st - 25.2) / 0.3); p = mixPose(HUNCH, JOY, back(k));
        const hop = Math.abs(Math.sin((st - 25.2) * 6)) * 0.07 * (1 - smooth(26.4, 27, st));
        sci.root.position.y = hop; p.elbowL = [0, 0, -0.35 - 0.3 * Math.sin(st * 14)]; p.elbowR = [0, 0, 0.35 + 0.3 * Math.sin(st * 14)];
        f = { mouthOpen: 0.7, browUp: 1, smile: 1, lid: 0 };
      } else if (st < T.backwards) {
        board.visible = true;
        const scr = smooth(28.6, 28.9, st);
        p = mixPose(READ, SCRATCH, scr); p.elbowR = [0, 0, (p.elbowR ? p.elbowR[2] : 0) + 0.25 * Math.sin(st * 16) * scr];
        f = { gazeY: -0.6 + 0.6 * scr, gazeX: Math.sin(st * 4) * 0.5 * (1 - scr), browAngry: 0.6 * scr, browUp: 0.4 * scr, smile: lerp(0.3, -0.5, scr), mouthOpen: 0.1 * scr };
      } else {
        board.visible = true;
        const k = smooth(T.backwards, T.backwards + 0.3, st);
        p = mixPose(READ, FLAIL, k); p.elbowL = [0, 0, -0.9 - 0.4 * Math.sin(st * 13)]; p.elbowR = [0, 0, 0.9 + 0.4 * Math.sin(st * 13 + 1)];
        sci.root.position.y = 0.05 * k * Math.abs(Math.sin(st * 7));
        f = { mouthOpen: 0.9 * k, browUp: k, lid: 0, smile: -0.3 };
      }
      sci.setPose(p); face(sci, { blink: blinkAt(st, 4), ...f });
      if (board.visible) { const hL = handOf(sci, 'L'); board.position.copy(hL).add(v.set(0.02, 0.06, 0.04)); board.lookAt(headOf(sci)); board.rotateX(-0.4); }
      // camera
      const flip = easeInOut(smooth(T.backwards, T.backwards + 1.0, t));
      const ct = (t - T.scientists) / (T.inside - T.scientists);
      cam(v.set(LAB_X + lerp(0.9, -0.7, ct), lerp(1.0, 1.15, ct), lerp(2.3, 1.75, ct)), w.set(LAB_X + 0.05, lerp(0.72, 0.85, ct), 0.0), 34, flip * Math.PI);
      const g1 = smooth(T.y2024 + 0.4, T.y2024 + 0.6, t) * (1 - smooth(T.y2024 + 1.2, T.y2024 + 1.6, t));
      const g2 = smooth(T.backwards, T.backwards + 0.12, t) * (1 - smooth(T.backwards + 0.9, T.backwards + 1.3, t));
      fx.glitch = Math.max(g1, g2);
      fx.fade = Math.max(1 - smooth(T.scientists, T.scientists + 0.25, t), smooth(T.inside - 0.15, T.inside, t));
    } else if (t < 33.55) {
      // ===== K: back in bed — he sits up, looks right at us, beckons "come on", camera dives into his head
      show('room'); room.duvetFlat.visible = false; room.duvetUp.visible = true; room.setLamp(0);
      you.root.position.set(0, 0.69, 0.05); you.root.rotation.x = -Math.PI / 2;
      const up = back(clamp((st - T.inside) / 0.45));
      let p = mixPose(LIE, SITUP, up);
      const bk = smooth(32.6, 32.8, st);
      p = mixPose(p, BECKON, bk); p.elbowR = [-1.0 - 0.6 * Math.max(0, Math.sin((st - 32.6) * 11)) * bk, 0, 0];
      you.setPose(p);
      face(you, { lid: lerp(0.9, 0.05, smooth(T.inside + 0.1, T.inside + 0.4, st)), smile: 0.9, browUp: 0.5 * bk, blink: blinkAt(st, 9) });
      const h = headOf(you).clone(); const d = easeInOut(smooth(33.15, 33.55, t));
      const eye = v.set(0.15, 0.95, 1.25).lerp(h.clone().add(new THREE.Vector3(0, 0.02, 0.12)), d);
      cam(eye, w.set(0, 0.82, -0.35).lerp(h, d), 34 + 30 * d);
      fx.fade = Math.max(1 - smooth(T.inside, T.inside + 0.2, t), smooth(33.4, 33.55, t));
    } else {
      // ===== L: through to the glowing, clean brain + title
      const lt = clamp((t - 33.55) / (T.end - 33.55));
      brainShot(1.5 + lt * 0.5, lerp(4.6, 3.6, easeInOut(lt)), lerp(0.45, 0.15, lt), 34);
      brain.setDirt(0.08); brain.uniforms.uGlow.value = 0.4 + 0.3 * Math.sin(t * 2.5);
      const k = clamp((t - 33.55) / 1.6); brain.uniforms.uWave.value = lerp(1.5, -1.6, k); brain.uniforms.uWaveOn.value = Math.sin(k * Math.PI) * 0.7;
      sheet.position.z = brain.uniforms.uWave.value; sheet.material.opacity = 0.4 * Math.sin(k * Math.PI);
      fx.fade = Math.max(1 - smooth(33.55, 33.75, t), smooth(T.end - 0.3, T.end, t));
    }
    puffs.update(st, puffShots);
    return fx;
  }

  function drawHud(g, t, W, H) {
    const s = H / 1080, M = 80 * s;
    if (t < T.thought) {
      const a = smooth(0.15, 0.4, t) * (1 - smooth(2.3, 2.5, t));
      hud.clock(g, '11:58 PM', M, M, 96 * s, a, smooth(0.2, 0.9, t));
      hud.status(g, t < 1.45 ? 'LAMP: ON' : 'LAMP: OFF', M, M + 118 * s, 34 * s, a * smooth(0.5, 0.7, t), t < 1.45 ? PAL.amber : PAL.paper);
    }
    // flashback labels + waste meter
    if (t > T.thought && t < T.trash) {
      const a = smooth(T.thought + 0.2, T.thought + 0.5, t);
      const lbl = t < T.word ? ['2:14 PM', 'THINKING'] : t < T.step ? ['5:37 PM', 'READING'] : ['6:02 PM', 'WALKING'];
      g.save(); g.globalAlpha = 0.85 * a; g.fillStyle = '#0B1530'; g.fillRect(M - 24 * s, M - 20 * s, 520 * s, 150 * s); g.restore();
      hud.clock(g, lbl[0], M, M, 72 * s, a);
      hud.status(g, 'EARLIER TODAY · ' + lbl[1], M, M + 92 * s, 30 * s, a, PAL.paper);
      const fill = 0.12 + 0.18 * smooth(T.thought, T.thought + 0.6, t) + 0.2 * smooth(T.word, T.word + 0.6, t) + 0.2 * smooth(T.step, T.step + 0.6, t);
      meterDark(g, W - M - 440 * s, M + 40 * s, 440 * s, 30 * s, fill, a, 'BRAIN WASTE');
      for (const [pt] of PUFFS) { const k = clamp((t - pt) / 0.9); if (k <= 0 || k >= 1) continue;
        hud.label(g, '+ WASTE', W * 0.62, H * (0.32 - 0.06 * k), 34 * s, Math.sin(k * Math.PI), '#5d5f6e', 'center', 800, 'JetBrains Mono'); }
    }
    if (t > T.trash && t < T.bins) {
      const a = smooth(T.trash + 0.2, T.trash + 0.5, t) * (1 - smooth(T.bins - 0.3, T.bins, t));
      hud.status(g, 'INSIDE YOUR HEAD · CHEMICAL TRASH', M, M, 30 * s, a, PAL.amber);
      const fill = 0.7 + 0.3 * smooth(T.trash, T.bins, t);
      hud.meter(g, M, M + 110 * s, 420 * s, 30 * s, fill, '#8a7a68', a, 'WASTE: BUILDING UP');
    }
    if (t > T.bins && t < T.tonight) {
      const a = smooth(T.bins, T.bins + 0.3, t) * (1 - smooth(T.tonight - 0.3, T.tonight, t));
      const items = [['BINS', T.bins + 0.35], ['TRUCKS', T.trucks + 0.3], ['EXIT', T.nowhere + 0.1]];
      items.forEach(([name, at], i) => {
        const p = smooth(at, at + 0.2, t); if (p <= 0) return;
        const cx = M + 120 * s + i * 230 * s, cy = M + 90 * s;
        g.save(); g.globalAlpha = p * a; g.fillStyle = 'rgba(11,21,48,0.85)'; g.beginPath(); g.arc(cx, cy, 78 * s, 0, 7); g.fill();
        g.strokeStyle = PAL.paper; g.lineWidth = 5 * s; g.lineJoin = 'round'; drawIcon(g, name, cx, cy, 56 * s); g.restore();
        hud.label(g, name, cx, cy + 112 * s, 28 * s, p * a, '#0B1530', 'center', 800, 'JetBrains Mono');
        hud.cross(g, cx, cy, 52 * s, a, smooth(at + 0.2, at + 0.5, t));
      });
    }
    if (t > T.tonight && t < T.strange + 1.4) {
      const a = smooth(T.tonight + 0.2, T.tonight + 0.5, t) * (1 - smooth(T.strange + 1.0, T.strange + 1.4, t));
      hud.clock(g, '12:40 AM', M, M, 96 * s, a);
      hud.status(g, 'STATUS: ASLEEP', M, M + 118 * s, 34 * s, a);
      const z = (t * 0.8) % 1; hud.label(g, 'z', W * 0.56 + z * 60 * s, H * (0.42 - z * 0.12), (40 + z * 30) * s, Math.sin(z * Math.PI) * a, PAL.paper, 'center', 800, 'DejaVu Serif');
    }
    if (t > T.fluid && t < T.scientists - 0.2) {
      const a = smooth(T.fluid + 0.3, T.fluid + 0.7, t) * (1 - smooth(T.scientists - 0.8, T.scientists - 0.3, t));
      hud.status(g, 'CLEAR FLUID: FLOODING IN', M, M, 34 * s, a, PAL.cyan);
      hud.meter(g, M, M + 110 * s, 420 * s, 30 * s, 1 - smooth(T.fluid + 0.4, T.fluid + 4.4, t) * 0.92, '#8a7a68', a, 'WASTE');
    }
    if (t > T.scientists && t < T.inside) {
      const a1 = smooth(T.scientists + 0.3, T.scientists + 0.6, t) * (1 - smooth(T.y2024 - 0.3, T.y2024, t));
      const pop = 1 + 0.15 * Math.max(0, 1 - Math.abs(t - 25.3) * 4);
      g.save(); g.translate(W * 0.75, H * 0.2); g.scale(pop, pop);
      hud.title(g, '2012', 0, 0, 130 * s, a1, PAL.amber); g.restore();
      hud.label(g, 'GLYMPHATIC SYSTEM DISCOVERED', W * 0.75, H * 0.2 + 100 * s, 30 * s, a1, '#0B1530', 'center', 800, 'JetBrains Mono');
      const a2 = smooth(T.y2024 + 0.4, T.y2024 + 0.7, t) * (1 - smooth(T.inside - 0.35, T.inside - 0.1, t));
      hud.title(g, '2024', W * 0.75, H * 0.2, 130 * s, a2, PAL.red);
      hud.label(g, 'NEW STUDY: BACKWARDS?', W * 0.75, H * 0.2 + 100 * s, 30 * s, a2 * smooth(T.backwards - 0.2, T.backwards + 0.2, t), PAL.red, 'center', 800, 'JetBrains Mono');
    }
    if (t > 33.55) {
      const a = smooth(33.8, 34.2, t);
      const sc = lerp(1.25, 1, easeOut(clamp((t - 33.8) / 0.35)));
      const band = g.createLinearGradient(0, H * 0.3, 0, H * 0.7);
      band.addColorStop(0, 'rgba(4,7,20,0)'); band.addColorStop(0.5, `rgba(4,7,20,${0.65 * a})`); band.addColorStop(1, 'rgba(4,7,20,0)');
      g.fillStyle = band; g.fillRect(0, H * 0.3, W, H * 0.4);
      g.save(); g.translate(W / 2, H / 2); g.scale(sc, sc);
      hud.title(g, 'YOUR BRAIN', 0, -60 * s, 120 * s, a); hud.title(g, 'WASHES ITSELF', 0, 75 * s, 120 * s, a, PAL.cyan);
      g.restore();
      hud.label(g, 'NIGHT SHIFT BRAIN', W / 2, H * 0.82, 28 * s, a * 0.85, PAL.paper, 'center', 600, 'JetBrains Mono');
    }
  }
  return { duration: T.end, update, hud: drawHud };
}

function meterDark(g, x, y, w, h, v, a, label) {
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(11,21,48,0.8)'; g.fillRect(x - 12, y - 52, w + 24, h + 64);
  g.strokeStyle = 'rgba(242,240,234,0.8)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  g.fillStyle = '#9a8c7c'; g.fillRect(x + 4, y + 4, (w - 8) * clamp(v), h - 8);
  g.font = `500 ${Math.round(h * 0.9)}px "JetBrains Mono"`; g.fillStyle = '#F2F0EA'; g.textBaseline = 'bottom'; g.fillText(label, x, y - 10);
  g.restore();
}

function drawIcon(g, name, cx, cy, r) {
  g.beginPath();
  if (name === 'BINS') {
    g.moveTo(cx - r * 0.55, cy - r * 0.45); g.lineTo(cx + r * 0.55, cy - r * 0.45);
    g.moveTo(cx - r * 0.45, cy - r * 0.45); g.lineTo(cx - r * 0.35, cy + r * 0.65); g.lineTo(cx + r * 0.35, cy + r * 0.65); g.lineTo(cx + r * 0.45, cy - r * 0.45);
    g.moveTo(cx - r * 0.15, cy - r * 0.45); g.lineTo(cx - r * 0.15, cy - r * 0.6); g.lineTo(cx + r * 0.15, cy - r * 0.6); g.lineTo(cx + r * 0.15, cy - r * 0.45);
  } else if (name === 'TRUCKS') {
    g.rect(cx - r * 0.7, cy - r * 0.35, r * 0.85, r * 0.6);
    g.moveTo(cx + r * 0.15, cy - r * 0.1); g.lineTo(cx + r * 0.5, cy - r * 0.1); g.lineTo(cx + r * 0.7, cy + r * 0.1); g.lineTo(cx + r * 0.7, cy + r * 0.25); g.lineTo(cx + r * 0.15, cy + r * 0.25);
    g.moveTo(cx - r * 0.35 + r * 0.14, cy + r * 0.38); g.arc(cx - r * 0.35, cy + r * 0.38, r * 0.14, 0, Math.PI * 2);
    g.moveTo(cx + r * 0.45 + r * 0.14, cy + r * 0.38); g.arc(cx + r * 0.45, cy + r * 0.38, r * 0.14, 0, Math.PI * 2);
  } else {
    g.rect(cx - r * 0.6, cy - r * 0.6, r * 0.7, r * 1.2);
    g.moveTo(cx - r * 0.05, cy); g.lineTo(cx + r * 0.65, cy);
    g.moveTo(cx + r * 0.4, cy - r * 0.25); g.lineTo(cx + r * 0.65, cy); g.lineTo(cx + r * 0.4, cy + r * 0.25);
  }
  g.stroke();
}
