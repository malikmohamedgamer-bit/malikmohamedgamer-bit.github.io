// Processor coolers: liquid (120 to 420 mm radiators, any mount) and air (one tower, two towers, low).
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, poly, box, rod, turned, tube, quadMM, slot } from './geo.js';
import { C, inXZ, inXY, inYZ, screw, aim, painter, luma } from './common.js';
import { fanFrame, fanRotor } from './fans.js';

const ngon = (n, r, c = 4) => poly(Array.from({ length: n }, (_, i) => { const a = Math.PI / n + i * Math.PI * 2 / n, q = r / Math.cos(Math.PI / n); return [Math.cos(a) * q, Math.sin(a) * q]; }), c, 4);
const V = (...a) => new THREE.Vector3(...a);
export const fanLook = o => ({ lit: o.rgb !== false, hub: C.white, col: o.rgb === false ? C.white : null });

function arms(k, m) {
  for (const s of [-1, 1]) { k.add(plate(poly([[-33, s * 50], [-33, s * 42], [-24, s * 36], [-18, s * 24], [18, s * 24], [24, s * 36], [33, s * 42], [33, s * 50]], 2, 3), 2, { holes: [circle(-27, s * 46, 2.6, 14), circle(27, s * 46, 2.6, 14)], b: .4 }), m.metal, T(0, 0, 5.4), '#c9ced4');
    for (const q of [-1, 1]) k.at(T(q * 27, s * 46, 7.4, Math.PI / 2, 0, 0), () => { const h = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 9; h.push([Math.cos(a) * 3.1, i / 40 * 7, Math.sin(a) * 3.1]); } k.add(tube(h, .45, 60, 5), m.metal, null, C.silver); k.add(turned([[0, 7], [4.4, 7], [4.7, 7.4], [4.7, 13], [4.2, 13.6], [0, 13.6]], 22), m.metal, null, '#d5dae0'); k.add(box(5.4, .3, 1, 0), m.matte, T(0, 13.6, 0, 0, .5, 0), C.ink); }); }
}
function fanAt(k, g, m, at, o, rotors, proto, scale = 1) { // frame into the kit, rotor as its own spinning piece
  const M = at.clone().multiply(T(0, 0, 0, 0, 0, 0, scale, 1, scale)); k.at(M, () => fanFrame(k, m, { seg: 64 })); const r = new THREE.Group(); r.applyMatrix4(M); const spin = proto.clone(); r.add(spin); g.add(r); rotors.push(spin);
}

export function buildCooler(m, P, o) {
  const k = new Kit(), g = new THREE.Group(), rotors = [], tint = k.tint = painter(m, o.color, o.accent), fanTint = painter(m, o.fan || o.color), lamps = [], proto = fanRotor(m, { ...fanLook(o), tint: fanTint });
  if (o.kind !== 'aio') return air(k, g, m, P, o, rotors, proto, fanTint, lamps);
  const px = P.cx, py = P.cy, pz = P.bz + .8, lit = o.rgb !== false, vanes = o.pump === 'vanes', tile = o.pump === 'tile', sides = { octagon: 8, round: 48, square: 4, hexagon: 6 }[o.pump] || 8, R = sides === 4 ? 33 : 31, sh = (r, c) => sides === 4 ? rrect(0, 0, r * 2, r * 2, c + 4, 6) : sides === 48 ? circle(0, 0, r, 56) : ngon(sides, r, c);
  if (vanes) {   // a tall square block whose cover hides a small fan, seen through a ring of fixed vanes
    k.at(T(px, py, pz), () => {
      k.add(plate(rrect(0, 0, 53, 53, 3, 3), 3, { b: .5 }), m.metal, null, C.copper); k.add(plate(rrect(0, 0, 82, 88, 8, 5), 24, { b: 1 }), m.abs, T(0, 0, 3), C.dark); k.add(plate(rrect(0, 0, 88, 98, 11, 7), 3, { b: .6 }), m.abs, T(0, 0, 27.6), C.cool);
      k.add(plate(rrect(0, 0, 91, 104, 13, 8), 31, { holes: [circle(0, 0, 38.5, 72)], b: 1.6 }), m.abs, T(0, 0, 31.4), C.white); k.add(turned([[38.8, 26], [38.8, 30.6], [37.8, 31.2], [36.8, 30.6], [36.8, 26]].reverse(), 80), lit ? m.lens : m.satin, T(0, 0, 31.4, Math.PI / 2, 0, 0), lit ? '#8a90a0' : '#aab1b9', lit ? 2 : null);
      k.add(plate(circle(0, 0, 41, 56), 1.6, { b: 0 }), m.matte, T(0, 0, 32), C.ink); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.add(box(1.2, 7.4, 13, .4), m.matte, T(s * 45.3, -33 + i * 11, 43), '#4a4f56');
    });
    const v = fanRotor(m, { n: 17, bore: 37.8, r0: 14.6, lit: false, sweep: .7, chord: [.2, .24], rise: [12, 10], y0: 14.6, accent: '#aeb4bc', tint }); v.applyMatrix4(aim(px, py, pz + 39.6, 0, 0, 1)); g.add(v); if (lit) lamps.push([px, py, pz + 96, .16]);
  } else if (tile) k.at(T(px, py, pz), () => {   // 89 mm square, 67 mm deep, with a wide screen set into the face
    const q = (w, c) => rrect(0, 0, w, w, c, 8), Q = k.tint, Z = 58;
    k.add(plate(rrect(0, 0, 53, 53, 3, 3), 3, { b: .5 }), m.metal, null, C.copper); k.add(plate(q(82, 11), 6, { b: .8 }), m.abs, T(0, 0, 3), C.dark); k.add(plate(q(88, 14), 38, { b: 1.4 }), m.abs, T(0, 0, 9), C.white);
    k.add(plate(q(86.4, 13), 3, { b: .2 }), lit ? m.lens : m.satin, T(0, 0, 47), '#8a90a0', lit ? 1.7 : null); k.add(plate(q(89, 14), 16.4, { b: 2.2 }), m.abs, T(0, 0, 50), C.white);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.add(box(.9, 2.2, 24, .3), m.matte, T(s * 44.2, -24 + i * 6, 27), '#c2c8ce');
    k.tint = null; k.add(plate(rrect(0, 0, 58, 45, 4.5, 6), .7, { b: .2 }), m.chip, T(0, 0, 66.3), '#08090a'); k.tint = Q;
    // the reading: a dial, two figures and a small graph
    const f = 67.05, on = (w, h, x, y, g = 1.5) => k.add(box(w, h, .25, .1), lit ? m.lens : m.satin, T(x, y, f), lit ? '#9aa0b0' : '#cfd5dc', lit ? g : null), seg = { 4: 'bcfg', 7: 'abc' }, D = (n, x, y) => { const S = { a: [0, 8, 1], b: [3.6, 4, 0], c: [3.6, -4, 0], d: [0, -8, 1], e: [-3.6, -4, 0], f: [-3.6, 4, 0], g: [0, 0, 1] }; for (const c of seg[n]) on(S[c][2] ? 6 : 1.5, S[c][2] ? 1.5 : 6.8, x + S[c][0], y + S[c][1], 2.1); };
    D(4, -17.5, 5); D(7, -6.5, 5); k.add(plate(circle(0, 0, 1.9, 20), .3, { holes: [circle(0, 0, 1, 16)], b: .05 }), lit ? m.lens : m.satin, T(1.2, 11.6, f), lit ? '#9aa0b0' : '#cfd5dc', lit ? 2 : null);
    for (let i = 0; i < 24; i++) { const a = 2.3 - i * .2, r = 9.4; if (i < 23) k.add(box(1.5, 3, .25, .1), lit ? m.lens : m.satin, T(16.5 + Math.cos(a) * r, 4 + Math.sin(a) * r, f, 0, 0, a - Math.PI / 2), lit ? '#9aa0b0' : '#cfd5dc', lit ? (i < 13 ? 1.9 : .35) : null); }
    [3, 4.4, 3.6, 5.6, 4.6, 6.8, 5.2, 7.4, 6, 5, 6.4, 4.2, 5.4, 3.8].forEach((h, i) => on(2.2, h, -23 + i * 3.5, -17.6 + h / 2, .9 + h * .11));
    arms(k, m);
  }); else k.at(T(px, py, pz), () => {
    k.add(plate(rrect(0, 0, 53, 53, 3, 3), 3, { b: .5 }), m.metal, null, C.copper); k.add(plate(sh(R - 2.5, 3), 5, { b: .6 }), m.abs, T(0, 0, 3), C.dark); k.add(plate(sh(R, 5), 30, { b: 1.2 }), m.abs, T(0, 0, 8), C.white);
    k.add(plate(sh(R - 1.4, 5), 3, { b: .2 }), lit ? m.lens : m.satin, T(0, 0, 38), '#8a90a0', lit ? 2 : null); k.add(plate(sh(R, 5), 9, { holes: [sh(R - 3.4, 4)], b: 1 }), m.abs, T(0, 0, 41), C.white);
    if (o.screen) { k.add(plate(sh(R - 3.2, 4), 6, { b: .4 }), m.chip, T(0, 0, 42), '#08090a'); for (let i = 0; i < 3; i++) k.add(plate(circle(0, 0, 21 - i * 6, 48), .5, { holes: [circle(0, 0, 18.6 - i * 6, 48)], b: .1 }), m.lens, T(0, 0, 48), '#9aa0b0', 1.5 - i * .3); }
    else { k.add(plate(sh(R - 3.2, 4), 3, { b: .2 }), lit ? m.lens : m.satin, T(0, 0, 44), '#8a90a0', lit ? 2.2 : null); k.add(plate(sh(R - 6.8, 4), 2, { holes: [sh(R - 12.4, 3)], b: .5 }), m.abs, T(0, 0, 47.8), C.white); k.add(plate(sh(R - 15.8, 3), 2, { holes: [circle(0, 0, 10.2, 32)], b: .5 }), m.abs, T(0, 0, 47.8), C.white); k.add(turned([[0, 0], [7.4, 0], [7.8, .5], [7.6, 2.2], [6.6, 2.9], [0, 2.9]], 36), m.metal, T(0, 0, 47, Math.PI / 2, 0, 0), '#d5dae0'); }
    arms(k, m);
  });
  const { n, s, at, c } = P.rad, half = n * s / 2, xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * s), basis = (x, y, z, p) => new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)).setPosition(...p);
  const M = at === 'top' ? T(c, P.top, P.rz) : at === 'side' ? basis([0, 1, 0], [0, 0, -1], [-1, 0, 0], [P.wallX, c, P.tray - 53]) : basis([0, 1, 0], [-1, 0, 0], [0, 0, 1], [P.Lf - 62, c, P.frontZ]);
  k.at(M, () => {   // radiator: fins, rails, tanks; fans below it
    const w = s - 6, core = n * s; k.add(quadMM(core + 2, w), m.radiator, T(0, -2.2, 0, -Math.PI / 2, 0, 0)); k.add(quadMM(core + 2, w), m.radiator, T(0, -24.8, 0, Math.PI / 2, 0, 0)); k.add(box(core + 1, 20, w - 1, 0), m.matte, T(0, -13.5, 0), '#6f757d');
    for (const q of [-1, 1]) { k.add(plate(rrect(0, -13.5, core + 4, 27, .8, 2), 1.6, { holes: xs.map(x => slot(x - s * .35, -13.5, x + s * .35, -13.5, 5, 4)), b: .3 }), m.coatIn, inXY(q * (s / 2 - .8) - .8), C.white); for (const y of [-.8, -26.2]) k.add(box(core + 4, 1.6, 8, .3), m.coatIn, T(0, y, q * (s / 2 - 4)), C.white); }
    k.add(plate(rrect(-half - 6.5, 0, 13, s, 3.4, 4), 27, { b: 1.4 }), m.coatIn, inXZ(-27), C.white); k.add(plate(rrect(half + 11, 0, 22, s, 3.4, 4), 27, { b: 1.4 }), m.coatIn, inXZ(-27), C.white);
  });
  k.tint = fanTint; for (const x of xs) fanAt(k, g, m, M.clone().multiply(T(x, -27, 0, Math.PI, 0, 0)), o, rotors, proto, s / 120); k.tint = tint;
  if (lit) { const q = V(0, -88, at === 'top' ? -20 : 0).applyMatrix4(M); lamps.push([q.x, q.y, q.z, .12 + n * .1]); }
  // two tubes, from the pump to the radiator's tank
  for (const l of [0, 1]) {
    const dy = l ? -10.5 : 10.5, over = at === 'side' && P.grom && !vanes, up = tile ? 52 : 38, A = over ? [px + (l ? 10.5 : -10.5), py + up, pz + (tile ? 30 : 21)] : vanes ? [px + 52, py + dy - 22, pz + 30] : tile ? [px + 52, py + dy, pz + 24] : [px + 38, py + dy, pz + 21], zz = l ? 19 : -18, back = at === 'top' && c + half + 11 < px + 90;
    k.at(over ? aim(A[0], A[1] - 7.5, A[2], 0, 1, 0) : aim(A[0] - 7.5, A[1], A[2], 1, 0, 0), () => k.add(turned([[0, 0], [8, 0], [8.4, .5], [8.4, 5], [7.6, 6], [7, 6], [7, 9], [0, 9]], 24), m.abs, null, C.white));
    let pts; const lead = vanes ? [A, [A[0] + 6, A[1], A[2] + 9], [A[0] + 15, A[1] - 1, A[2] + 30 + l * 3]] : [A, [A[0] + 8, A[1], A[2] + 5], [A[0] + 28, A[1] - 1, A[2] + 26 + l * 3]], lim = P.W - 38;
    if (at === 'top') { const E = [c + half + 11, P.top - 38, P.rz + zz], dx = E[0] - A[0], z1 = Math.min(A[2] + 61 + l * 12, lim - 6 + l * 8), z2 = Math.min(A[2] + 79 + l * 20, lim + l * 8);
      pts = back ? [...lead, [A[0] + 36, A[1] + 30, z1 - 10], [E[0] + 10, E[1] - 40, E[2] + 8], [E[0], E[1] - 12, E[2] + 2], E] : [...lead, [A[0] + dx * .33, A[1] - 7 - l * 4, z1], [A[0] + dx * .63, A[1] - 9 - l * 6, z2], [A[0] + dx * .87, A[1] + 16 - l * 4, z2 + 1], [E[0] - 3, E[1] - 37 - l * 4, E[2] + 10], [E[0], E[1] - 12, E[2] + 2], E]; }
    else if (over) { const { x, y } = P.grom, e = l ? -9 : 9, Z = A[2]; pts = [A, [A[0], A[1] + 9, Z + 3], [A[0] + (l ? 3 : 0), A[1] + 30, Z + 17], [A[0] + (l ? 18 : 12), y + e - (l ? 30 : 22), Z + 27], [A[0] + (l ? 40 : 38), y + e - 5, Z + 29], [x - 26, y + e + 1, Z + 19], [x - 5, y + e, Z - 6], [x + 4, y + e, P.bz - 4], [x + 5, y + e, P.tray - 16]]; }   // hidden hoses: up from the pump and through the opening above the board
    else if (at === 'side') pts = [...lead, [A[0] + 62, A[1] + 16, A[2] + 40 + l * 10], [P.port - 22, py + 44 + dy, P.bz + 46 + l * 6], [P.port + 4, py + 52 + dy, P.bz + 10], [P.port + 4, py + 53 + dy, P.tray - 12]];
    else { const E = [P.Lf - 66, c + half + 10, P.frontZ + zz], dx = E[0] - A[0]; pts = [...lead, [A[0] + dx * .42, A[1] + 6 - l * 6, Math.min(A[2] + 62 + l * 14, lim)], [A[0] + dx * .72, (A[1] + E[1]) / 2 + 12 - l * 8, E[2] + 22], [E[0] - 26, E[1] - 4, E[2] + 6], E]; }
    k.add(tube(pts, 6.1, 130, 16, { uv: [40, 6] }), m.braid, null, o.tubes || (o.color === '#eceef1' ? '#f1f3f5' : o.color)); k.at(over ? aim(...A, 0, 1, .2) : aim(...A, 1, 0, .2), () => k.add(turned([[7.1, -2], [7.3, -1.6], [7.3, 5], [6.4, 6], [6, 6]], 24), m.abs, null, C.cool));
    const e = pts[pts.length - 1]; if (at === 'top') k.at(T(e[0], e[1] - 5, e[2]), () => k.add(turned([[6, 0], [7.2, .4], [7.4, 1], [7.4, 9], [6.8, 9.6], [6.8, 11], [8.6, 11], [9, 11.4], [9, 15], [8.6, 15.6], [0, 15.6]], 26), m.abs, null, C.cool)); else if (at === 'front') k.at(aim(e[0] - 8, e[1], e[2], 1, 0, 0), () => k.add(turned([[6, 0], [7.4, 1], [7.4, 9], [9, 10], [9, 14], [0, 14]], 26), m.abs, null, C.cool));
  }
  k.build(g); return { group: g, rotors, lamps };
}

function air(k, g, m, P, o, rotors, proto, fanTint, lamps) {
  const H = o.tall || 155, tint = k.tint;
  k.at(T(P.cx, P.cy, P.bz + .8), () => {
    k.add(plate(rrect(0, 0, 40, 40, 1, 3), 10, { b: .5 }), m.metal, T(0, 0, 1), '#d9c4b4'); k.add(plate(rrect(0, 0, 44, 46, 2, 3), 8, { b: .8 }), m.satin, T(0, 0, 10), C.white); arms(k, m);
    if (o.kind === 'low') {
      const h = Math.max(24, H - 27 - 20); for (let i = 0; i < 46; i++) k.add(box(.4, 92, h - 8, 0), m.fin, T(-46 + i * 2.05, 0, 20 + h / 2), '#cfd3d8'); for (const q of [-30, -10, 10, 30]) k.add(tube([[-20, q * .4, 6], [-44, q, 12], [-50, q, 24], [-44, q, 34], [30, q, 34]], 3, 30, 10), m.metal, null, '#d9cfc6'); return;
    }
    const two = o.kind === 'dual', xs = two ? [-37, 37] : [-8], d = two ? 46 : 52, z0 = 40, n = Math.floor((H - z0 - 8) / 2.3);
    for (const x of xs) {
      const fin = plate(poly([[x - d / 2, -58], [x + d / 2, -58], [x + d / 2, -14], [x + d / 2 - 5, 0], [x + d / 2, 14], [x + d / 2, 58], [x - d / 2, 58], [x - d / 2, 14], [x - d / 2 + 5, 0], [x - d / 2, -14]], 2, 2), .42, { b: 0 });
      for (let i = 0; i < n; i++) k.add(fin, luma(o.color) < .25 ? m.satin : m.fin, T(0, 0, z0 + i * 2.3), luma(o.color) < .25 ? '#dfe3e7' : '#d3d7dc');
      k.add(plate(rrect(x, 0, d + 3, 119, 3, 4), 6, { b: 1.2 }), m.abs, T(0, 0, z0 + n * 2.3), C.white); k.add(plate(rrect(x, 0, d - 14, 96, 2, 3), .8, { b: .3 }), m.satin, T(0, 0, z0 + n * 2.3 + 6), '#aab1b9');
      if (o.rgb !== false) k.add(plate(rrect(x, 0, d + 1, 117, 3, 4), 1.2, { b: .2 }), m.lens, T(0, 0, z0 + n * 2.3 - 1.4), '#9aa0b0', 1.5);
      for (const q of [-42, -25, -8, 8, 25, 42]) k.add(tube([[x * .2, q * .5, 6], [x * .55, q * .66, 8], [x + (q % 2 ? 6 : -6), q, 24], [x + (q % 2 ? 6 : -6), q, 44], [x + (q % 2 ? 6 : -6), q, z0 + n * 2.3 + 1]], 3, 36, 10), m.metal, null, '#d9cfc6');
    }
  });
  k.tint = fanTint; const z = P.bz + 92, at = o.kind === 'low' ? [T(P.cx, P.cy, P.bz + (H - 26), Math.PI / 2, 0, 0)] : o.kind === 'dual' ? [aim(P.cx - 13, P.cy, z, 1, 0, 0), aim(P.cx + 61, P.cy, z, 1, 0, 0)] : [aim(P.cx + 19, P.cy, z, 1, 0, 0)];
  for (const q of at) fanAt(k, g, m, q, o, rotors, proto, o.kind === 'low' ? .78 : 1); k.tint = tint;
  if (o.rgb !== false) lamps.push([P.cx + 30, P.cy, P.bz + H + 6, .3]);
  k.build(g); return { group: g, rotors, lamps };
}
