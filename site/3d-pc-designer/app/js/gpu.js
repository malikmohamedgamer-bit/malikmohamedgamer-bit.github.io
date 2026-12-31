// Graphics card of any size with one to three fans. Local axes: x rear to front, y up through the backplate, z away from the board.
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, poly, box, rod, turned, tube, slot } from './geo.js';
import { C, inXZ, inXY, inYZ, screw, powerSocket, aim, painter } from './common.js';
import { fanRotor } from './fans.js';

export function buildCard(m, o) {
  const k = new Kit(), g = new THREE.Group(), tint = k.tint = painter(m, o.color, o.accent), L = o.len, W = o.tall, n = o.fans, s = 66.6 - o.thick, round = o.shape === 'round';
  const pcb = Math.min(L - 14, 262), fz = W / 2 + 1, r = Math.min((L - 28) / (2 * n) - .4, (W - 18) / 2, 57), x0 = n === 1 ? L / 2 : r + 8.4, xs = Array.from({ length: n }, (_, i) => n === 1 ? L / 2 : x0 + i * (L - 1 - 2 * x0) / (n - 1)), rr = r / 49.6;
  // circuit board and its gold edge
  k.add(plate([[6, 8.6], [46, 8.6], [46, 0], [58.6, 0], [58.6, 6], [60.4, 6], [60.4, 0], [133, 0], [133, 8.6], [pcb, 8.6], [pcb, Math.min(120, W - 16)], [6, Math.min(120, W - 16)]], 1.6, { b: .1 }), m.chip, inXZ(-.8), '#17191c');
  const f = box(.7, .04, 6.6, 0); for (let i = 0; i < 82; i++) if (i < 11 || i > 13) for (const q of [-1, 1]) k.add(f, m.metal, T(47 + i * 1.04, q * .82, 3.8), C.gold);
  // fins, heat pipes, base
  const lo = -37.6 + s, fh = Math.max(4, -3.5 - lo), fin = box(.36, fh, W - 26, 0), tall = box(.36, fh + 8, W - 26, 0), nf = Math.floor((L - 17) / 3);
  for (let i = 0; i < nf; i++) { const x = 11 + i * 3; x < pcb ? k.add(fin, m.fin, T(x, lo + fh / 2, fz), '#c4c9cf') : k.add(tall, m.fin, T(x, lo + fh / 2 + 4, fz), '#c4c9cf'); }
  k.add(box(L - 17, 1, W - 24, .2), m.fin, T(L / 2 + 2, lo, fz), '#9da3ab'); k.add(box(70, 4, Math.min(62, W - 60), .5), m.metal, T(Math.min(142, L * .45), -4, W * .48), C.copper);
  for (let i = 0; i < 5; i++) { const z = 24 + i * (W - 44) / 4, y = -11 + (i % 2 ? -Math.min(14, fh * .4) : 0); k.add(tube([[14, y, z], [L * .4, y, z], [L - 7, y, z]], 3, 8, 10), m.metal, null, '#d9cfc6'); k.add(turned([[3, 0], [2.95, .9], [2.5, 2], [1.5, 2.8], [0, 3.1]], 14, { crease: 1.2 }), m.metal, aim(L - 7, y, z, 1, 0, 0), '#d9cfc6'); }
  // front shroud with a duct for every fan
  const c = round ? 3.4 : 14.5, A = (e, q) => [[3.5 + c + e, 3.5 + e], [L - .5 - c - e, 3.5 + e], [L - .5 - e, 3.5 + c + e], [L - .5 - e, W - 2.5 - c - e], [L - .5 - c - e, W - 2.5 - e], [3.5 + c + e, W - 2.5 - e], [3.5 + e, W - 2.5 - c - e], [3.5 + e, 3.5 + c + e]], cr = round ? 14 : 3;
  const outline = poly(round ? [[3.5, 3.5], [L - .5, 3.5], [L - .5, W - 2.5], [3.5, W - 2.5]] : A(0), cr, round ? 9 : 4), inset = poly(round ? [[5.7, 5.7], [L - 2.7, 5.7], [L - 2.7, W - 4.7], [5.7, W - 4.7]] : A(2.2), round ? 12 : 2.4, round ? 9 : 3), yb = -57 + s, sk = Math.max(6, 21 - s * .5);
  k.add(plate(outline, 3.4, { holes: xs.map(x => circle(x, fz, r, 80)), b: 1.1 }), m.abs, inXZ(yb), C.white); k.add(plate(outline, sk, { holes: [inset], b: .3 }), m.abs, inXZ(yb + 3), C.white);
  for (const x of xs) k.at(T(x, s, fz, 0, 0, 0, rr, 1, rr), () => {
    k.add(turned([[48.4, -40 - s * .3], [48.4, -56.6], [49, -58.2], [50.8, -58.5], [51.7, -57.8], [51.9, -56.4]], 80), m.abs, null, C.white); k.add(turned([[52.6, -56.9], [53.6, -57.35], [54.6, -56.9]].reverse(), 80), o.rgb && o.rings ? m.lens : m.metal, null, o.rgb && o.rings ? '#9aa0b0' : '#c6ccd3', o.rings ? 1.3 : null);
    for (let i = 0; i < 3; i++) k.add(box(34, 2.4, 6, .8), m.abs, T(Math.cos(i * 2.094 + .5) * 32, -38.9, Math.sin(i * 2.094 + .5) * 32, 0, -(i * 2.094 + .5), 0), C.cool); k.add(rod(18, 3, 32), m.abs, T(0, -38.8, 0), C.cool);
  });
  if (o.dot) for (const x of xs) k.add(rod(7 * rr, .5, 32), m.abs, T(x, -56.75 + s, fz), o.dot);
  for (let i = 0; i < n - 1; i++) { const x = (xs[i] + xs[i + 1]) / 2; for (const q of [-1, 1]) { const z1 = q * (W / 2 - 9), z0 = q * (W / 2 - 9 - 13 * rr); k.at(T(x, 0, fz), () => k.add(plate(poly([[-9, z1], [9, z1], [3, z0], [-3, z0]], .8, 2), 1.1, { b: .4 }), m.satin, inXZ(yb - 1), '#aab1b9')); } }
  for (const [x, z] of [[14, 14], [L - 13, 18], [L - 13, W - 18], [16, W - 16]]) screw(k, m, aim(x, yb, z, 0, -1, 0), { s: .72 });
  // rails that face the glass, with a notch for the power plug
  const z = W - 6.4, a = L * .5 - 21, b = L * .5 + 40, y0 = -34 + s * .72, top = 7.6, rail = (pts, col, zz = z, h = 3.6, mat = m.abs) => k.add(plate(poly(pts, 1.6, 3), h, { b: .8 }), mat, inXY(zz), col), hh = top - y0;
  rail([[6, y0], [a, y0], [a - 12, top], [6, top]], C.white); rail([[b, y0], [L - 3, y0], [L - 3, top], [b - 12, top]], C.white);
  if (hh > 26) for (let q = 14; q + 46 < a - 8; q += 52) { k.add(plate(poly([[q, y0 + 7], [q + 46, y0 + 7], [q + 38, top - 12], [q, top - 12]], 1.2, 2), .5, { b: .15 }), m.matte, inXY(z + 3.5), '#c9ced4'); for (let i = 0; i < 8; i++) k.add(box(2.6, hh - 26, .5, .1), m.matte, T(q + 5 + i * 4.4, (y0 + top) / 2 - 2.6, z + 4.1, 0, 0, .22), '#3a3e44'); }
  const by = y0 + Math.max(5, hh * .32), bw = o.rgb && o.logo ? 46 : L - 14 - b - 10, bx = L - 14 - bw; if (bw > 20) { k.add(plate(poly([[bx + 2, by], [bx + bw, by], [bx + bw, by + 5.6], [bx, by + 5.6]], .8, 2), .9, { b: .25 }), o.rgb ? m.lens : m.satin, inXY(z + 3.4), '#9aa0b0', o.rgb ? 1.4 : null); k.add(plate(poly([[bx, by + 10], [bx + bw, by + 10], [bx + bw, by + 11.4], [bx - .5, by + 11.4]], .3, 1), .4, { b: .1 }), m.satin, inXY(z + 3.5), '#aab1b9'); }
  for (const x of [11, L - 8]) for (const y of [3, y0 + 5]) screw(k, m, T(x, y, z + 3.4, Math.PI / 2, 0, 0), { s: .62 });
  { const h = [], w = W - 34, c2 = Math.floor(w / 9.6); if (hh > 22) for (let i = 0; i < c2; i++) h.push(slot(23 + i * 9.6, y0 + 8.5, 29 + i * 9.6, top - 11, 4.4, 5)); k.add(plate(poly([[17, y0 + 3], [W - 17, y0 + 3], [W - 17, top - 2.2], [17, top - 2.2]], 2, 3), 1.6, { holes: h, b: .35 }), m.abs, inYZ(L - 2.4), C.white); k.add(box(.5, hh - 9, W - 38, 0), m.fin, T(L - 4.6, (y0 + top) / 2, W / 2), '#565c64'); }
  // backplate with a vented tail
  const hx = Math.min(142, L * .45), hz = W * .48, vents = []; if (L > 275 && o.tail) vents.push(rrect((264 + L - 11) / 2, W / 2 + 1, L - 11 - 264, W - 40, 5, 5)); else if (L > 275) for (let x = 268; x + 14 < L - 8; x += 5.4) vents.push(slot(x, 34, x + 6, W - 24, 3, 4));
  const e = round ? 2 : 10; k.add(plate(poly(round ? [[4, 5], [L - 1, 5], [L - 1, W - 3], [4, W - 3]] : [[12, 12], [L - 13, 12], [L - 1, 24], [L - 1, W - 16], [L - 14, W - 3], [14, W - 3], [4, W - 13], [4, 20]], round ? 12 : 2.4, round ? 8 : 4), 1.5, { holes: [...vents, rrect(hx, hz, 52, 52, 3, 3), ...(W > 100 ? [slot(30, 26, 92, 26, 2.4), slot(30, 32, 92, 32, 2.4)] : [])], b: .4 }), m.coat, inXZ(6.6), C.white);
  k.add(plate(poly([[-24, -24], [-14, -24], [0, -10], [14, -24], [24, -24], [24, -14], [10, 0], [24, 14], [24, 24], [14, 24], [0, 10], [-14, 24], [-24, 24], [-24, 14], [-10, 0], [-24, -14]].map(([x, y]) => [x + hx, y + hz]), 1.4, 2), 1.4, { b: .3 }), m.metal, inXZ(3.4), '#aeb4bb');
  for (const [x, y] of [[-19, -19], [19, -19], [19, 19], [-19, 19]]) k.add(turned([[0, 0], [3.4, 0], [3.4, 2.4], [2.6, 3.2], [0, 3.2]], 16), m.metal, T(hx + x, 4.7, hz + y), C.silver);
  k.add(box(48, 1, 48, .2), m.chip, T(hx, 1.6, hz), '#1d2023');
  for (const [x0_, z0, x1, z1] of [[L * .58, 22, L * .58 + 40, 62], [L * .6, 22, L * .6 + 40, 62], [60, W - 9, 100, W - 49]]) { const l = Math.hypot(x1 - x0_, z1 - z0); if (x1 < L - 12) k.add(box(l, .12, 1, 0), m.matte, T((x0_ + x1) / 2, 8.12, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0_), 0), '#9aa1a9'); }
  for (const x of [13, 90, L * .66, L - 12]) for (const q of [24, W - 20]) screw(k, m, T(x, 8, q), { s: .8, spin: x });
  // slot bracket and its ports
  const port = (z, y, w, h, notch) => k.at(T(-1.4, y, z), () => { k.add(box(11, h + 1.4, w + 1.4, .3), m.metal, T(4.6, 0, 0), C.silver); k.add(box(.4, h, w, 0), m.matte, T(-.95, 0, 0), C.ink); k.add(box(.5, h * .28, w * .72, 0), m.abs, T(-1.05, notch, 0), '#3a3e44'); });
  [22, 44, 66].forEach(q => port(q, -7, 16, 4.8, .4)); port(90, -7, 14.6, 5, .5);
  const slots = Math.max(1, Math.round(o.thick / 20.3)), bh = slots * 20.32 - 2, holes = [...[22, 44, 66].map(q => rrect(q, -7, 18, 7, .5, 1)), rrect(90, -7, 17, 7.2, .5, 1)]; for (let i = 0; i < 12; i++) for (let j = 1; j < slots; j++) holes.push(slot(16 + i * 7.6, -9.6 - 20.3 * j + 4, 16 + i * 7.6, -.4 - 20.3 * j + 4, 3.6, 6));
  k.add(plate(rrect(57, 6 - bh / 2, 120, bh, .6, 1), 1, { holes, b: .2 }), m.satin, inYZ(-1.8), '#dfe3e7'); k.add(box(13, bh, 1.2, .2), m.satin, T(4.6, 6 - bh / 2, 117.4), '#dfe3e7');
  // power sockets
  const sx = L * .5, sz = W - 32, plugs = o.plug === '16' ? [[sx, 6]] : o.plug === '8' ? [[sx, 4]] : o.plug === '3x8' ? [[sx - 21, 4], [sx, 4], [sx + 21, 4]] : o.plug === 'none' ? [] : [[sx - 10.5, 4], [sx + 10.5, 4]];
  for (const [x, q] of plugs) k.at(T(x, -3.2, sz), () => powerSocket(k, m, q, 2, { col: C.dark, pitch: q === 6 ? 3 : 4.2 }));
  k.build(g);
  const proto = fanRotor(m, { n: o.blades || 11, lit: false, bore: 48.4, r0: 16.5, chord: [.46, .62], rise: [11.6, 10], sweep: .38, y0: 11, hub: C.white, col: C.white, accent: '#c6ccd3', tint: painter(m, o.fan || o.color), ring: !!o.ringed }), rotors = [];
  for (const x of xs) { const q = proto.clone(), v = Math.max(.42, 1 - s / 42); q.position.set(x, -56.6 + s + 22.2 * v, fz); q.rotation.x = Math.PI; q.scale.set(rr, v, rr); const spin = new THREE.Group(); spin.add(...q.children.slice()); q.add(spin); g.add(q); rotors.push(spin); }
  return { group: g, rotors, plugs, plugZ: sz };
}
