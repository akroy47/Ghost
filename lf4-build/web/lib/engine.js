// Night Shift Brain — LF4 render engine (Moonlit Clay).
// Deterministic: renderAt(t) draws exactly one frame for time t (seconds into the chapter).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';

export const PAL = {
  navy: '#0B1530', indigo: '#1B2A5C', amber: '#F5B544', cyan: '#4FE3FF',
  violet: '#9B6BFF', red: '#FF4D5E', paper: '#F2F0EA',
};

// ---------- small math helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
// deterministic pseudo-random
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export async function boot(ch, W, H) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.01, 200);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  // scrub NaN/Inf pixels so bloom can't smear them into black blocks
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0,0.0,0.0,1.0); gl_FragColor = clamp(c, 0.0, 64.0); }' }));
  const bokeh = new BokehPass(scene, camera, { focus: 2.0, aperture: 0.0, maxblur: 0.006 });
  bokeh.enabled = false; composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // 2D compositing canvas: 3D frame + HUD + grade
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  document.body.appendChild(out);
  const g = out.getContext('2d');

  // film grain tile (deterministic)
  const grain = document.createElement('canvas'); grain.width = grain.height = 256;
  { const gg = grain.getContext('2d'); const id = gg.createImageData(256, 256); const r = rng(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gg.putImageData(id, 0, 0); }

  // make sure fonts are ready
  g.font = '40px "DejaVu Serif"'; g.fillText('.', -10, -10);
  g.font = '40px "JetBrains Mono"'; g.fillText('.', -10, -10);
  g.font = '40px "Inter"'; g.fillText('.', -10, -10);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  const ctx = { THREE, renderer, scene, camera, composer, bloom, bokeh, W, H, g, PAL };
  const mod = await import(`../scenes/ch${ch}.js`);
  const chapter = await mod.build(ctx);

  window.__duration = chapter.duration;
  window.renderAt = (t, quality = 0.92) => {
    const fx = chapter.update(t) || {};
    if (fx.dof) { bokeh.enabled = true; bokeh.uniforms.focus.value = fx.dof[0]; bokeh.uniforms.aperture.value = fx.dof[1]; bokeh.uniforms.maxblur.value = fx.dof[2] ?? 0.006; }
    else bokeh.enabled = false;
    composer.render();
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(renderer.domElement, 0, 0, W, H);
    if (fx.glitch) glitch(g, out, W, H, fx.glitch, t);
    chapter.hud(g, t, W, H);
    grade(g, W, H, t, grain, fx.fade ?? 0);
    return out.toDataURL('image/jpeg', quality);
  };
}

function glitch(g, out, W, H, amt, t) {
  const r = rng(Math.floor(t * 24) + 3);
  const n = 6 + Math.floor(amt * 10);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(r() * H), h = Math.floor(8 + r() * 60 * amt);
    const dx = Math.floor((r() - 0.5) * 120 * amt);
    g.drawImage(out, 0, y, W, h, dx, y, W, h);
  }
  // red/cyan split
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.18 * amt;
  g.drawImage(out, 6 * amt, 0); g.drawImage(out, -6 * amt, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = `rgba(255,77,94,${0.10 * amt})`; g.fillRect(0, 0, W, H);
}

function grade(g, W, H, t, grain, fade) {
  // vignette
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(3,6,18,0.55)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  // grain
  g.globalAlpha = 0.045; g.globalCompositeOperation = 'overlay';
  const ox = Math.floor((t * 977) % 256), oy = Math.floor((t * 613) % 256);
  for (let y = -oy; y < H; y += 256) for (let x = -ox; x < W; x += 256) g.drawImage(grain, x, y);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (fade > 0) { g.fillStyle = `rgba(4,7,18,${clamp(fade)})`; g.fillRect(0, 0, W, H); }
}

// ---------- HUD helpers ----------
export const hud = {
  // Bible text style: Inter Black, white or yellow, thick dark outline
  big(g, text, x, y, size, a = 1, color = '#FFFFFF', align = 'center') {
    if (a <= 0) return;
    g.save(); g.globalAlpha = clamp(a); g.font = `800 ${size}px "Inter"`; g.textAlign = align; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = '#0a0f22';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = size * 0.18; g.shadowOffsetY = size * 0.05;
    g.strokeText(text, x, y); g.shadowColor = 'transparent'; g.fillStyle = color; g.fillText(text, x, y); g.restore();
  },
  // serif amber time stamp, optional typing (0..1)
  clock(g, text, x, y, size, a = 1, typed = 1) {
    const s = text.slice(0, Math.ceil(text.length * clamp(typed)));
    g.save(); g.globalAlpha = a; g.font = `600 ${size}px "DejaVu Serif"`; g.textBaseline = 'top';
    g.shadowColor = 'rgba(245,181,68,0.55)'; g.shadowBlur = size * 0.35;
    g.fillStyle = PAL.amber; g.fillText(s, x, y); g.restore();
  },
  status(g, text, x, y, size, a = 1, color = PAL.paper) {
    g.save(); g.globalAlpha = a; g.font = `500 ${size}px "JetBrains Mono"`; g.textBaseline = 'top';
    g.fillStyle = color; g.fillText(text, x, y); g.restore();
  },
  label(g, text, x, y, size, a = 1, color = PAL.paper, align = 'left', weight = 700, font = 'Inter') {
    g.save(); g.globalAlpha = a; g.font = `${weight} ${size}px "${font}"`; g.textAlign = align; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = size * 0.25;
    g.fillStyle = color; g.fillText(text, x, y); g.restore();
  },
  title(g, text, x, y, size, a = 1, color = PAL.amber) {
    g.save(); g.globalAlpha = a; g.font = `700 ${size}px "DejaVu Serif"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color === PAL.amber ? 'rgba(245,181,68,0.6)' : 'rgba(0,0,0,0.6)'; g.shadowBlur = size * 0.3;
    g.fillStyle = color; g.fillText(text, x, y); g.restore();
  },
  // bar meter 0..1
  meter(g, x, y, w, h, v, color, a = 1, label = '') {
    g.save(); g.globalAlpha = a;
    g.strokeStyle = 'rgba(242,240,234,0.7)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    g.fillStyle = color; g.fillRect(x + 4, y + 4, (w - 8) * clamp(v), h - 8);
    if (label) { g.font = `500 ${Math.round(h * 0.9)}px "JetBrains Mono"`; g.fillStyle = PAL.paper; g.textBaseline = 'bottom'; g.fillText(label, x, y - 8); }
    g.restore();
  },
  // big red X stamp
  cross(g, cx, cy, r, a = 1, p = 1) {
    g.save(); g.globalAlpha = a; g.strokeStyle = PAL.red; g.lineWidth = r * 0.22; g.lineCap = 'round';
    const k = clamp(p * 2), k2 = clamp(p * 2 - 1);
    g.beginPath(); g.moveTo(cx - r, cy - r); g.lineTo(cx - r + 2 * r * k, cy - r + 2 * r * k); g.stroke();
    if (k2 > 0) { g.beginPath(); g.moveTo(cx + r, cy - r); g.lineTo(cx + r - 2 * r * k2, cy - r + 2 * r * k2); g.stroke(); }
    g.restore();
  },
};
