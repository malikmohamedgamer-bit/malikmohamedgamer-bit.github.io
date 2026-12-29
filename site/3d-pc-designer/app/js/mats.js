// Materials and painted textures.
import * as THREE from 'three';
import { seeded } from './geo.js';
import { lit, rgb } from './light.js';
export { rgb, lit };

/* ---------- texture painters ---------- */
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, { srgb = true, rep = null, aniso = 8 } = {}) => {
  const t = c instanceof HTMLCanvasElement ? new THREE.CanvasTexture(c) : c;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = aniso; return t;
};
// normal map from a height function on a wrapping grid
function normals(n, h, k, rep) {
  const H = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = h(x, y);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * k, dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * k, l = 1 / Math.hypot(dx, dy, 1), o = (y * n + x) * 4;
    d[o] = (-dx * l * .5 + .5) * 255; d[o + 1] = (-dy * l * .5 + .5) * 255; d[o + 2] = (l * .5 + .5) * 255; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return tex(t, { srgb: false, rep });
}
function grainNormals(rep, k = 1.2) {           // powder-coat texture
  const n = 256, r = seeded(3), oct = [32, 64, 128].map(c => ({ c, g: Float32Array.from({ length: c * c }, () => r()) }));
  return normals(n, (x, y) => oct.reduce((s, { c, g }, i) => {
    const fx = x / n * c, fy = y / n * c, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), G = (p, q) => g[(q % c) * c + p % c];
    return s + ((G(x0, y0) * (1 - a) + G(x0 + 1, y0) * a) * (1 - b) + (G(x0, y0 + 1) * (1 - a) + G(x0 + 1, y0 + 1) * a) * b) / (i + 1);
  }, 0), k, rep);
}
const braidNormals = rep => normals(128, (x, y) => { // woven sleeve
  const f = v => v - Math.floor(v), a = f((x + y) / 32), b = f((x - y) / 32), over = (Math.floor((x + y) / 32) + Math.floor((x - y) / 32)) & 1;
  const A = Math.sqrt(1 - Math.pow(2 * a - 1, 2)), B = Math.sqrt(1 - Math.pow(2 * b - 1, 2));
  return over ? Math.max(A, B * .55) : Math.max(B, A * .55);
}, 1.6, rep);
function holesAlpha(kind) {                    // perforated steel; one tile holds two staggered rows
  const w = 128, h = kind === 'hex' ? 222 : 128, [c, g] = canvas(w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000';
  const spot = (x, y) => {
    g.beginPath();
    if (kind === 'hex') for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(x + Math.cos(a) * 62, y + Math.sin(a) * 62); }
    else g.arc(x, y, kind === 'fine' ? 40 : 44, 0, 7);
    g.fill();
  };
  for (const [x, y] of [[w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]]) spot(x, y);
  return c;
}
function finsMap() {                            // folded radiator fins between flat tubes
  const [c, g] = canvas(256, 256); g.fillStyle = '#b9bdc4'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    const y = r * 64; g.fillStyle = '#4b5058'; g.fillRect(0, y + 13, 256, 51); g.lineWidth = 3.2; g.strokeStyle = '#eceef1'; g.beginPath();
    for (let x = 0; x <= 256; x += 8) { g.moveTo(x, y + 13); g.lineTo(x + 4, y + 64); g.lineTo(x + 8, y + 13); } g.stroke();
    const q = g.createLinearGradient(0, y, 0, y + 14); q.addColorStop(0, '#dfe2e6'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#aeb3ba'); g.fillStyle = q; g.fillRect(0, y, 256, 13);
  }
  return c;
}

/* ---------- materials ---------- */
export function makeMaterials(hi = true) {
  const m = {}, std = (o, u = {}) => { const x = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); Object.assign(x.userData, u); return lit(x); };
  const grain = grainNormals([1 / 15, 1 / 15]);
  m.coat = std({ roughness: .5, normalMap: grain, normalScale: new THREE.Vector2(.075, .075) });   // powder-coated steel
  m.coatIn = lit(m.coat.clone()); m.coatIn.userData = {};                                            // same paint, inside the case
  m.abs = std({ roughness: .36 });                                                              // moulded plastic
  m.matte = std({ roughness: .82 });                                                            // rubber, cable sleeve, chips' backs
  m.chip = std({ roughness: .42, metalness: .05 });                                             // epoxy packages
  m.metal = std({ roughness: .3, metalness: .86 });                                              // bare or plated metal
  m.satin = std({ roughness: .44, metalness: .62, normalMap: grain, normalScale: new THREE.Vector2(.07, .07) }); // bead-blasted aluminium
  m.fin = std({ roughness: .38, metalness: .9, side: THREE.DoubleSide }, { cast: false });
  m.braid = std({ roughness: .62, normalMap: braidNormals([1, 1]), normalScale: new THREE.Vector2(.9, .9) });
  const perf = (kind, mm, o = {}) => {
    const c = holesAlpha(kind), t = tex(c, { srgb: false, rep: [1 / mm, 1 / (mm * c.height / c.width)] });
    return std({ roughness: .5, alphaMap: t, alphaToCoverage: true, side: THREE.DoubleSide, ...o }, { cast: false });
  };
  m.mesh = perf('round', 3.3); m.meshFine = perf('fine', 1.7); m.hex = perf('hex', 5.6);
  m.radiator = std({ map: tex(finsMap(), { rep: [1 / 20, 1 / 36] }), roughness: .5, metalness: .35, side: THREE.DoubleSide }, { cast: false });
  m.blade = lit(std({ roughness: .33 }, { cast: false }), 1);        // frosted fan blades and light bars
  m.lens = lit(std({ roughness: .18 }, { cast: false }), 1);
  m.led = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.led.userData = { cast: false }; m.bulb = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.9, 1.9) }); m.bulb.userData = { cast: false };   // a light with its own colour
  // Clear glass: black base, added on top, so only its reflections show
  m.glass = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .04, ior: 1.6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  m.glass.userData = { cast: false, receive: false, order: 5, streak: { value: 1 } };
  // studio strip lights, mirrored in the panes with crisp edges
  m.glass.onBeforeCompile = s => {
    s.uniforms.uStreak = m.glass.userData.streak;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uStreak;
      float strip(vec3 r, vec3 c, float tilt, float hw, float hh){ float t=dot(r,c); if(t<=0.) return 0.; vec3 u=normalize(vec3(-c.z,0.,c.x)), v=cross(u,c), p=r/t-c; float x=dot(p,u), y=dot(p,v); x+=y*tilt; return smoothstep(hw,hw*.82,abs(x))*smoothstep(hh,hh*.6,abs(y)); }`)
      .replace('#include <aomap_fragment>', `{ vec3 r=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix); float f=.06+.94*pow(1.-saturate(dot(normal,geometryViewDir)),5.);
        float k=strip(r,normalize(vec3(-.62,-.04,.80)),.42,.115,.75)+.6*strip(r,normalize(vec3(-.79,-.04,.62)),.42,.03,.75)+strip(r,normalize(vec3(.66,-.04,-.76)),-.42,.1,.75)+.6*strip(r,normalize(vec3(.82,-.04,-.58)),-.42,.028,.75);
        reflectedLight.indirectSpecular+=vec3(.95,.98,1.)*f*k*uStreak; }`);
  };
  m.glassEdge = new THREE.MeshStandardMaterial({ color: 0xbfe0d6, roughness: .1, transparent: true, opacity: .5, depthWrite: false, vertexColors: true });
  m.glassEdge.userData = { cast: false, receive: false, order: 4 };
  m.wood = std({ roughness: .55, map: tex(woodMap(), { rep: [1 / 420, 1 / 210] }) }); m.fabric = std({ roughness: .95, normalMap: braidNormals([1 / 5, 1 / 5]), normalScale: new THREE.Vector2(.5, .5) }); m.leather = std({ roughness: .5, normalMap: grainNormals([1 / 34, 1 / 34], 2.2), normalScale: new THREE.Vector2(.35, .35) });
  m.leaf = std({ roughness: .6, side: THREE.DoubleSide });
  return m;
}
function woodMap() {
  const [c, g] = canvas(1024, 512), r = seeded(4); g.fillStyle = '#efeae4'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 300; i++) { const y = r() * 512; g.strokeStyle = `rgba(${96 + r() * 30},${78 + r() * 24},${62 + r() * 20},${.04 + r() * .13})`; g.lineWidth = .6 + r() * 2.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x / 163 + i) * 5 + Math.sin(x / 512 * Math.PI * 2) * 3); g.stroke(); }
  return c;
}
// a screen that shows a picture and lights itself
export function screenMaterial(map, power = 1) { const s = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: .22, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: power }); return s; }
export { canvas, tex };
