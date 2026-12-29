// Everything that is not inside the PC: desks, screens, keyboards, chairs, lights. Local axes: origin at the base, +z toward the person.
import * as THREE from 'three';
import { Kit, T, plate, circle, rrect, poly, box, rod, turned, tube, torus, slot, quadMM, sheet, fromBuffer, seeded } from './geo.js';
import { C, inXZ, inXY, inYZ, aim, painter, blend, shade, luma, screw } from './common.js';
import { canvas, tex, screenMaterial, lit } from './mats.js';
import { palette } from './light.js';

const W = '#eceef1', K = '#25282d', IN = 25.4, ball = fromBuffer(new THREE.SphereGeometry(1, 28, 18)), V = (...a) => new THREE.Vector3(...a);
const num = (label, min, max, step, unit, d) => ({ t: 'num', label, min, max, step, unit, d }), pick = (label, d, o) => ({ t: 'pick', label, d, o }), color = (label, d) => ({ t: 'color', label, d }), yes = (label, d) => ({ t: 'yes', label, d }), pic = (label, d) => ({ t: 'pic', label, d });
const kit = (m, body, accent) => { const k = new Kit(); if (body) k.tint = painter(m, body, accent); return k; };
const blob = (k, mat, x, y, z, rx, ry, rz, col, r = [0, 0, 0]) => k.add(ball, mat, T(x, y, z, ...r, rx, ry, rz), col);

/* ---------- pictures for screens and frames (all drawn here) ---------- */
export const ART = { waves: 'Waves', dunes: 'Dunes', stars: 'Night sky', grid: 'Neon grid', peaks: 'Peaks', plain: 'Plain' };
export const own = new Map();   // pictures the visitor chose, by key
export function art(kind, w, h, seed = 1) {
  const img = own.get(kind), long = 1280, s = long / Math.max(w, h), [c, g] = canvas(Math.max(64, Math.round(w * s)), Math.max(64, Math.round(h * s))), X = c.width, Y = c.height, r = seeded(seed + 3), P = palette.now;
  if (img) { const k = Math.max(X / img.width, Y / img.height); g.drawImage(img, (X - img.width * k) / 2, (Y - img.height * k) / 2, img.width * k, img.height * k); return c; }
  const grad = (a, b, d) => { const q = g.createLinearGradient(0, 0, X * .4, Y); q.addColorStop(0, a); q.addColorStop(.55, b); q.addColorStop(1, d || b); return q; };
  if (kind === 'plain') { g.fillStyle = grad(shade(P[0], .5), shade(P[2], .4), shade(P[3], .32)); g.fillRect(0, 0, X, Y); }
  else if (kind === 'dunes' || kind === 'peaks') {
    const sharp = kind === 'peaks'; g.fillStyle = grad(shade(P[3], .4), blend(P[1], '#ffd9b0', .35), blend(P[0], '#ffe9d0', .5)); g.fillRect(0, 0, X, Y); g.fillStyle = blend(P[0], '#ffffff', .75); g.beginPath(); g.arc(X * .68, Y * .4, Y * .1, 0, 7); g.fill();
    for (let l = 0; l < 6; l++) { const f = l / 5, y0 = Y * (.46 + l * .105); g.fillStyle = blend(blend(P[1], '#fff1e0', .28), shade(P[3], .13), .2 + f * .8); g.beginPath(); g.moveTo(0, Y); const n = sharp ? 14 + l * 3 : 60, o = r() * 9; for (let i = 0; i <= n; i++) { const x = i / n * X, y = sharp ? y0 - (i % 2 ? r() * Y * .19 : r() * Y * .03) : y0 + Math.sin(i / n * (4 + l) + o) * Y * .055 + Math.sin(i / n * (9 + l * 2) + o * 2) * Y * .018; g.lineTo(x, y); } g.lineTo(X, Y); g.fill(); }
  } else if (kind === 'stars') {
    g.fillStyle = grad('#05060d', shade(P[3], .28), shade(P[1], .3)); g.fillRect(0, 0, X, Y); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const x = X * (.1 + .8 * r()), y = Y * (.5 + (r() - .5) * .5) + (x - X / 2) * -.22, R = Y * (.06 + r() * .2), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, P[i % 5] + '2a'); q.addColorStop(1, P[i % 5] + '00'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${.2 + r() * .8})`; const q = r() > .97 ? 2.6 : .6 + r(); g.fillRect(r() * X, r() * Y, q, q); }
  } else if (kind === 'grid') {
    g.fillStyle = grad('#0a0716', shade(P[2], .3), shade(P[0], .7)); g.fillRect(0, 0, X, Y * .56); const q = g.createLinearGradient(0, Y * .14, 0, Y * .54); q.addColorStop(0, '#ffe08a'); q.addColorStop(1, P[0]); g.fillStyle = q; g.beginPath(); g.arc(X / 2, Y * .4, Y * .22, 0, 7); g.fill(); g.fillStyle = '#0a0716'; for (let i = 0; i < 6; i++) g.fillRect(0, Y * (.38 + i * .036), X, Y * (.004 + i * .0024)); g.fillStyle = '#08050f'; g.fillRect(0, Y * .56, X, Y);
    g.strokeStyle = P[1]; g.lineWidth = Y * .003; g.shadowColor = P[1]; g.shadowBlur = 12; for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(X / 2 + i * X * .02, Y * .56); g.lineTo(X / 2 + i * X * .16, Y); g.stroke(); } for (let i = 0; i < 9; i++) { const y = Y * (.56 + .44 * Math.pow(i / 9, 2)); g.beginPath(); g.moveTo(0, y); g.lineTo(X, y); g.stroke(); }
  } else {
    g.fillStyle = grad(shade(P[3], .3), shade(P[2], .42), shade(P[0], .35)); g.fillRect(0, 0, X, Y);
    for (let l = 0; l < 7; l++) { const f = l / 6, q = g.createLinearGradient(0, 0, X, Y * .3); q.addColorStop(0, P[(l + 3) % 5]); q.addColorStop(.6, P[(l + 1) % 5]); q.addColorStop(1, P[l % 5]); g.fillStyle = q; g.globalAlpha = .3 + f * .28; g.beginPath(); g.moveTo(0, Y); for (let i = 0; i <= 90; i++) { const u = i / 90; g.lineTo(u * X, Y * (.24 + l * .115) + Math.sin(u * 5.2 + l * .85) * Y * .125 * (1 - f * .4) + Math.sin(u * 2.1 - l * .5) * Y * .1); } g.lineTo(X, Y); g.fill(); }
    g.globalAlpha = 1;
  }
  return c;
}
const mean = c => { const [q, g] = canvas(4, 4); g.drawImage(c, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data; let a = [0, 0, 0]; for (let i = 0; i < 64; i += 4) for (let j = 0; j < 3; j++) a[j] += d[i + j]; return new THREE.Color().setRGB(...a.map(v => v / 16 / 255), THREE.SRGBColorSpace); };

/* ---------- desk ---------- */
function desk(m, p) {
  const { w, d, h, th = 26 } = p, k = kit(m, p.leg), g = new THREE.Group(), topMat = p.finish === 'wood' ? m.wood : p.finish === 'glass' ? m.abs : m.coat, col = p.top, y = h - th, edge = p.finish === 'wood' ? 3 : 2.4, keep = k.tint;
  k.tint = null;
  const L = p.shape === 'left' ? -1 : p.shape === 'right' ? 1 : 0, rw = Math.min(p.side || 600, w - 300), rd = p.ret || 1200, r = 26;
  const pts = !L ? [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] : L < 0 ? [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2 + rw, d / 2], [-w / 2 + rw, -d / 2 + rd], [-w / 2, -d / 2 + rd]] : [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + rd], [w / 2 - rw, -d / 2 + rd], [w / 2 - rw, d / 2], [-w / 2, d / 2]];
  const holes = p.finish === 'glass' ? [] : [circle(-w / 2 + 140, -d / 2 + 64, 30, 36), circle(w / 2 - 140, -d / 2 + 64, 30, 36)];
  k.add(plate(poly(pts, L ? [r, r, r, r, r, r] : r, 7), th, { b: edge, holes }), topMat, inXZ(y), col); if (holes.length) for (const s of [-1, 1]) k.at(T(s * (w / 2 - 140), h, -d / 2 + 64), () => { k.add(turned([[30, -4], [33.5, -.2], [33.5, 1], [31, 1.8], [24, 1.6], [23, 0], [0, 0]].reverse().map(q => q), 40), m.abs, null, C.dark); k.add(box(20, .6, 40, .2), m.matte, T(0, .2, 12), C.ink); });
  k.tint = keep; const legs = L ? [[-w / 2 + 160, 0], [w / 2 - 160, 0]] : [[-w / 2 + 170, 0], [w / 2 - 170, 0]], cw = '#eceef1';
  if (p.legs === 'panel') { for (const s of [-1, 1]) k.add(box(28, y, d - 60, 2), m.coat, T(s * (w / 2 - 30), y / 2, 0), cw); k.add(box(w - 90, y * .42, 18, 2), m.coat, T(0, y * .74, -d / 2 + 70), cw); }
  else if (p.legs === 'frame') { for (const s of [-1, 1]) { for (const z of [-1, 1]) k.add(box(44, y, 44, 3), m.coat, T(s * (w / 2 - 40), y / 2, z * (d / 2 - 40)), cw); k.add(box(44, 44, d - 120, 3), m.coat, T(s * (w / 2 - 40), y - 22, 0), cw); k.add(box(44, 30, d - 120, 3), m.coat, T(s * (w / 2 - 40), 60, 0), cw); } k.add(box(w - 120, 44, 30, 3), m.coat, T(0, y - 22, -d / 2 + 40), cw); }
  else if (p.legs === 'drawers') { for (const s of [-1, 1]) { const x = s * (w / 2 - 210); k.add(box(360, y - 40, d - 60, 4), m.coat, T(x, (y - 40) / 2 + 40, 0), cw); for (let i = 0; i < 4; i++) { const H = (y - 60) / 4; k.add(box(344, H - 8, 18, 3), m.coat, T(x, 52 + H * (i + .5), d / 2 - 24), cw); k.add(box(110, 8, 14, 3), m.metal, T(x, 52 + H * (i + .82), d / 2 - 10), '#aab1b9'); } for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(rod(16, 40, 16), m.coat, T(x + a * 150, 20, b * (d / 2 - 70)), '#6d737b'); } }
  else {   // height-adjustable frame
    const zc = -20; for (const [x] of legs) { k.add(box(82, 30, d - 40, 12), m.coat, T(x, 22, zc + 10), cw); for (const z of [-1, 1]) k.add(rod(16, 10, 20), m.matte, T(x, 5, zc + 10 + z * (d / 2 - 70)), C.dark); k.add(box(80, Math.min(y - 40, 560), 54, 8), m.coat, T(x, 36 + Math.min(y - 40, 560) / 2, zc), cw); if (y > 620) k.add(box(70, y - 620, 44, 6), m.coat, T(x, 596 + (y - 620) / 2, zc), cw); k.add(box(56, 26, d - 140, 5), m.coat, T(x, y - 13, 0), cw); }
    k.add(box(legs[1][0] - legs[0][0], 40, 60, 6), m.coat, T(0, y - 22, zc), cw); k.add(box(260, 34, 90, 6), m.abs, T(0, y - 60, zc + 4), '#3a3e44');
    k.at(T(w / 2 - 300, y - 12, d / 2 - 26), () => { k.add(box(120, 20, 36, 5), m.abs, null, C.black); k.add(box(30, 9, .6, .1), m.led, T(-34, 1, 18.2), '#dfe9ff'); for (let i = 0; i < 4; i++) k.add(rod(5, 1.4, 16), m.abs, T(2 + i * 14, 1, 18.4, Math.PI / 2, 0, 0), '#8b929a'); });
  }
  if (L) { const x = L * (w / 2 - rw / 2); for (const q of [-1, 1]) k.add(box(48, y, 48, 5), m.coat, T(x + q * (rw / 2 - 60), y / 2, -d / 2 + rd - 70), cw); k.add(box(rw - 100, 36, 40, 5), m.coat, T(x, y - 20, -d / 2 + rd - 70), cw); }
  k.add(box(w * .5, 70, 110, 5), m.mesh, T(0, y - 62, -d / 2 + 90), '#8b929a');
  const lamps = []; if (p.led) { k.add(box(w - 60, 6, 5, 1), m.lens, T(0, y + 6, -d / 2 - 4), '#9aa0b0', 2.4); for (const q of [-.25, .25]) lamps.push([q * w, h + 10, -d / 2 - 22, .5, null, [w * .22, 0]]); }
  k.build(g); return { group: g, lamps };
}

/* ---------- screens ---------- */
const RATIO = { '16:9': 16 / 9, '16:10': 1.6, '21:9': 43 / 18, '32:9': 32 / 9, '4:3': 4 / 3 };
export const panelSize = p => { const a = RATIO[p.aspect] || 16 / 9, q = p.diag * IN, h = q / Math.hypot(1, a), w = h * a; return p.portrait ? [h, w] : [w, h]; };
const RAD = { flat: 0, '1800R': 1800, '1500R': 1500, '1000R': 1000, '800R': 800 };
function monitor(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), [w, h] = panelSize(p), R = p.portrait ? 0 : RAD[p.curve] || 0, bez = p.bezel ?? 7, chin = p.portrait ? bez : bez + 5, w2 = w + bez * 2, h2 = h + bez + chin, lamps = [];
  const wall = p.mount === 'wall', cy = (p.lift ?? 110) + h2 / 2, pos = x => { if (!R) return [x, 0, 0]; const a = x / R; return [Math.sin(a) * R, R * (1 - Math.cos(a)), -a]; };
  const strip = (mat, W0, H0, D, y, z, col, n = R ? 28 : 1, bevel = 0, glow) => { if (n === 1) k.add(box(W0, H0, D, bevel || 3), mat, T(0, y, z), col, glow); else for (let i = 0; i < n; i++) { const [x, dz, ry] = pos((i + .5) / n * W0 - W0 / 2); k.add(box(W0 / n + .6, H0, D, 0), mat, T(x, y, z + dz, 0, ry, 0), col, glow); } };
  k.at(T(0, cy, 0, -(p.tilt ?? 3) * Math.PI / 180, 0, 0), () => {
    strip(m.abs, w2, h2, 9, 0, -5, '#2b2e33'); strip(m.coat, w2 - 1, h2 - 1, 10, 0, -13, C.white); strip(m.abs, w2, chin - 1, 3, -h2 / 2 + chin / 2, .4, C.white);
    const bw = w2 * (R ? .5 : .62), bh = h2 * .62, [, dz] = pos(0); k.at(T(0, 0, dz), () => {   // hull on the back
      k.add(plate(rrect(0, 0, bw, bh, 22, 7), 34, { b: 15 }), m.coat, T(0, 0, -17, 0, Math.PI, 0), C.white); for (let i = 0; i < 16; i++) k.add(box(bw * .5 / 16 - 3, 3, 1.4, .4), m.matte, T(-bw * .25 + (i + .5) * bw * .5 / 16, bh * .36, -47), '#6d737b');
      k.add(plate(circle(0, 0, 62, 48), 3, { holes: [circle(0, 0, 55, 48)], b: .6 }), p.glow ? m.lens : m.satin, T(0, 0, -50, 0, Math.PI, 0), '#9aa0b0', p.glow ? 2 : null); k.add(plate(rrect(0, 0, 76, 76, 6, 4), 8, { b: 1.6 }), m.abs, T(0, 0, -50, 0, Math.PI, 0), C.dark); });
    k.add(box(3, 1.4, .8, .2), m.led, T(w2 / 2 - 26, -h2 / 2 + 3.6, pos(w2 / 2 - 26)[1] + 2.2), '#cfe4ff');
    if (p.bar) { k.add(rod(9, Math.min(480, w * .8), 24), m.abs, T(0, h2 / 2 + 10, 16 + pos(0)[1], 0, 0, Math.PI / 2), C.white); k.add(box(Math.min(460, w * .76), 2, 7, .5), m.led, T(0, h2 / 2 + 1.6, 19), '#fff1dc'); k.add(box(46, 30, 34, 6), m.abs, T(0, h2 / 2 + 8, -6), C.white); }
    if (p.cam) { k.add(box(94, 26, 24, 9), m.abs, T(p.bar ? w * .3 : 0, h2 / 2 + 15, 4), C.dark); k.add(turned([[0, 0], [9, 0], [9, 4], [7, 5], [6, 3], [0, 3]], 28), m.chip, T(p.bar ? w * .3 : 0, h2 / 2 + 15, 15, Math.PI / 2, 0, 0), C.ink); }
  });
  const back = -58;
  if (p.mount === 'arm') {
    const px = 0, zb = -150; k.add(box(74, 14, 90, 4), m.coat, T(px, 7, zb), C.white); k.add(rod(17, cy * .62, 28), m.coat, T(px, cy * .31, zb), C.white); k.add(rod(25, 34, 28), m.abs, T(px, cy * .62, zb), '#6d737b');
    const s = p.flip ? -1 : 1, a = [px, cy * .62 + 18, zb], b = [px + s * 150, cy * .62 + 60, zb + 20], c = [px, cy, zb + 60]; for (const [u, v] of [[a, b], [b, c]]) { const l = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]); k.at(aim((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2, v[0] - u[0], v[1] - u[1], v[2] - u[2]), () => k.add(box(34, l, 44, 14), m.coat, null, C.white)); } k.add(rod(24, 56, 28), m.abs, T(...b), '#6d737b'); k.add(rod(20, 60, 24), m.abs, T(0, cy, back - 14, Math.PI / 2, 0, 0), '#6d737b');
  } else if (wall) k.add(box(180, 180, 50, 6), m.coat, T(0, cy, back - 20), C.dark);
  else {
    const f = Math.min(1, w / 620), nh = cy + 40; k.add(box(56, nh, 30, 10), m.coat, T(0, nh / 2, -92, .02, 0, 0), C.white); k.add(box(58, 58, 50, 10), m.abs, T(0, cy, -72), '#6d737b'); k.add(plate(circle(0, 0, 14, 24), 3, { b: .6 }), m.satin, T(0, nh * .34, -76), '#aab1b9');
    if (p.foot === 'v') for (const s of [-1, 1]) k.at(aim(s * 118 * f, 7, -92 + 98, s * 118 * 2 * f, 0, 200), () => k.add(box(36, 300 * f, 13, 6), m.coat, null, C.white)); else k.add(plate(rrect(0, -14, 270 * f, 210, 26, 8), 9, { b: 3 }), m.coat, inXZ(0).multiply(T(0, 0, 0)), C.white);
    k.add(turned([[0, 0], [48, 0], [52, 3], [50, 12], [40, 18], [0, 18]], 36), m.coat, T(0, 6, -92), C.white);
  }
  k.build(g);
  // the picture itself: a gently bent sheet that lights the desk
  const n = R ? 40 : 1, P = [], N = [], U = [], I = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * w, [sx, dz, ry] = pos(x); for (const s of [-1, 1]) { P.push(sx, s * h / 2, dz + .4); N.push(Math.sin(ry), 0, Math.cos(ry)); U.push(i / n, s > 0 ? 1 : 0); } if (i < n) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  const c = p.off ? null : art(p.picture, w, h, 2), s = new THREE.Mesh(geo, c ? screenMaterial(tex(c), .95) : new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: .2 })); s.userData.own = true; const tl = new THREE.Group(); tl.position.y = cy; tl.rotation.x = -(p.tilt ?? 3) * Math.PI / 180; s.position.y = (chin - bez) / 2; tl.add(s); g.add(tl);
  if (c) { const q = mean(c), big = Math.min(1.5, w * h / 200000); for (const x of w > 1000 ? [-w * .26, w * .26] : [0]) lamps.push([x, cy - h * .18, 210, .42 * big / (w > 1000 ? 1.5 : 1), q]); }
  if (p.glow) lamps.push([0, cy, -120, .5, null, [w * .22, h * .12]]); if (p.bar) lamps.push([0, cy + h2 / 2 - 6, 90, .3, new THREE.Color('#ffe8cc'), [w * .3, 0]]);
  return { group: g, lamps };
}

/* ---------- keyboard ---------- */
function rowsFor(l) {   // [x, row, width] in key units
  const o = [], row = (y, list, x0 = 0) => { let x = x0; for (const v of list) { if (v < 0) x -= v; else { o.push([x, y, v]); x += v; } } }, main = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25]];
  const f = l === '60' ? 0 : l === '65' ? 0 : 1, gap = l === '75' ? 1.06 : 1.22, y0 = f ? gap : 0;
  if (l === '75') row(0, [1, -.25, 1, 1, 1, 1, -.25, 1, 1, 1, 1, -.25, 1, 1, 1, 1, -.25, 1]); else if (f) row(0, [1, -1, 1, 1, 1, 1, -.5, 1, 1, 1, 1, -.5, 1, 1, 1, 1]);
  main.forEach((r, i) => row(y0 + i, r)); const nav = l === '65' || l === '75';
  if (nav) { row(y0 + 3, [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75, 1, 1]); row(y0 + 4, [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1]); for (let i = 0; i < 3; i++) o.push([15, y0 + i, 1]); } else { row(y0 + 3, [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75]); row(y0 + 4, [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]); }
  let wide = nav ? 16 : 15; if (l === 'tkl' || l === 'full') { for (let i = 0; i < 3; i++) { o.push([15.25 + i, 0, 1], [15.25 + i, y0, 1], [15.25 + i, y0 + 1, 1], [15.25 + i, y0 + 4, 1]); } o.push([16.25, y0 + 3, 1]); wide = 18.25; }
  if (l === 'full') { for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if (i < 3 || j < 1) o.push([18.5 + i, y0 + j, 1]); o.push([21.5, y0 + 1, 1, 2]); for (let i = 0; i < 3; i++) o.push([18.5 + i, y0 + 3, 1]); o.push([21.5, y0 + 3, 1, 2], [18.5, y0 + 4, 2], [20.5, y0 + 4, 1]); wide = 22.5; }
  return { keys: o, wide, deep: y0 + 5 };
}
function keyboard(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), U = 19.05, { keys, wide, deep } = rowsFor(p.layout), w = wide * U + 16, d = deep * U + 16, H = p.tall || 30, low = H < 24, kh = low ? 4.6 : 9, base = H - kh - 1.4;
  const side = poly([[-d / 2, 0], [d / 2, 0], [d / 2, base - 5], [d / 2 - 2, base - 3.5], [-d / 2 + 3, base + 3], [-d / 2, base]], [2, 5, 4, 1, 3, 3], 4);
  k.at(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(w / 2, 1, 0), () => k.add(plate(side, w, { b: 2.4 }), p.metal ? m.satin : m.coat, null, C.white));
  const tilt = Math.atan2(6.5, d), lift = base - .2; k.at(T(0, lift, 0, tilt, 0, 0), () => {
    k.add(box(w - 13, 3, d - 13, .6), p.rgb ? m.lens : m.matte, T(0, -1.2, 0), p.rgb ? '#7c8292' : C.ink, p.rgb ? 1.15 : null);
    const t = k.tint; k.tint = null; const cap = (x, y, u, v, c) => { const kw = u * U - 1.3, kd = v * U - 1.3, X = (x + u / 2) * U - wide * U / 2, Z = (y + v / 2) * U - deep * U / 2; k.add(low ? box(kw, kh, kd, 1.2) : plate(rrect(0, 0, kw, kd, 1.6, 3), kh, { b: 2.2, back: false }), m.abs, low ? T(X, kh / 2 + .6, Z) : T(X, .8, Z, -Math.PI / 2, 0, 0), c); if (!low) k.add(plate(rrect(0, 0, kw - 5, kd - 5, 2.2, 3), .5, { b: .4, back: false }), m.abs, T(X, .6 + kh, Z, -Math.PI / 2, 0, 0), shade(c, .97)); };
    for (const [x, y, u, v = 1] of keys) { const mod = u !== 1 && u < 5 || x === 0 || x > 14.9 && x < 18.4 && p.layout !== 'full', c = x === 0 && y === 0 || u === 2.25 && x > 5 ? p.accent : mod ? p.mods : p.keys; cap(x, y, u, v, c); }
    k.tint = t; if (p.knob) { k.add(turned([[0, 0], [9, 0], [9, 12], [8, 13], [0, 13]], 40), m.metal, T(wide * U / 2 - 10, .6, -deep * U / 2 + 10), '#c3c8cf'); }
  });
  k.build(g);
  // printed legends, one thin sheet over the caps
  const px = 1600, [c, q] = canvas(px, Math.round(px * deep / wide)), s = px / wide; q.textAlign = 'center'; q.textBaseline = 'middle'; const L = ['`1234567890-=⌫', '⇥QWERTYUIOP[]\\', '⇪ASDFGHJKL;\'⏎', '⇧ZXCVBNM,./⇧'], y0 = deep - 5;
  for (const [x, y, u] of keys) { const r = Math.round(y - y0), same = keys.filter(e => e[1] === y && e[0] < x).length, t = r < 0 ? (same ? 'F' + same : 'Esc') : r < 4 && x < 15 ? [...L[r]][same] || '' : x > 18.4 && r < 4 ? '0123456789'[Math.max(0, (3 - r) * 3 + (x - 18.5) + 1)] || '' : ''; const mod = u !== 1 && u < 5 || x === 0, bg = mod ? p.mods : p.keys; q.fillStyle = x === 0 && y === 0 ? (luma(p.accent) > .5 ? '#22252a' : '#f1f3f5') : luma(bg) > .5 ? '#33373d' : '#e8ebef'; q.font = `600 ${s * (t.length > 1 ? .2 : .27)}px Arial`; q.fillText(t, (x + u / 2) * s, (y + .46) * s); }
  const leg = new THREE.Mesh(new THREE.PlaneGeometry(wide * U, deep * U), lit(new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: .6, depthWrite: false }))); leg.userData.own = true; leg.rotation.x = -Math.PI / 2 + tilt; const up = low ? kh + 1.1 : kh + 1.35; leg.position.set(0, lift + up * Math.cos(tilt), up * Math.sin(tilt)); g.add(leg);
  return { group: g, lamps: p.rgb ? [[0, H + 30, 0, .09]] : [] };
}

/* ---------- mouse and mat ---------- */
function mouse(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), L = p.len || 122, Wd = p.wide || 62, H = p.tall || 38, ergo = p.shape === 'ergo';
  const wd = s => Wd / 2 * Math.pow(Math.sin(Math.PI * (.075 + .85 * s)), .3) * (1 - .1 * Math.exp(-Math.pow((s - .4) / .17, 2))), hh = s => H * Math.pow(Math.sin(Math.PI * (.13 + .8 * Math.pow(s, .8))), .72), f = (s, t) => { const a = Math.PI * t; return [-Math.cos(a) * wd(s) + (ergo ? Math.sin(a) * -3 : 0), 1.6 + Math.pow(Math.max(0, Math.sin(a)), .52) * hh(s) * (ergo ? 1 - .2 * (t - .3) : 1), (s - .5) * L]; };
  k.add(sheet(f, 40, 40, 1.4), m.abs, null, C.white); const cap = [0, 1].map(e => { const r = []; for (let i = 0; i <= 24; i++) r.push(f(e, i / 24)); return r; });
  for (const [e, r] of cap.entries()) { const p3 = [], n = [], ix = [], z = e ? 1 : -1; p3.push(0, 1.6, r[0][2]); n.push(0, .2, z); r.forEach(q => { p3.push(...q); n.push(0, .2, z); }); for (let i = 1; i < r.length; i++) e ? ix.push(0, i + 1, i) : ix.push(0, i, i + 1); k.add({ p: p3, n, u: null, i: ix }, m.abs, null, C.white); }
  const line = (pts, r = .55) => k.add(tube(pts, r, 40, 5), m.matte, null, C.ink); line(Array.from({ length: 14 }, (_, i) => f(.01 + i * .033, .5).map((v, j) => j === 1 ? v + .2 : v)), .9); for (const [a, b] of [[.1, .5], [.5, .9]]) line(Array.from({ length: 12 }, (_, i) => f(.44, a + (b - a) * i / 11)));
  k.add(rod(9, 7, 28), m.matte, T(0, f(.17, .5)[1] - 4.4, (.17 - .5) * L, 0, 0, Math.PI / 2), C.dark); if (p.rgb) k.add(torus(8.6, 1, 32, 8), m.lens, T(0, f(.17, .5)[1] - 4.4, (.17 - .5) * L, 0, Math.PI / 2, 0), '#a4aaba', 1.6);
  for (const s of [.34, .5]) { const q = f(s, .1); k.at(T(q[0] - .1, q[1] + 1.4, q[2], 0, .06, .2), () => k.add(box(2.4, 4.4, 15, 1), m.abs, null, '#6d737b')); }
  if (p.rgb) k.add(sheet((s, t) => { const q = f(.8 + s * .1, .4 + t * .2); q[1] += .5; return q; }, 6, 6, .5, () => 1), m.lens, null, '#a4aaba', 1.4);
  k.add(box(Wd * .72, 1.6, L * .8, .6), m.matte, T(0, .9, 0), C.ink);
  if (p.wired) k.add(tube([[0, 8, -L / 2 + 2], [0, 5, -L / 2 - 30], [20, 2, -L / 2 - 90], [46, 2, -L / 2 - 170], [40, 2, -L / 2 - 260]], 1.7, 60, 7), m.braid, null, C.dark);
  k.build(g); return { group: g, lamps: [] };
}
function mat(m, p) {
  const g = new THREE.Group(), k = kit(m), { w, d } = p, t = p.thick || 4, r = Math.min(14, d / 6); k.add(plate(rrect(0, 0, w, d, r, 7), t, { b: 1 }), m.matte, inXZ(0), p.color);
  if (p.rgb) k.add(plate(rrect(0, 0, w + 5, d + 5, r + 2, 7), 3.2, { holes: [rrect(0, 0, w - 1, d - 1, r, 7)], b: 1 }), m.lens, inXZ(.6), '#a4aaba', 1.5); else k.add(plate(rrect(0, 0, w, d, r, 7), t + .7, { holes: [rrect(0, 0, w - 5, d - 5, r - 2, 7)], b: .6 }), m.fabric, inXZ(0), p.edge || shade(p.color, 1.3));
  k.build(g); if (p.pattern !== 'plain') {
    const [c, q] = canvas(1400, Math.round(1400 * d / w)), X = c.width, Y = c.height, rr = seeded(8), dark = luma(p.color) < .5, ink = p.ink || (dark ? '#8b929a' : '#8d939b');
    if (own.has(p.pattern) || ART[p.pattern]) q.drawImage(art(p.pattern, w, d, 5), 0, 0, X, Y); else { q.fillStyle = p.color; q.fillRect(0, 0, X, Y); q.strokeStyle = ink; q.lineWidth = 2;
      if (p.pattern === 'contour') { q.globalAlpha = .55; const hf = (x, y) => Math.sin(x * 5.1 + 1) * .5 + Math.sin(y * 4.3 + x * 2.7) * .6 + Math.sin(x * 11 + y * 7) * .2, n = 140, my = Math.round(n * Y / X), st = X / n; for (let lv = -1.2; lv < 1.3; lv += .13) { q.beginPath(); for (let i = 0; i < n; i++) for (let j = 0; j < my; j++) { const u = x => x / n * 1.6, a = [hf(u(i), u(j)) - lv, hf(u(i + 1), u(j)) - lv, hf(u(i + 1), u(j + 1)) - lv, hf(u(i), u(j + 1)) - lv], e = [], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; for (let s = 0; s < 4; s++) { const A = a[s], B = a[(s + 1) % 4]; if (A * B < 0) { const f = A / (A - B), M = P[s], N = P[(s + 1) % 4]; e.push([(M[0] + (N[0] - M[0]) * f) * st, (M[1] + (N[1] - M[1]) * f) * st]); } } if (e.length === 2) { q.moveTo(...e[0]); q.lineTo(...e[1]); } } q.stroke(); } }
      else { q.globalAlpha = .5; const s = X / (w / 50); for (let x = 0; x <= X; x += s) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, Y); q.stroke(); } for (let y = 0; y <= Y; y += s) { q.beginPath(); q.moveTo(0, y); q.lineTo(X, y); q.stroke(); } } }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 7, d - 7), lit(new THREE.MeshStandardMaterial({ map: tex(c), roughness: .9 }))); f.userData.own = true; f.rotation.x = -Math.PI / 2; f.position.y = t + .15; f.receiveShadow = true; g.add(f);
  }
  return { group: g, lamps: p.rgb ? [[-w * .36, 24, d * .3, .07], [w * .36, 24, d * .3, .07]] : [] };
}

/* ---------- sound ---------- */
function headset(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), H = p.stand === 'none' ? 0 : 268;
  const y = H ? H - 12 : 96; if (H) { k.add(turned([[0, 0], [58, 0], [60, 3], [58, 9], [30, 12], [0, 12]], 48), m.coat, null, C.white); k.add(box(15, H - 34, 22, 6), m.coat, T(0, H / 2 - 8, -6), C.white); k.add(turned([[0, -32], [15, -32], [18, -28], [18, 28], [15, 32], [0, 32]], 28), m.coat, T(0, H - 26, -4, Math.PI / 2, 0, 0), C.white); if (p.rgb) k.add(torus(55, 2, 60, 8), m.lens, T(0, 9, 0, Math.PI / 2, 0, 0), '#a4aaba', 1.6); }
  k.at(H ? T(0, y, -4) : T(0, 30, 0, -1.3, 0, 0), () => {
    const arc = r => Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1.12 - 1.24 * i / 24); return [Math.cos(a) * r, Math.sin(a) * r * 1.05 - 78, 0]; });
    for (const z of [-11, 11]) k.add(tube(arc(88).map(q => [q[0], q[1], z]), 3.4, 70, 10), m.metal, null, C.silver); const pad = arc(80).slice(4, 21); k.add(tube(pad, 11, 60, 14), m.leather, null, C.dark); k.add(tube(arc(91).slice(5, 20), 8, 60, 12), m.abs, null, C.white);
    for (const s of [-1, 1]) k.at(T(s * 83, -104, 0, 0, 0, s * .06), () => { k.at(T(0, 0, 0, 0, 0, -s * Math.PI / 2), () => { k.add(turned([[0, 30], [30, 30], [40, 26], [44, 18], [44, 0], [0, 0]].reverse(), 44), m.abs, T(0, 0, 0, 0, 0, 0, 1, 1, .84), C.white); k.add(turned([[0, 31], [26, 31], [27, 30], [27, 28]].reverse(), 40), p.rgb ? m.lens : m.satin, T(0, .4, 0, 0, 0, 0, 1, 1, .84), '#9aa0b0', p.rgb ? 1.3 : null); k.add(torus(31, 13, 44, 14), m.leather, T(0, -9, 0, Math.PI / 2, 0, 0, 1, .84, 1), C.dark); k.add(rod(26, 2, 32), m.fabric, T(0, -3, 0), C.ink); }); k.add(box(10, 46, 18, 4), m.abs, T(s * 9, 44, 0), C.white); });
    if (p.mic) { k.add(tube([[-100, -124, 10], [-104, -140, 44], [-88, -152, 84], [-60, -156, 104]], 2.6, 40, 8), m.matte, null, C.dark); blob(k, m.fabric, -54, -156, 108, 9, 7, 9, C.ink); }
  });
  k.build(g); return { group: g, lamps: p.rgb && H ? [[0, 40, 60, .08]] : [] };
}
function speakers(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), h = p.tall, w = h * .62, d = h * .72, gap = p.gap;
  for (const s of p.single ? [0] : [-1, 1]) k.at(T(s * gap / 2, 0, 0, 0, -s * .22, 0), () => {
    k.add(plate(rrect(0, h / 2 + 5, w, h, 12, 6), d, { b: 5 }), p.wood ? m.wood : m.coat, T(0, 0, -d / 2), p.wood ? '#a9805a' : C.white); const cone = (y, r) => k.at(T(0, y, d / 2, Math.PI / 2, 0, 0), () => { k.add(turned([[r + 5, 0], [r + 5, 2], [r + 2, 3.4], [r, 2.6], [r - 2, .8]].reverse(), 44), m.metal, null, '#8b929a'); k.add(turned([[0, -r * .22], [r * .34, -r * .22], [r * .36, -r * .34], [r * .8, -1], [r * .88, 1.4], [r * .98, .6]].reverse().map(q => q), 44), m.matte, null, C.dark); k.add(turned([[r * .34, -r * .2], [r * .2, -r * .06], [0, -r * .02]], 32), m.satin, null, '#6d737b'); });
    cone(h * .36 + 5, w * .37); cone(h * .77 + 5, w * .2); if (p.rgb) k.add(box(w * .5, 3, 3, 1), m.lens, T(0, 14, d / 2), '#a4aaba', 1.8); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(rod(6, 6, 14), m.matte, T(x * w * .34, 3, z * d * .34), C.ink);
  });
  k.build(g); return { group: g, lamps: p.rgb ? [[-gap / 2, 30, d, .1], [gap / 2, 30, d, .1]] : [] };
}
function mic(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), head = (y, z = 0, tilt = 0) => k.at(T(0, y, z, tilt, 0, 0), () => { k.add(turned([[0, -62], [22, -62], [25, -58], [25, 6], [24, 8]], 40), m.coat, null, C.white); k.add(turned([[24, 8], [25, 10], [25, 40], [21, 54], [12, 62], [0, 65]], 40), m.mesh, null, '#8b929a'); k.add(turned([[0, 8], [22, 8], [22, 40], [18, 52], [0, 60]], 32), m.matte, null, C.ink); if (p.rgb) k.add(torus(25, 1.6, 48, 8), m.lens, T(0, 8, 0, Math.PI / 2, 0, 0), '#a4aaba', 1.8); k.add(rod(5, 5, 20), m.metal, T(0, -30, 24, Math.PI / 2, 0, 0), '#aab1b9'); });
  if (p.stand === 'arm') { const a = [[0, 40, 0], [-60, 350, 20], [150, 470, 150]]; k.add(box(56, 60, 60, 6), m.coat, T(0, 10, 0), C.white); k.add(rod(14, 60, 20), m.metal, T(0, 40, 0), '#aab1b9'); for (let i = 0; i < 2; i++) { const u = a[i], v = a[i + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]); k.at(aim((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2, v[0] - u[0], v[1] - u[1], v[2] - u[2]), () => { for (const x of [-9, 9]) k.add(box(9, l, 9, 2), m.coat, T(x, 0, 0), C.white); k.add(tube(Array.from({ length: 120 }, (_, j) => [Math.cos(j * .9) * 5, (j / 120 - .5) * l * .7, Math.sin(j * .9) * 5]), .9, 240, 4), m.metal, null, C.silver); }); } for (const q of a.slice(1)) k.add(rod(15, 32, 24), m.abs, T(...q, Math.PI / 2, 0, 0), '#6d737b'); k.at(T(150, 372, 156), () => head(30, 0, 0)); }
  else { k.add(turned([[0, 0], [54, 0], [56, 3], [54, 11], [16, 14], [0, 14]], 44), m.coat, null, C.white); k.add(rod(6, 60, 20), m.metal, T(0, 42, 0), '#aab1b9'); k.add(torus(36, 4, 40, 10, Math.PI), m.coat, T(0, 118, 0, 0, 0, Math.PI), C.white); head(132); }
  k.build(g); return { group: g, lamps: [] };
}

/* ---------- light ---------- */
function lamp(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), warm = new THREE.Color(p.glow || '#ffd9a8'); let at;
  if (p.style === 'globe') { k.add(turned([[0, 0], [50, 0], [52, 4], [48, 16], [0, 18]], 44), m.coat, null, C.white); const s = new THREE.Mesh(new THREE.SphereGeometry(82, 40, 26), new THREE.MeshBasicMaterial({ color: warm.clone().multiplyScalar(1.7) })); s.userData.own = true; s.position.y = 96; g.add(s); at = [0, 110, 90, .9]; }
  else { k.add(turned([[0, 0], [82, 0], [84, 4], [80, 14], [0, 16]], 48), m.coat, null, C.white); const A = [0, 16, 0], B = [-90, 340, -10], D = [110, 470, 60]; for (const [u, v] of [[A, B], [B, D]]) { const l = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]); k.at(aim((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2, v[0] - u[0], v[1] - u[1], v[2] - u[2]), () => k.add(box(12, l, 16, 4), m.coat, null, C.white)); } for (const q of [B, D]) k.add(rod(14, 26, 24), m.metal, T(...q, Math.PI / 2, 0, 0), '#aab1b9'); k.at(T(150, 462, 80, .15, 0, -.1), () => { k.add(box(230, 14, 54, 6), m.coat, null, C.white); }); const s = new THREE.Mesh(new THREE.BoxGeometry(214, 2, 40), new THREE.MeshBasicMaterial({ color: warm.clone().multiplyScalar(1.9) })); s.userData.own = true; s.position.set(150, 454, 80); s.rotation.set(.15, 0, -.1); g.add(s); at = [150, 390, 90, 1]; }
  k.build(g); return { group: g, lamps: [[...at, warm]] };
}
function bars(m, p) { const g = new THREE.Group(), k = kit(m, p.color), h = p.tall; for (const s of [-1, 1]) k.at(T(s * p.gap / 2, 0, 0, 0, -s * .3, 0), () => { k.add(plate(rrect(0, 0, 74, 74, 10, 5), 8, { b: 2 }), m.coat, inXZ(0), C.white); k.add(box(26, h, 20, 6), m.coat, T(0, h / 2 + 6, -5), C.white); k.add(box(21, h - 14, 12, 5), m.lens, T(0, h / 2 + 7, 5), '#a4aaba', 2.2); }); k.build(g); return { group: g, lamps: [-1, 1].map(s => [s * p.gap / 2, h * .55, 40, .5, null, [0, h * .4]]) }; }
function hexes(m, p) {   // wall light panels
  const g = new THREE.Group(), k = kit(m), S = p.size, n = p.count, sq = p.shape === 'square', tri = p.shape === 'triangle', cells = sq ? [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 0], [4, 0], [2, 2], [0, 1], [4, 1], [5, 0], [5, 1]] : [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2], [4, 1], [5, 1], [5, 2], [6, 1], [2, 0], [4, 2]];
  const pts = cells.slice(0, n).map(([a, b]) => sq ? [a * S * 1.03, b * S * 1.03] : [a * S * .778, (b * .898 - (a % 2) * .449) * S]), mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n;
  for (const [x, y] of pts) k.at(T(x - mx, y - my + S, 0), () => { const o = sq ? rrect(0, 0, S, S, S * .1, 5) : poly(circle(0, 0, S / 2, tri ? 3 : 6), S * .05, 4); k.add(plate(o, 8, { b: 1 }), m.abs, null, W); k.add(plate(o.map(q => [q[0] * .965, q[1] * .965]), 5, { b: 2 }), m.lens, T(0, 0, 7), '#8a90a0', 1.5); });
  k.build(g); return { group: g, lamps: [[-S * Math.min(1.3, n * .16), S, 110, .35 + n * .05, null, [S * Math.min(1, n * .13), S * .3]], ...(n > 3 ? [[S * 1.3, S, 110, .35 + n * .05, null, [S, S * .3]]] : [])] };
}

/* ---------- other machines ---------- */
function laptop(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), a = 1.6, q = p.diag * IN, h = q / Math.hypot(1, a), w = h * a, bw = w + 14, bd = h + 26, t = p.thick || 17, rise = p.stand ? 120 : 0;
  k.at(T(0, rise, 0, p.stand ? .2 : 0, 0, 0), () => { k.add(plate(rrect(0, 0, bw, bd, 11, 6), t, { b: 3 }), m.satin, inXZ(0), C.white); k.add(box(w * .92, .8, bd * .44, .3), m.matte, T(0, t, -bd * .15), C.ink); for (let r = 0; r < 5; r++) for (let i = 0; i < 14; i++) k.add(box(w * .92 / 14 - 2.4, 1.6, bd * .44 / 5 - 2.4, .5), m.abs, T((i - 6.5) * w * .92 / 14, t + .9, -bd * .15 + (r - 2) * bd * .44 / 5), C.dark); k.add(plate(rrect(0, 0, w * .34, bd * .27, 6, 4), .5, { b: .2 }), m.satin, inXZ(t).multiply(T(0, bd * .29, 0)), '#d3d8de'); });
  if (p.stand) { for (const s of [-1, 1]) k.add(box(24, rise + 12, 90, 4), m.satin, T(s * bw * .3, rise / 2, -30, -.2, 0, 0), '#aab1b9'); k.add(box(bw * .8, 8, 200, 3), m.satin, T(0, 4, 0), '#aab1b9'); }
  const lid = T(0, rise + t + (p.stand ? 24 : 0), -bd / 2 + 6 + (p.stand ? 6 : 0), -.3, 0, 0); k.at(lid, () => { k.add(plate(rrect(0, bd / 2 - 4, bw, bd - 8, 11, 6), 6, { b: 2.4 }), m.satin, T(0, 0, -6), C.white); k.add(box(w + 8, h + 8, 1, .2), m.chip, T(0, h / 2 + 14, .2), C.ink); }); k.build(g);
  const c = art(p.picture, w, h, 4), s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMaterial(tex(c), .9)); s.userData.own = true; s.applyMatrix4(lid.multiply(T(0, h / 2 + 14, 1))); g.add(s); return { group: g, lamps: [[0, rise + h * .5, 60, .18, mean(c)]] };
}
function consoleBox(m, p) { const g = new THREE.Group(), k = kit(m, p.color), { w, h, d } = p; k.add(plate(rrect(0, h / 2 + 8, w * .56, h, 5, 5), d - 8, { b: 3 }), m.abs, T(0, 0, -d / 2 + 4), C.dark); for (const s of [-1, 1]) k.at(T(s * w * .36, 0, 0, 0, s * .03, 0), () => k.add(plate(poly([[-d / 2, 8], [d / 2, 8], [d / 2 + 6, h * .5], [d / 2, h + 8], [-d / 2, h + 8]], [16, 16, 60, 26, 16], 8), w * .16, { b: 4 }), m.coat, inYZ(-w * .08), C.white)); for (const s of [-1, 1]) k.add(box(1.6, h * .8, 2, .5), p.rgb ? m.lens : m.led, T(s * w * .27, h / 2 + 8, d / 2 - 2), p.rgb ? '#a4aaba' : '#8fb6ff', p.rgb ? 1.8 : null); for (let i = 0; i < 18; i++) k.add(box(w * .4, 1.4, 1, .2), m.matte, T(0, h * .6 + i * h * .018, d / 2 - 3.6), C.ink); k.add(turned([[0, 0], [w * .7, 0], [w * .72, 2], [w * .6, 8], [0, 8]], 44), m.abs, null, C.dark); k.build(g); return { group: g, lamps: [] }; }
function pad(m, p) {   // game controller
  const g = new THREE.Group(), k = kit(m, p.color); k.at(T(0, 26, 0, .12, 0, 0), () => { blob(k, m.abs, 0, 0, 0, 60, 18, 36, C.white); for (const s of [-1, 1]) { blob(k, m.abs, s * 48, 0, 4, 32, 20, 38, C.white); blob(k, m.abs, s * 60, -4, 36, 20, 17, 44, C.white, [.24, s * -.3, 0]); k.add(rod(13, 4, 28), m.abs, T(s * 24, 15, 19), C.dark); k.add(turned([[0, 14], [5, 14], [5, 26], [9.6, 28], [9.6, 31], [8, 32], [0, 31]], 28), m.matte, T(s * 24, 0, 19), C.ink); k.add(box(34, 12, 14, 5), m.abs, T(s * 48, 8, -34), C.dark); } for (const [x, z, c] of [[0, -1, '#e9c14a'], [0, 1, '#4fbf7a'], [-1, 0, '#4d8bf0'], [1, 0, '#e05561']]) k.add(turned([[0, 0], [5, 0], [5, 3], [4, 4.4], [0, 5]], 22), m.abs, T(51 + x * 10, 18, -5 + z * 10), c); k.add(box(9, 5, 27, 2), m.abs, T(-51, 19, -5), C.dark); k.add(box(27, 5, 9, 2), m.abs, T(-51, 19, -5), C.dark); k.add(rod(7, 3, 24), m.led, T(0, 18, -14), '#eaf1ff'); }); k.build(g); return { group: g, lamps: [] };
}
function deck(m, p) { const g = new THREE.Group(), k = kit(m, p.color), nx = p.cols, ny = p.rows, w = nx * 23 + 14, h = ny * 23 + 16; k.at(T(0, 10, 0, -.85, 0, 0), () => { k.add(plate(rrect(0, h / 2, w, h, 8, 5), 22, { b: 3 }), m.abs, T(0, 0, -18), C.white); const r = seeded(6); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { k.add(box(19, 19, 4, 2.4), m.abs, T((i - (nx - 1) / 2) * 23, 11.5 + 8 + j * 23, 4.6), C.ink); k.add(box(14, 14, .6, .2), m.lens, T((i - (nx - 1) / 2) * 23, 19.5 + j * 23, 6.6), ['#9aa0b0', '#6d7280', '#b4bac6'][Math.floor(r() * 3)], .5 + r()); } }); k.add(box(w * .8, 8, 46, 3), m.abs, T(0, 4, -20), C.dark); k.build(g); return { group: g, lamps: [] }; }

/* ---------- room ---------- */
function chair(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), sy = p.seat, soft = p.style === 'mesh' ? m.fabric : m.leather, pad = (o, d, b, M, c = C.white, mt = soft) => k.add(plate(o, d, { b, crease: 1.2 }), mt, M, c);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .3; k.at(T(0, 0, 0, 0, -a, 0), () => { k.at(T(165, 84, 0, 0, 0, -.1), () => k.add(box(310, 30, 48, 10), m.coat, null, C.dark)); for (const s of [-1, 1]) k.add(turned([[0, -11], [24, -11], [30, -8], [30, 8], [24, 11], [0, 11]], 26), m.abs, T(312, 30, s * 15, Math.PI / 2, 0, 0), C.ink); k.add(rod(8, 34, 12), m.metal, T(312, 58, 0), '#6d737b'); }); }
  k.add(turned([[0, 70], [44, 70], [46, 110], [32, 130], [30, 240], [18, 242], [18, sy - 60], [0, sy - 60]], 32), m.coat, null, C.dark); k.add(box(230, 40, 250, 8), m.coat, T(0, sy - 60, 0), C.dark);
  const accent = p.accent; k.at(T(0, sy, 0), () => {
    k.at(T(0, -50, 20, -Math.PI / 2, 0, 0), () => { pad(poly([[-190, -250], [190, -250], [215, 60], [170, 230], [-170, 230], [-215, 60]], [60, 60, 80, 60, 60, 80], 7), 74, 30, null); const t = k.tint; k.tint = null; pad(poly([[-120, -215], [120, -215], [135, 170], [-135, 170]], 40, 6), 24, 11, T(0, 0, 62), accent); k.tint = t; for (const s of [-1, 1]) pad(poly([[s * 150, -200], [s * 215, -170], [s * 235, 120], [s * 160, 150]], 26, 6), 104, 26, null); });
    k.at(T(0, 6, -200, -.16, 0, 0), () => { if (p.style === 'mesh') { const o = poly([[-200, 40], [200, 40], [235, 330], [190, 620], [-190, 620], [-235, 330]], [50, 50, 120, 80, 80, 120], 9); k.add(plate(o, 26, { holes: [poly([[-172, 66], [172, 66], [205, 330], [164, 592], [-164, 592], [-205, 330]], [40, 40, 110, 70, 70, 110], 8)], b: 9 }), m.abs, T(0, 0, -13), C.white); k.add({ ...plate(poly([[-176, 62], [176, 62], [209, 330], [168, 596], [-168, 596], [-209, 330]], [40, 40, 110, 70, 70, 110], 8), 2, { b: .2 }) }, m.meshFine, null, '#3a3e44'); k.add(box(70, 420, 30, 12), m.abs, T(0, 260, -44), C.dark); pad(rrect(0, 700, 280, 110, 40, 7), 46, 18, T(0, 0, -20)); k.add(box(40, 90, 20, 8), m.abs, T(0, 640, -20), C.dark); }
      else { pad(poly([[-170, 20], [170, 20], [205, 200], [250, 470], [205, 660], [150, 820], [-150, 820], [-205, 660], [-250, 470], [-205, 200]], [40, 40, 90, 70, 60, 80, 80, 60, 70, 90], 7), 88, 34, T(0, 0, -44)); const t = k.tint; k.tint = null; pad(poly([[-104, 40], [104, 40], [122, 420], [92, 640], [-92, 640], [-122, 420]], [30, 30, 60, 50, 50, 60], 6), 22, 10, T(0, 0, 38), accent); pad(rrect(0, 742, 220, 116, 44, 7), 62, 26, T(0, 0, 40), accent); pad(rrect(0, 180, 270, 150, 52, 7), 66, 27, T(0, 0, 44), accent); k.add(plate(poly([[-96, 90], [96, 90], [128, 430], [96, 640], [-96, 640], [-128, 430]], [30, 30, 60, 50, 50, 60], 6), 8, { b: 3 }), soft, T(0, 0, -50), accent); for (const q of [-1, 1]) k.add(tube([[q * 112, 60, -45], [q * 146, 300, -46], [q * 156, 470, -46], [q * 128, 690, -45]], 2.2, 30, 6), m.matte, null, shade(accent, .8)); for (let i = 0; i < 5; i++) k.add(box(150, 3, 3, 1), m.matte, T(0, 200 + i * 80, -52), shade(accent, .8)); k.tint = t; for (const s of [-1, 1]) pad(poly([[s * 128, 60], [s * 200, 200], [s * 246, 470], [s * 190, 600], [s * 128, 430]], 34, 6), 112, 28, T(0, 0, -40)); } });
    for (const s of [-1, 1]) { k.add(box(40, 220, 60, 8), m.coat, T(s * 270, 50, 10), C.dark); k.add(box(90, 26, 60, 8), m.coat, T(s * 240, -46, 10), C.dark); k.at(T(s * 270, 160, 24, -Math.PI / 2, 0, 0), () => pad(rrect(0, 0, 96, 270, 34, 7), 32, 12, null, C.dark, m.matte)); }
  });
  k.build(g); return { group: g, lamps: [] };
}
function plant(m, p) {
  const g = new THREE.Group(), k = kit(m, p.color), S = p.tall, r = S * .24, R = seeded(12); k.add(turned([[0, 0], [r * .72, 0], [r * .78, 3], [r, r * 1.5], [r * .95, r * 1.56], [r * .9, r * 1.4], [0, r * 1.34]], 40), m.coat, null, C.white); k.add(rod(r * .9, 3, 32), m.matte, T(0, r * 1.36, 0), '#3b2c22'); k.tint = null;
  const leaf = (len, wd, bend) => sheet((s, t) => { const q = Math.max(.7, Math.sin(Math.PI * Math.pow(s, .75)) * wd), a = s * bend; return [(t - .5) * q, Math.sin(a) / Math.max(bend, .01) * len, (1 - Math.cos(a)) / Math.max(bend, .01) * len + Math.abs(t - .5) * q * .25]; }, 12, 4, .8), n = p.kind === 'spiky' ? 26 : 18, kinds = [0, 1, 2].map(i => p.kind === 'spiky' ? leaf(S * (.55 + i * .1), S * .09, .5 + i * .25) : leaf(S * (.42 + i * .07), S * .26, 1 + i * .3));
  for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n; k.at(T(Math.cos(a) * r * .25, r * 1.3 + (p.kind === 'spiky' ? 0 : t * S * .26), Math.sin(a) * r * .25, 0, -a + Math.PI / 2, 0), () => { const l = kinds[i % 3]; k.at(T(0, 0, 0, .25 + (1 - t) * .75, 0, 0), () => k.add(l, m.leaf, null, blend('#2f6b3c', '#6fae5a', R()))); }); if (p.kind !== 'spiky') k.add(tube([[0, r, 0], [Math.cos(a) * r * .1, r * 1.2 + t * S * .14, Math.sin(a) * r * .1], [Math.cos(a) * r * .25, r * 1.3 + t * S * .26, Math.sin(a) * r * .25]], 2.2, 10, 6), m.leaf, null, '#4a7a45'); }
  k.build(g); return { group: g, lamps: [] };
}
function shelf(m, p) { const g = new THREE.Group(), k = kit(m), { w, d } = p; k.add(plate(rrect(0, 0, w, d, 4, 3), 24, { b: 2 }), p.finish === 'wood' ? m.wood : m.coat, inXZ(0).multiply(T(0, d / 2, 0)), p.top); for (const s of [-1, 1]) k.add(box(16, 70, d * .8, 3), m.coat, T(s * w * .36, -34, d * .42), K); if (p.stuff) { const r = seeded(3); let x = -w / 2 + 40; for (let i = 0; i < 9 && x < 0; i++) { const t = 16 + r() * 22, h = 150 + r() * 70; k.add(box(t, h, 120, 2), m.matte, T(x + t / 2, 24 + h / 2, d / 2), ['#d9dde2', '#8a7fb8', '#c46f8f', '#50617a', '#e0b98a', '#2e3440'][Math.floor(r() * 6)]); x += t + 1.5; } k.add(turned([[0, 24], [34, 24], [46, 80], [30, 128], [20, 132], [18, 124], [0, 124]], 36), m.coat, T(w * .28, 0, d / 2), '#e6e2dc'); } if (p.led) k.add(box(w - 20, 5, 5, 1), m.lens, T(0, -3, 6), '#9aa0b0', 2.2); k.build(g); return { group: g, lamps: p.led ? [[0, -22, 34, .5, null, [w * .42, 0]]] : [] }; }
function frame(m, p) { const g = new THREE.Group(), k = kit(m, p.color), { w, h } = p; k.add(plate(rrect(0, h / 2, w + 24, h + 24, 2, 2), 22, { holes: [rrect(0, h / 2, w - 4, h - 4, 1, 2)], b: 2 }), m.coat, null, C.white); k.build(g); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(new THREE.MeshStandardMaterial({ map: tex(art(p.picture, w, h, 9)), roughness: .6 }))); s.userData.own = true; s.position.set(0, h / 2, 8); g.add(s); return { group: g, lamps: [] }; }
function rug(m, p) { const g = new THREE.Group(), k = kit(m), o = p.round ? circle(0, 0, p.w / 2, 72) : rrect(0, 0, p.w, p.d, 30, 6); k.add(plate(o, 12, { b: 5 }), m.fabric, inXZ(0), p.color); k.add(plate(p.round ? circle(0, 0, p.w / 2 - 60, 72) : rrect(0, 0, p.w - 120, p.d - 120, 20, 6), 12.6, { holes: [p.round ? circle(0, 0, p.w / 2 - 78, 72) : rrect(0, 0, p.w - 156, p.d - 156, 14, 6)], b: .4 }), m.fabric, inXZ(0), p.accent); k.build(g); return { group: g, lamps: [] }; }
function mug(m, p) { const g = new THREE.Group(), k = kit(m, p.color); k.add(turned([[0, 0], [36, 0], [40, 4], [41, 92], [39, 95], [37, 92], [36, 10], [0, 8]], 44), m.abs, null, C.white); k.add(rod(37, 1, 36), m.chip, T(0, 74, 0), '#3b2417'); k.add(tube([[40, 74, 0], [62, 70, 0], [68, 46, 0], [58, 24, 0], [40, 20, 0]], 5.4, 40, 12), m.abs, null, C.white); k.build(g); return { group: g, lamps: [] }; }
function tablet(m, p) { const g = new THREE.Group(), k = kit(m, p.color), [w, h] = panelSize({ diag: p.diag, aspect: p.diag < 8 ? '16:9' : '4:3', portrait: p.portrait }), M = T(0, 30, 0, -.35, 0, 0); k.at(M, () => { k.add(plate(rrect(0, h / 2, w + 12, h + 12, 10, 6), 8, { b: 2 }), m.satin, T(0, 0, -8), C.white); k.add(plate(rrect(0, h / 2, w + 9, h + 9, 8, 5), .8, { b: .2 }), m.chip, null, C.ink); }); k.add(box(Math.min(130, w * .7), 8, 110, 3), m.satin, T(0, 4, 0), '#aab1b9'); k.add(box(Math.min(110, w * .6), 60, 10, 4), m.satin, T(0, 30, -14, -.35, 0, 0), '#aab1b9'); k.add(box(Math.min(120, w * .65), 8, 24, 3), m.satin, T(0, 27, 12), '#aab1b9'); k.build(g); const c = art(p.picture, w, h, 6), s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMaterial(tex(c), .85)); s.userData.own = true; s.applyMatrix4(M.multiply(T(0, h / 2, 1.2))); g.add(s); return { group: g, lamps: [[0, 90, 90, .08, mean(c)]] }; }
function drawers(m, p) { const g = new THREE.Group(), k = kit(m, p.color), { w, h, d } = p; k.add(box(w, h - 30, d, 4), m.coat, T(0, h / 2 + 15, 0), C.white); for (let i = 0; i < 3; i++) { const q = (h - 44) / 3; k.add(box(w - 14, q - 6, 16, 3), m.coat, T(0, 37 + q * (i + .5), d / 2 + 4), C.white); k.add(box(w * .4, 8, 14, 3), m.metal, T(0, 37 + q * (i + .82), d / 2 + 16), '#aab1b9'); } for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(turned([[0, -8], [15, -8], [15, 8], [0, 8]], 20), m.abs, T(x * (w / 2 - 36), 15, z * (d / 2 - 40), 0, 0, Math.PI / 2), C.ink); k.build(g); return { group: g, lamps: [] }; }

/* ---------- anything else: pieces described in plain shapes ---------- */
const FIN = { plastic: 'abs', metal: 'metal', satin: 'satin', painted: 'coat', rubber: 'matte', fabric: 'fabric', leather: 'leather', wood: 'wood', mesh: 'mesh', glass: 'glass', light: 'lens', leaf: 'leaf' };
export const SHAPES = ['box', 'cylinder', 'sphere', 'ring', 'tube', 'panel', 'screen'];
const n0 = (v, d = 0, a = -4000, b = 4000) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d, hexOk = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
export function custom(m, p) {
  const g = new THREE.Group(), k = kit(m), lamps = [], swap = p.body, list = Array.isArray(p.parts) ? p.parts.slice(0, 160) : [], D = Math.PI / 180; let count = 0;
  for (const q of list) {
    const w = n0(q.w, 40, .2, 3000), h = n0(q.h, 40, .2, 3000), d = n0(q.d, 40, .2, 3000), rot = [n0(q.rx) * D, n0(q.ry) * D, n0(q.rz) * D], main = q.main === true, col = main && swap ? swap : hexOk(q.color, '#8b929a'), fin = FIN[q.finish] || 'abs', tone = parseInt(col.slice(1), 16), vivid = Math.max(tone >> 16, tone >> 8 & 255, tone & 255) - Math.min(tone >> 16, tone >> 8 & 255, tone & 255) > 24, ownLight = fin === 'lens' && vivid, mt = ownLight ? m.bulb : m[fin], glow = fin === 'lens' && !ownLight ? n0(q.glow, 1.4, .2, 3) : null, rr = n0(q.round, 2, 0, 400);
    const nx = Math.round(n0(q.nx, 1, 1, 40)), ny = Math.round(n0(q.ny, 1, 1, 40)), nz = Math.round(n0(q.nz, 1, 1, 40)), gx = n0(q.gx, w * 1.2), gy = n0(q.gy, h * 1.2), gz = n0(q.gz, d * 1.2);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let c = 0; c < nz; c++) {
      if (++count > 900) break; const x = n0(q.x) + (a - (nx - 1) / 2) * gx, y = n0(q.y) + (b - (ny - 1) / 2) * gy, z = n0(q.z) + (c - (nz - 1) / 2) * gz, M = T(x, y, z, ...rot);
      if (q.shape === 'cylinder') { const r = w / 2, r2 = q.top !== undefined ? n0(q.top, w, 0, 3000) / 2 : r, e = Math.min(rr, h * .3, Math.max(r, r2) * .5), ax = q.axis === 'x' ? T(0, 0, 0, 0, 0, Math.PI / 2) : q.axis === 'z' ? T(0, 0, 0, Math.PI / 2, 0, 0) : null; k.add(turned([[0, -h / 2], [Math.max(.1, r - e), -h / 2], [r, -h / 2 + e], [r2, h / 2 - e], [Math.max(.1, r2 - e), h / 2], [0, h / 2]], count > 200 ? 16 : 40, { crease: .9 }), mt, ax ? M.multiply(ax) : M, col, glow); }
      else if (q.shape === 'sphere') k.add(ball, mt, M.multiply(T(0, 0, 0, 0, 0, 0, w / 2, h / 2, d / 2)), col, glow);
      else if (q.shape === 'ring') { const t = n0(q.thick, 6, .4, 400), ax = q.axis === 'x' ? T(0, 0, 0, 0, Math.PI / 2, 0) : q.axis === 'y' ? T(0, 0, 0, Math.PI / 2, 0, 0) : null; k.add(torus(Math.max(.5, w / 2 - t / 2), t / 2, 56, 12, n0(q.arc, 360, 5, 360) * D), mt, ax ? M.multiply(ax) : M, col, glow); }
      else if (q.shape === 'tube' && Array.isArray(q.points) && q.points.length > 1) k.add(tube(q.points.slice(0, 24).map(v => [n0(v[0]), n0(v[1]), n0(v[2])]), n0(q.thick, 6, .4, 400) / 2, 60, 10, { uv: [40, 1] }), fin === 'abs' && q.finish === 'braid' ? m.braid : mt, null, col, glow);
      else if (q.shape === 'screen') { const kind = ART[q.picture] ? q.picture : p.picture || 'waves', c2 = art(kind, w, h, 7), s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMaterial(tex(c2), .9)); s.userData.own = true; s.applyMatrix4(M); g.add(s); lamps.push([x, y, z + Math.max(60, w * .3), Math.min(.6, w * h / 400000 + .05), mean(c2)]); }
      else if (q.shape === 'panel') { const e = Math.min(rr, w * .49, h * .49); k.add(plate(rrect(0, 0, w, h, e, 6), d, { b: Math.min(n0(q.bevel, 1.6, 0, 40), d * .45) }), mt, M.multiply(T(0, 0, -d / 2)), col, glow); }
      else k.add(box(w, h, d, Math.min(rr, w * .45, h * .45, d * .45)), mt, M, col, glow);
      if (fin === 'lens' && lamps.length < 2 && a + b + c === 0) lamps.push([q.x || 0, y, z + 40, Math.min(.35, .05 + w * h * nx * ny / 60000), ownLight ? new THREE.Color(col) : null, [Math.max(0, (nx - 1) * gx / 2), 0]]);
    }
  }
  if (!list.length) k.add(box(100, 100, 100, 6), m.abs, T(0, 50, 0), swap || '#8b929a');
  k.build(g); return { group: g, lamps };
}

/* ---------- the list: name, where it stands, what can be changed ---------- */
const MATS = { plain: 'Plain', contour: 'Contour lines', squares: 'Squares', ...ART };
export const TYPES = {
  desk: { name: 'Desk', on: 'floor', make: desk, f: { w: num('Width', 600, 2400, 10, 'mm', 1600), d: num('Depth', 400, 1000, 10, 'mm', 750), h: num('Height', 600, 1250, 5, 'mm', 740), shape: pick('Shape', 'straight', { straight: 'Straight', left: 'L, left side', right: 'L, right side' }), finish: pick('Top', 'wood', { wood: 'Wood', painted: 'Painted' }), top: color('Top colour', '#c9a27c'), legs: pick('Legs', 'standing', { standing: 'Sit-stand', frame: 'Metal frame', panel: 'Panels', drawers: 'Drawers' }), leg: color('Leg colour', W), led: yes('Light strip behind', true) } },
  monitor: { name: 'Monitor', on: 'desk', make: monitor, f: { diag: num('Size', 15, 57, .5, 'in', 27), aspect: pick('Shape', '16:9', { '16:9': '16:9', '16:10': '16:10', '21:9': '21:9 wide', '32:9': '32:9 super wide' }), curve: pick('Curve', 'flat', { flat: 'Flat', '1800R': '1800R', '1500R': '1500R', '1000R': '1000R', '800R': '800R' }), res: pick('Resolution', '1440p', { '1080p': '1080p', '1440p': '1440p', '4K': '4K', '5K': '5K wide' }), hz: num('Refresh rate', 60, 540, 5, 'Hz', 240), mount: pick('Stands on', 'stand', { stand: 'Its stand', arm: 'An arm', wall: 'The wall' }), foot: pick('Foot', 'plate', { plate: 'Flat plate', v: 'V legs' }), lift: num('Height off the desk', 40, 420, 5, 'mm', 110), tilt: num('Tilt', -5, 20, 1, '°', 3), portrait: yes('Portrait', false), color: color('Colour', W), glow: yes('Light on the back', true), bar: yes('Light bar on top', false), cam: yes('Webcam', false), off: yes('Switched off', false), picture: pic('Picture', 'waves') } },
  keyboard: { name: 'Keyboard', on: 'desk', make: keyboard, f: { layout: pick('Layout', '75', { full: 'Full size', tkl: 'Tenkeyless', '75': '75%', '65': '65%', '60': '60%' }), tall: num('Height', 18, 44, 1, 'mm', 32), color: color('Case', W), keys: color('Keys', '#f1f3f5'), mods: color('Side keys', '#dfe3e8'), accent: color('Esc and Enter', '#ee8fbb'), rgb: yes('Lights', true), knob: yes('Knob', true), metal: yes('Metal case', false) } },
  mouse: { name: 'Mouse', on: 'desk', make: mouse, f: { shape: pick('Shape', 'even', { even: 'Symmetrical', ergo: 'Right-handed' }), len: num('Length', 95, 135, 1, 'mm', 124), wide: num('Width', 52, 78, 1, 'mm', 63), tall: num('Height', 30, 50, 1, 'mm', 39), color: color('Colour', W), rgb: yes('Lights', false), wired: yes('Cable', false) } },
  mat: { name: 'Desk mat', on: 'desk', make: mat, f: { w: num('Width', 200, 1600, 10, 'mm', 900), d: num('Depth', 180, 800, 10, 'mm', 400), color: color('Colour', '#d8d3da'), pattern: pick('Pattern', 'contour', MATS), ink: color('Lines', '#a08fb0'), rgb: yes('Lit edge', false) } },
  headset: { name: 'Headset', on: 'desk', make: headset, f: { color: color('Colour', W), stand: pick('Stand', 'stand', { stand: 'On a stand', none: 'On the desk' }), mic: yes('Microphone', true), rgb: yes('Lights', true) } },
  speakers: { name: 'Speakers', on: 'desk', make: speakers, f: { tall: num('Height', 90, 420, 5, 'mm', 200), gap: num('Distance apart', 200, 2000, 10, 'mm', 1000), color: color('Colour', K), wood: yes('Wood', false), rgb: yes('Lights', false), single: yes('Just one', false) } },
  mic: { name: 'Microphone', on: 'desk', make: mic, f: { stand: pick('Stand', 'desk', { desk: 'Desk stand', arm: 'Boom arm' }), color: color('Colour', K), rgb: yes('Lights', true) } },
  lamp: { name: 'Lamp', on: 'desk', make: lamp, f: { style: pick('Style', 'desk', { desk: 'Desk lamp', globe: 'Globe' }), color: color('Colour', W), glow: color('Light', '#ffd9a8') } },
  bars: { name: 'Light bars', on: 'desk', make: bars, f: { tall: num('Height', 150, 1500, 10, 'mm', 420), gap: num('Distance apart', 200, 2400, 10, 'mm', 1300), color: color('Colour', K) } },
  hexes: { name: 'Wall light panels', on: 'wall', make: hexes, f: { shape: pick('Shape', 'hexagon', { hexagon: 'Hexagons', square: 'Squares', triangle: 'Triangles' }), count: num('How many', 1, 12, 1, '', 8), size: num('Panel size', 90, 300, 5, 'mm', 210) } },
  laptop: { name: 'Laptop', on: 'desk', make: laptop, f: { diag: num('Size', 11, 18, .1, 'in', 15.6), thick: num('Thickness', 10, 30, 1, 'mm', 17), color: color('Colour', '#aeb4bc'), stand: yes('On a stand', true), picture: pic('Picture', 'peaks') } },
  console: { name: 'Games console', on: 'desk', make: consoleBox, f: { w: num('Width', 50, 200, 1, 'mm', 96), h: num('Height', 150, 450, 1, 'mm', 358), d: num('Depth', 120, 300, 1, 'mm', 216), color: color('Colour', W), rgb: yes('Coloured lights', false) } },
  pad: { name: 'Controller', on: 'desk', make: pad, f: { color: color('Colour', W) } },
  deck: { name: 'Macro pad', on: 'desk', make: deck, f: { cols: num('Across', 2, 8, 1, 'keys', 5), rows: num('Down', 1, 4, 1, 'keys', 3), color: color('Colour', K) } },
  tablet: { name: 'Phone or tablet', on: 'desk', make: tablet, f: { diag: num('Size', 5, 14.6, .1, 'in', 11), portrait: yes('Portrait', false), color: color('Colour', '#aeb4bc'), picture: pic('Picture', 'dunes') } },
  chair: { name: 'Chair', on: 'floor', make: chair, f: { style: pick('Style', 'gaming', { gaming: 'Gaming', mesh: 'Mesh office' }), seat: num('Seat height', 400, 580, 5, 'mm', 480), color: color('Colour', W), accent: color('Cushions', '#ee9fc4') } },
  rug: { name: 'Rug', on: 'floor', make: rug, f: { w: num('Width', 600, 3200, 20, 'mm', 1900), d: num('Depth', 500, 2400, 20, 'mm', 1200), round: yes('Round', false), color: color('Colour', '#cfc8d4'), accent: color('Stripe', '#a893bd') } },
  drawers: { name: 'Drawer unit', on: 'floor', make: drawers, f: { w: num('Width', 250, 600, 10, 'mm', 390), h: num('Height', 300, 720, 10, 'mm', 580), d: num('Depth', 300, 650, 10, 'mm', 500), color: color('Colour', W) } },
  shelf: { name: 'Wall shelf', on: 'wall', make: shelf, f: { w: num('Width', 300, 2000, 10, 'mm', 900), d: num('Depth', 120, 350, 10, 'mm', 200), finish: pick('Finish', 'wood', { wood: 'Wood', painted: 'Painted' }), top: color('Colour', '#c9a27c'), stuff: yes('Books on it', true), led: yes('Light strip', true) } },
  frame: { name: 'Poster', on: 'wall', make: frame, f: { w: num('Width', 150, 1200, 10, 'mm', 420), h: num('Height', 150, 1200, 10, 'mm', 594), color: color('Frame', K), picture: pic('Picture', 'dunes') } },
  plant: { name: 'Plant', on: 'desk', make: plant, f: { kind: pick('Leaves', 'broad', { broad: 'Broad', spiky: 'Spiky' }), tall: num('Height', 80, 900, 10, 'mm', 230), color: color('Pot', W) } },
  mug: { name: 'Mug', on: 'desk', make: mug, f: { color: color('Colour', '#ee9fc4') } },
  custom: { name: 'Your own piece', on: 'desk', make: custom, f: {} },
};
export const defaults = t => Object.fromEntries(Object.entries(TYPES[t].f).map(([k, v]) => [k, v.d]));
