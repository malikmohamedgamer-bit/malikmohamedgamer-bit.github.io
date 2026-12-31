// A case of any size in three layouts: two chambers with glass, a classic tower, or a small box.
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, poly, box, rod, turned, quadMM, slot } from './geo.js';
import { C, inXZ, inXY, inYZ, screw, thumbScrew, aim, painter, shade } from './common.js';

const shift = (s, x, y) => ({ ...s, u: s.u.map((v, i) => v + (i % 2 ? y : x)) });
const meshXY = (k, mat, cx, cy, w, h, z, col = C.white) => k.add(shift(quadMM(w, h), cx, cy), mat, T(cx, cy, z), col);
const meshXZ = (k, mat, cx, cz, w, d, y, col = C.white) => k.add(quadMM(w, d), mat, T(cx, y, cz, -Math.PI / 2, 0, 0), col);
const meshYZ = (k, mat, cz, cy, w, h, x, col = C.white) => k.add(quadMM(w, h), mat, T(x, cy, cz, 0, Math.PI / 2, 0), col);
const disc = (r, n) => { const p = [0, 0, 0], q = [0, 0, 1], u = [0, 0], i = []; for (let a = 0; a <= n; a++) { const t = a / n * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; p.push(x, y, 0); q.push(0, 0, 1); u.push(x, y); if (a < n) i.push(0, a + 1, a + 2); } return { p, n: q, u, i }; };
const collar = (r0, r1, n) => turned([[r1, -.4], [r1, .3], [r1 - .3, .6], [r0 + .3, .6], [r0, .3], [r0, -.4]], n);
const small = (k, m, at) => k.at(at, () => { k.add(turned([[0, 0], [3.4, 0], [3.7, .4], [3.7, 3], [3.2, 3.5], [0, 3.5]], 18), m.metal, null, C.silver); k.add(box(4.6, .2, .9, 0), m.matte, T(0, 3.5, 0, 0, .5, 0), C.ink); });

export function buildCase(m, P, o, used) {
  const { L, H, W, dual, Lf, tray, by, bz } = P, out = {}, M = m.coat, I = m.coatIn, tint = painter(m, o.color, o.accent), kit = () => { const k = new Kit(); k.tint = tint; return k; };
  const low = P.low, y0 = low ? 1 : 20, rb = low ? 10 : dual ? 24 : 14, rt = low ? 18 : dual ? 24 : 14, yl = low ? 9 : 26, y1 = y0 + rb, y2 = H - rt, ym = (y1 + y2) / 2, hg = y2 - y1 - 1;
  const ring = (cx, cz, l, w, t, r) => [rrect(cx, cz, l, w, r, 6), [rrect(cx, cz, l - t * 2, w - t * 2, Math.max(.5, r - t * .5), 5)]];

  /* chassis */
  let k = kit();
  if (!low) for (const x of [8, L - 64]) for (const z of [10, W - 56]) { k.add(plate(poly([[x + 5, 2], [x + 51, 2], [x + 56, 21], [x, 21]], [3, 3, 1, 1], 4), 46, { b: 1.4 }), M, inXY(z), C.white); k.add(box(40, 3, 38, .8), m.matte, T(x + 28, 1.5, z + 23), '#4a4f56'); }
  let [ol, h] = ring(Lf / 2, W / 2, Lf, W, 8, 7);
  k.add(plate(ol, rb, { holes: h, b: 1.5 }), M, inXZ(y0), C.white); k.add(plate(ol, rt, { holes: h, b: 1.8 }), M, inXZ(y2), C.white);
  // floor
  const nf = P.floorFans.length, fc = nf ? (P.floorFans[0] + P.floorFans[nf - 1]) / 2 : 0;
  if (nf && P.slant) {   // the floor fans lean toward the glass: a tilted tray, a flat step behind it, and closed ends
    const a = P.slant, rise = 60 * Math.sin(a), yc = 28.3 + rise, hw = 63, B = '#5b626b', zb = P.rz - hw * Math.cos(a), yb = yc + hw * Math.sin(a), zg = P.rz + hw * Math.cos(a), yg = yc - hw * Math.sin(a);
    k.at(T(0, yc, P.rz, a), () => { k.add(plate(rrect(Lf / 2, 0, Lf - 12, hw * 2, 2, 2), 1.6, { holes: [rrect(fc, 0, nf * 120 + 2, 112, 8, 4)], b: .4 }), I, inXZ(-2), C.white); meshXZ(k, m.mesh, fc, 0, nf * 120 + 4, 114, -1.6); meshXZ(k, m.meshFine, fc, 0, nf * 120 + 12, 118, -2.6, C.cool); k.add(box(Lf - 12, 9, 2, .6), I, T(Lf / 2, 2.4, hw - 1), C.white); });
    k.add(plate(rrect(Lf / 2, (tray + zb) / 2 + 1, Lf - 12, zb - tray + 6, 1, 2), 1.4, { holes: [slot(L * .3, (tray + zb) / 2 + 4, L * .3 + 90, (tray + zb) / 2 + 4, 20, 6)], b: .3 }), I, inXZ(yb - 2), C.white); k.add(box(108, 1, 21, .4), m.matte, T(L * .3 + 45, yb - 1.4, (tray + zb) / 2 + 4), '#3a3f45');
    k.add(box(Lf - 14, Math.max(2, yg - y1 + 2), 1.6, .3), I, T(Lf / 2, (yg + y1) / 2 - 1, zg - .6), C.white); for (const x of [6, Lf - 8]) k.add(plate([[zg, y1 - 1], [zg, yg], [zb, yb], [tray, yb], [tray, y1 - 1]].reverse(), 1.6, { b: .3 }), I, inYZ(x), C.white);
    k.add(plate(rrect(Lf / 2, W / 2, Lf - 13, W - 13, 2, 2), 1.2, { b: .3 }), I, inXZ(y0 + 2), C.white);
  } else if (nf) { k.add(plate(rrect(Lf / 2, W / 2, Lf - 12, W - 12, 2, 2), 1.2, { holes: [rrect(fc, P.rz, nf * 120 + 2, 112, 8, 4), ...(dual ? [30, 58, 86].filter(z => z < P.rz - 62).flatMap(z => [slot(L * .43, z, L * .43 + 70, z, 5), slot(L * .43 + 90, z, L * .43 + 160, z, 5)]) : [])], b: .3 }), I, inXZ(27), C.white); meshXZ(k, m.mesh, fc, P.rz, nf * 120 + 4, 114, 27.4); meshXZ(k, m.meshFine, fc, P.rz, nf * 120 + 12, 118, 23.6, C.cool); }
  else { k.add(plate(rrect(Lf / 2, W / 2, Lf - 12, W - 12, 2, 2), 1.2, { holes: [rrect(84, P.psu.z - 75, 132, 128, 6, 4)], b: .3 }), I, inXZ(25), C.white); meshXZ(k, m.meshFine, 84, P.psu.z - 75, 136, 132, 24.6, C.cool); }
  // rear wall: ports, expansion slots, fan, power supply
  { const S = P.slots, holes = [rrect(bz + 18.6, by - 79.2, 43.4, 157.6, 1, 2)], R = P.rear, sz = Math.min(104, W - 8 - (bz + 9)), sc = bz + 9 + sz / 2;
    if (R) holes.push(circle(R.z, R.y, 57.6 * R.s, 72), ...[-1, 1].flatMap(a => [-1, 1].map(b => circle(R.z + a * 52.5 * R.s, R.y + b * 52.5 * R.s, 2.4, 10))));
    S.forEach(y => holes.push(rrect(sc, y, sz, 13.4, .8, 2)));
    if (dual) { holes.push(rrect(47, 117, 84, 148, 2, 3)); if (H > 330) holes.push(rrect(47, (204 + H - 42) / 2, Math.min(66, tray - 26), H - 42 - 204 - 14, 4, 4)); } else if (P.deck > 100) holes.push(rrect(P.psu.z - 75, P.psu.y + 43, 146, 82, 2, 3));
    const vent = dual || by + 24 < H - 11; if (vent) holes.push(rrect((bz + 9 + W - 14) / 2, by + (dual ? 20 : 23), W - 30 - bz, dual ? 14 : 12, 3, 3));
    k.add(plate([[3, yl], [W - 3, yl], [W - 3, H - 9], [3, H - 9]], 1.2, { holes, b: .25 }), M, inYZ(4), C.white);
    if (vent) meshYZ(k, m.hex, (bz + 9 + W - 14) / 2, by + (dual ? 20 : 23), W - 28 - bz, 16, 4.6); if (dual && H > 330) meshYZ(k, m.hex, 47, (204 + H - 42) / 2, Math.min(68, tray - 24), H - 42 - 204 - 12, 4.6);
    if (R) { k.add(disc(57.6 * R.s, 64), m.hex, T(4.6, R.y, R.z, 0, -Math.PI / 2, 0), C.white); k.add(collar(58.2 * R.s, 61 * R.s, 72), M, T(3.8, R.y, R.z, 0, 0, Math.PI / 2), C.white); for (const a of [-1, 1]) for (const b of [-1, 1]) screw(k, m, aim(4, R.y + b * 52.5 * R.s, R.z + a * 52.5 * R.s, -1, 0, 0), { s: 1.15, col: C.white }); }
    S.forEach((y, i) => { if (i >= used) { const n = Math.floor((sz - 8) / 7.6); k.add(plate(rrect(sc, y, sz + 12, 18.6, .8, 2), 1, { holes: Array.from({ length: n }, (_, j) => slot(sc - (n - 1) * 3.8 + j * 7.6, y - 4.4, sc - (n - 1) * 3.8 + j * 7.6, y + 4.4, 3.4, 5)), b: .2 }), M, inYZ(2.8), C.white); } small(k, m, T(11, y, bz + 9 + sz + 6, Math.PI / 2, 0, 0)); }); }
  for (const [z, d] of [[W - 9.6, 10.4], [5.6, 8]]) k.add(box(9, hg + 2, d, 1.2), M, T(4.6, ym, z), C.white);
  for (const y of [y1 + 42, y2 - 41]) thumbScrew(k, m, aim(.4, y, 5.6, -1, 0, 0, .3), C.white);
  // tray that carries the board, with cable ports
  { const tx = dual ? 262 : Lf - 10, lo = P.deck > 100 ? 28 : 28, ports = [[P.port, by - 218, 8, 50], [P.port, by - 150, 8, 44], [P.port, by - 87, 8, 62], [P.port, by - 20, 8, 40], [P.port, by - 280, 8, 44], ...[55, 130, 205].map(x => [x, by + (dual ? 29 : 27), 42, 12])].filter(([x, y, w, q]) => y - q / 2 > P.deck + 8 && y + q / 2 < H - 13 && x + w / 2 < tx - 4);
    k.add(plate([[5, lo], [tx, lo], [tx, H - 9], [5, H - 9]], 1.2, { holes: [...ports.map(([x, y, w, q]) => rrect(x, y, w, q, 3, 4)), rrect(P.cx, P.cy, 96, 120, 5, 4)], b: .25 }), I, inXY(tray - .2), C.white);
    for (const [x, y, w, q] of ports) k.add(plate(rrect(x, y, w + 2.6, q + 2.6, 4, 4), 2.4, { holes: [rrect(x, y, w - 1, q - 1, 2.6, 4)], b: .7 }), m.matte, inXY(tray - .8), '#4a4f56'); }
  if (dual) {
    // raised cable cover, side fan wall, front post
    const ch = H - 37, cy = (28 + H - 9) / 2, w0 = 281, w1 = L - 10, xc = P.wallX, n = P.sideFans.length;
    k.add(box(20, ch, 30, 1.8), I, T(271.4, cy, tray + 3), C.white); k.add(box(1, ch - 10, 24, .3), I, T(281.6, cy, tray + 2), C.shell); for (let i = 0; i < 3; i++) k.add(box(3, 58, .8, .3), m.matte, T(271.4, cy + (i - 1) * ch / 3.3, tray + 18.1), '#aab1b9');
    const gap = n ? H - 32 - (P.sideFans[n - 1] + 62) : 0;
    k.add(plate([[w0, 28], [w1, 28], [w1, H - 9], [w0, H - 9]], 1.2, { holes: [...P.sideFans.map(y => circle(xc, y, 57.6, 64)), ...(gap > 12 ? [rrect(xc, H - 28 - gap / 2, w1 - w0 - 28, gap, 4, 4)] : [])], b: .25 }), I, inXY(tray - 27), C.white);
    if (gap > 12) meshXY(k, m.mesh, xc, H - 28 - gap / 2, w1 - w0 - 26, gap + 2, tray - 26.6); for (const y of P.sideFans) k.add(disc(57.6, 64), m.mesh, T(xc, y, tray - 26.6), C.white);
    k.add(plate([[2, 28], [tray - 22, 28], [tray - 22, H - 9], [2, H - 9]], 1.2, { b: .3 }), I, inYZ(L - 11), C.white); k.add(box(12, hg + 3, 35.4, 2), M, T(L - 6, ym, 17.8), C.white); k.add(box(1, hg, 3, .3), m.matte, T(L - .4, ym, 36.2), '#c2c8ce');
  } else {
    if (P.deck > 100) {   // cover over the power supply, with a window of slots
      const e = Lf - 58; k.add(plate([[5, tray + 2], [e, tray + 2], [e, W - 8], [5, W - 8]], 1.6, { holes: [rrect(Math.min(e - 70, 200), P.rz, Math.min(230, e - 60), 100, 5, 4)], b: .3 }), I, inXZ(P.deck - 1.6), C.white); meshXZ(k, m.mesh, Math.min(e - 70, 200), P.rz, Math.min(230, e - 60) + 2, 102, P.deck - 1);
      const hs = []; for (let i = 0; i < 12; i++) hs.push(slot(e - 150 + i * 11, 58, e - 126 + i * 11, 96, 4.4, 4)); k.add(plate(poly([[5, 27], [e, 27], [e, P.deck], [5, P.deck]], 1, 2), 1.6, { holes: e > 200 ? hs : [], b: .3 }), I, inXY(W - 9.6), C.white); k.add(box(e - 10, 90, 1, 0), m.matte, T(e / 2, 74, W - 13), C.ink); k.add(plate([[tray + 2, 27], [W - 8, 27], [W - 8, P.deck], [tray + 2, P.deck]], 1.2, { b: .3 }), I, inYZ(e - 1.2), C.white);
    }
    if (P.frontFans.length) k.add(plate(rrect(P.frontZ, (30 + H - 12) / 2, W - tray - 10, H - 46, 3, 3), 1.2, { holes: P.frontFans.map(y => circle(P.frontZ, y, 57.6, 56)), b: .25 }), I, inYZ(Lf - 8), C.white);
    for (const z of [5.6, W - 5.6]) k.add(box(11, hg + 2, 11, 1.4), M, T(Lf - 5.5, ym, z), C.white);
  }
  // roof rails
  const nt = P.topFans.length, tc = (P.topFans[0] + P.topFans[nt - 1]) / 2;
  k.add(plate([[5, 3], [Lf - 7, 3], [Lf - 7, W - 4], [5, W - 4]], 1.2, { holes: [rrect(tc, P.rz, Math.min(Lf - 36, nt * 120 + 24), 98, 5, 4), ...P.topFans.flatMap(x => [P.rz - 57, P.rz + 57].map(z => slot(x - 44, z, x + 44, z, 4.4, 4)))], b: .25 }), I, inXZ(H - 9.8), C.white);
  out.chassis = k.build();

  /* roof cover with its filter and buttons */
  k = kit(); const rw = Math.min(129, W - 18 - 38), rc = W - 12.5 - rw / 2, rl = Lf - 27;
  k.add(plate(rrect(Lf / 2, W / 2, Lf - 17, W - 17, 3, 4), 2.4, { holes: [rrect(Lf / 2 - 3, rc, rl, rw, 8, 5)], b: .6 }), M, inXZ(H - 5.4), C.white);
  k.add(plate(rrect(Lf / 2 - 3, rc, rl - 1.4, rw - 1.4, 7.4, 5), 2.6, { holes: [rrect(Lf / 2 - 3, rc, rl - 12, rw - 12, 4, 4)], b: .8 }), m.abs, inXZ(H - 4.6), C.cool);
  if (low && o.top !== 'glass') {   // long line-shaped vents and a brushed strip beside them
    const h = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) h.push(slot(Lf / 2 - 3 + s * 12, rc - 52 + i * 13, Lf / 2 - 3 + s * (rl / 2 - 16), rc - 52 + i * 13, 6.2, 5)); k.add(plate(rrect(Lf / 2 - 3, rc, rl - 9, rw - 9, 4, 4), 1.6, { holes: h, b: .5 }), M, inXZ(H - 4.2), C.white); meshXZ(k, m.meshFine, Lf / 2 - 3, rc, rl - 9, rw - 9, H - 5, C.cool); const sw = W - 26 - rw; if (sw > 30) k.add(plate(rrect(Lf / 2, 10 + sw / 2, Lf - 22, sw, 2, 4), .8, { b: .3 }), m.satin, inXZ(H - 3), '#aab1b9');
  } else if (o.top === 'glass') k.add(box(rl - 13, 3, rw - 13, .4), m.glass, T(Lf / 2 - 3, H - 3.6, rc)); else { meshXZ(k, m.mesh, Lf / 2 - 3, rc, rl - 9, rw - 9, H - 3.2); meshXZ(k, m.meshFine, Lf / 2 - 3, rc, rl - 9, rw - 9, H - 4.1, C.cool); for (let i = 1; i < 3; i++) k.add(box(3.4, 1.8, rw - 11, .5), m.abs, T(14.5 + i * rl / 3, H - 3.6, rc), C.cool); }
  const io = low ? new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)).setPosition(L + .1, -268, 18) : T(Lf - 420, H - 3, 24), ports = low ? new Kit() : k; ports.tint = tint;   // buttons and ports: on the roof, or low on the front edge
  ports.at(io, () => { const k = ports;
    k.at(T(390, 0, 0), () => { k.add(turned([[8.6, 0], [8.6, .5], [7.6, .8], [7, .3]], 40), m.metal, null, C.silver); k.add(turned([[6.8, -.4], [6.8, 1], [6.2, 1.5], [0, 1.6]], 36), m.metal, null, '#d9dee3'); k.add(collar(3.1, 3.7, 28), m.led, T(0, 1.62, 0, 0, .4, 0), '#ffffff'); });
    k.add(plate(rrect(352, 0, 15.6, 7.8, .8, 3), .7, { holes: [rrect(352, 0, 13.4, 5.6, .3, 2)], b: .2 }), m.metal, inXZ(0), C.silver); k.add(box(13.4, .2, 5.6, 0), m.matte, T(352, -.05, 0), C.ink); k.add(box(12, .5, 2, .1), m.abs, T(352, .1, -1), '#2a67c9');
    k.add(plate(rrect(326, 0, 11.4, 5.4, 2.6, 6), .7, { holes: [rrect(326, 0, 9.2, 3.2, 1.6, 6)], b: .2 }), m.metal, inXZ(0), C.silver); k.add(box(9, .2, 3, 0), m.matte, T(326, -.05, 0), C.ink); k.add(turned([[4.4, 0], [4.4, .5], [3.6, .7], [2.1, .7], [1.9, 0]], 28), m.metal, T(306, 0, 0), C.silver);
  });
  out.roof = k.build(); const ioParts = low ? ports : null;

  /* steel side panel */
  k = kit(); const side = [[3, y1 + 1], [Lf - 3, y1 + 1], [Lf - 3, y2 - 1], [3, y2 - 1]], vents = dual ? [[P.wallX, H / 2, 112, Math.min(H - 130, P.sideFans.length * 120 - 8 || 120)], [81, 117, 134, 134]] : [];
  k.add(plate(poly(side, 2, 3), 1.4, { holes: vents.map(([x, y, w, q]) => rrect(x, y, w, q, 7, 5)), b: .6 }), M, inXY(-1.2), C.white);
  k.add(plate(poly(side, 2, 3), 7, { holes: [[[5.4, y1 + 3.4], [Lf - 5.4, y1 + 3.4], [Lf - 5.4, y2 - 3.4], [5.4, y2 - 3.4]]], b: .2 }), M, inXY(0), C.white);
  for (const [x, y, w, q] of vents) meshXY(k, m.mesh, x, y, w + 2, q + 2, -.4);
  out.sidePanel = k.build();

  /* glass, or a steel sheet if the owner prefers */
  const gl = dual ? L - 6.6 : Lf - 5; k = kit();
  if (o.side === 'solid' || o.side === 'mesh') { k.add(plate(poly([[3, y1 + 1], [gl, y1 + 1], [gl, y2 - 1], [3, y2 - 1]], 2, 3), 2, { holes: o.side === 'mesh' ? [rrect(gl / 2, ym, gl - 34, hg - 34, 8, 5)] : [], b: .6 }), M, inXY(W - 3), C.white); if (o.side === 'mesh') meshXY(k, m.mesh, gl / 2, ym, gl - 32, hg - 32, W - 2); }
  else { k.add(box(gl, hg, 4, .5), m.glass, T(gl / 2 + 3.2, ym, W - 2)); k.add(box(.9, hg, 4, .1), m.glassEdge, T(gl + 2.6, ym, W - 2)); k.add(box(.9, hg, 4, .1), m.glassEdge, T(3.4, ym, W - 2)); }
  out.glassSide = k.build();
  k = kit();
  if (dual) { const d = W - 36; k.add(box(4, hg, d, .5), m.glass, T(L - 2, ym, 36 + d / 2)); k.add(box(4, hg, .9, .1), m.glassEdge, T(L - 2, ym, W - .2)); k.add(box(4, hg, .9, .1), m.glassEdge, T(L - 2, ym, 36.4)); }
  else {
    const yc = (y0 + H) / 2, fh = H - y0, face = o.front || 'mesh', z0 = W / 2;
    if (face === 'solid') { k.add(plate(rrect(z0, yc, W, fh, 8, 6), 18, { b: 2.2 }), M, inYZ(Lf + 3), C.white); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.add(box(9, (fh - 90) / 11, .8, .2), m.matte, T(Lf + 12, y0 + 52 + i * (fh - 80) / 9, z0 + s * (W / 2 + .1)), '#3a3e44'); }
    else {
      k.add(plate(rrect(z0, yc, W, fh, 8, 6), 18, { holes: [rrect(z0, yc, W - 20, fh - 20, 5, 5)], b: 1.8 }), M, inYZ(Lf + 3), C.white);
      if (face === 'wood') { const n = Math.floor((W - 24) / 11.5), st = (W - 22) / n; for (let i = 0; i < n; i++) k.add(box(11, fh - 19, st - 4.2, 1.2), m.wood, T(Lf + 14.4, yc, z0 + (i - (n - 1) / 2) * st), o.wood || '#b98a5a'); meshYZ(k, m.meshFine, z0, yc, W - 18, fh - 18, Lf + 7, '#2b2e33'); }
      else if (face === 'glass') { k.add(box(4, fh - 21, W - 21, .5), m.glass, T(Lf + 18, yc, z0)); }
      else { meshYZ(k, m.mesh, z0, yc, W - 18, fh - 18, Lf + 17.6); meshYZ(k, m.meshFine, z0, yc, W - 18, fh - 18, Lf + 12, C.cool); k.add(box(2.4, fh - 20, 3, .8), M, T(Lf + 18, yc, z0 - W * .22), C.white); }
    }
  }
  out.front = k.build(); if (ioParts) out.front.add(ioParts.build());
  return out;
}
