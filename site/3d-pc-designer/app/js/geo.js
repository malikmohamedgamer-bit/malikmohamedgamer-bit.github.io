// Geometry toolkit. Everything is written in millimetres.
// Shapes are light {p,n,u,i,g} records; a Kit fuses them into one mesh per material.
import * as THREE from 'three';

const V3 = THREE.Vector3;

/* ---------- transforms ---------- */
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new V3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

/* ---------- outlines (arrays of [x,y]) ---------- */
export const circle = (cx, cy, r, n = 48, ph = 0) => {
  const a = [];
  for (let k = 0; k < n; k++) { const t = ph + k / n * Math.PI * 2; a.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return a;
};
// polygon with rounded corners; r is one radius or one per corner
export const poly = (pts, r = 0, n = 5) => {
  const out = [], N = pts.length;
  for (let k = 0; k < N; k++) {
    const rr = Array.isArray(r) ? r[k] : r, b = pts[k];
    if (!rr) { out.push([b[0], b[1]]); continue; }
    const a = pts[(k + N - 1) % N], c = pts[(k + 1) % N];
    let ax = a[0] - b[0], ay = a[1] - b[1], cx = c[0] - b[0], cy = c[1] - b[1];
    const la = Math.hypot(ax, ay), lc = Math.hypot(cx, cy);
    ax /= la; ay /= la; cx /= lc; cy /= lc;
    const cos = ax * cx + ay * cy, half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2;
    const d = Math.min(rr / Math.tan(half), la * .49, lc * .49), R = d * Math.tan(half);
    const mx = ax + cx, my = ay + cy, ml = Math.hypot(mx, my) || 1, h = R / Math.sin(half);
    const ox = b[0] + mx / ml * h, oy = b[1] + my / ml * h;
    let t0 = Math.atan2(b[1] + ay * d - oy, b[0] + ax * d - ox), t1 = Math.atan2(b[1] + cy * d - oy, b[0] + cx * d - ox);
    let dt = t1 - t0; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI;
    for (let j = 0; j <= n; j++) { const t = t0 + dt * j / n; out.push([ox + Math.cos(t) * R, oy + Math.sin(t) * R]); }
  }
  return out;
};
export const rrect = (cx, cy, w, h, r = 0, n = 5) =>
  poly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], r, n);
// long hole from a to b
export const slot = (x0, y0, x1, y1, w, n = 5) => {
  const a = Math.atan2(y1 - y0, x1 - x0), r = w / 2, o = [];
  for (let k = 0; k <= n; k++) { const t = a - Math.PI / 2 + Math.PI * k / n; o.push([x1 + Math.cos(t) * r, y1 + Math.sin(t) * r]); }
  for (let k = 0; k <= n; k++) { const t = a + Math.PI / 2 + Math.PI * k / n; o.push([x0 + Math.cos(t) * r, y0 + Math.sin(t) * r]); }
  return o;
};
const area = c => { let s = 0; for (let i = 0, n = c.length; i < n; i++) { const a = c[i], b = c[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const clean = c => c.filter((p, i) => { const q = c[(i + c.length - 1) % c.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });

/* ---------- solids ---------- */
// Plate cut from an outline, 0..depth along Z, with softened rims. Normals run
// from face to wall across the rim, so a two-step bevel shades like a rounded one.
export function plate(outline, depth, { holes = [], b = .5, crease = .7, back = true } = {}) {
  const rings = [clean(outline), ...holes.map(clean)].map((c, k) => ((area(c) > 0) === (k === 0) ? c : c.slice().reverse()));
  const p = [], n = [], u = [], ix = [];
  b = Math.min(b, depth * .49);
  const inset = [], starts = [];
  let tot = 0;
  const walls = rings.map(c => {
    const N = c.length, e = [];
    for (let i = 0; i < N; i++) { const a = c[i], q = c[(i + 1) % N], l = Math.hypot(q[0] - a[0], q[1] - a[1]); e.push([(q[1] - a[1]) / l, -(q[0] - a[0]) / l, l]); }
    starts.push(tot); tot += N;
    const r = c.map((pt, i) => {
      const e0 = e[(i + N - 1) % N], e1 = e[i], d = Math.max(.25, 1 + e0[0] * e1[0] + e0[1] * e1[1]);
      return [pt[0] - (e0[0] + e1[0]) / d * b, pt[1] - (e0[1] + e1[1]) / d * b];
    });
    inset.push(r);
    return e;
  });
  const flat = inset.flat();
  // fill the face; now and then the filler loses its way between many holes, so check the area and try again from another angle
  const turn = r => { const x = Math.cos(r), y = Math.sin(r), f = h => h.map(q => new THREE.Vector2(q[0] * x - q[1] * y, q[0] * y + q[1] * x)); return THREE.ShapeUtils.triangulateShape(f(inset[0]), inset.slice(1).map(f)); };
  const want = inset.reduce((t, r) => t + area(r), 0), miss = l => { let t = 0; for (const [i, j, k] of l) t += Math.abs((flat[j][0] - flat[i][0]) * (flat[k][1] - flat[i][1]) - (flat[k][0] - flat[i][0]) * (flat[j][1] - flat[i][1])) / 2; return Math.abs(t - Math.abs(want)) / Math.abs(want); };
  let tris = turn(0), off = miss(tris); if (off > .002) { globalThis.__plates?.push(off); for (const r of [.37, 1.13, 2.03, -.61, 2.9, .05]) { const t = turn(r), o = miss(t); if (o < off) { tris = t; off = o; } if (off < .002) break; } globalThis.__left?.push(off); }
  for (const q of flat) { p.push(q[0], q[1], depth); n.push(0, 0, 1); u.push(q[0], q[1]); }
  for (const t of tris) ix.push(t[0], t[1], t[2]);
  const B = flat.length;
  for (const q of flat) { p.push(q[0], q[1], 0); n.push(0, 0, -1); u.push(q[0], q[1]); }
  if (back) for (const t of tris) ix.push(B + t[0], B + t[2], B + t[1]);
  const cc = Math.cos(crease);
  rings.forEach((c, k) => {
    const N = c.length, e = walls[k], L = [], R = [];
    let run = 0;
    for (let i = 0; i < N; i++) {
      const e0 = e[(i + N - 1) % N], e1 = e[i];
      const add = (nx, ny) => {
        const id = p.length / 3;
        p.push(c[i][0], c[i][1], depth - b, c[i][0], c[i][1], b); n.push(nx, ny, 0, nx, ny, 0); u.push(run, depth - b, run, b);
        return id;
      };
      if (e0[0] * e1[0] + e0[1] * e1[1] > cc) { const x = e0[0] + e1[0], y = e0[1] + e1[1], l = Math.hypot(x, y); L[i] = R[i] = add(x / l, y / l); }
      else { L[i] = add(e0[0], e0[1]); R[i] = add(e1[0], e1[1]); }
      run += e1[2];
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = R[i], d = L[j], s = starts[k], ta = s + i, td = s + j;
      ix.push(a, a + 1, d + 1, a, d + 1, d);               // wall
      if (b > 0) { ix.push(ta, a, d, ta, d, td); ix.push(a + 1, B + ta, B + td, a + 1, B + td, d + 1); } // rims
    }
  });
  return { p, n, u, i: ix };
}

// Box centred on the origin with softened edges: 24 vertices, 44 triangles.
const boxCache = new Map();
export function box(w, h, d, c = .4) {
  const key = w + ',' + h + ',' + d + ',' + c; let r = boxCache.get(key); if (r) return r;
  const H = [w / 2, h / 2, d / 2]; c = Math.min(c, ...H.map(v => v * .98));
  const p = [], n = [], u = [], ix = [], id = (sx, sy, sz, a) => ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + a;
  for (let k = 0; k < 8; k++) {
    const s = [k & 4 ? 1 : -1, k & 2 ? 1 : -1, k & 1 ? 1 : -1];
    for (let a = 0; a < 3; a++) {
      const q = s.map((v, j) => v * (j === a ? H[j] : H[j] - c)); p.push(...q);
      n.push(...[0, 1, 2].map(j => j === a ? s[a] : 0)); const o = [0, 1, 2].filter(j => j !== a); u.push(q[o[0]], q[o[1]]);
    }
  }
  const tri = (a, b2, c2) => {
    const P = k => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]], A = P(a), B2 = P(b2), C = P(c2);
    const e = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const s = [0, 1, 2].reduce((t, j) => t + g[j] * (n[a * 3 + j] + n[b2 * 3 + j] + n[c2 * 3 + j]), 0);
    s > 0 ? ix.push(a, b2, c2) : ix.push(a, c2, b2);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const o = [0, 1, 2].filter(j => j !== a);
    const at = (sa, s0, s1, ax) => { const s = []; s[a] = sa; s[o[0]] = s0; s[o[1]] = s1; return id(s[0], s[1], s[2], ax); };
    for (const s of S) { tri(at(s, -1, -1, a), at(s, 1, -1, a), at(s, 1, 1, a)); tri(at(s, -1, -1, a), at(s, 1, 1, a), at(s, -1, 1, a)); }
    if (c > 0) for (const s0 of S) for (const s1 of S) {   // edges that run along a
      const q = [at(-1, s0, s1, o[0]), at(1, s0, s1, o[0]), at(1, s0, s1, o[1]), at(-1, s0, s1, o[1])];
      tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
    }
  }
  if (c > 0) for (let k = 0; k < 8; k++) tri(k * 3, k * 3 + 1, k * 3 + 2);
  r = { p, n, u, i: ix }; boxCache.set(key, r); return r;
}

// Solid of revolution about Y from a [radius, y] profile (bottom to top, outside in view).
export function turned(prof, seg = 32, { crease = .5, a0 = 0, a1 = Math.PI * 2 } = {}) {
  const p = [], n = [], u = [], ix = [], N = prof.length, nr = [];
  for (let k = 0; k < N - 1; k++) { const dx = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = Math.hypot(dx, dy) || 1; nr.push([dy / l, -dx / l]); }
  const cc = Math.cos(crease), avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let k = 0; k < N - 1; k++) {
    const m = nr[k], pr = nr[k - 1], nx = nr[k + 1];
    const m0 = pr && pr[0] * m[0] + pr[1] * m[1] > cc ? avg(pr, m) : m, m1 = nx && nx[0] * m[0] + nx[1] * m[1] > cc ? avg(nx, m) : m;
    const base = p.length / 3;
    for (let j = 0; j <= seg; j++) {
      const t = a0 + (a1 - a0) * j / seg, c = Math.cos(t), s = Math.sin(t);
      p.push(prof[k][0] * c, prof[k][1], prof[k][0] * s, prof[k + 1][0] * c, prof[k + 1][1], prof[k + 1][0] * s);
      n.push(m0[0] * c, m0[1], m0[0] * s, m1[0] * c, m1[1], m1[0] * s);
      u.push(j / seg, k / N, j / seg, (k + 1) / N);
      if (j < seg) { const q = base + j * 2; if (prof[k][0] > 1e-6) ix.push(q, q + 1, q + 2); if (prof[k + 1][0] > 1e-6) ix.push(q + 1, q + 3, q + 2); }
    }
  }
  return { p, n, u, i: ix };
}
export const rod = (r, h, seg = 20, b = Math.min(r, h) * .12) => turned([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], seg, { crease: .9 });

// Round tube along points
export function tube(pts, r, seg = 24, rad = 8, { closed = false, uv = [1, 1], tension = .5, raw = false } = {}) {
  const c = raw ? pts : new THREE.CatmullRomCurve3(pts.map(q => new V3(...q)), closed, 'centripetal', tension);
  const g = new THREE.TubeGeometry(c, seg, r, rad, closed), a = g.attributes, u = Array.from(a.uv.array);
  for (let k = 0; k < u.length; k += 2) { u[k] *= uv[0]; u[k + 1] *= uv[1]; }
  return { p: a.position.array, n: a.normal.array, u, i: g.index.array };
}
export const torus = (R, r, seg = 48, rad = 8, arc = Math.PI * 2) => fromBuffer(new THREE.TorusGeometry(R, r, rad, seg, arc));
export const quad = (w, h) => ({ p: [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], u: [0, 0, 1, 0, 1, 1, 0, 1], i: [0, 1, 2, 0, 2, 3] });
export const quadMM = (w, h) => ({ ...quad(w, h), u: [-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2] });
export function fromBuffer(g) { const a = g.attributes; return { p: a.position.array, n: a.normal.array, u: a.uv ? a.uv.array : null, i: g.index ? g.index.array : null }; }

// Thin lens-shaped sheet over a parametric surface f(s,t) -> [x,y,z]; glow(s,t) feeds the light shader
export function sheet(f, ns, nt, thick, glow = null) {
  const p = [], n = [], u = [], ix = [], g = [], e = 1e-3;
  for (const side of [1, -1]) {
    const base = p.length / 3;
    for (let a = 0; a <= ns; a++) for (let c = 0; c <= nt; c++) {
      const s = a / ns, t = c / nt, P = f(s, t), s1 = Math.min(1, s + e), s0 = Math.max(0, s - e), t1 = Math.min(1, t + e), t0 = Math.max(0, t - e);
      const A = f(s1, t), B = f(s0, t), C = f(s, t1), D = f(s, t0);
      const x = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], y = [C[0] - D[0], C[1] - D[1], C[2] - D[2]];
      let N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      const l = Math.hypot(...N) || 1; N = N.map(v => v / l * side);
      const h = thick * .5 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 4))) * (s > .985 ? .35 : 1);
      p.push(P[0] + N[0] * h, P[1] + N[1] * h, P[2] + N[2] * h); n.push(...N); u.push(s, t); g.push(glow ? glow(s, t) : 0);
      if (a < ns && c < nt) { const q = base + a * (nt + 1) + c, r = q + nt + 1; side > 0 ? ix.push(q, r, q + 1, r, r + 1, q + 1) : ix.push(q, q + 1, r, r, q + 1, r + 1); }
    }
  }
  return { p, n, u, i: ix, g };
}

/* ---------- Kit: gathers shapes, fuses per material ---------- */
export class Kit {
  constructor() { this.items = new Map(); this.m = new THREE.Matrix4(); this.tris = 0; }
  // run fn with everything it adds moved by matrix m
  at(m, fn) { const keep = this.m; this.m = keep.clone().multiply(m); fn(this); this.m = keep; return this; }
  // add shape s in material mat; col tints it, glow sets its light output
  add(s, mat, m = null, col = null, glow = null) {
    if (this.tint && col) col = this.tint(col, mat);
    const w = m ? this.m.clone().multiply(m) : this.m.clone();
    if (!this.items.has(mat)) this.items.set(mat, []);
    this.items.get(mat).push({ s, w, col: col === null ? null : new THREE.Color(col), glow });
    return this;
  }
  build(group = new THREE.Group()) {
    const v = new V3(), nm = new THREE.Matrix3();
    for (const [mat, list] of this.items) {
      let nv = 0, ni = 0;
      for (const { s } of list) { nv += s.p.length / 3; ni += s.i ? s.i.length : s.p.length / 3; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Uint16Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      const G = mat.userData.glow ? new Float32Array(nv) : null;
      let o = 0, k = 0;
      for (const { s, w, col, glow } of list) {
        const c = s.p.length / 3, flip = w.determinant() < 0; nm.getNormalMatrix(w);
        const r = col ? Math.round(col.r * 65535) : 65535, g = col ? Math.round(col.g * 65535) : 65535, b = col ? Math.round(col.b * 65535) : 65535;
        for (let a = 0; a < c; a++) {
          v.set(s.p[a * 3], s.p[a * 3 + 1], s.p[a * 3 + 2]).applyMatrix4(w); P[(o + a) * 3] = v.x; P[(o + a) * 3 + 1] = v.y; P[(o + a) * 3 + 2] = v.z;
          v.set(s.n[a * 3], s.n[a * 3 + 1], s.n[a * 3 + 2]).applyMatrix3(nm).normalize(); N[(o + a) * 3] = v.x; N[(o + a) * 3 + 1] = v.y; N[(o + a) * 3 + 2] = v.z;
          if (s.u) { U[(o + a) * 2] = s.u[a * 2]; U[(o + a) * 2 + 1] = s.u[a * 2 + 1]; }
          C[(o + a) * 4] = r; C[(o + a) * 4 + 1] = g; C[(o + a) * 4 + 2] = b; C[(o + a) * 4 + 3] = 65535;
          if (G) G[o + a] = s.g ? s.g[a] * (glow ?? 1) : (glow ?? 0);
        }
        const L = s.i ? s.i.length : c;
        for (let a = 0; a < L; a += 3) {
          const x = s.i ? s.i[a] : a, y = s.i ? s.i[a + 1] : a + 1, z = s.i ? s.i[a + 2] : a + 2;
          I[k++] = o + x; I[k++] = o + (flip ? z : y); I[k++] = o + (flip ? y : z);
        }
        o += c;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
      if (G) geo.setAttribute('aGlow', new THREE.BufferAttribute(G, 1));
      geo.setIndex(new THREE.BufferAttribute(I, 1));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mat.userData.cast !== false; mesh.receiveShadow = mat.userData.receive !== false;
      if (mat.userData.order) mesh.renderOrder = mat.userData.order;
      this.tris += ni / 3; group.add(mesh);
    }
    this.items.clear();
    return group;
  }
}

// deterministic random numbers, so the model is the same on every visit
export const seeded = (s = 7) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
