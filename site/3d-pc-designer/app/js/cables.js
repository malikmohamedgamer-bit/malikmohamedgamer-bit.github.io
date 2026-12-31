// Sleeved power cables in any colour, routed from the board and the graphics card to the ports in the tray.
import { Kit, T, tube, box, plate, rrect, rod, slot } from './geo.js';
import { C, powerPlug, wire, comb, aim, inXZ } from './common.js';

export function buildBoardCables(m, P, col) {
  const k = new Kit(), S = m.matte, x0 = P.bx + P.F.w - 9.4, y0 = P.by - 87, z0 = P.bz, px = P.port, dx = px - 1.4 - x0;
  k.at(T(x0, y0, z0 + 8), () => k.at(T(0, 0, 0, 0, 0, Math.PI / 2), () => powerPlug(k, m, 12, 2, { col })));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const x = x0 + (j - .5) * 4.2, y = y0 + (i - 5.5) * 4.2, L = j ? 0 : 1; wire(k, S, [[x, y, z0 + 20], [x + .4, y, z0 + 26 + L * 2], [x + 5 + L, y, z0 + 31 + L * 3.4], ...(dx > 40 ? [[x + dx * .5, y, z0 + 31 + L * 3.4]] : []), [px - 1.4 + j * .6, y, z0 + 24 + L * 4], [px + 2.2 - L * 2.2, y, z0 + 6], [px + 1.6 - L * 2.6, y, z0 - 18]], 1.45, col, 28); }
  const ex = P.bx + 48, ey = P.by - 7.4, up = Math.min(24, P.H - 12 - ey);
  k.at(T(ex, ey, z0 + 8), () => powerPlug(k, m, 4, 2, { col }));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = ex + (i - 1.5) * 4.2, y = ey + (j - .5) * 4.2, L = j ? 0 : 1; wire(k, S, [[x, y, z0 + 20], [x, y + 1, z0 + 27 + L * 2], [x, y + 10 + L * 2, z0 + 34 + L * 3], [x, ey + up * 1.1 + L * 3, z0 + 27 + L * 3], [x, ey + up * 1.45 + L * 3, z0 + 8], [x, ey + up * 1.45 + L * 2, z0 - 16]], 1.45, col, 24); }
  if (P.F.w > 200) for (const [d, c] of [[0, col], [3, '#8b929a']]) wire(k, S, [[P.cx + d, P.cy + 30, z0 + 29], [P.cx + 1 + d, P.cy + 39, z0 + 33], [P.cx + 12 + d, P.cy + 51, z0 + 38], [P.cx + 30 + d, P.cy + 61, z0 + 34], [P.cx + 42 + d * 3, P.cy + 71, z0 + 19], [P.cx + 43 + d * 4.4, P.cy + 74, z0 + 10]], 1.3, c, 26);
  return k.build();
}
export function buildCardCables(m, P, card, col) {
  const k = new Kit(), S = m.matte, one = card.plugs.length === 1 && card.plugs[0][1] === 6;
  card.plugs.forEach(([lx, q], n) => {
    const x0 = P.card.x + lx, y0 = P.card.y - 3.2, z0 = P.card.z + card.plugZ + 8, py = P.by - 150, p = one ? 3 : 4.2;
    k.at(T(x0, y0, z0), () => powerPlug(k, m, q, 2, { h: 15, col, pitch: p }));
    for (let i = 0; i < q; i++) for (let j = 0; j < 2; j++) {
      const x = x0 + (i - (q - 1) / 2) * p, y = y0 + (j - .5) * p, L = j ? 0 : 1, s = (i - (q - 1) / 2) * 3.1 + (n - (card.plugs.length - 1) / 2) * 13.6, up = L * 3.1, dx = Math.max(24, P.port - x0), top = P.card.y + 21.5;
      wire(k, S, [[x, y, z0 + 13], [x, y + .5, z0 + 21 + up], [x + 1, y + 7, z0 + 28 + up], [x + 5, y + 17 + up * .3, z0 + 27.5 + up], [x + 13, top - 2.5 + up, z0 + 15 + s * .4], [x0 + dx * .55 + s * .4, top + up, z0 - 12 - s * .5], [x0 + dx * .8 + s * .16, top + up, P.bz + 83 - s * .9], [P.port - 6, top - 1.5 + up, P.bz + 47 - s * .9], [P.port - L * 2, py + 4 + s * .9, P.bz + 15], [P.port + 1 - L * 2.4, py + s * 1.1, P.bz - 19]], 1.45, col, 52);
    }
    if (!one) comb(k, m, aim(x0 + 2.4, y0 + 12, z0 + 29.6, .16, 1, .04).multiply(T(0, 0, 0, -Math.PI / 2, 0, 0)), q, 2, 3.9);
  });
  return k.build();
}
// a card that faces the glass: its holder over the floor fans, the flat riser cable from the board, and its power cables
export function buildStand(m, P, card, o, col) {
  const k = new Kit(), S = m.matte, { y, z } = P.stand, x0 = P.bx + 47, sy = P.by - P.sv, sz = P.bz + 11, L = o.len, B = '#1c1f23';
  k.at(T(x0 + 41, sy, sz + 9), () => { k.add(box(96, 13, 15, 1.6), m.abs, null, C.dark); k.add(box(84, 5, 3, .6), m.abs, T(0, 0, -8), C.dark); });
  k.add(box(98, 10, 15, 1.4), m.abs, T(P.card.x + 90, y - 1.5, z), C.dark);
  for (let i = 0; i < 10; i++) { const x = x0 + 2 + i * 8.7, e = P.card.x + 51 + i * 8.7; k.add(tube([[x, sy, sz + 15], [x, sy - 2, sz + 27], [x, sy - 16, sz + 36], [x + (e - x) * .3, sy - (sy - y) * .62, sz + 37], [e, y + 6, Math.min(z - 26, sz + 62)], [e, y - 11, z - 13], [e, y - 9, z - 2]], 3.1, 44, 8), S, null, i % 2 ? '#26292e' : '#1f2226'); }
  k.add(plate(rrect(P.card.x + 8 + L * .5, z + 12, L * .92, 34, 4, 4), 2, { holes: [slot(P.card.x + 150, z + 13, P.card.x + L - 40, z + 13, 12, 5)], b: .5 }), m.coatIn, inXZ(y - 15), B); for (const x of [26, L - 26]) for (const q of [0, 24]) k.add(rod(3, 9, 16), m.metal, T(P.card.x + x, y - 18.5, z + q), C.silver);
  k.add(box(26, 7, 34, 1.4), m.abs, T(P.card.x + L - 34, y - 10, z + 14), C.dark);
  card.plugs.forEach(([lx, q], n) => { const px = P.card.x + lx, py = y + card.plugZ + 8, pz = z + 3.2, p = q === 6 ? 3 : 4.2; k.at(T(px, py, pz, -Math.PI / 2, 0, 0), () => powerPlug(k, m, q, 2, { h: 15, col, pitch: p }));
    for (let i = 0; i < q; i++) for (let j = 0; j < 2; j++) { const x = px + (i - (q - 1) / 2) * p, zz = pz + (j - .5) * p, s = (i - (q - 1) / 2) * 3.1 + (n - (card.plugs.length - 1) / 2) * 13.6, u = j ? 3 : 0, ey = P.by - 150; wire(k, S, [[x, py + 13, zz], [x + 1, py + 22 + u, zz - 1], [x + 9, py + 33 + u, zz - 12], [x + (P.port - x) * .45, py + 36 + u, z - 34 - s * .4], [P.port - 22, ey + 8 + s * .8, P.bz + 62], [P.port - u, ey + s, P.bz + 20], [P.port + 1 - u, ey + s * 1.05, P.bz - 19]], 1.45, col, 44); } });
  return k.build();
}
export function buildRearCables(m, P, col) {   // tidy bundles behind the tray, seen with the steel panel off
  const k = new Kit(), S = m.matte, X = P.psu.x + 153, Y = P.psu.y, z = P.tray - 14;
  const run = (n, rad, pts) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = rad * Math.sqrt((i + .4) / n); wire(k, S, pts.map(([x, y, zz], j) => [x + Math.cos(a + j * .4) * q * .5, y + Math.sin(a + j * .4) * q, zz + Math.cos(a) * q * .7]), 1.45, col, 36, 5); } };
  for (const [y, w, zz] of [[46, 46, 20], [112, 40, 20], [24, 18, 44], [56, 18, 44], [88, 18, 44]]) k.add(box(16, w, 10, .8), m.abs, T(X + 11, Y + y, 4 + zz), col);
  run(14, 8, [[X + 18, Y + 60, 24], [X + 34, Y + 80, 30], [X + 54, P.by - 150, 56], [P.port - 30, P.by - 92, z], [P.port, P.by - 87, P.tray - 2]]);
  run(8, 5, [[X + 18, Y + 24, 48], [X + 30, Y + 46, 52], [X + 32, P.by - 170, z], [X + 10, P.by - 70, z], [90, P.by + 6, z], [55, P.by + 26, P.tray - 2]]);
  run(8, 5, [[X + 18, Y + 70, 48], [X + 40, Y + 84, 54], [P.port - 20, P.by - 154, z], [P.port, P.by - 150, P.tray - 2]]);
  return k.build();
}
