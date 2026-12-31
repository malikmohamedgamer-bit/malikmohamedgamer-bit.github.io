// The page: the design, the 3D view, the camera and moving things around. The controls live in panel.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStudio } from './stage.js';
import { makeMaterials, rgb } from './mats.js';
import { World } from './world.js';
import { START } from './presets.js';
import { TYPES, own } from './things.js';
import { tidy } from './design.js';
import { pack, unpack } from './share.js';
import { price, shopList } from './money.js';
import { startPanel } from './panel.js';

const $ = s => document.querySelector(s), app = $('#app'), view = $('#view'), root = document.documentElement, D = Math.PI / 180, V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, big = Math.min(screen.width, screen.height) > 700;
export const SITE = window.SITE || null;   // set by the public website's own page; empty inside Claude
const WEB = SITE?.url || 'https://malikmohamedgamer-bit.github.io/3d-pc-designer/app/';   // where shared links open
export const store = { get(k) { try { return JSON.parse(localStorage.getItem('deskplan.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('deskplan.' + k, JSON.stringify(v)); return true; } catch { return false; } } };

/* ---------- the design and its history ---------- */
// the starting setup as it was before it had real products in it: if nobody changed it, show the new one
const was = store.get('now'), old = was && !was.desk?.name && was.items?.map(i => i.name ? '' : [i.id, i.x, i.z].join()).join('|') === 'mat,-110,180|monitor,-110,-160|keyboard,-190,190|mouse,130,195|headset,-660,-50|plant,-530,-270|hexes,-560,0' && was.pc?.case?.id === 'gc10m' && was.pc?.gpu?.id === '9070xt';
// a link can carry someone's whole setup; what was here before is kept under Saved setups
const sent = /setup[12]\./.test(location.hash), linked = sent ? await unpack(location.hash) : null; if (linked && was && !old && JSON.stringify(was) !== JSON.stringify(START)) { const all = store.get('saved') || []; all.unshift({ name: `${was.name || 'My setup'} (before the link)`, at: new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }), d: was }); store.set('saved', all.slice(0, 20)); } if (sent) history.replaceState(null, '', location.pathname + location.search);
const A = { d: linked || !old && tidy(was) || structuredClone(START), sel: null, apart: 0, glass: true, side: true, fans: !calm, sizes: false, calm }; let S, world, controls, camera;
const past = []; let tagWas = '', tagAt = 0, keepSoon;
A.touch = tag => { const now = performance.now(); if (tag && tag === tagWas && now - tagAt < 1500) { tagAt = now; return; } past.push(JSON.stringify(A.d)); if (past.length > 60) past.shift(); tagWas = tag || ''; tagAt = now; $('#undo').disabled = false; };
// change the design: remember how it was, then rebuild what is affected
A.edit = async (tag, fn) => { A.touch(tag); fn(A.d); await A.refresh(); };
A.load = async o => { A.touch(); A.d = o; A.sel = null; await A.refresh(); A.paint(); A.go('setup'); };
A.undo = async () => { const o = past.pop(); if (!o) return; $('#undo').disabled = !past.length; tagWas = ''; const solo = !!A.d.solo; A.d = JSON.parse(o); if (A.sel && A.sel !== 'pc' && !A.d.items.some(i => i.id === A.sel)) A.sel = null; await A.refresh(); A.paint(); A.panel.render(); if (solo !== !!A.d.solo) A.go('setup'); };
// the whole setup, or the PC on its own
A.mode = async solo => { if (!!A.d.solo === solo) return; A.sel = null; await A.edit('', d => { if (solo) { d.solo = true; d.pc.on = true; } else delete d.solo; }); A.go('setup'); };
let busy = null, again = false;
A.refresh = () => { if (busy) { again = true; return busy; } return busy = (async () => { await new Promise(r => setTimeout(r)); do { again = false; await world.sync(A.d); } while (again); busy = null; A.after(); })(); };
A.after = () => {
  const d = A.d; if (world.lift !== world.lifted) { world.paint(); need = 90; } world.shine(); hide(); need = Math.max(need, 6); $('#name').textContent = d.name; const T = A.totals(), t = $('#total'), say = (label, s) => { const e = document.createElement('span'), b = document.createElement('b'); b.textContent = A.cash(s.sum); e.append(label + ' ', b); return e; }, none = d.solo ? T.pc.none : T.all.none, left = document.createElement('span'); left.textContent = `${none} without a price`;
  t.replaceChildren(...(d.solo ? [say('PC total', T.pc)] : d.pc.on ? [say('PC', T.pc), say('Full setup', T.all)] : [say('Full setup', T.all)]), ...(none ? [left] : []));
  clearTimeout(keepSoon); keepSoon = setTimeout(async () => { store.set('now', A.d); if (SITE) { const s = JSON.stringify(A.d); A.code = [s, await pack(A.d)]; } }, 400); A.panel?.changed();
};
// what the PC costs, and what everything costs
A.totals = () => { const l = shopList(A.d, world.pc.caseFans), add = q => ({ sum: q.reduce((s, i) => s + (i.price?.amount || 0), 0), none: q.filter(i => !i.price).length, count: q.length }); return { pc: add(l.filter(i => i.cat)), rest: add(l.filter(i => !i.cat)), all: add(l) }; };
A.cash = n => '$' + Math.round(n).toLocaleString('en-AU');
A.paint = () => { const { room, rgb: c } = A.d; root.dataset.light = room.light; pal = c.colors.map(q => new THREE.Color(q)); if (world.d) world.paint(); need = 90; };

/* ---------- start ---------- */
const step = (t, p) => { $('#step').textContent = t; $('#load i').style.setProperty('--p', p); }; let pal = A.d.rgb.colors.map(q => new THREE.Color(q));
try {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2');
  for (const [k, src] of Object.entries(store.get('pics') || {})) { const i = new Image(); i.src = src; await i.decode().then(() => own.set(k, i)).catch(() => {}); }
  S = createStudio(view, { hi: big, dpr: Math.min(devicePixelRatio || 1, 2) }); rgb.uPal.value.forEach((c, i) => c.copy(pal[i])); world = A.world = new World(S, makeMaterials(big), big); root.dataset.light = A.d.room.light;
  let n = 0; const total = A.d.items.length + 2; await world.sync(A.d, () => new Promise(r => setTimeout(r)), t => step(t === 'PC' ? 'Building the PC' : 'Placing the ' + t.toLowerCase(), ++n / total)); world.paint();
} catch (e) { console.error(e); $('#load').innerHTML = '<img src="still.jpg" alt="A white desk with a glass-sided PC, a monitor and pink and blue lights"><p><span data-nosnippet>This browser can’t show live 3D, so the designer can’t run here. Try a newer phone or computer.</span></p>'; throw e; }
camera = S.camera; controls = new OrbitControls(camera, view); Object.assign(controls, { enableDamping: true, dampingFactor: .08, minDistance: 1, maxDistance: 70, maxPolarAngle: 97 * D, rotateSpeed: .7, zoomSpeed: .9, panSpeed: .8 });

/* ---------- camera ---------- */
let W = 1, H = 1, box = { x: 0, y: 0, w: 1, h: 1 }, fly = null, idle = !calm, sway = 0, posed = true, need = 6, now = null; const sph = new THREE.Spherical(), off = new V3();
const readPose = () => { off.copy(camera.position).sub(controls.target); sph.setFromVector3(off); return { t: controls.target.clone(), az: sph.theta / D, el: 90 - sph.phi / D, d: sph.radius }; };
const setPose = (t, az, el, d) => { sph.set(d, clamp(90 - el, .5, 178) * D, az * D); controls.target.copy(t); camera.position.setFromSpherical(sph).add(t); if (camera.position.y < .12) camera.position.y = .12; camera.lookAt(controls.target); };
const fit = p => { const k = Math.tan(camera.fov * D / 2); return p.d || Math.max(p.size[1] / 2 / k * H / box.h, p.size[0] / 2 / k * H / box.w) + (p.deep ?? 1); };
function layout() {
  const r = view.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const q = $('#panel').getBoundingClientRect(), side = q.width < W * .7 && q.height > H * .8, head = $('header').getBoundingClientRect().height + 4, chips = $('#views').getBoundingClientRect().height;
  box = { x: 0, y: head, w: side ? W - q.width : W, h: Math.max(110, (side ? H : q.top - r.top) - head - chips) }; camera.fov = 2 * Math.atan(Math.tan(13.5 * D) * H / Math.min(box.w * .9, box.h)) / D; camera.setViewOffset(W, H, W / 2 - (box.x + box.w / 2), H / 2 - (box.y + box.h / 2), W, H); S.resize(W, H); $('#rule').setAttribute('viewBox', `0 0 ${W} ${H}`); need = 4;
}
A.layout = layout; const pcAt = (x, y, z) => world.pc.root.localToWorld(new V3(x, y, z));
// where to stand for each view, part or thing
function poseFor(k) {
  if (A.d.solo && ['setup', 'seat', 'above', 'keys', 'desk'].includes(k)) k = 'pc';
  const d = A.d, P = world.pc.P, top = d.desk.h / 100, g = d.pc.rot - 90, on = d.pc.on, cat = k.startsWith('pc:') ? k.slice(3) : '';
  if (k === 'setup' || (!on && (k === 'pc' || cat))) { const b = world.box('desk'); b.min.y = top - 1.6; for (const i of d.items) if (!['chair', 'rug', 'drawers'].includes(i.type) && i.on !== 'floor') { const q = world.box(i.id); if (q) b.union(q); } if (on && d.pc.stand !== 'floor') b.union(world.box('pc')); const s = b.getSize(new V3()), c = b.getCenter(new V3()); return { at: c, az: d.pc.x >= 0 ? -15 : 15, el: 10, size: [s.x * .98 + .6, s.y + 1], deep: s.z * .5, reach: Math.max(11, s.x * .72) }; }
  if (k === 'apart') { const b = world.box('pc'), c = b.getCenter(new V3()); c.y += P.H / 100 * .3; const z = (d.pc.rot - 70) * D; c.x += Math.sin(z) * .8; c.z += Math.cos(z) * .8; return { at: c, az: d.pc.rot - 48, el: 12, size: [Math.hypot(P.L, P.W) / 100 * 1.5, P.H / 100 * 1.8], deep: 3, reach: 9, near: true }; }
  if (k === 'pc' || k === 'pc:case' || k === 'pc:fans') { const b = world.box('pc'), c = b.getCenter(new V3()); return { at: c, az: d.pc.rot - (P.dual ? 48 : 60), el: 9, size: [Math.hypot(P.L, P.W) / 100 * .96, P.H / 100 * 1.12], deep: 1.6, reach: 5.5, near: true }; }
  if (k === 'inside' || cat) {
    const cx = P.cx, m = { inside: [[P.L * .48, P.H * .53, P.tray + 40], g + 12, 8, [3.3, 2.9], []], cpu: [[P.cx, P.cy, P.bz], g + 10, 9, [2, 1.6], ['cooler', 'memory', 'card', 'ssdCover']], board: [[P.bx + P.F.w / 2, P.by - P.F.h / 2, P.bz], g + 6, 6, [P.F.w / 74, P.F.h / 84], ['cooler', 'card', 'memory', 'fansFloor', 'fansTop']], ram: [[P.bx + (P.form === 'itx' ? 150 : 202), P.by - 80, P.bz + 20], g + 26, 13, [1.9, 1.8], []], gpu: [pc => [d.pc.gpu.len * .5, (d.pc.gpu.mount === 'vertical' ? P.deck + 95 : P.card.y - 24), P.card.z + 70], g + 28, 9, [d.pc.gpu.len / 78, 2.2], []], cooler: [[P.rad?.at === 'top' ? P.rad.c - 20 : cx + 40, P.rad?.at === 'top' ? P.H - 110 : P.cy, P.bz + 60], g + 18, 4, P.rad ? [P.rad.len / 82, 2.9] : [2.4, 2.2], []], ssd: [[P.bx + 86, P.by - (P.form === 'itx' ? 148 : 193), P.bz], g - 12, 12, [1.9, 1.4], ['card', 'ssdCover', 'fansFloor', 'memory']], psu: P.dual ? [[82, 118, 40], g + 162, 7, [2.9, 2.6], ['sidePanel']] : [[90, 90, P.W * .5], g - 40, 8, [3, 2.4], []], cables: [[P.L * .5, P.H * .55, P.bz + 40], g + 14, 8, [3.2, 2.9], []] }[cat || 'inside'];
    const at = typeof m[0] === 'function' ? m[0]() : m[0]; return { at: pcAt(...at), az: m[1], el: m[2], size: m[3], deep: .8, hide: m[4], reach: 5.5, near: true };
  }
  if (k === 'back') { const c = world.box('pc').getCenter(new V3()); return { at: c, az: d.pc.rot + 156, el: 10, size: [Math.hypot(P.L, P.W) / 100 * .96, P.H / 88], deep: 1.6, reach: 5.5, near: true }; }
  if (k === 'above') return { at: new V3(0, top, 0), az: 0, el: 74, size: [d.desk.w / 100 * 1.02, d.desk.d / 100 * 1.15], deep: 3, reach: 11 };
  if (k === 'seat') return { at: new V3(0, top + 2.1, -1.4), az: 0, el: 11, d: 17, reach: 11 };
  if (k === 'keys') { const i = d.items.find(q => q.type === 'keyboard') || d.items.find(q => q.type === 'mat'); const c = i ? world.box(i.id).getCenter(new V3()) : new V3(0, top, 1.6); return { at: c, az: -12, el: 34, size: [6, 2.6], deep: 1, reach: 8 }; }
  const b = world.box(k), turn = a => clamp(((a % 360) + 540) % 360 - 180, -52, 52); if (!b) return poseFor('setup'); const it = d.items.find(i => i.id === k), s = b.getSize(new V3()), r = it?.rot || 0, wall = (it?.on || TYPES[it?.type]?.on) === 'wall'; return { at: b.getCenter(new V3()), az: k === 'desk' ? -22 : turn(it?.type === 'chair' ? r - 150 : r - (wall ? 6 : 18)), el: s.y < .7 ? 32 : 13, size: [Math.max(s.x, s.z * .6) * 1.25 + .5, s.y * 1.2 + .5], deep: s.z * .5 + .3, reach: Math.max(6, s.length() * .8) };
}
A.go = (k, ms = 1000) => { if (A.d.solo && ['setup', 'seat', 'above', 'keys', 'desk'].includes(k)) k = 'pc'; const p = readPose(), v = now = { ...poseFor(k), k }; let da = (v.az - p.az) % 360; if (da > 180) da -= 360; if (da < -180) da += 360; fly = { t0: p.t, az0: p.az, el0: p.el, d0: p.d, t: v.at, el: v.el, d: fit(v), da, at: 0, ms: calm ? 1 : ms }; idle = false; posed = true; hide(); S.reach(v.reach || 11, v.near ? v.at.y : A.d.desk.h / 100, v.near ? v.at.x : 0, v.near ? v.at.z : 0); A.panel?.views(k); };
// leave out pieces that would cover what is being looked at
const ray = new THREE.Raycaster(), hidden = new Set();
function hide() {
  const v = now || {}, pcHide = new Set(v.hide || []); if (!A.glass) pcHide.add('glassSide').add('front'); if (!A.side) pcHide.add('sidePanel'); if (!world.pc.P) return; world.pc.show(pcHide); world.rear = pcHide.has('sidePanel'); hidden.clear(); world.study = ['pc:cpu', 'pc:board', 'pc:ram', 'pc:ssd', 'pc:cables', 'pc:psu'].includes(v.k) ? off.setFromSpherical(sph.set(2, (72 - v.el) * D, (v.az + 22) * D)).add(v.at).clone() : null;
  if (A.apart > .02) for (const id of world.things.keys()) { if (id !== 'desk') hidden.add(id); }
  else if (v.near) { const eye = off.setFromSpherical(sph.set(fit(v), (90 - v.el) * D, v.az * D)).add(v.at).clone(), dir = v.at.clone().sub(eye), len = dir.length(); ray.ray.set(eye, dir.normalize()); const hit = new V3(); for (const [id] of world.things) if (id !== 'desk') { const b = world.box(id); if (b && ray.ray.intersectBox(b.expandByScalar(.7), hit) && hit.distanceTo(eye) < len - .8) hidden.add(id); } }
  for (const [id, t] of world.things) t.group.visible = !A.d.solo && !hidden.has(id); world.shine(); S.dirty = true; need = 4;
}
A.hide = hide;
controls.addEventListener('start', () => { fly = null; idle = posed = false; A.panel?.views(null); });

/* ---------- tap to choose, drag to move ---------- */
const PARTOF = { case: 'case', roof: 'case', sidePanel: 'case', front: 'case', board: 'board', cpu: 'cpu', memory: 'ram', ssd: 'ssd', ssdCover: 'board', card: 'gpu', stand: 'gpu', cooler: 'cooler', fansRear: 'fans', fansSide: 'fans', fansFloor: 'fans', fansFront: 'fans', fansTop: 'fans', psu: 'psu', boardCables: 'cables', cardCables: 'cables', rearCables: 'cables' }, q2 = new THREE.Vector2(), plane = new THREE.Plane(), spot = new V3();
const aim = e => { const r = view.getBoundingClientRect(); q2.set((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2); ray.setFromCamera(q2, camera); };
function under(e, skipGlass = true) { aim(e); const hits = ray.intersectObjects([world.pcBox, ...[...world.things.values()].map(t => t.group)].filter(o => o.visible), true); for (const h of hits) { let o = h.object, part = null; if (skipGlass && (o.material === world.m.glass || o.material === world.m.glassEdge)) continue; let seen = true; for (let q = o; q; q = q.parent) if (!q.visible) seen = false; if (!seen) continue; while (o && !o.userData.id) { if (PARTOF[o.name]) part = PARTOF[o.name]; o = o.parent; } if (o) return { id: o.userData.id, part, point: h.point }; } return null; }
let grab = null, down = null;
view.addEventListener('pointerdown', e => {
  if (!e.isPrimary) { grab = null; return; } down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (!A.sel || A.sel === 'desk') return; const h = under(e, false); if (!h || h.id !== A.sel || A.d.solo || (now?.near && A.sel === 'pc')) return;
  const it = A.sel === 'pc' ? A.d.pc : A.d.items.find(i => i.id === A.sel), wall = (it.on || TYPES[it.type]?.on) === 'wall'; plane.setFromNormalAndCoplanarPoint(wall ? new V3(0, 0, 1) : new V3(0, 1, 0), h.point); grab = { it, wall, x: it.x, z: it.z, y: it.y ?? 1300, from: h.point.clone(), moved: false }; controls.enabled = false; view.setPointerCapture(e.pointerId);
}, { capture: true });
view.addEventListener('pointermove', e => {
  if (!grab || !e.isPrimary) return; if (!grab.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return; aim(e); if (!ray.ray.intersectPlane(plane, spot)) return; if (!grab.moved) { A.touch('move' + A.sel); grab.moved = true; view.classList.add('drag'); }
  const s = v => Math.round(v / 5) * 5; grab.it.x = s(clamp(grab.x + (spot.x - grab.from.x) * 100, -2500, 2500)); if (grab.wall) grab.it.y = s(clamp(grab.y + (spot.y - grab.from.y) * 100, 200, 2600)); else grab.it.z = s(clamp(grab.z + (spot.z - grab.from.z) * 100, -1200, 2600)); world.place(); need = 3; A.panel.moved();
});
const drop = e => { const g = grab; grab = null; if (!controls.enabled) setTimeout(() => { controls.enabled = true; }); view.classList.remove('drag'); if (g?.moved) { A.after(); return true; } return false; };
view.addEventListener('pointercancel', drop);
view.addEventListener('pointerup', e => { if (drop(e) || !down || !e.isPrimary || e.timeStamp - down.t > 700 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return; const h = under(e); if (!h) return; if (h.id === 'pc') now?.near || A.sel === 'pc' ? A.panel.part(h.part || 'case') : A.panel.place(); else A.panel.item(h.id); });
view.addEventListener('keydown', e => { const m = { ArrowLeft: [-9, 0, 1], ArrowRight: [9, 0, 1], ArrowUp: [0, 7, 1], ArrowDown: [0, -7, 1], '+': [0, 0, .86], '=': [0, 0, .86], '-': [0, 0, 1.16] }[e.key]; if (!m) return; e.preventDefault(); idle = posed = false; fly = null; const p = readPose(); setPose(p.t, p.az + m[0], clamp(p.el + m[1], -6, 88), clamp(p.d * m[2], 1, 70)); need = 3; });

/* ---------- size lines ---------- */
const tags = $('#tags'), line = $('#rule path'), labels = Array.from({ length: 6 }, () => { const s = document.createElement('span'); s.hidden = true; tags.append(s); return s; }), M = new THREE.Matrix4(), va = new V3(), vb = new V3();
function rulers() {
  let path = '', n = 0; if (A.sizes) for (const id of A.sel ? [A.sel] : A.d.pc.on && !now?.near ? ['desk', 'pc'] : ['pc']) {
    let b, m; if (id === 'pc') { const P = world.pc.P; b = new THREE.Box3(new V3(0, 0, 0), new V3(P.L / 100, P.H / 100, P.W / 100)); m = M.copy(world.pc.root.matrixWorld).multiply(new THREE.Matrix4().makeScale(100, 100, 100)); } else { const t = world.things.get(id); if (!t) continue; b = t.box; m = t.group.matrixWorld; }
    const g = .22, { min: i, max: x } = b, y = id === 'desk' ? x.y + .02 : i.y + .02, L = [[[i.x, y, x.z + g], [x.x, y, x.z + g], x.x - i.x], [[x.x + g, i.y, x.z], [x.x + g, x.y, x.z], x.y - i.y], [[x.x + g, y, i.z], [x.x + g, y, x.z], x.z - i.z]];
    for (const [a, c, len] of L) { if (len < .08 || n >= 6) continue; va.set(...a).applyMatrix4(m).project(camera); vb.set(...c).applyMatrix4(m).project(camera); if (va.z > 1 || vb.z > 1) continue; const ax = (va.x + 1) / 2 * W, ay = (1 - va.y) / 2 * H, bx = (vb.x + 1) / 2 * W, by = (1 - vb.y) / 2 * H, l = Math.hypot(bx - ax, by - ay) || 1; if (l < 14) continue; const nx = -(by - ay) / l * 5, ny = (bx - ax) / l * 5; path += `M${ax - nx} ${ay - ny}L${ax + nx} ${ay + ny}M${bx - nx} ${by - ny}L${bx + nx} ${by + ny}M${ax} ${ay}L${bx} ${by}`; const s = labels[n++], t = Math.round(len * 100).toLocaleString('en-AU') + ' mm'; if (s.textContent !== t) s.textContent = t; s.hidden = false; s.style.transform = `translate(${((ax + bx) / 2 - s.offsetWidth / 2).toFixed(1)}px,${((ay + by) / 2 - 11).toFixed(1)}px)`; }
  } for (let i = n; i < 6; i++) labels[i].hidden = true; line.setAttribute('d', path);
}

/* ---------- frame loop ---------- */
let last = 0, t = 0, slow = 0, avg = 16, gain = 0, spin = 0, breath = 0; const v3 = new V3();
function tick(at) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (at - last) / 1000 || .016); last = at; t += dt; const c = A.d.rgb;
  if (fly) { fly.at += dt * 1000; const k = Math.min(1, fly.at / fly.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; v3.copy(fly.t0).lerp(fly.t, e); setPose(v3, fly.az0 + fly.da * e, fly.el0 + (fly.el - fly.el0) * e, Math.exp(Math.log(fly.d0) * (1 - e) + Math.log(fly.d) * e)); if (k === 1) fly = null; need = 3; }
  else if (idle && now) { sway += dt; setPose(v3.copy(now.at), now.az + Math.sin(sway * .3) * 12, now.el + Math.sin(sway * .21) * 2, fit(now)); need = 3; } else if (controls.update(dt)) { if (camera.position.y < .12) camera.position.y = .12; need = 3; }
  const goal = c.off ? 0 : 1.3 * (c.bright ?? 1), ease = calm ? 1 : 1 - Math.exp(-dt * 4), fx = c.fx || 'wave', pace = c.speed ?? 1, live = !calm && pace > 0 && gain > .01; gain += (goal - gain) * ease; rgb.uSpread.value = fx === 'cycle' ? 0 : 1; if (live && fx === 'breathe') { breath += dt * 1.7 * pace; need = Math.max(need, 1); } rgb.uGain.value = gain * (fx === 'breathe' && !calm ? .56 + .44 * Math.cos(breath) : 1); rgb.uPal.value.forEach((q, i) => q.lerp(pal[i], ease)); world.ease(ease); if (Math.abs(goal - gain) > .004) need = Math.max(need, 1);
  if (live && (fx === 'wave' || fx === 'cycle')) { rgb.uFlow.value = (rgb.uFlow.value + dt * (fx === 'cycle' ? .06 : .045) * pace) % 1; need = Math.max(need, 1); } spin += ((A.fans ? 1 : 0) - spin) * (1 - Math.exp(-dt * 1.5)); if (spin > .004 && A.d.pc.on) { for (const r of world.pc.rotors) r.rotation.y += dt * 7.5 * spin; need = Math.max(need, 1); }
  if (need <= 0 || document.hidden) return; need--;
  avg += (Math.min(100, dt * 1000) - avg) * .05; if (avg > 28) { if (++slow > 45 && S.dpr > .8) { S.dpr = Math.max(.8, S.dpr - .2); slow = 0; avg = 17; layout(); } } else slow = 0;   // trade sharpness for smoothness on slower phones
  world.tint(); S.frame(t); rulers();
}

/* ---------- pictures ---------- */
A.picture = (long = 2000) => { const keep = S.dpr, k = long / Math.max(box.w, box.h), w = Math.round(box.w * k), h = Math.round(box.h * k); S.dpr = 1; camera.setViewOffset(W, H, W / 2 - box.w / 2, H / 2 - box.h / 2, box.w, box.h); S.resize(w, h, W / H); world.tint(); S.frame(t); return new Promise(ok => view.toBlob(b => { S.dpr = keep; layout(); ok(b); }, 'image/jpeg', .93)); };
A.file = null; const snaps = () => { const b = $('#snap'); b.hidden = false; b.addEventListener('click', async () => { b.disabled = true; try { await A.file(A.d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg', await A.picture(big ? 2600 : 2000)); A.toast('Picture saved'); } catch (e) { if (e?.code !== 'declined') A.toast('The picture couldn’t be saved'); } b.disabled = false; }); };
window.claude?.use?.('downloads').then(dl => { if (!dl) return; A.file = (name, data) => dl.save({ filename: name, data }); snaps(); A.panel?.render(); }).catch(() => {});
A.say = m => { $('#live').textContent = m; };
let gone; A.toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => t.classList.remove('on'), 2600); A.say(m); };
const touch = matchMedia('(pointer:coarse)').matches;
// a link that opens this exact design on the website
A.link = async () => { const s = JSON.stringify(A.d); if (A.code?.[0] !== s) A.code = [s, await pack(A.d)]; return WEB + '#' + A.code[1]; };
if (SITE) {
  // the link is ready before it's asked for, so the phone's share sheet can open straight away
  A.copyLink = async () => { const u = await A.link(); try { await navigator.clipboard.writeText(u); A.toast('Link copied. It opens this exact setup.'); return ''; } catch { return u; } };
  A.share = async () => { const ready = A.code?.[0] === JSON.stringify(A.d) ? WEB + '#' + A.code[1] : await A.link(); if (touch && navigator.share) { try { await navigator.share({ title: `${A.d.name}, on 3D PC Designer`, url: ready }); return; } catch (e) { if (e?.name === 'AbortError') return; } } const u = await A.copyLink(); if (u) A.panel.saved(u); };
  // files go to the share sheet on phones and to Downloads everywhere else
  A.file = async (name, data) => { const b = data instanceof Blob ? data : new Blob([data]), f = new File([b], name, { type: b.type }); if (touch && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e?.name === 'AbortError') throw { code: 'declined' }; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  $('#share').hidden = false; $('#share').addEventListener('click', A.share);
}
view.addEventListener('webglcontextlost', e => { e.preventDefault(); app.classList.remove('ready'); $('#load').innerHTML = '<p>The 3D view was paused to free up memory. Your design is saved.</p>'; const b = document.createElement('button'); b.textContent = 'Start it again'; b.onclick = () => location.reload(); $('#load').append(b); });
$('#undo').addEventListener('click', A.undo); $('#sizes').addEventListener('click', e => { A.sizes = !A.sizes; e.currentTarget.setAttribute('aria-pressed', A.sizes); need = 3; });
A.explode = e => { const was = A.apart; A.apart = e; world.pc.explode(e); if ((was > .02) !== (e > .02)) hide(); else S.dirty = true; world.shine(); need = 3; };

if (SITE) snaps(); app.dataset.sheet = 'half'; A.panel = startPanel(A); layout(); const first = A.d.solo ? 'pc' : 'setup'; now = { ...poseFor(first), k: first }; setPose(now.at, now.az, now.el, fit(now)); S.reach(now.reach, now.near ? now.at.y : A.d.desk.h / 100, now.near ? now.at.x : 0, now.near ? now.at.z : 0); hide(); A.after(); if (calm) gain = 1.3; rgb.uGain.value = gain = 1.3; world.tint(); S.frame(0); app.classList.add('ready'); if (sent) A.toast(linked ? `Opened “${A.d.name}”` : 'That link is missing part of the setup. Ask for it again.');
let settle; new ResizeObserver(() => { layout(); if (posed && now) { clearTimeout(settle); settle = setTimeout(() => { if (posed && !idle) A.go(now.k, 350); }, 60); } }).observe(app); new ResizeObserver(() => { layout(); if (posed && now && !idle) { clearTimeout(settle); settle = setTimeout(() => A.go(now.k, 350), 60); } }).observe($('#panel')); document.fonts?.ready.then(layout); requestAnimationFrame(tick);
if (location.hash === '#test') window.pcView = Object.assign(A, { S, rgb, readPose, settle: () => { need = 4; }, get box() { return box; } });
