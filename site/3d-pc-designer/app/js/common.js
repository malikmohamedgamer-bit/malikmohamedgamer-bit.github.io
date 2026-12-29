// Shared colours, plane mappings and small hardware (screws, plugs, wires).
import * as THREE from 'three';
import { T, plate, circle, rrect, box, turned, rod, tube, poly } from './geo.js';

export const C = {
  white: '#eceef1', shell: '#e6e9ec', cool: '#dfe3e8', silver: '#c3c8cf', alu: '#aeb4bc', steel: '#8f969e',
  grey: '#6d737b', dark: '#2b2e33', black: '#141517', ink: '#0c0d0f', gold: '#e2b85c', copper: '#c87b4d', pin: '#e6c878', brass: '#c9a24e',
};
const basis = (x, y, z, px, py, pz) => new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)).setPosition(px, py, pz);
// A plate drawn in these planes is written in case coordinates and grows along the third axis
export const inXZ = y0 => basis([1, 0, 0], [0, 0, 1], [0, 1, 0], 0, y0, 0);   // (x,z), thickness up
export const inYZ = x0 => basis([0, 0, 1], [0, 1, 0], [1, 0, 0], x0, 0, 0);   // (z,y), thickness toward the front
export const inXY = z0 => basis([1, 0, 0], [0, 1, 0], [0, 0, 1], 0, 0, z0);   // (x,y), thickness toward the glass
// aim: turn a shape whose axis is +Y so that it points along a direction
const UP = new THREE.Vector3(0, 1, 0);
export const aim = (x, y, z, dx, dy, dz, spin = 0) => {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx, dy, dz).normalize());
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin)), new THREE.Vector3(1, 1, 1));
};

const panHead = turned([[2.6, 0], [3.2, .35], [3.1, 1.2], [2.3, 1.9], [0, 2.1]], 18);
const thumbHead = turned([[4.6, 0], [5, .5], [5, 6], [4.4, 6.8], [0, 6.8]], 28);
const cross = box(3.4, .25, .75, 0), knurl = box(.55, 5.4, .55, .12);
export function screw(k, m, at, { s = 1, col = C.silver, spin = .4 } = {}) {
  k.at(at, () => k.at(T(0, 0, 0, 0, spin, 0, s), () => {
    k.add(panHead, m.metal, null, col); k.add(cross, m.matte, T(0, 2.08, 0), C.ink); k.add(cross, m.matte, T(0, 2.08, 0, 0, Math.PI / 2, 0), C.ink);
  }));
}
export function thumbScrew(k, m, at, col = C.white) {
  k.at(at, () => {
    k.add(thumbHead, m.abs, null, col);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; k.add(knurl, m.abs, T(Math.cos(a) * 5, 3.2, Math.sin(a) * 5, 0, -a, 0), col); }
    k.add(cross, m.matte, T(0, 6.85, 0, 0, .3, 0, 1.6), C.dark); k.add(cross, m.matte, T(0, 6.85, 0, 0, .3 + Math.PI / 2, 0, 1.6), C.dark);
  });
}
// rows of square pins or sockets in the XY plane, growing along +Z
export function pinBlock(k, m, nx, ny, { pitch = 2.54, h = 8, base = 2.5, col = C.black, skip = null, shroud = 0, scol = col } = {}) {
  const w = nx * pitch, d = ny * pitch;
  k.add(box(w, d, base, .25), m.abs, T(0, 0, base / 2), col);
  const pin = box(.64, .64, h, .12);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (!(skip && skip(i, j))) k.add(pin, m.metal, T((i - (nx - 1) / 2) * pitch, (j - (ny - 1) / 2) * pitch, h / 2), C.pin);
  if (shroud) k.add(plate(rrect(0, 0, w + 3.4, d + 3.4, .8, 2), shroud, { holes: [rrect(0, 0, w + 1, d + 1, .3, 1)], b: .25 }), m.abs, null, scol);
}
// power socket with a grid of square wells (24-pin, 8-pin ...), opening along +Z
export function powerSocket(k, m, nx, ny, { h = 12, col = C.white, pitch = 4.2 } = {}) {
  const w = nx * pitch + 1.2, d = ny * pitch + 1.2, holes = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) holes.push(rrect((i - (nx - 1) / 2) * pitch, (j - (ny - 1) / 2) * pitch, 3.4, 3.4, (i + j) % 2 ? .9 : 0, 2));
  k.add(plate(rrect(0, 0, w, d, .5, 2), h, { holes, b: .2 }), m.abs, null, col);
  k.add(box(w - .6, d - .6, 1, 0), m.matte, T(0, 0, .8), C.black);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.add(box(1.1, 1.1, h * .7, .2), m.metal, T((i - (nx - 1) / 2) * pitch, (j - (ny - 1) / 2) * pitch, h * .36), C.pin);
}
// matching plug: a solid housing with a latch, wires leave along +Z
export function powerPlug(k, m, nx, ny, { h = 14, col = C.white, pitch = 4.2 } = {}) {
  const w = nx * pitch + .4, d = ny * pitch + .4;
  k.add(box(w, d, h, .5), m.abs, T(0, 0, h / 2), col);
  for (let i = 1; i < nx; i++) for (const s of [-1, 1]) k.add(box(.35, .3, h * .8, .05), m.abs, T((i - nx / 2) * pitch, s * d / 2, h * .5), C.silver);
  k.add(box(7, 1.6, h * .9, .4), m.abs, T(0, d / 2 + 1, h * .5), col); k.add(box(7, 2.6, 2, .5), m.abs, T(0, d / 2 + 1.2, h * .92), col);
}
export const wire = (k, mat, pts, r = 1.35, col = C.white, seg = 26, rad = 7) => k.add(tube(pts, r, seg, rad, { uv: [40, 1] }), mat, null, col);
// one side of a grid of wires drawn as a sleeved comb
export function comb(k, m, at, nx, ny, pitch = 4.2, col = C.cool) {
  k.at(at, () => {
    const holes = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) holes.push(circle((i - (nx - 1) / 2) * pitch, (j - (ny - 1) / 2) * pitch, 1.6, 10));
    k.add(plate(rrect(0, 0, nx * pitch + 1.2, ny * pitch + 1.2, 1.4, 3), 2.4, { holes, b: .3 }), m.abs, T(0, 0, -1.2), col);
  });
}
// Recolours a model: light parts take the body colour, mid greys the accent, bare metal and dark parts stay
const hex = v => '#' + v.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('');
export const parts3 = c => { const n = parseInt(String(c).slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const blend = (a, b, t) => { const A = parts3(a), B = parts3(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
export const shade = (c, f) => hex(parts3(c).map(v => v * f));
export const luma = c => { const [r, g, b] = parts3(c); return .3 * r + .59 * g + .11 * b; };
export function painter(m, body = '#eceef1', accent = null) {
  const keep = new Set([m.metal, m.fin, m.radiator, m.led, m.lens, m.blade, m.glass, m.glassEdge]), memo = new Map(), B = parts3(body), dark = luma(body) < .45;
  const A = parts3(accent || (dark ? blend(body, '#8b929a', .3) : blend(body, '#9aa1a9', .55)));
  return (col, mat) => {
    if (keep.has(mat) || typeof col !== 'string' || col.length !== 7) return col; let r = memo.get(col); if (r) return r;
    const q = parts3(col), hi = Math.max(...q), lo = Math.min(...q);
    r = hi - lo > .22 ? col : hi >= .8 ? hex(B.map(v => v * hi / .945)) : hi >= .5 ? hex(A.map(v => v * hi / .72)) : dark && hi > .2 ? hex(A.map(v => v * hi / .5)) : col;
    memo.set(col, r); return r;
  };
}
export { box, plate, rod, turned, circle, rrect, poly, tube };
