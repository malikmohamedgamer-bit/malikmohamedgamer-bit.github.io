// The whole computer. Each piece is rebuilt only when something it depends on changes.
import * as THREE from 'three';
import { Kit, T } from './geo.js';
import { aim, painter } from './common.js';
import { plan } from './plan.js';
import { buildCase } from './case.js';
import { buildBoard, buildMemory, cpuLid, ssd, m2Cover } from './board.js';
import { buildCard } from './gpu.js';
import { buildCooler, fanLook } from './cooler.js';
import { buildPsu } from './psu.js';
import { fanFrame, fanRotor } from './fans.js';
import { buildBoardCables, buildCardCables, buildRearCables, buildStand } from './cables.js';

export const dispose = o => o.traverse(q => { if (q.isMesh) { q.geometry.dispose(); if (q.userData.own) { q.material.map?.dispose(); q.material.dispose(); } } });
export class PC {
  constructor(m, hi, zone = () => m) { this.m = m; this.zone = zone; this.hi = hi; this.root = new THREE.Group(); this.root.name = 'pc'; this.root.scale.setScalar(.01); this.parts = {}; this.keys = {}; this.spin = {}; this.lit = {}; this.apart = 0; }
  // id, what it depends on, how to make it, where it goes when the PC is taken apart
  put(id, key, make, move = [0, 0, 0], from = 0, to = 1) {
    key = JSON.stringify(key); const old = this.parts[id]; if (old && this.keys[id] === key) return false;
    if (old) { this.root.remove(old.group); dispose(old.group); }
    this.keys[id] = key; const r = make(); if (!r) { delete this.parts[id]; delete this.spin[id]; delete this.lit[id]; return true; }
    const g = new THREE.Group(); g.add(r.group || r); g.name = id; this.root.add(g); this.parts[id] = { group: g, move: new THREE.Vector3(...move), from, to }; this.spin[id] = r.rotors || []; this.lit[id] = r.lamps || []; return true;
  }
  update(pc) {
    const { m, hi } = this, z = k => this.zone('pc:' + k), P = this.P = plan(pc), base = [P.L, P.H, P.W, P.kind, P.low, P.slant, pc.case.rows, P.curve, P.wallS, P.fs, P.rears.length, pc.case.ports], b = pc.board, seat = [P.by, P.bz, P.cx, P.form, P.sv]; let changed = false; const put = (...a) => { if (this.put(...a)) changed = true; };
    const card = pc.gpu.id !== 'none', used = card && pc.gpu.mount !== 'vertical' ? Math.max(1, Math.round(pc.gpu.thick / 20.3)) : 0;
    // case
    let made = null; const cs = () => made ||= buildCase(m, P, pc.case, used, P.curve && pc.fans.rgb !== false ? z('fans').lens : null), ck = [base, P.curve && pc.fans.rgb !== false, pc.case.color, pc.case.accent, pc.case.front, pc.case.side, pc.case.top, pc.case.wood, used, seat];
    put('case', ck, () => cs().chassis); put('roof', ck, () => cs().roof, [0, 330, 0], 0, .5); put('sidePanel', ck, () => cs().sidePanel, [0, 0, -260], 0, .5); put('glassSide', ck, () => cs().glassSide, [0, 0, 400], 0, .55); put('front', ck, () => cs().front, [230, 0, 0], 0, .5);
    // board and what plugs into it
    put('board', [seat, b.color, b.accent, b.rgb], () => buildBoard(z('board'), hi, P, b)); put('cpu', [seat], () => { const k = new Kit(); cpuLid(k, m, P); return k.build(); }, [0, 0, 100], .5, .9);
    put('memory', [seat, pc.ram], () => buildMemory(z('ram'), P, pc.ram), [0, 0, 64], .4, .85);
    put('ssd', [seat, pc.ssd.size], () => { const k = new Kit(), lab = ssd(k, m, P, pc.ssd.size), g = k.build(); lab.userData.own = true; g.add(lab); return g; }, [0, 0, 60], .5, .95); put('ssdCover', [seat, b.color, b.accent], () => { const k = new Kit(); k.tint = painter(m, b.color, b.accent); m2Cover(k, m, P); return k.build(); }, [0, 0, 120], .45, .95);
    // graphics card, flat or standing against the glass
    const gk = [pc.gpu, P.card, pc.gpu.mount === 'vertical' ? base : 0]; let cardInfo = this.card;
    put('card', gk, () => { if (!card) { this.card = null; return null; } const c = buildCard(z('gpu'), pc.gpu); cardInfo = this.card = c; if (pc.gpu.mount === 'vertical') { c.group.position.set(P.card.x, P.stand.y, P.stand.z); c.group.rotation.x = -Math.PI / 2; } else c.group.position.set(P.card.x, P.card.y, P.card.z); return c; }, [10, -10, 225], .25, .8);
    put('cooler', [seat, base, pc.cooler, P.rad], () => buildCooler(z('cooler'), P, pc.cooler), [0, 178, 40], .2, .75);
    // case fans, wherever there is room
    const f = pc.fans, rad = P.rad?.at, look = [f.color, f.rgb, f.blades]; let proto; const rotor = () => proto ||= fanRotor(z('fans'), { ...fanLook(f), n: f.blades || 9, tint: painter(z('fans'), f.color) });
    const group = list => () => { if (!list.length) return null; const g = new THREE.Group(), k = new Kit(), rotors = []; k.tint = painter(m, f.color); for (const [M, s] of list) { const Q = M.clone().multiply(T(0, 0, 0, 0, 0, 0, s, 1, s)); k.at(Q, () => fanFrame(k, m, { seg: 64 })); const r = new THREE.Group(); r.applyMatrix4(Q); const q = rotor().clone(); r.add(q); g.add(r); rotors.push(q); } k.build(g); return { group: g, rotors }; };
    const R = P.rear, spots = this.spots = {
      rear: f.rear ? P.rears.map(q => [aim(5.2, q.y, q.z, 1, 0, 0), q.s]) : [], side: f.side && rad !== 'side' ? P.sideFans.map(y => [T(P.wallX, y, P.tray - 25.8, Math.PI / 2, 0, 0), P.wallS]) : [], floor: f.floor && P.floorRoom && (P.dual || pc.gpu.mount !== 'vertical') ? P.floorFans.map(x => [T(x, 28.3 + 60 * Math.sin(P.slant), P.rz, P.slant), 1]) : [],
      front: f.front && rad !== 'front' ? P.frontFans.map(y => [aim(P.Lf - 34, y, P.frontZ, 1, 0, 0), 1]) : [], top: f.top && rad !== 'top' ? P.topFans.map(x => [T(x, P.top - .4, P.rz, Math.PI, 0, 0), 1]) : [] };
    put('fansRear', [spots.rear.length, R, look], group(spots.rear), [-120, 0, 0], .1, .6); put('fansSide', [spots.side.length, P.wallX, P.sideFans, P.tray, P.wallS, look], group(spots.side), [40, 0, 120], .3, .85); put('fansFloor', [spots.floor.length, P.floorFans, P.rz, look, P.slant], group(spots.floor), [0, 0, 245], .1, .7);
    put('fansFront', [spots.front.length, P.frontFans, P.Lf, P.frontZ, look], group(spots.front), [150, 0, 0], .1, .6); put('fansTop', [spots.top.length, P.topFans, P.top, P.rz, look], group(spots.top), [0, 170, 0], .1, .6);
    put('psu', [P.psu, pc.psu.color, pc.psu.len, P.kind], () => { const g = buildPsu(m, pc.psu), q = P.psu; g.position.set(q.x, q.y, q.z); if (P.kind === 'tower') g.rotation.x = -Math.PI / 2; else if (P.small) { g.rotation.set(0, -Math.PI / 2, 0); g.scale.set(Math.min(1, (P.W - 24) / 150), 1, 1); } return g; }, P.dual ? [-60, 0, -150] : [0, 0, -240], .2, .8);
    const col = pc.cables.color; put('boardCables', [seat, P.port, col, P.H], () => buildBoardCables(m, P, col)); put('cardCables', [card, pc.gpu.len, pc.gpu.tall, pc.gpu.plug, pc.gpu.mount, P.card, P.port, col], () => card && pc.gpu.mount !== 'vertical' && pc.gpu.plug !== 'none' ? buildCardCables(m, P, cardInfo, col) : null); put('stand', [card, gk, seat, P.port, col], () => card && P.stand && !P.small && P.deck < 100 ? buildStand(m, P, cardInfo, pc.gpu, col) : null, [10, -10, 225], .25, .8); put('rearCables', [P.dual, seat, P.port, col], () => P.dual ? buildRearCables(m, P, col) : null);
    // lamps for the shader: where light sits, in case millimetres
    const L = this.lamps = [], from = (k, a) => { for (const l of a) l.zone = 'pc:' + k; return a; }; if (f.rgb !== false) { const mid = a => a.reduce((s, v) => s + v, 0) / a.length;
      if (spots.side.length) L.push([P.wallX, mid(P.sideFans), P.tray + 52, .14 + .11 * spots.side.length]); if (spots.floor.length) L.push([mid(P.floorFans), 74, P.rz, .08 + .06 * spots.floor.length]); if (spots.rear.length) L.push([58, mid(P.rears.map(q => q.y)), R.z, .13 + .13 * spots.rear.length]); if (spots.front.length) L.push([P.Lf - 78, mid(P.frontFans), P.frontZ, .14 + .12 * spots.front.length]); if (spots.top.length) L.push([mid(P.topFans), P.H - 72, P.rz, .1 + .1 * spots.top.length]); if (P.curve) L.push([P.L + 34, P.H / 2, P.fs - 10, .07]); from('fans', L); }
    L.push(...from('cooler', this.lit.cooler || [])); if (pc.gpu.rgb && card) L.push(...from('gpu', [[P.card.x + pc.gpu.len * .8, P.card.y - 20, P.card.z + pc.gpu.tall + 22, .1]])); if (pc.ram.rgb) L.push(...from('ram', [[P.bx + (P.form === 'itx' ? 150 : 205), P.by - 88, P.bz + pc.ram.tall + 22, .12]]));
    this.caseFans = Object.values(spots).reduce((s, a) => s + a.length, 0); this.fanCount = this.caseFans + (P.rad ? P.rad.n : pc.cooler.kind === 'dual' ? 2 : 1);
    this.explode(this.apart); return changed;
  }
  get rotors() { return Object.values(this.spin).flat(); }
  explode(e) { this.apart = e; const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }; for (const p of Object.values(this.parts)) p.group.position.copy(p.move).multiplyScalar(ease((e - p.from) / (p.to - p.from))); }
  show(hide) { for (const [k, p] of Object.entries(this.parts)) p.group.visible = !hide.has(k) && !(this.apart > .02 && (k === 'cardCables' || k === 'rearCables' || k === 'stand')); if (hide.has('card')) for (const k of ['cardCables', 'stand']) if (this.parts[k]) this.parts[k].group.visible = false; }
}
