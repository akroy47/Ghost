// Character test reel (8 s): turnaround, blinks, expressions, wave, yawn, walk.
import { PAL, clamp, lerp, smooth, easeInOut, hud } from '../lib/engine.js';
import { makeCharacter, mixPose, onTwos, blinkAt, clayMat } from '../lib/character.js';

export async function build({ THREE, scene, camera }) {
  scene.background = new THREE.Color('#14245e');
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 64), clayMat('#8a5a3c')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.9, 64), clayMat('#d9485f')); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.005; rug.receiveShadow = true; scene.add(rug);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), clayMat('#1f6f8b')); wall.position.set(0, 2.5, -2); wall.receiveShadow = true; scene.add(wall);

  const key = new THREE.SpotLight('#ffd7a8', 14, 8, 0.6, 0.5, 1.3); key.position.set(1.6, 2.6, 2.2); key.target.position.set(0, 0.6, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key, key.target);
  const moon = new THREE.DirectionalLight('#7fa0ff', 1.4); moon.position.set(-2.5, 3, -1); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#a8bcff', '#3a2416', 0.9));
  const rim = new THREE.DirectionalLight('#4FE3FF', 0.9); rim.position.set(-2, 1.5, -2.5); scene.add(rim);

  const you = makeCharacter(); scene.add(you.root);

  const IDLE = { shoulderL: [0, 0, -0.14], shoulderR: [0, 0, 0.14], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0] };
  const WAVE = { ...IDLE, shoulderR: [0, 0, 2.6], elbowR: [0, 0, 0.4], head: [0, 0, -0.12] };

  function update(t) {
    const st = onTwos(t);         // stop-motion character time
    you.resetPose();
    let pose = IDLE;
    // turnaround 0-2.2s
    you.root.rotation.y = lerp(-0.9, 0.35, easeInOut(smooth(0, 2.2, st)));
    // wave 2.2-3.8
    if (st > 2.2 && st < 3.9) { const w = smooth(2.2, 2.5, st) * (1 - smooth(3.5, 3.9, st)); pose = mixPose(IDLE, WAVE, w);
      pose.elbowR = [0, 0, 0.4 + 0.45 * Math.sin(st * 14) * w]; }
    // walk 5.6-8
    let walk = smooth(5.6, 5.9, st);
    if (walk > 0) {
      const ph = st * 7.5, a = 0.55 * walk;
      pose = { ...pose, thighL: [Math.sin(ph) * a, 0, 0], thighR: [-Math.sin(ph) * a, 0, 0],
        kneeL: [Math.max(0, -Math.sin(ph)) * 0.9 * walk, 0, 0], kneeR: [Math.max(0, Math.sin(ph)) * 0.9 * walk, 0, 0],
        shoulderL: [-Math.sin(ph) * a * 0.8, 0, -0.14], shoulderR: [Math.sin(ph) * a * 0.8, 0, 0.14], spine: [0.06, 0, Math.sin(ph) * 0.04] };
      you.root.position.y = Math.abs(Math.sin(ph)) * 0.02 * walk;
      you.root.rotation.y = lerp(0.35, 0.9, walk);
    } else you.root.position.y = 0;
    // breathing
    pose = { ...pose, spine: [(pose.spine ? pose.spine[0] : 0) + 0.02 * Math.sin(st * 2.2), 0, pose.spine ? pose.spine[2] : 0] };
    you.setPose(pose);

    // face
    const f = you.state;
    f.blink = blinkAt(st, 2); f.lid = 0.12; f.gazeX = Math.sin(st * 0.8) * 0.6; f.gazeY = 0;
    f.smile = 0.5; f.mouthOpen = 0; f.browUp = 0; f.browAngry = 0;
    if (st > 3.9 && st < 4.8) { const k = smooth(3.9, 4.1, st) * (1 - smooth(4.6, 4.8, st)); f.mouthOpen = 0.9 * k; f.browUp = k; f.lid = 0; f.blink = 0; } // shock
    if (st > 4.8 && st < 5.6) { const k = smooth(4.8, 5.0, st) * (1 - smooth(5.4, 5.6, st)); f.mouthOpen = 0.7 * k; f.lid = 0.75 * k; } // yawn
    you.applyFace();

    // camera: smooth (not on twos)
    const ca = lerp(0.25, -0.15, t / 8);
    camera.fov = 30; camera.updateProjectionMatrix();
    const close = smooth(3.7, 4.2, t) * (1 - smooth(5.4, 5.8, t));
    const dist = lerp(2.6, 1.15, close), hgt = lerp(0.85, 1.12, close);
    camera.position.set(Math.sin(ca) * dist, hgt, Math.cos(ca) * dist);
    camera.lookAt(0, lerp(0.62, 1.0, close), 0);
    return {};
  }
  function drawHud(g, t, W, H) { hud.status(g, 'CHARACTER TEST · MOONLIT CLAY v2', 60, 50, 28, 0.8, PAL.amber); }
  return { duration: 8, update, hud: drawHud };
}
