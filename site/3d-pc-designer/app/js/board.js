// Motherboards in three sizes. Local axes: u right, v down from the top-left corner, z off the board.
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, poly, box, rod, turned, tube, quad, slot, seeded } from './geo.js';
import { C, inXY, inYZ, screw, pinBlock, powerSocket, aim, painter, luma } from './common.js';
import { canvas, tex, lit } from './mats.js';

export const at = (u, v, z = 0) => T(u, -v, z);
const HOLES = { itx: [[6.4, 10.2], [163.8, 10.2], [6.4, 165.1], [163.8, 165.1]], matx: [[6.4, 10.2], [163.8, 10.2], [235, 10.2], [6.4, 165.1], [163.8, 165.1], [235, 165.1], [33, 236.5], [163.8, 236.5], [235, 236.5]], atx: [[6.4, 10.2], [163.8, 10.2], [235, 10.2], [6.4, 165.1], [163.8, 165.1], [235, 165.1], [6.4, 297.5], [163.8, 297.5], [235, 297.5]] };

/* ---------- the printed circuit, painted ---------- */
function paintBoard(px, F, form, body, small) {
  const W = F.w, H = F.h, [c, g] = canvas(px, Math.round(px * H / W)), s = px / W, r = seeded(11); g.scale(s, s);
  g.fillStyle = '#c9cdd2'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? 'rgba(226,229,233,.35)' : 'rgba(168,174,182,.22)'; const x = r() * W, y = r() * H, w = 20 + r() * 60, h = 14 + r() * 46; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 6, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - 6); g.lineTo(x + w - 6, y + h); g.lineTo(x, y + h); g.fill(); }
  const run = (n, gap, pts, w = .22, col = 'rgba(112,119,128,.75)') => {
    g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round';
    for (let i = 0; i < n; i++) { g.beginPath(); const o = (i - n / 2) * gap; pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1, q = [p[0] - dy / l * o, p[1] + dx / l * o]; k ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); }
  };
  const sx = form === 'itx' ? -36 : 0, dv = H - 244;
  for (let i = 0; i < 9; i++) { const y = 34 + i * 12; run(9, .62, [[156 + sx, 66 + i * 4], [166 + sx, 66 + i * 4 + (y - 66 - i * 4) * .4], [176 + sx, y], [222 + sx, y]]); }
  run(16, .7, [[112 + sx, 116], [104 + sx * .5, 134], [96, 150], [96, 166]]); run(16, .7, [[134 + sx, 116], [128 + sx * .5, 136], [122, 150], [122, 166]]);
  if (form !== 'itx') { run(8, .7, [[142, 116], [146, 140], [150, 158], [160, 176]]); run(10, .7, [[178, 214 + dv], [196, 226 + dv], [214, 226 + dv], [236, 214 + dv]]); run(12, .66, [[186, 180], [206, 176], [220, 160], [230, 150]]); run(8, .66, [[160, 200 + dv], [140, 218 + dv], [96, 218 + dv], [40, 218 + dv], [28, 206 + dv]]); }
  run(10, .6, [[60, 160], [40, 160], [24, 172], [24, H - 44], [34, H - 18]]);
  for (let i = 0; i < 90; i++) { let x = r() * W, y = r() * H; g.lineWidth = .16 + r() * .22; g.strokeStyle = 'rgba(122,129,138,.6)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { const d = Math.floor(r() * 8) * Math.PI / 4, l = 3 + r() * 16; x += Math.cos(d) * l; y += Math.sin(d) * l; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#8d949c'; g.beginPath(); g.arc(x, y, .42, 0, 7); g.fill(); }
  g.fillStyle = '#9aa1a9'; for (let i = 0; i < (small ? 900 : 2200); i++) g.fillRect(r() * W, r() * H, .55, .55);
  for (const [x, y] of HOLES[form]) { g.fillStyle = '#b9bec5'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); }
  g.fillStyle = '#4a5058'; const txt = (t, x, y, h = 1.9, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.font = `600 ${h}px "Arial Narrow", Arial, sans-serif`; g.fillText(t, 0, 0); g.restore(); };
  txt('PCIEX16', 14, 168, 2); txt('ATX_12V', 58, 5, 1.8); txt('CPU_FAN', 170 + sx, 15.5, 1.6); txt('F_AUDIO', 38, H - 10.5, 1.5); txt('ARGB', 82, H - 10.5, 1.5); txt('F_PANEL', W - 48, H - 1, 1.5);
  for (let i = 0; i < 120; i++) txt('RCLQU'[i % 5] + (100 + Math.floor(r() * 800)), 4 + r() * (W - 12), 4 + r() * (H - 8), .95, r() > .6 ? -Math.PI / 2 : 0);
  // any other body colour: dark boards get lighter tracks, the rest are washed over
  if (luma(body) < .45) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#9da2aa'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'color'; g.globalAlpha = .6; g.fillStyle = body; g.fillRect(0, 0, c.width, c.height); }
  else if (body !== '#eceef1') { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = body; g.fillRect(0, 0, c.width, c.height); }
  return c;
}

function capacitor(k, m, u, v, d = 6.3, h = 7.6, band = '#6d42b8') {     // solid polymer capacitor
  k.at(at(u, v), () => {
    k.add(box(d + .5, d + .5, .9, .3), m.chip, T(0, 0, .45), C.ink);
    k.add(turned([[0, .8], [d / 2 - .1, .8], [d / 2, 1.1], [d / 2, 1.9], [d / 2 - .25, 2.2], [d / 2, 2.5], [d / 2, h - .5], [d / 2 - .4, h], [d / 2 - .9, h], [d / 2 - 1, h - .15], [0, h - .15]], 20), m.metal, T(0, 0, 0, Math.PI / 2, 0, 0), '#d6dade');
    k.add(plate([[-d * .36, d * .2], [d * .36, d * .2], [d * .26, d * .34], [0, d * .42], [-d * .26, d * .34]], .06, { b: 0, back: false }), m.chip, T(0, 0, h - .1), band);
  });
}
const choke = (k, m, u, v, s = 7) => k.at(at(u, v), () => { k.add(box(s, s, 4.4, .5), m.chip, T(0, 0, 2.3), '#5b6067'); k.add(box(s * .5, .5, .3, 0), m.chip, T(0, 0, 4.5), '#c9cdd2'); for (const q of [-1, 1]) k.add(box(1, s * .55, 1.6, .1), m.metal, T(q * s / 2, 0, .9), C.silver); });
function chip(k, m, u, v, w, h, { t = 1.3, legs = true, col = '#1b1d20', dot = true } = {}) {
  k.at(at(u, v), () => {
    k.add(box(w, h, t, .15), m.chip, T(0, 0, t / 2 + .15), col);
    if (dot) k.add(rod(.45, .06, 10, 0), m.chip, T(-w / 2 + 1.2, h / 2 - 1.2, t + .16, Math.PI / 2, 0, 0), '#5a5f66');
    for (let i = 0; i < 3; i++) k.add(box(w * (.55 - i * .1), .28, .02, 0), m.chip, T(-w * .04, h * .12 - i * h * .16, t + .16), '#777d85');
    if (legs) { const L = box(.28, .9, .22, 0), n = Math.floor(w / .8), q = Math.floor(h / .8); for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.add(L, m.metal, T((i - (n - 1) / 2) * .8, s * (h / 2 + .3), .22), C.silver); for (let i = 0; i < q; i++) for (const s of [-1, 1]) k.add(L, m.metal, T(s * (w / 2 + .3), (i - (q - 1) / 2) * .8, .22, 0, 0, Math.PI / 2), C.silver); }
  });
}
function dimmSlot(k, m, u, v0, col) {
  const L = 142;
  k.at(at(u, v0 + L / 2), () => {
    k.add(plate(rrect(0, 0, 6.6, L, .5, 2), 6.6, { holes: [rrect(0, 0, 2, L - 7, .2, 1)], b: .3 }), m.abs, null, col);
    k.add(box(1.9, L - 7.2, 1, 0), m.matte, T(0, 0, .8), C.ink); k.add(box(2, 1.6, 5.4, 0), m.abs, T(0, 6.4, 3.2), col);
    const pin = box(.42, .5, 4, 0); for (let i = 0; i < 64; i++) for (const s of [-1, 1]) k.add(pin, m.metal, T(s * .78, -L / 2 + 5.2 + i * 2.1, 3.6), C.pin);
    k.add(box(7, 7.4, 9.4, .7), m.abs, T(0, L / 2 + 1.6, 4.7), C.white); k.add(box(5, 5, 11, 1), m.abs, T(0, L / 2 + 2.4, 8.4, -.24, 0, 0), C.cool);   // one-sided latch
    k.add(box(7, 4.6, 10.6, .7), m.abs, T(0, -L / 2 - .6, 5.3), C.white);
  });
}
function pcieSlot(k, m, u, v, steel) {
  const L = 89, o = L / 2;
  k.at(at(u + o, v), () => {
    k.add(plate(rrect(0, 0, L, 7.6, .5, 2), 11, { holes: [rrect(-L / 2 + 7.6, 0, 11.4, 2, .2, 1), rrect(8, 0, L - 21, 2, .2, 1)], b: .3 }), m.abs, null, steel ? C.dark : '#c9cdd2');
    k.add(box(L - 3, 1.9, 1, 0), m.matte, T(0, 0, 1), C.ink);
    const pin = box(.42, .4, 6, 0); for (let i = 0; i < 82; i++) for (const s of [-1, 1]) if (i < 11 || i > 13) k.add(pin, m.metal, T(-L / 2 + 3 + i * 1.0, s * .8, 6), C.pin);
    if (steel) {
      k.add(plate(rrect(0, 0, L + 1.6, 9.2, .8, 2), 9.6, { holes: [rrect(0, 0, L + .4, 8, .4, 1)], b: .3 }), m.metal, T(0, 0, .8), '#d3d8de');
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { k.add(box(4, .5, 1.2, .1), m.metal, T(-L / 2 + 9 + i * 14.2, s * 5, .8), '#d3d8de'); k.add(box(5, .12, 1.1, 0), m.chip, T(-L / 2 + 9 + i * 14.2, s * 4.65, 6.4), '#6b727a'); }
    }
    k.add(box(6, 8.4, 9, .6), m.abs, T(L / 2 + 3.4, 0, 4.5), C.white); k.add(box(9, 5, 2.4, .8), m.abs, T(L / 2 + 8.4, 0, 8.6, 0, .35, 0), C.white);
  });
}
const label = (w, h, paint, px = 512) => { const [c, g] = canvas(px, Math.round(px * h / w)); g.scale(px / w, px / w); paint(g, w, h); return tex(c); };

/* ---------- heatsinks: own faceted design ---------- */
// ridge(): a run of milled grooves; facet(): slanted cover panels with fine shadow gaps
function vrmLeft(k, m, glow = true) {
  const X = 40, H = 152;
  // rear cover over the ports, sloping down to the finned block
  const prof = poly([[0, 0], [66, 0], [66, 25], [47, 27], [39, 39], [0, 39]], [0, 0, 2, 3, 3, 2], 5);
  k.at(at(0, 2 + H), () => k.at(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)), () => {
    k.add(plate(prof, H, { b: .9 }), m.satin, null, '#dfe3e7');
  }));
  // grooves across the finned block
  for (let i = 0; i < 17; i++) k.add(box(17.6, 2.1, 6, .3), m.matte, at(57.4, 12 + i * 8.6, 24.2, 0, 0, 0), '#80878f');
  // slanted white panels on the top deck
  const deck = 39.05, panel = (pts, mat, col, h = 1.5) => k.add(plate(pts.map(([x, y]) => [x, -y]), h, { b: .5 }), mat, T(0, 0, deck), col);
  panel([[2, 5], [37, 5], [37, 36], [2, 71]], m.abs, C.white); panel([[2, 74.5], [37, 39.5], [37, 60], [2, 95]], m.satin, '#aab1b9', 1);
  panel([[2, 98.5], [37, 63.5], [37, 122], [22, 137], [2, 137]], m.abs, C.white); panel([[25.5, 137], [37, 125.5], [37, 149], [2, 149], [2, 140.5], [22, 140.5]], m.satin, '#aab1b9', 1);
  for (let i = 0; i < 5; i++) k.add(box(1, 34, .7, .15), m.satin, T(12 + i * 3.4, -(102 + i * -1.2), deck + 1.5, 0, 0, -Math.PI / 4), '#c6ccd3');
  k.add(plate([[3.5, -112], [6, -109.5], [6, -131], [3.5, -133.5]].reverse(), .5, { b: .1 }), glow ? m.lens : m.satin, T(0, 0, deck + 1.35), '#9aa0b0', glow ? 1.3 : null);               // light bar
  for (const v of [9, 146]) screw(k, m, T(61, -v, 25.5, Math.PI / 2, 0, 0), { s: .8 });
}
function vrmTop(k, m, u0 = 62, len = 100) {
  k.at(at(u0, 21), () => k.at(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)), () => {
    // comb profile, extruded along the board edge
    const pts = [[0, 3]]; for (let i = 0; i < 6; i++) { const y = i * 3.3; pts.push([y, 27 - i * .7], [y + 1.9, 27 - i * .7]); if (i < 5) pts.push([y + 1.9, 11], [y + 3.3, 11]); } pts.push([18.4, 3]);
    k.add(plate(pts, len, { b: .35, crease: .3 }), m.satin, null, '#dfe3e7');
  }));
  { const a = u0 + 4, e = u0 + len - 2, q = u0 + len * .66; k.add(plate([[a, -3], [q, -3], [q - 16, -19], [a, -19]].reverse(), 1.4, { b: .45 }), m.abs, T(0, 0, 26.4), C.white); k.add(plate([[q + 3.5, -3], [e, -3], [e, -19], [q - 12.5, -19]].reverse(), 1, { b: .4 }), m.satin, T(0, 0, 26.4), '#aab1b9'); }
  if (u0 === 62) k.add(tube([[50, -26, 15], [57, -23, 13], [64, -14, 11], [80, -11, 10]], 3, 20, 12), m.metal, null, '#d8c3b4');                                     // heat pipe between the two blocks
}
function socket(k, m) {
  k.at(at(131, 83), () => {
    k.add(plate(rrect(0, 0, 56, 74, 2, 3), 1.2, { b: .3 }), m.matte, null, '#4d535a');
    k.add(plate(rrect(0, 0, 52, 52, 1, 2), 4.2, { b: .3 }), m.abs, null, '#2a2d31');
    k.add(plate(poly([[-29, -36], [29, -36], [31, -30], [31, 30], [29, 36], [-29, 36], [-31, 30], [-31, -30]], 2, 3), 1.6, { holes: [rrect(0, 0, 41.5, 41.5, 3, 3)], b: .35 }), m.metal, T(0, 0, 5.1), '#c9ced4');
    for (const s of [-1, 1]) { k.add(box(22, 5, 2.4, .6), m.metal, T(0, s * 34.5, 6.4), '#b9bfc6'); for (const q of [-1, 1]) { k.add(rod(2.5, 7, 16), m.metal, T(q * 27, s * 33, 4.5, Math.PI / 2, 0, 0), C.silver); } }
    k.add(tube([[33.5, 30, 5], [33.5, -20, 5], [33, -34, 6], [20, -38.5, 6]], .9, 24, 8), m.metal, null, C.silver);
    // cooler brackets above and below the socket
    for (const s of [-1, 1]) { k.add(plate(poly([[-34, 41], [34, 41], [34, 51], [24, 55], [-24, 55], [-34, 51]].map(([x, y]) => [x, y * s]), 2.4, 3), 4.4, { holes: [[-27, 46], [27, 46]].map(([x, y]) => circle(x, y * s, 2.4, 14)), b: .5 }), m.abs, T(0, 0, .2), C.dark); for (const q of [-1, 1]) screw(k, m, T(q * 27, s * 46, 4.4, Math.PI / 2, 0, 0), { s: 1.2 }); }
  });
}
export function cpuLid(k, m, P) {   // the processor, shown when the cooler lifts away
  k.at(T(P.cx, P.cy, P.bz + 5.6), () => {
    k.add(plate(rrect(0, 0, 40, 40, .6, 2), 1.1, { b: .1 }), m.chip, null, '#3c7a5c');
    const e = []; const n = 4.3; // lid with eight cut-outs
    const q = [[-17.4, -17.4], [-8.4, -17.4], [-8.4, -13.4], [8.4, -13.4], [8.4, -17.4], [17.4, -17.4], [17.4, -8.4], [13.4, -8.4], [13.4, 8.4], [17.4, 8.4], [17.4, 17.4], [8.4, 17.4], [8.4, 13.4], [-8.4, 13.4], [-8.4, 17.4], [-17.4, 17.4], [-17.4, 8.4], [-13.4, 8.4], [-13.4, -8.4], [-17.4, -8.4]];
    k.add(plate(poly(q, 1, 3), 3.4, { b: .45 }), m.metal, T(0, 0, 1), '#cfd4da');
    for (let i = 0; i < 4; i++) k.at(T(0, 0, 0, 0, 0, i * Math.PI / 2), () => { for (let j = 0; j < 6; j++) for (const r of [0, 1]) k.add(box(1.1, .7, .7, .08), m.chip, T(-6.6 + j * 2.6, 15.4 + r * 1.5, 1.4), j % 2 ? '#b99b6b' : '#8b6b4a'); });
    for (let i = 0; i < 5; i++) k.add(box(i ? 15 - i * 1.6 : 19, i ? .7 : 1.4, .03, 0), m.chip, T(0, 6 - i * 3, 4.42), '#6d747c');
  });
}
export function ssd(k, m, P, size) {
  const L = 80, W = 22, sv = P.form === 'itx' ? 148.5 : 193, su = P.form === 'itx' ? 48 : 45;
  k.at(T(P.bx + su, P.by - sv, P.bz + 3), () => {
    k.add(plate(poly([[0, -W / 2], [L, -W / 2], [L, -2.2], [L - 2, 0], [L, 2.2], [L, W / 2], [0, W / 2]], [.4, .4, 1.4, 1.6, 1.4, .4, .4], 4), .8, { b: .1 }), m.chip, null, '#15171a');
    for (let i = 0; i < 33; i++) if (i < 26 || i > 28) k.add(box(3.4, .36, .04, 0), m.metal, T(1.9, -W / 2 + 2.2 + i * .54, .82), C.gold);
    k.add(box(14, 14, 1.2, .1), m.chip, T(18, 0, 1.4), '#23262a'); for (const x of [41, 62]) k.add(box(17, 19, 1.2, .1), m.chip, T(x, 0, 1.4), '#1b1d20');
    k.add(box(70, 20.6, .12, 0), m.chip, T(41, 0, 2.08), '#202226');
    const r = seeded(5); for (let i = 0; i < 26; i++) k.add(box(1, .55, .5, .05), m.chip, T(6 + r() * 5, -9 + r() * 18, 1), r() > .5 ? '#a98a5e' : '#2a2d31');
  });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(70, 20.6), lit(new THREE.MeshStandardMaterial({ roughness: .45, map: label(70, 20.6, (g, w, h) => {
    g.fillStyle = '#1d1f23'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9cdd2'; g.fillRect(0, 0, w, h * .46); g.fillStyle = '#26292d'; g.font = '700 7px Arial'; g.fillText(size, 46, 7.6);
    g.fillStyle = '#dfe2e6'; g.font = '600 3px Arial'; g.fillText('M.2 2280 NVMe', 4, 14.4); g.font = '400 2.1px Arial';  for (let i = 0; i < 34; i++) { g.fillRect(44 + i * .62, 12.4, i % 3 ? .2 : .4, 5); }
  }) })));
  lab.position.set(P.bx + su + 41, P.by - sv, P.bz + 3 + 2.16);
  return lab;
}
export function m2Cover(k, m, P) {   // heatsink plate over the drive
  if (P.form === 'itx') { k.at(T(P.bx, P.by, P.bz + 5.6), () => { k.add(plate([[40, -139.2], [140, -139.2], [140, -157.6], [40, -157.6]].reverse(), 7, { b: .7 }), m.satin, null, '#d9dde2'); for (let i = 0; i < 14; i++) k.add(box(2, 16, 1.6, .3), m.satin, T(46 + i * 6.8, -148.4, 7.4), '#aab1b9'); }); return; }
  const Y = v => P.sv > 150 ? v : 151 + (v - 171.5) * 66 / 43.5;   // a taller cover when the card's slot sits above it
  k.at(T(P.bx, P.by, P.bz + 5.6), () => {
    k.add(plate([[30, -Y(171.5)], [159, -Y(171.5)], [159, -Y(215)], [30, -Y(215)]].reverse(), 6.2, { b: .7 }), m.satin, null, '#d9dde2');
    const p = (pts, mat, col, h = 1.3) => k.add(plate(pts.map(([x, y]) => [x, -Y(y)]), h, { b: .4 }), mat, T(0, 0, 6.2), col);
    p([[32, 173.5], [84, 173.5], [45, 212.5], [32, 212.5]], m.abs, C.white); p([[87.5, 173.5], [101, 173.5], [62, 212.5], [48.5, 212.5]], m.satin, '#aab1b9', .8);
    p([[104.5, 173.5], [157, 173.5], [157, 190], [134.5, 212.5], [65.5, 212.5]], m.abs, C.white); p([[157, 193.5], [157, 212.5], [138, 212.5]], m.satin, '#aab1b9', .8);
    for (let i = 0; i < 6; i++) k.add(box(1, 30, .6, .15), m.satin, T(108 + i * 3.6, -Y(194 - i * .6), 7.5, 0, 0, -Math.PI / 4), '#c6ccd3');
    k.add(rod(3, 1.6, 20), m.metal, T(153, -Y(177.5), 7, Math.PI / 2, 0, 0), C.silver);
  });
}

export function buildBoard(m, hi, P, o) {
  const k = new Kit(), g = new THREE.Group(), r = seeded(21), F = P.F, W = F.w, H = F.h, itx = P.form === 'itx', atx = P.form === 'atx', dv = itx ? 0 : H - 244, sx = P.sx, hdr = H - 5.4; k.tint = painter(m, o.color, o.accent);
  k.at(T(P.bx, P.by, P.bz), () => {
    k.add(plate(rrect(W / 2, -H / 2, W, H, 2, 3), 1.6, { holes: HOLES[P.form].map(([u, v]) => circle(u, -v, 1.9, 12)), b: .15 }), m.chip, T(0, 0, -1.62), '#b4bac1');
    for (const [u, v] of HOLES[P.form]) { k.add(turned([[0, 0], [3, 0], [3, 6.4], [0, 6.4]], 6), m.metal, T(u, -v, -8, Math.PI / 2, 0, 0), C.brass); screw(k, m, T(u, -v, .05, Math.PI / 2, 0, 0), { s: 1.15, spin: u }); }
    k.add(plate(poly([[-32, -44], [32, -44], [36, -36], [36, 36], [32, 44], [-32, 44], [-36, 36], [-36, -36]], 3, 3), 1.8, { holes: [rrect(0, 0, 26, 26, 2, 3)], b: .4 }), m.satin, at(131 + sx, 83, -3.6), '#3f444b');
    for (const [x, y] of [[-27, -38], [27, -38], [27, 38], [-27, 38]]) k.add(turned([[0, 0], [4, 0], [4, 1.4], [3.4, 2], [0, 2]], 6), m.metal, aim(131 + sx + x, -83 + y, -3.6, 0, 0, -1), C.silver);
    for (let i = 0; i < 40; i++) k.add(rod(.55, .5, 6, 0), m.metal, T(131 + sx - 11 + (i % 8) * 3.1, -83 - 6.4 + Math.floor(i / 8) * 3.1, -1.8, Math.PI / 2, 0, 0), C.silver);
    k.at(T(0, 0, 0, 0, 0, 0, itx ? .84 : 1, 1, 1), () => vrmLeft(k, m, o.rgb !== false)); itx ? vrmTop(k, m, 58, 82) : vrmTop(k, m); k.at(T(sx, 0, 0), () => socket(k, m));
    // voltage regulators: chokes and capacitors round the socket
    if (!itx) for (let i = 0; i < 9; i++) choke(k, m, 73.5, 34 + i * 8.7); for (let i = 0; i < 7; i++) choke(k, m, 83 + i * 9.4 + sx * .6, 27.2);
    if (!itx) for (let i = 0; i < 8; i++) capacitor(k, m, 82.6, 42 + i * 8.7, 5.4, 6.4); for (let i = 0; i < (itx ? 0 : 5); i++) capacitor(k, m, 158 + (i % 2) * 7.2, 128 + Math.floor(i / 2) * 8, 6.3, 7.6); if (!itx) if (P.sv > 150) for (let i = 0; i < 4; i++) capacitor(k, m, 92 + i * 8, 146, 5.4, 6.4);
    for (let i = 0; i < F.ram; i++) dimmSlot(k, m, (itx ? 146 : 187) + i * 9.4, 17, i % 2 ? '#d5d9de' : '#8b929a');
    pcieSlot(k, m, 42, P.sv, true); if (!itx) pcieSlot(k, m, 42, 225, false); if (atx) { pcieSlot(k, m, 42, 285, false); k.add(plate([[30, -233.5], [159, -233.5], [159, -276], [30, -276]].reverse(), 11, { b: .7 }), m.satin, null, '#d9dde2'); k.add(plate([[32, -235.5], [100, -235.5], [62, -274], [32, -274]].reverse(), 1.3, { b: .4 }), m.abs, T(0, 0, 11), C.white); k.add(plate([[104, -235.5], [157, -235.5], [157, -274], [66, -274]].reverse(), .8, { b: .3 }), m.satin, T(0, 0, 11), '#aab1b9'); k.add(plate([[164, -160], [214, -160], [214, -200], [164, -200]].reverse(), 9, { b: .8 }), m.satin, null, '#d9dde2'); for (let i = 0; i < 7; i++) k.add(box(44, 1.6, 1.4, .3), m.satin, T(189, -(165 + i * 5), 9.4), '#aab1b9'); }
    k.at(at(W - 9.4, 87, 0), () => k.at(T(0, 0, 0, 0, 0, Math.PI / 2), () => powerSocket(k, m, 12, 2))); k.at(at(48, 7.4, 0), () => powerSocket(k, m, 4, 2));
    // chipset cover, lit along two edges
    if (!itx) k.at(T(0, -dv, 0), () => {
    k.add(plate([[163, -177], [180, -160], [214, -160], [214, -229], [163, -229]].reverse(), 9, { b: .8 }), m.satin, null, '#d9dde2');
    k.add(plate([[166, -179], [181.5, -163.5], [211, -163.5], [211, -186], [171, -226], [166, -226]].reverse(), 1.3, { b: .4 }), m.abs, T(0, 0, 9), C.white); k.add(plate([[211, -190.5], [211, -226], [175.5, -226]].reverse(), .9, { b: .3 }), m.satin, T(0, 0, 9), '#aab1b9');
    k.add(plate([[214.4, -186], [218.5, -186], [218.5, -233.4], [168, -233.4], [168, -229.4], [214.4, -229.4]].reverse(), 5, { b: .5 }), o.rgb === false ? m.satin : m.lens, T(0, 0, .3), '#9aa0b0', o.rgb === false ? null : 1.5);
    // SATA, front-panel USB, headers
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) k.at(at(232, 191 + i * 17.4, 3.6 + j * 8.2), () => { k.add(box(20, 15.4, 7.6, .5), m.abs, null, C.white); k.add(box(1, 11, 3, 0), m.matte, T(9.8, 0, 0), C.ink); k.add(box(3, 9, .9, 0), m.metal, T(9.2, 0, -.4), C.gold); });
    }); if (!itx) { k.at(at(229, 148, 0), () => { k.add(plate(rrect(0, 0, 7.6, 32, .5, 2), 10.4, { holes: [rrect(0, 0, 5.8, 30, .3, 1)], b: .25 }), m.abs, null, C.white); pinBlock(k, m, 2, 10, { pitch: 2, h: 8, base: 1.6 }); });
    k.at(at(238.6, 172, 0), () => { k.add(plate(rrect(0, 0, 5.4, 12, .6, 2), 9, { holes: [rrect(0, 0, 4, 10.4, .3, 1)], b: .25 }), m.metal, null, C.silver); k.add(box(1.1, 8, 7, .1), m.abs, T(0, 0, 4), C.black); });
    } else { k.at(at(158, 131, 6), () => { k.add(box(20, 15.4, 12, .5), m.abs, null, C.white); k.add(box(1, 11, 3, 0), m.matte, T(9.8, 0, 0), C.ink); }); k.at(at(160, 151), () => pinBlock(k, m, 2, 5, { col: C.dark })); }
    const row = [[42, 5, 2, 1], [63, 5, 1, 0], [86, 4, 1, 1], [100, 4, 1, 0], [118, 5, 2, 0], [134, 5, 2, 0]];
    if (!itx) for (const [u, nx, ny, sh] of row) k.at(at(u, hdr), () => pinBlock(k, m, nx, ny, { shroud: sh ? 7.4 : 0, scol: C.white, col: C.dark, skip: ny > 1 ? (i, j) => i === nx - 1 && j === 0 : null }));
    if (!itx) k.at(at(204, hdr), () => pinBlock(k, m, 10, 2, { col: '#e9ebee' }));
    const fan = (u, v, rot = 0) => k.at(at(u, v), () => k.at(T(0, 0, 0, 0, 0, rot), () => { pinBlock(k, m, 4, 1, { col: C.white, h: 9.6, base: 3 }); k.add(box(6.4, 1.2, 9, .3), m.abs, T(-.6, 2, 4.5), C.white); }));
    fan(itx ? 148 : 174, 9); if (!itx) { fan(188, 9); fan(152, hdr); } fan(W - 3.4, 136, Math.PI / 2); fan(W - 3.4, 44, Math.PI / 2); if (!itx && P.sv > 150) fan(75, 158);
    for (const [u, v] of [[W - 3.4, 28], [W - 3.4, 14]]) k.at(at(u, v), () => k.at(T(0, 0, 0, 0, 0, Math.PI / 2), () => pinBlock(k, m, 4, 1, { col: C.dark, skip: i => i === 2 })));
    // coin cell, controllers, audio corner
    if (!itx) k.at(T(0, -dv, 0), () => { k.at(at(18, 190, 0), () => { k.add(turned([[0, 0], [12, 0], [12.4, .5], [12.4, 4], [11, 4.6], [10.6, 2], [0, 2]], 40), m.abs, T(0, 0, 0, Math.PI / 2, 0, 0), C.white); k.add(turned([[0, 2], [9.6, 2], [10, 2.5], [10, 4.8], [9.4, 5.3], [0, 5.3]], 44), m.metal, T(0, 0, 0, Math.PI / 2, 0, 0), '#d2d6db'); k.add(box(3, 8, .5, .1), m.metal, T(0, 9.4, 5.4), C.silver); });
    chip(k, m, 17, 213, 9, 9); chip(k, m, 22, 230, 7, 7); chip(k, m, 223, 210, 12, 12); chip(k, m, 150, 221.5, 5, 5, { legs: true }); chip(k, m, 226, 118, 6, 4); chip(k, m, 88, 157, 5, 6); chip(k, m, 176, 28, 4, 4); chip(k, m, 175, 150, 7, 7); chip(k, m, 32, 158, 6, 6); chip(k, m, 107, 153, 6, 5); chip(k, m, 224, 30, 5, 5);
    for (let i = 0; i < 6; i++) capacitor(k, m, 6.5 + (i % 2) * 8, 205 + Math.floor(i / 2) * 9, 5.8, 8.4, '#c8973c');
    }); for (const [u, v] of itx ? [] : [[178, 145], [92, 156], [30, 222], [222, 226]]) k.add(plate(slot(u - 2.6, -v, u + 2.6, -v, 3.2, 6), 1.6, { b: .3 }), m.metal, null, '#d9dde2');
    for (let i = 0; i < 4; i++) k.add(box(1.6, .9, .7, .1), m.led, at(W - 18 + i * 3.4, 52, .5), ['#ff8a7a', '#ffd27a', '#fff', '#9effc0'][i]);
    if (!itx) k.at(at(224, 21, 0), () => { k.add(box(8, 8, 3.4, .4), m.abs, T(0, 0, 1.7), C.dark); k.add(rod(2.6, 3, 20), m.abs, T(0, 0, 4.4, Math.PI / 2, 0, 0), C.white); });
    // hundreds of tiny parts, in tidy rows
    const cols = ['#a78a62', '#8a6d4b', '#1e2023', '#c2b59b', '#2a2d31'], bodyA = box(1.05, .62, .58, .06), end = box(.32, .66, .62, .04);
    const tiny = (u, v, rot, c) => k.at(at(u, v, .32), () => k.at(T(0, 0, 0, 0, 0, rot), () => { k.add(bodyA, m.chip, null, c); k.add(end, m.metal, T(-.6, 0, 0), C.silver); k.add(end, m.metal, T(.6, 0, 0), C.silver); }));
    const blocks = [[92, 126, 14, 3], [146, 118, 9, 4], [174, 36, 2, 14], [174, 82, 2, 13], [96, 34, 18, 1], [168, 44, 1, 22], [28, 164, 4, 2], [138, 168, 8, 1], [22, 170, 5, 5], [222, 66, 3, 12], [222, 96, 3, 7], [144, 158, 6, 3], [10, 160, 5, 2], [170, 122, 3, 12], [224, 8, 5, 3], [212, 232, 4, 2], [160, 236, 10, 3], [70, 244 - 27, 12, 1], [100, 217.5, 14, 1], [26, 178, 1, 14], [220, 174, 2, 8], [24, 236, 4, 2], [40, 157, 9, 2], [112, 157, 9, 2]];
    for (let [u, v, nx, ny] of blocks) { if (v > 200) v += dv; if (itx && u > 140) u += sx; if (u + nx * 2.5 > W - 3 || v + ny * 1.7 > H - 3) continue; const c0 = cols[Math.floor(r() * cols.length)]; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() > .14) tiny(u + i * 2.5, v + j * 1.7, r() > .9 ? Math.PI / 2 : 0, r() > .75 ? cols[Math.floor(r() * 5)] : c0); }
  });
  // rear ports, read from the back of the case
  k.at(T(P.bx, P.by, P.bz), () => {
    const X = -3.6, usb = (v, z, c) => k.at(T(X, -v, z), () => { k.add(box(17, 13.2, 5.8, .4), m.metal, T(8, 0, 0), C.silver); k.add(box(.4, 12, 4.6, 0), m.matte, T(-.5, 0, 0), C.ink); k.add(box(1.4, 11, 1.7, .1), m.abs, T(-.4, 0, 1), c); });
    const pairs = [[26, '#20242a'], [44, '#2a67c9'], [90, '#2a67c9'], [108, '#c23a35']];
    for (const [v, c] of pairs) { usb(v, 6.2, c); usb(v, 14.4, c); usb(v, 22.6, c); }
    k.at(T(X, -62, 7), () => { k.add(plate(rrect(0, 0, 9, 3.4, 1.6, 5), 9, { holes: [rrect(0, 0, 8, 2.5, 1.2, 5)], b: .2 }), m.metal, inYZ(-.8).multiply(T(0, 0, 0, 0, 0, Math.PI / 2)), C.silver); k.add(box(.5, 6, .7, 0), m.abs, null, C.ink); });
    k.at(T(X, -66, 20), () => { k.add(box(16, 17, 7.6, .4), m.metal, T(8, 0, 0), C.silver); k.add(box(.5, 15.6, 5.4, .1), m.matte, T(-.5, 0, 0), C.ink); });      // display out
    k.at(T(X, -127, 9), () => { k.add(box(18, 16.4, 13.8, .4), m.metal, T(8.6, 0, 0), C.silver); k.add(box(.5, 12, 8.4, .1), m.matte, T(-.6, 0, -.6), C.ink); for (const s of [-1, 1]) k.add(box(.4, 2.6, 1.8, .1), m.led, T(-.6, s * 6, 5.6), s > 0 ? '#8dffb0' : '#ffc46b'); });
    for (const v of [120, 133]) k.at(aim(X - 5.4, -v, 24, -1, 0, 0), () => { k.add(turned([[0, -7], [3.1, -7], [3.1, 4], [2.6, 4], [2.6, 0], [0, 0]], 22), m.metal, null, C.gold); k.add(turned([[0, -6], [4.6, -6], [4.6, -4], [0, -4]], 6), m.metal, null, C.gold); });
    for (const [v, z, c] of [[146, 8, '#d9dde2'], [146, 20, '#7fd0a0']]) k.at(aim(X, -v, z, -1, 0, 0), () => { k.add(turned([[0, -10], [4.6, -10], [4.6, .6], [4.2, 1], [2, 1], [2, -4], [0, -4]], 26), m.abs, null, c); k.add(rod(1.9, .2, 16, 0), m.matte, T(0, -.6, 0), C.ink); });
    k.add(box(4, 6, 6, .8), m.abs, T(X - .4, -10, 9), C.dark); k.add(rod(2.2, 4, 18), m.abs, aim(X - 1, -10, 22, -1, 0, 0), C.white);
    k.add(plate(rrect(18.6, -79.2, 41, 155.5, 2, 3), 1, { holes: [...pairs.flatMap(([v]) => [6.2, 14.4, 22.6].map(z => rrect(z, -v, 6.4, 13.8, .4, 1))), rrect(7, -62, 4.6, 10.2, 1.6, 3), rrect(20, -66, 8.2, 17.6, .5, 1), rrect(9, -127, 14.4, 17, .5, 1), ...[120, 133].map(v => circle(24, -v, 4, 16)), ...[8, 20].map(z => circle(z, -146, 4.9, 18)), rrect(9, -10, 7, 7, 1, 2), circle(22, -10, 2.8, 14)], b: .2 }), m.satin, inYZ(X - .5), '#d5dae0');
  });
  k.build(g);
  // printed face
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lit(new THREE.MeshStandardMaterial({ map: tex(paintBoard(hi ? 2816 : 1536, F, P.form, o.color, !hi), { aniso: 16 }), roughness: .46, metalness: .12 })));
  face.position.set(P.bx + W / 2, P.by - H / 2, P.bz + .03); face.receiveShadow = true; face.userData.own = true; g.add(face);
  return g;
}

/* ---------- memory ---------- */
export function buildMemory(m, P, o) {
  const k = new Kit(), itx = P.form === 'itx', n = Math.min(P.F.ram, o.sticks), use = P.F.ram === 2 ? (n > 1 ? [0, 1] : [1]) : n >= 4 ? [0, 1, 2, 3] : n >= 2 ? [1, 3] : [1]; k.tint = painter(m, o.color, o.accent);
  if (o.fill && P.F.ram === 4) for (let i = 0; i < 4; i++) if (!use.includes(i)) use.push(i);   // lights-only sticks beside the real ones
  for (const i of use) k.at(T(P.bx + (itx ? 146 : 187) + i * 9.4, P.by - 88, P.bz + 3.4), () => k.at(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)), () => {
    const L = 133.35, H = Math.max(30, o.tall), top = o.rgb ? H - 9 : H;   // x along the module, y off the board, z thickness
    k.add(plate(poly([[-L / 2, 0], [-4.8, 0], [-4.8, 3.4], [-3, 3.4], [-3, 0], [L / 2, 0], [L / 2, 30], [-L / 2, 30]], [.3, .3, .8, .8, .3, .3, .6, .6], 2), 1.2, { b: .1 }), m.chip, T(0, 0, -.6), '#17191c');
    for (const s of [-1, 1]) for (let j = 0; j < 72; j++) { const x = -L / 2 + 2.2 + j * 1.8; if (x < -5.4 || x > -2.4) k.add(box(1.1, 2.6, .05, 0), m.metal, T(x, 1.5, s * .62), C.gold); }
    for (const s of [-1, 1]) k.at(T(0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0), () => {
      k.add(plate(poly([[-L / 2 - .6, 5.2], [L / 2 + .6, 5.2], [L / 2 + .6, top], [L / 2 - 30, top], [L / 2 - 34, top - 2.6], [-L / 2 + 34, top - 2.6], [-L / 2 + 30, top], [-L / 2 - .6, top]], [1, 1, 1, .6, .6, .6, .6, 1], 3), 2.1, { b: .45 }), m.coatIn, T(0, 0, .9), C.white);
      k.add(plate(poly([[-L / 2 + 8, 11.5], [L / 2 - 26, 11.5], [L / 2 - 38, 23], [-L / 2 + 8, 23]], 1, 3), .7, { b: .3 }), m.coatIn, T(0, 0, 2.95), C.shell);
      for (let j = 0; j < 3; j++) k.add(plate(slot(L / 2 - 20 + j * 5.2, 12.4, L / 2 - 31.1 + j * 5.2, 23, 1.1, 3), .5, { b: .15 }), m.satin, T(0, 0, 2.95), '#8b929a');
    });
    if (o.rgb) k.add(plate(poly([[-L / 2 + .4, top - 4], [L / 2 - .4, top - 4], [L / 2 - .4, H - 1], [L / 2 - 3, H], [-L / 2 + 3, H], [-L / 2 + .4, H - 1]], 1, 2), 4.4, { b: .9 }), m.lens, T(0, 0, -2.2), '#a4aaba', use.length > 2 ? 1.05 : 1.5); else k.add(box(L * .42, 1.2, 1.7, .3), m.coatIn, T(0, H - 2.9, 0), C.white);
  }));
  return k.build();
}
