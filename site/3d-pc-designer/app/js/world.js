// The room and everything standing in it. Reads the saved design and keeps the 3D scene in step with it.
import * as THREE from 'three';
import { TYPES } from './things.js';
import { PC, dispose } from './pc.js';
import { lit, lamps, flow, rgb, palette, MAX_LAMPS } from './light.js';
import { blend, shade, luma } from './common.js';

const D = Math.PI / 180, V = new THREE.Vector3(), M = new THREE.Matrix4();
const fade = (mat, how) => { const base = mat.onBeforeCompile; mat.transparent = true; mat.customProgramCacheKey = () => 'fade' + how; mat.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `diffuseColor.a*=${how === 'floor' ? '1.-smoothstep(16.,44.,length(vWorld.xz))' : '(1.-smoothstep(16.,40.,abs(vWorld.x)))*(1.-smoothstep(20.,36.,vWorld.y))'};\n#include <alphatest_fragment>`); }; return mat; };
export const ROOMS = {
  bright: { name: 'Bright', bg: .84, dome: ['#fffdfa', .55], env: .66, key: 1.45, exposure: .86, streak: 2.4 },
  dim: { name: 'Evening', bg: .4, dome: ['#66605c', .45], env: .34, key: .66, exposure: 1.24, streak: 1.3 },
  dark: { name: 'Night', bg: .075, dome: ['#35322f', .2], env: .1, key: .06, exposure: 1.5, streak: .4 },
};

export class World {
  constructor(S, m, hi) {
    this.S = S; this.m = m; this.hi = hi; this.root = new THREE.Group(); S.scene.add(this.root); this.things = new Map(); this.zones = new Map(); this.pc = new PC(m, hi, id => this.zone(id).m); this.pcBox = new THREE.Group(); this.pcBox.name = 'pc'; this.pcBox.userData.id = 'pc'; this.pcBox.add(this.pc.root); this.root.add(this.pcBox);
    const std = o => lit(new THREE.MeshStandardMaterial({ roughness: .9, ...o })), wood = m.wood.map.clone(); wood.repeat.set(34, 34); wood.needsUpdate = true; this.woodMap = wood;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), fade(std({ roughness: .62 }), 'floor')); this.floor.rotation.x = -Math.PI / 2; this.wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), fade(std(), 'wall')); this.wall.position.y = 20; this.skirt = new THREE.Mesh(new THREE.BoxGeometry(90, .9, .16), fade(std({ roughness: .5 }), 'skirt')); this.skirt.position.y = .45;
    this.floor.renderOrder = -6; this.wall.renderOrder = -5; this.skirt.renderOrder = -4; for (const q of [this.floor, this.wall, this.skirt]) { q.receiveShadow = true; this.root.add(q); }
    // what the PC stands on when it's shown alone
    this.plinth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 128), std({ roughness: .5 })); this.plinth.castShadow = this.plinth.receiveShadow = true; this.plinth.visible = false; this.root.add(this.plinth);
    this.lampList = []; this.max = hi ? MAX_LAMPS : 11;
  }
  // anything that lights up can have colours of its own: a PC part ("pc:fans") or a thing on the desk
  zone(id) {
    let z = this.zones.get(id); if (z) return z; const pal = { value: Array.from({ length: 5 }, () => new THREE.Color()) }, m = Object.create(this.m);
    for (const k of ['blade', 'lens']) { const c = this.m[k].clone(); c.userData = { cast: false }; m[k] = lit(c, 1, pal); } z = { pal, m, goal: null }; this.zones.set(id, z); return z;
  }
  // the colours each light is heading for; new lights start on theirs
  aimLights(now = false) { const { colors, own = {} } = this.d.rgb; for (const [id, z] of this.zones) { const first = !z.goal; z.goal = (own[id] || colors).map(q => new THREE.Color(q)); if (now || first) z.pal.value.forEach((c, i) => c.copy(z.goal[i])); } }
  ease(k) { for (const z of this.zones.values()) if (z.goal) z.pal.value.forEach((c, i) => c.lerp(z.goal[i], k)); }
  // rebuild what changed, move what only moved
  async sync(d, breathe = null, step = () => {}) {
    this.d = d; palette.now = d.rgb.colors; let hit = false; const list = [{ id: 'desk', type: 'desk', p: d.desk, x: 0, z: 0, rot: 0 }, ...d.items]; const live = new Set(list.map(i => i.id));
    for (const [id, t] of this.things) if (!live.has(id)) { this.root.remove(t.group); dispose(t.group); this.things.delete(id); const z = this.zones.get(id); if (z) { z.m.blade.dispose(); z.m.lens.dispose(); this.zones.delete(id); } hit = true; }
    for (const it of list) {
      const pal = JSON.stringify(it.p).includes('"pic') || 'picture' in it.p || it.type === 'custom' || it.type === 'mat' ? d.rgb.colors.join() : '', key = it.type + JSON.stringify(it.p) + pal; let t = this.things.get(it.id);
      if (!t || t.key !== key) {
        if (breathe) { step(TYPES[it.type].name); await breathe(); } if (t) { this.root.remove(t.group); dispose(t.group); }
        const r = TYPES[it.type].make(this.zone(it.id).m, it.p), g = new THREE.Group(); g.userData.id = it.id; r.group.scale.setScalar(.01); r.group.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(r.group); g.add(r.group); r.group.traverse(q => { if (q.isMesh && q.userData.own) q.receiveShadow = true; });
        this.root.add(g); t = { key, group: g, lamps: r.lamps || [], box: b, type: it.type }; this.things.set(it.id, t); hit = true;
      }
      t.it = it;
    }
    if (breathe) { step('PC'); await breathe(); } if (d.pc.on !== false) { if (this.pc.update(d.pc)) hit = true; } this.pcBox.visible = d.pc.on !== false;
    this.aimLights(); this.place(); return hit;
  }
  surface(it) { // where a thing stands, in world units
    const d = this.d, top = d.desk.h, wallZ = -(d.desk.d / 2 + 70), on = it.on || TYPES[it.type]?.on || 'desk';
    if (on === 'wall') return [it.x, it.y ?? 1300, wallZ + 2]; if (on === 'floor') return [it.x, 0, it.z]; let y = top;
    if (it.type !== 'mat') for (const q of d.items) if (q.type === 'mat' && Math.abs(it.x - q.x) < q.p.w / 2 && Math.abs(it.z - q.z) < q.p.d / 2) y = top + 4.2;
    if (it.type === 'monitor' && it.p.mount === 'wall') return [it.x, y, wallZ + 84]; return [it.x, y, it.z];
  }
  place() {
    const d = this.d, P = this.pc.P, HIGH = 70; this.plinth.visible = !!d.solo;
    for (const t of this.things.values()) { const [x, y, z] = this.surface(t.it); t.group.position.set(x / 100, y / 100, z / 100); t.group.rotation.y = (t.it.rot || 0) * D; if (t.it.type === 'desk') t.group.position.set(0, 0, 0); }
    if (P && d.solo) { const r = Math.hypot(P.L, P.W) / 200 + .5; this.plinth.scale.set(r, HIGH / 100, r); this.plinth.position.set(0, HIGH / 200, 0); }
    if (P) { const [x, y, z] = d.solo ? [0, HIGH, 0] : this.surface({ ...d.pc, type: 'pc', on: d.pc.stand || 'desk' }); this.pcBox.position.set(x / 100, y / 100, z / 100); this.pcBox.rotation.y = ((d.pc.rot || 0) - 90) * D; this.pc.root.position.set(-P.L / 200, 0, -P.W / 200); }
    const wz = -(d.desk.d / 2 + 70) / 100; this.wall.position.z = wz; this.skirt.position.z = wz + .08; this.root.updateMatrixWorld(true); this.shine(); this.S.dirty = true;
  }
  // a black PC on its own gets more light, so its parts can be made out; the room is painted darker to match
  get lift() { const p = this.d.pc; return this.d.solo && p.on !== false && luma(p.case.color) < .3 ? 1 : 0; }
  paint() { const r = this.d.room, k = ROOMS[r.light], up = this.lifted = this.lift, tone = c => up ? shade(c, .52) : c; this.wall.material.color.set(tone(r.wall)); this.skirt.material.color.set(tone(blend(r.wall, '#ffffff', .5))); this.floor.material.color.set(tone(r.floor)); this.plinth.material.color.set(tone(blend(r.wall, '#ffffff', .3))); const w = r.floorKind === 'wood'; if (!!this.floor.material.map !== w) { this.floor.material.map = w ? this.woodMap : null; this.floor.material.needsUpdate = true; } this.floor.material.roughness = r.floorKind === 'carpet' ? 1 : w ? .5 : .7; const a = shade(blend(r.wall, '#8d8784', .25), k.bg); this.S.light({ room: [a, shade(blend(r.floor, r.wall, .4), k.bg * .92), a], dome: k.dome, env: k.env * (1 + 1.5 * up), key: k.key * (1 + .5 * up), exposure: k.exposure }); this.m.glass.userData.streak.value = k.streak * (up ? .5 : 1); this.m.glass.specularIntensity = up ? .3 : 1; }
  // choose the strongest lamps
  shine() {
    const all = [], P = this.pc.P, d = this.d; if (d.pc.on !== false && P) { M.copy(this.pc.root.matrixWorld); for (const l of this.pc.lamps) all.push({ p: new THREE.Vector3(l[0], l[1], l[2]).applyMatrix4(M), w: l[3] * (this.study ? .32 : 1), leak: d.pc.case.side === 'glass' ? .3 : .05, c: null, e: [0, 0], pal: this.zone(l.zone || 'pc:fans').pal.value }); }
    if (!d.solo) for (const t of this.things.values()) for (const l of t.lamps) all.push({ p: new THREE.Vector3(l[0], l[1], l[2]).multiplyScalar(.01).applyMatrix4(t.group.matrixWorld), w: l[3], leak: 1, c: l[4] || null, e: l[5] || [0, 0], pal: this.zone(t.it.id).pal.value });
    if (this.study) all.push({ p: this.study, w: 3.4, leak: 1, c: new THREE.Color(.5, .49, .475), e: [0, 0] });   // a plain work light while looking closely at a part
    all.sort((a, b) => b.w - a.w); this.lampList = all.slice(0, this.max); lamps.uLampN.value = this.lampList.length; this.lampList.forEach((l, i) => { lamps.uLampAt.value[i].set(l.p.x, l.p.y, l.p.z, l.w); lamps.uLampExt.value[i].set(l.e[0] / 100, l.e[1] / 100); });
    if (P) { lamps.uPcInv.value.copy(this.pc.root.matrixWorld).multiply(M.makeScale(100, 100, 100)).invert(); lamps.uPcBox.value.set(P.L / 100, P.H / 100, P.W / 100, d.pc.on !== false && this.pc.apart < .02 ? 1 : 0); lamps.uPcOpen.value.set(d.pc.case.side === 'glass' ? 1 : 0, P.dual ? 1 : .3, (P.tray - (P.dual ? 27 : 0)) / 100, this.rear ? 1 : 0); }
    this.tint();
  }
  tint() { const g = rgb.uGain.value; this.lampList.forEach((l, i) => { const u = lamps.uLampCol.value[i]; if (l.c) u.set(l.c.r * 1.25, l.c.g * 1.25, l.c.b * 1.25, l.leak); else { const c = flow(l.p, undefined, l.pal); u.set(c.r * g, c.g * g, c.b * g, l.leak); } }); }
  label(t) { return TYPES[t]?.name || 'This'; }
  // outer size of a thing in its own axes, in millimetres
  size(id) { if (id === 'pc') { const P = this.pc.P; return P ? [P.W, P.H, P.L] : [0, 0, 0]; } const t = this.things.get(id); if (!t) return [0, 0, 0]; const s = t.box.getSize(V); return [s.x * 100, s.y * 100, s.z * 100].map(Math.round); }
  box(id) { const b = new THREE.Box3(); if (id === 'pc') { const P = this.pc.P; b.set(new THREE.Vector3(0, 0, 0), new THREE.Vector3(P.L / 100, P.H / 100, P.W / 100)); return b.applyMatrix4(M.copy(this.pc.root.matrixWorld).multiply(new THREE.Matrix4().makeScale(100, 100, 100))); } const t = this.things.get(id); return t ? b.copy(t.box).applyMatrix4(t.group.matrixWorld) : null; }
}
