// Modular power supply, 150 x 86 mm. Local axes: x from the mains inlet to the sockets, fan toward -z.
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, poly, box, rod, turned, tube, torus, slot } from './geo.js';
import { C, inXY, inYZ, screw, aim, painter } from './common.js';
import { fanRotor } from './fans.js';
import { canvas, tex } from './mats.js';

export function buildPsu(m, o) {
  const k = new Kit(), g = new THREE.Group(); k.tint = painter(m, o.color);
  k.at(T(0, 0, 0, 0, 0, 0, (o.len || 150) / 150, 1, 1), () => {
    // shell: fan side faces the outer panel (-z)
    k.add(plate(rrect(75, 75, 150, 150, 1.4, 3), 2, { holes: [circle(75, 75, 67, 72)], b: .5 }), m.coat, inXY(0), C.white);
    k.add(plate(rrect(75, 75, 150, 150, 1.4, 3), 66, { holes: [rrect(75, 75, 146, 146, 1, 2)], b: .2 }), m.coat, inXY(1.6), C.white);
    k.add(plate(rrect(75, 75, 149, 149, 1.4, 3), 18.4, { b: .6 }), m.coat, inXY(67.6), '#3a3e44');
    k.add(box(146, 146, 1, 0), m.matte, T(75, 75, 40), C.ink); k.add(box(1, 146, 64, 0), m.matte, T(5.4, 75, 35), C.ink);
    for (let i = 0; i < 5; i++) k.add(box(1, 30 - i * 3, 9, .3), m.metal, T(4.4, 60 + i * 20, 24 + (i % 3) * 16), '#5b6067');
    // wire guard
    for (let i = 0; i < 9; i++) k.add(torus(8 + i * 7.4, .95, 64, 6), m.metal, T(75, 75, .2), '#e2e6ea');
    for (let i = 0; i < 4; i++) k.add(rod(1, 134, 8, .1), m.metal, T(75, 75, 1.4, 0, 0, i * Math.PI / 4), '#d5dae0'); k.add(rod(10, 1.2, 36), m.metal, T(75, 75, .1, Math.PI / 2, 0, 0), '#e2e6ea');
    for (const [x, y] of [[13, 13], [137, 13], [137, 137], [13, 137]]) screw(k, m, aim(x, y, 0, 0, 0, -1), { s: .95 });
    k.add(plate([[2, 128], [2, 96], [22, 150], [10, 150]].map(([x, y]) => [x, Math.min(y, 148)]), .5, { b: .1 }), m.satin, inXY(-.4), '#aab1b9');
    // modular sockets on the inner end
    k.at(T(150, 0, 0), () => {
      k.add(plate(rrect(43, 75, 80, 144, 1, 2), 1.4, { b: .3 }), m.matte, inYZ(-.4), '#1d2023');
      const s = (z, y, nx, ny) => { const w = nx * 4.6 + 2, h = ny * 4.6 + 2; k.add(plate(rrect(z, y, w, h, .6, 2), 3.4, { b: .3 }), m.abs, inYZ(.6), C.black); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.add(box(.3, 3.4, 3.4, 0), m.matte, T(4.05, y + (j - (ny - 1) / 2) * 4.6, z + (i - (nx - 1) / 2) * 4.6), '#3a3e44'); };
      s(20, 46, 2, 10); s(20, 112, 2, 9); for (let i = 0; i < 4; i++) s(44, 24 + i * 32, 2, 4); for (let i = 0; i < 3; i++) s(68, 28 + i * 40, 2, 5);
    });
    // outer end: honeycomb, mains inlet, switch
    k.add(plate(rrect(43, 75, 84, 148, 1, 2), 1.4, { holes: [rrect(43, 98, 74, 92, 2, 3), rrect(30, 24, 34, 28, 2, 3), rrect(66, 24, 16, 24, 1, 2)], b: .3 }), m.coat, inYZ(-1), C.white);
    k.add(box(.2, 92, 74, 0), m.matte, T(-.12, 98, 43), C.ink); k.at(T(-.4, 98, 43, 0, -Math.PI / 2, 0), () => { const q = 37, h = 46; k.add({ p: [-q, -h, 0, q, -h, 0, q, h, 0, -q, h, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], u: [-q, -h, q, -h, q, h, -q, h], i: [0, 1, 2, 0, 2, 3] }, m.hex, null, C.white); });
    k.add(plate(rrect(30, 24, 33, 27, 2, 3), 12, { holes: [poly([[17, 14], [43, 14], [43, 28], [37, 34], [23, 34], [17, 28]], 1, 2)], b: .4 }), m.abs, inYZ(-2.4), C.black); for (const [z, y] of [[23, 20], [30, 27], [37, 20]]) k.add(box(9, 5.4, 1.6, .2), m.metal, T(4, y, z), C.silver);
    k.add(plate(rrect(66, 24, 15, 23, 1, 2), 3, { b: .4 }), m.abs, inYZ(-2), C.black); k.add(box(3, 17, 10, .8), m.abs, T(-2.6, 24, 66, 0, 0, .14), C.dark); k.add(box(.3, 4, .7, 0), m.led, T(-4, 29, 66), '#dfe3e8'); k.add(torus(1.7, .3, 18, 5), m.led, T(-4.3, 19.6, 66, 0, Math.PI / 2, 0), '#dfe3e8');
    for (const [z, y] of [[8, 6], [8, 144], [79, 6], [79, 122]]) screw(k, m, aim(-1.1, y, z, -1, 0, 0), { s: 1.1 });
  });
  k.build(g);
  const r = fanRotor(m, { n: 11, lit: false, bore: 66, r0: 19, col: '#d9dde2', hub: C.white, chord: [.5, .6], y0: 11, tint: painter(m, o.color) }); r.position.set((o.len || 150) / 2, 75, 26); r.rotation.x = -Math.PI / 2; g.add(r);
  return g;
}
