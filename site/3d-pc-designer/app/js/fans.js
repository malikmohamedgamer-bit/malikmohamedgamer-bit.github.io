// 120 mm fans: a static frame and a rotor with twisted, frosted blades.
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, turned, rod, box, sheet, tube, torus } from './geo.js';
import { C, inXZ, screw } from './common.js';

// Axis +Y. Rear (struts) at y=0, open face at y=25.
export function fanFrame(k, m, { col = C.white, pad = C.silver, bore = 57.4, screws = true, seg = 80, struts = true } = {}) {
  const S = 52.5, holes = n => [[-S, -S], [S, -S], [S, S], [-S, S]].map(([x, y]) => circle(x, y, 2.3, n));
  const front = plate(rrect(0, 0, 120, 120, 7.5, 6), 4.6, { holes: [circle(0, 0, bore + 1, seg), ...holes(12)], b: .45 });
  const rear = plate(rrect(0, 0, 120, 120, 7.5, 6), 4, { holes: [circle(0, 0, bore + .6, seg), ...holes(10)], b: .45 });
  k.add(front, m.abs, inXZ(20.4), col); k.add(rear, m.abs, inXZ(0), col);
  k.add(turned([[bore + 1.4, 24.95], [bore + .45, 24.2], [bore, 22.4], [bore, 1.5], [bore + .9, .05]], seg), m.abs, null, col);   // duct
  k.add(turned([[bore + 1.7, 3.6], [bore + 1.7, 21]], 56), m.abs, null, col);
  for (const [x, z] of [[-S, -S], [S, -S], [S, S], [-S, S]]) {
    k.add(rod(4.1, 17, 14, .2), m.abs, T(x, 12.3, z), col);
    const sx = Math.sign(x), sz = Math.sign(z);
    k.add(plate([[sx * 58.6, sz * 43], [sx * 58.6, sz * 55], [sx * 55, sz * 58.6], [sx * 43, sz * 58.6], [sx * 45.6, sz * 50.4], [sx * 50.4, sz * 45.6]].map(p => p), .7, { b: .25, crease: .9 }), m.matte, inXZ(24.8), pad);
    if (screws) screw(k, m, T(x, 25.4, z), { s: 1.05, col: C.cool, spin: x + z });
  }
  if (struts) {
    k.add(turned([[0, 0], [20, 0], [21, .8], [21, 3.4], [20, 4], [0, 4]], 40), m.abs, null, col);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .55, p = s => [Math.cos(a + s * .32) * (19 + s * 39), 2.2, Math.sin(a + s * .32) * (19 + s * 39)];
      for (let j = 0; j < 5; j++) { const A = p(j / 5), B = p((j + 1) / 5), dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz); k.add(box(l + .6, 4, 2.8, .7), m.abs, T((A[0] + B[0]) / 2, 2.2, (A[2] + B[2]) / 2, 0, -Math.atan2(dz, dx), 0), col); }
    }
    k.add(rod(16, .3, 32), m.matte, T(0, -.05, 0), C.silver);
  }
}

// kind: {n blades, hub colour, bore, lit}
export function fanRotor(m, { n = 9, hub = C.white, bore = 57.4, r0 = 19.4, lit = true, col = null, sweep = .5, y0 = 11.4, chord = [.62, .84], rise = [12.6, 11], dir = 1, accent = C.silver, tint = null, ring = false } = {}) {
  const k = new Kit(); k.tint = tint; const R = bore - 1.1;
  const blade = sheet((s, t) => {
    const r = r0 - .6 + s * (R - r0 + .6), w = chord[0] + (chord[1] - chord[0]) * s, a = dir * (sweep * Math.pow(s, 1.35) + (t - .5) * w);
    return [Math.cos(a) * r, y0 + (t - .5) * (rise[0] + (rise[1] - rise[0]) * s) + Math.sin(Math.PI * t) * 1.5, Math.sin(a) * r];
  }, 14, 9, 1.7, (s, t) => 1.5 * Math.exp(-s * 2.5) + .24 + .12 * t * (1 - s));
  for (let i = 0; i < n; i++) k.add(blade, lit ? m.blade : m.abs, T(0, 0, 0, 0, i / n * Math.PI * 2, 0), col || (lit ? '#b4bac6' : C.white), lit ? 1 : null);
  if (ring) k.add(turned([[R - 1.3, y0 - 5.2], [R - .9, y0 - 5.8], [R + .3, y0 - 5.8], [R + .6, y0 - 5.2], [R + .6, y0 + 5.6], [R + .3, y0 + 6.2], [R - .9, y0 + 6.2], [R - 1.3, y0 + 5.6], [R - 1.3, y0 - 5.2]], 72), m.abs, null, col || C.white);   // a band that joins the blade tips
  k.add(turned([[r0 - .8, 3.8], [r0, 4.6], [r0, 19.4], [r0 - .6, 20.9], [r0 - 2, 21.7], [r0 - 3.2, 21.9], [r0 - 3.6, 21.3], [0, 21.3]], 48), m.abs, null, hub);
  k.add(turned([[r0 - 3.7, 21.3], [r0 - 4, 21.75], [r0 - 5, 21.75], [r0 - 5.3, 21.3]], 48), m.metal, null, accent);
  k.add(turned([[7, 21.3], [6.4, 21.7], [0, 21.7]], 32), m.abs, null, hub);
  return k.build();
}
