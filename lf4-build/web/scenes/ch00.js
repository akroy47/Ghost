// LF4 cold open (0:00–0:35.2). Timings from silence detection on lf4-00-coldopen.mp3.
import { PAL, clamp, lerp, smooth, easeInOut, easeOut, hud } from '../lib/engine.js';
import { makeBedroom, makeSleeper, makeBrain, makeSpecks, makeWaveSheet, makeVoid } from '../lib/assets.js';

// sentence starts (s)
const T = {
  dirty: 0.0, thought: 2.76, word: 4.37, trash: 7.15, bins: 9.92, trucks: 11.98, nowhere: 13.31,
  tonight: 14.7, strange: 16.66, fluid: 18.76, scientists: 23.8, y2024: 27.0, backwards: 30.2, inside: 32.08, end: 35.16,
};

export async function build({ THREE, scene, camera, bloom }) {
  // ---- worlds ----
  const room = makeBedroom(); scene.add(room.group);
  const you = makeSleeper(); room.group.add(you.group);

  const brainWorld = new THREE.Group(); brainWorld.position.set(60, 0, 0); scene.add(brainWorld);
  const brain = makeBrain(); brainWorld.add(brain.group);
  const specks = makeSpecks(340); brainWorld.add(specks.mesh);
  const sheet = makeWaveSheet(); brainWorld.add(sheet);
  const voidP = makeVoid(); brainWorld.add(voidP);
  const bl1 = new THREE.DirectionalLight('#bcd2ff', 1.4); bl1.position.set(2, 3, 2); brainWorld.add(bl1);
  const bl2 = new THREE.AmbientLight('#4a5a9a', 0.8); brainWorld.add(bl2);

  const bgRoom = new THREE.Color('#0B1530'), bgBrain = new THREE.Color('#060b1c');
  const v = new THREE.Vector3();

  function roomShot(eye, look, fov = 35) {
    room.group.visible = true; brainWorld.visible = false; scene.background = bgRoom;
    camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(eye); camera.lookAt(look);
  }
  function brainShot(orbit, dist, height, fov = 32, roll = 0) {
    room.group.visible = false; brainWorld.visible = true; scene.background = bgBrain;
    camera.fov = fov; camera.updateProjectionMatrix();
    const c = brainWorld.position;
    camera.position.set(c.x + Math.sin(orbit) * dist, c.y + height, c.z + Math.cos(orbit) * dist);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(c.x, c.y - 0.05, c.z);
  }

  function update(t) {
    const fx = {};
    you.breathe(t);
    brain.uniforms.uTime.value = t;
    bloom.strength = 0.35;

    // lamp clicks off at 0.55s
    room.setLamp(t < 0.55 ? 1 : Math.max(0.03, 1 - (t - 0.55) / 0.12));
    room.drawClock(t < T.tonight ? '11:58' : '12:40');

    // waste fill: puffs on "thought", "word", "step" then grows
    let fill = 0.12 + 0.18 * smooth(T.thought, T.thought + 0.6, t) + 0.2 * smooth(T.word, T.word + 0.6, t)
      + 0.2 * smooth(5.8, 6.4, t) + 0.3 * smooth(T.trash, T.nowhere, t);
    let dirt = 1, waveZ = -99, waveOn = 0;
    if (t >= T.fluid) {
      const k = easeInOut(clamp((t - T.fluid) / 4.2));
      waveZ = lerp(1.5, -1.6, k); waveOn = 1 - smooth(T.fluid + 3.9, T.fluid + 4.6, t);
      dirt = lerp(1, 0.08, smooth(T.fluid + 0.4, T.fluid + 4.4, t));
    }
    brain.setDirt(dirt);
    brain.uniforms.uWave.value = waveZ; brain.uniforms.uWaveOn.value = waveOn;
    specks.update(t, fill, waveZ);
    sheet.position.set(0, 0, waveZ); sheet.material.opacity = 0.55 * waveOn;

    // ---- shots ----
    if (t < T.thought - 0.3) {
      // A: bedroom, lamp off, slow push toward the sleeper's head
      const k = easeInOut(clamp(t / (T.thought - 0.3)));
      roomShot(v.set(lerp(2.6, 0.6, k), lerp(2.4, 1.9, k), lerp(3.2, 1.6, k)), new THREE.Vector3(lerp(-0.4, -0.85, k), 0.85, 0), lerp(40, 30, k));
      fx.fade = 1 - smooth(0, 0.35, t);
    } else if (t < T.thought) {
      // dive into the forehead
      const k = easeInOut(clamp((t - (T.thought - 0.3)) / 0.3));
      roomShot(v.set(lerp(0.35, -0.78, k), lerp(1.75, 1.2, k), lerp(1.35, 0.05, k)), new THREE.Vector3(-0.88, 0.95, 0), lerp(30, 60, k));
      fx.fade = smooth(T.thought - 0.12, T.thought, t);
    } else if (t < T.tonight) {
      // B/C: the dirty brain, waste piling up
      const lt = t - T.thought;
      brainShot(0.9 + lt * 0.05, lerp(4.0, 4.6, smooth(T.bins, T.tonight, t)), 0.6, 32);
      fx.fade = 1 - smooth(T.thought, T.thought + 0.35, t);
      brain.uniforms.uGlow.value = -0.4 * smooth(T.bins, T.nowhere, t) + 0.25 * Math.max(0, Math.sin(t * 9)) * smooth(T.bins, T.nowhere, t) * (Math.sin(t * 2.3) > 0.6 ? 1 : 0);
    } else if (t < T.strange) {
      // D: back in the bedroom, deep night
      const lt = (t - T.tonight) / (T.strange - T.tonight);
      roomShot(v.set(lerp(0.1, 0.5, lt), 2.5, lerp(1.6, 1.4, lt)), new THREE.Vector3(-0.8, 0.85, 0), 34);
      fx.fade = 1 - smooth(T.tonight, T.tonight + 0.3, t);
    } else if (t < T.scientists - 0.2) {
      // E: brain, a cyan wave floods in and washes it clean
      const lt = t - T.strange;
      brainShot(1.9 - lt * 0.06, 4.2 - lt * 0.05, 0.5, 32);
      brain.uniforms.uGlow.value = 0.3 * smooth(T.strange, T.fluid, t) * (0.5 + 0.5 * Math.sin(t * 6));
      bloom.strength = 0.35 + 0.35 * waveOn;
    } else if (t < T.inside) {
      // F/G: clean brain turning; 2024 glitch flips it "backwards"
      const lt = t - T.scientists;
      const flip = easeInOut(smooth(T.backwards, T.backwards + 1.0, t));
      brainShot(1.1 + lt * 0.12, 4.4, 0.45, 32, flip * Math.PI);
      brain.uniforms.uGlow.value = 0.25;
      const g = smooth(T.y2024 + 0.6, T.y2024 + 0.9, t) * (1 - smooth(T.y2024 + 1.6, T.y2024 + 2.2, t));
      const g2 = smooth(T.backwards, T.backwards + 0.15, t) * (1 - smooth(T.backwards + 0.9, T.backwards + 1.3, t));
      fx.glitch = Math.max(g, g2);
      brain.uniforms.uRedTint.value = 0.6 * Math.max(g, g2);
    } else {
      // H: dive toward the brain + title
      const lt = clamp((t - T.inside) / (T.end - T.inside));
      brainShot(1.5 + lt * 0.5, lerp(4.4, 3.4, easeInOut(lt)), lerp(0.45, 0.15, lt), lerp(32, 36, lt));
      brain.uniforms.uGlow.value = 0.4 + 0.3 * Math.sin(t * 2.5);
      // a second gentle tide
      const k = clamp((t - T.inside - 0.4) / 2.6);
      brain.uniforms.uWave.value = lerp(1.5, -1.6, k); brain.uniforms.uWaveOn.value = Math.sin(k * Math.PI) * 0.7;
      sheet.position.z = brain.uniforms.uWave.value; sheet.material.opacity = 0.4 * Math.sin(k * Math.PI);
      fx.fade = smooth(T.end - 0.35, T.end, t);
    }
    // keep the wave sheet facing the camera's general direction
    sheet.rotation.set(0, 0, 0);
    return fx;
  }

  function drawHud(g, t, W, H) {
    const s = H / 1080, M = 80 * s;
    // A: clock + status
    if (t < T.thought) {
      const a = smooth(0.15, 0.4, t) * (1 - smooth(T.thought - 0.4, T.thought - 0.15, t));
      hud.clock(g, '11:58 PM', M, M, 96 * s, a, smooth(0.2, 0.9, t));
      hud.status(g, t < 0.6 ? 'LAMP: ON' : 'LAMP: OFF', M, M + 118 * s, 34 * s, a * smooth(0.7, 0.9, t));
    }
    // B: waste meter
    if (t > T.thought && t < T.tonight) {
      const a = smooth(T.thought + 0.3, T.thought + 0.7, t) * (1 - smooth(T.tonight - 0.4, T.tonight - 0.1, t));
      const fill = 0.12 + 0.18 * smooth(T.thought, T.thought + 0.6, t) + 0.2 * smooth(T.word, T.word + 0.6, t) + 0.2 * smooth(5.8, 6.4, t) + 0.3 * smooth(T.trash, T.nowhere, t);
      hud.status(g, 'INSIDE YOUR HEAD · 11:59 PM', M, M, 30 * s, a, PAL.amber);
      hud.meter(g, M, M + 110 * s, 420 * s, 30 * s, fill, '#8a7a68', a, 'WASTE: BUILDING UP');
      // C: no bins / no trucks / nowhere
      const items = [['BINS', T.bins], ['TRUCKS', T.trucks], ['EXIT', T.nowhere]];
      items.forEach(([name, at], i) => {
        const p = smooth(at, at + 0.25, t); if (p <= 0) return;
        const cx = W - M - (2 - i) * 230 * s - 100 * s, cy = H - M - 110 * s;
        g.save(); g.globalAlpha = p * a; g.strokeStyle = PAL.paper; g.lineWidth = 5 * s; g.lineJoin = 'round';
        drawIcon(g, name, cx, cy, 62 * s);
        g.restore();
        hud.label(g, name, cx, cy + 92 * s, 28 * s, p * a, PAL.paper, 'center', 600, 'JetBrains Mono');
        hud.cross(g, cx, cy, 58 * s, a, smooth(at + 0.2, at + 0.55, t));
      });
    }
    // D: clock
    if (t > T.tonight && t < T.strange) {
      const a = smooth(T.tonight + 0.2, T.tonight + 0.5, t) * (1 - smooth(T.strange - 0.3, T.strange, t));
      hud.clock(g, '12:40 AM', M, M, 96 * s, a);
      hud.status(g, 'STATUS: ASLEEP', M, M + 118 * s, 34 * s, a);
    }
    // E: wash
    if (t > T.fluid && t < T.scientists - 0.2) {
      const a = smooth(T.fluid + 0.3, T.fluid + 0.7, t) * (1 - smooth(T.scientists - 0.8, T.scientists - 0.3, t));
      hud.status(g, 'CLEAR FLUID: FLOODING IN', M, M, 34 * s, a, PAL.cyan);
      const dirt = 1 - smooth(T.fluid + 0.4, T.fluid + 4.4, t) * 0.92;
      hud.meter(g, M, M + 110 * s, 420 * s, 30 * s, dirt, '#8a7a68', a, 'WASTE');
    }
    // F: 2012 discovery / G: 2024 backwards
    if (t > T.scientists && t < T.inside) {
      const a1 = smooth(T.scientists + 0.1, T.scientists + 0.5, t) * (1 - smooth(T.y2024 - 0.3, T.y2024, t));
      hud.title(g, '2012', W * 0.5, H * 0.16, 130 * s, a1);
      hud.label(g, 'DISCOVERED', W * 0.5, H * 0.16 + 100 * s, 34 * s, a1, PAL.paper, 'center', 600, 'JetBrains Mono');
      const a2 = smooth(T.y2024 + 0.6, T.y2024 + 0.9, t) * (1 - smooth(T.inside - 0.4, T.inside - 0.1, t));
      hud.title(g, '2024', W * 0.5, H * 0.16, 130 * s, a2, PAL.red);
      hud.label(g, 'NEW STUDY: BACKWARDS?', W * 0.5, H * 0.16 + 100 * s, 34 * s, a2 * smooth(T.backwards - 0.2, T.backwards + 0.2, t), PAL.red, 'center', 600, 'JetBrains Mono');
    }
    // H: title
    if (t > T.inside) {
      const a = smooth(T.inside + 0.5, T.inside + 1.1, t);
      const sc = 1 + 0.04 * clamp((t - T.inside) / 3);
      const band = g.createLinearGradient(0, H * 0.3, 0, H * 0.7);
      band.addColorStop(0, 'rgba(4,7,20,0)'); band.addColorStop(0.5, `rgba(4,7,20,${0.65 * a})`); band.addColorStop(1, 'rgba(4,7,20,0)');
      g.fillStyle = band; g.fillRect(0, H * 0.3, W, H * 0.4);
      g.save(); g.translate(W / 2, H / 2); g.scale(sc, sc);
      hud.title(g, 'YOUR BRAIN', 0, -60 * s, 120 * s, a);
      hud.title(g, 'WASHES ITSELF', 0, 75 * s, 120 * s, a);
      g.restore();
      hud.label(g, 'NIGHT SHIFT BRAIN', W / 2, H * 0.82, 28 * s, a * 0.85, PAL.paper, 'center', 600, 'JetBrains Mono');
    }
  }

  return { duration: T.end, update, hud: drawHud };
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
