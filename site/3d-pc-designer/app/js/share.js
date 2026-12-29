// Short codes that carry a whole design. Only what differs from the first starting setup, or from the product list, is written down.
import BASE from './base1.js';
import * as Lib from './library.js';
import { defaults } from './things.js';
import { PC } from './catalog.js';
import { tidy, unpack as unpackOld } from './design.js';

const obj = v => v && typeof v === 'object' && !Array.isArray(v), copy = v => JSON.parse(JSON.stringify(v)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), CATS = Object.keys(PC);
// what to change in a to get b; "-" lists what to take away
export function diff(a, b) {
  const o = {}; for (const [k, v] of Object.entries(b)) { if (v === undefined) continue; if (obj(a[k]) && obj(v)) { const d = diff(a[k], v); if (Object.keys(d).length) o[k] = d; } else if (!same(a[k], v)) o[k] = v; }
  const gone = Object.keys(a).filter(k => a[k] !== undefined && b[k] === undefined); if (gone.length) o['-'] = gone; return o;
}
export function patch(a, d) { const o = { ...a }; for (const [k, v] of Object.entries(d || {})) { if (k === '-') { for (const q of v) delete o[q]; } else o[k] = obj(a[k]) && obj(v) ? patch(a[k], v) : v; } return o; }

// a product from the list, laid out the way the design keeps it
const FILE = { monitor: 'monitor', keyboard: 'keyboard', mouse: 'mouse', headset: 'headset' };
function known(kind, name) {
  const part = CATS.includes(kind), r = Lib.named(part ? kind : FILE[kind] || 'gear', name); if (!r) return null; const q = Lib.piece(r); if (q.type !== kind) return null;
  const extra = { name: q.name, spec: part ? q.spec : undefined, specs: q.specs, price: q.price, asin: q.asin, sure: q.sure };
  return copy(part ? { ...q.p, id: 'mine', ...(q.size ? { size: q.size } : {}), ...extra } : kind === 'desk' ? { ...defaults('desk'), ...q.p, ...extra } : { type: kind, p: q.type === 'custom' ? q.p : { ...defaults(kind), ...q.p }, ...(q.on ? { on: q.on } : {}), ...extra });
}
const put = (h, base, kind) => { const k = h.name && h.name !== base?.name && known(kind, h.name); return k ? [h.name, diff(k, h)] : diff(base || {}, h); };
const take = (v, base, kind) => Array.isArray(v) ? patch(known(kind, v[0]) || { ...base, name: v[0] }, v[1]) : patch(base || {}, v);
const rest = (o, drop) => Object.fromEntries(Object.entries(o).filter(([k]) => !drop.includes(k)));

const b64 = u => btoa(Array.from(u, v => String.fromCharCode(v)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const through = async (data, s) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(s)).arrayBuffer());
export async function pack(design) {
  await Lib.loadAll().catch(() => {}); const d = copy(design), B = BASE, o = { t: diff(rest(B, ['pc', 'desk', 'items']), rest(d, ['pc', 'desk', 'items'])), p: diff(rest(B.pc, CATS), rest(d.pc, CATS)), c: {}, d: put(d.desk, B.desk, 'desk') };
  for (const c of CATS) { const v = put(d.pc[c], B.pc[c], c); if (Array.isArray(v) || Object.keys(v).length) o.c[c] = v; }
  o.i = d.items.map(i => { const b = B.items.find(q => q.id === i.id && q.type === i.type); if (b && same(b, i)) return i.id; return [i.id, i.type, put(rest(i, ['id']), b ? rest(b, ['id']) : { type: i.type, p: i.type === 'custom' ? {} : defaults(i.type) }, i.type)]; });
  if (same(o.i, B.items.map(i => i.id))) delete o.i; for (const k of ['t', 'p', 'c', 'd']) if (!Array.isArray(o[k]) && !Object.keys(o[k]).length) delete o[k];
  return 'setup2.' + b64(await through(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')));
}
export async function unpack(s) {
  const m = String(s).match(/setup2\.([\w-]+)/); if (!m) return unpackOld(s);
  try {
    const raw = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), o = JSON.parse(new TextDecoder().decode(await through(Uint8Array.from(raw, c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')))), B = BASE; if (!obj(o)) return null;
    if ([o.d, ...Object.values(o.c || {}), ...(o.i || []).map(i => i?.[2])].some(Array.isArray)) await Lib.loadAll();
    const d = { ...patch(rest(B, ['pc', 'desk', 'items']), o.t), pc: { ...patch(rest(B.pc, CATS), o.p) }, desk: take(o.d || {}, B.desk, 'desk') }; for (const c of CATS) d.pc[c] = take(o.c?.[c] || {}, B.pc[c], c);
    d.items = (o.i || B.items.map(i => i.id)).map(i => { if (typeof i === 'string') return B.items.find(q => q.id === i); const [id, type, v] = i, b = B.items.find(q => q.id === id && q.type === type); return { id, ...take(v, b ? rest(b, ['id']) : { type, p: type === 'custom' ? {} : defaults(type) }, type) }; }).filter(Boolean);
    return tidy(d);
  } catch { return null; }
}
