// What can be changed on each PC part, and how a value from outside (Claude, a pasted code) is made safe.
import { TYPES, ART, SHAPES } from './things.js';
import { FORM, RADS } from './plan.js';
const num = (label, min, max, step, unit) => ({ t: 'num', label, min, max, step, unit }), pick = (label, o, when) => ({ t: 'pick', label, o, when }), color = (label, when) => ({ t: 'color', label, when }), yes = (label, when) => ({ t: 'yes', label, when });
export const PCF = {
  case: { color: color('Colour'), kind: pick('Layout', { dual: 'Two chambers', tower: 'Tower', small: 'Compact' }), side: pick('Side panel', { glass: 'Glass', mesh: 'Mesh', solid: 'Steel' }), front: pick('Front', { mesh: 'Mesh', glass: 'Glass', wood: 'Wood', solid: 'Solid' }, p => p.kind !== 'dual'), wood: color('Wood colour', p => p.kind !== 'dual' && p.front === 'wood'), top: pick('Top', { mesh: 'Mesh', glass: 'Glass' }), L: num('Depth', 280, 640, 1, 'mm'), H: num('Height', 200, 640, 1, 'mm'), W: num('Width', 150, 360, 1, 'mm') },
  cpu: {},
  board: { color: color('Colour'), accent: color('Second colour'), rgb: yes('Lights'), form: pick('Size', { itx: 'Mini-ITX', matx: 'Micro-ATX', atx: 'ATX' }) },
  cooler: { color: color('Colour'), kind: pick('Kind', { aio: 'Liquid', dual: 'Two towers', single: 'One tower', low: 'Low' }), rad: pick('Radiator', { 120: '120', 240: '240', 280: '280', 360: '360', 420: '420' }, p => p.kind === 'aio'), mount: pick('Radiator goes', { top: 'Top', side: 'Side', front: 'Front' }, p => p.kind === 'aio'), pump: pick('Pump shape', { octagon: 'Octagon', round: 'Round', square: 'Square', hexagon: 'Hexagon' }, p => p.kind === 'aio'), screen: yes('Screen on the pump', p => p.kind === 'aio'), tall: { ...num('Height', 37, 175, 1, 'mm'), when: p => p.kind !== 'aio' }, rgb: yes('Lights'), fan: color('Fan colour'), tubes: color('Tube colour', p => p.kind === 'aio') },
  ram: { color: color('Colour'), sticks: pick('Sticks', { 1: '1', 2: '2', 4: '4' }), tall: num('Height', 30, 56, 1, 'mm'), rgb: yes('Lights') },
  gpu: { color: color('Colour'), accent: color('Second colour'), fan: color('Fan colour'), shape: pick('Shape', { angular: 'Angular', round: 'Rounded' }), fans: pick('Fans', { 1: '1', 2: '2', 3: '3' }), len: num('Length', 160, 400, 1, 'mm'), tall: num('Height', 100, 170, 1, 'mm'), thick: num('Thickness', 36, 90, 1, 'mm'), rgb: yes('Light bar'), rings: yes('Rings round the fans', p => p.rgb), mount: pick('Mounted', { flat: 'Flat', vertical: 'Facing the glass' }), plug: pick('Power plug', { 'none': 'None', '8': '8-pin', '2x8': '2 × 8-pin', '3x8': '3 × 8-pin', '16': '16-pin' }) },
  ssd: {}, psu: { color: color('Colour'), len: num('Length', 100, 220, 1, 'mm') },
  fans: { color: color('Frame colour'), rgb: yes('Lights'), blades: num('Blades', 5, 13, 2, ''), side: yes('Beside the board'), floor: yes('On the floor'), rear: yes('At the back'), front: yes('At the front'), top: yes('Under the roof') },
  cables: { color: color('Colour') },
};
const HEX = /^#[0-9a-f]{6}$/i;
export function clean(f, v) {   // one value, or undefined when it can't be used
  if (f.t === 'num') { const n = Number(v); return Number.isFinite(n) ? Math.min(f.max, Math.max(f.min, n)) : undefined; } if (f.t === 'yes') return typeof v === 'boolean' ? v : undefined; if (f.t === 'color') return HEX.test(v) ? v.toLowerCase() : undefined;
  if (f.t === 'pick') return Object.hasOwn(f.o, String(v)) ? (typeof v === 'number' ? v : String(v)) : undefined; if (f.t === 'pic') return typeof v === 'string' && (Object.hasOwn(ART, v) || /^pic:[a-z0-9]+$/.test(v)) ? v : undefined;
}
export const cleanAll = (fields, o) => { const r = {}; for (const [k, f] of Object.entries(fields)) if (o && Object.hasOwn(o, k)) { const v = clean(f, o[k]); if (v !== undefined) r[k] = v; } return r; };
import { text, link } from './safe.js'; export { text, link };
const NUMS = ['x', 'y', 'z', 'w', 'h', 'd', 'rx', 'ry', 'rz', 'round', 'bevel', 'top', 'thick', 'arc', 'nx', 'ny', 'nz', 'gx', 'gy', 'gz', 'glow'], FINS = ['plastic', 'metal', 'satin', 'painted', 'rubber', 'fabric', 'leather', 'wood', 'mesh', 'glass', 'light', 'leaf', 'braid'];
export const pieces = a => (Array.isArray(a) ? a : []).slice(0, 160).filter(q => q && SHAPES.includes(q.shape)).map(q => { const r = { shape: q.shape }; for (const k of NUMS) if (Number.isFinite(Number(q[k])) && q[k] !== null && q[k] !== '') r[k] = Math.max(-4000, Math.min(4000, Number(q[k]))); if (HEX.test(q.color)) r.color = q.color.toLowerCase(); if (FINS.includes(q.finish)) r.finish = q.finish; if ('xyz'.includes(q.axis) && q.axis) r.axis = q.axis; if (q.main === true) r.main = true; if (Object.hasOwn(ART, q.picture || '')) r.picture = q.picture; if (Array.isArray(q.points)) r.points = q.points.slice(0, 24).filter(v => Array.isArray(v) && v.length > 2).map(v => v.slice(0, 3).map(n => Math.max(-4000, Math.min(4000, Number(n) || 0)))); return r; });
// one line per option, for Claude
export const describe = fields => Object.entries(fields).map(([k, f]) => `${k}: ${f.t === 'num' ? `number ${f.min} to ${f.max}${f.unit ? ' ' + f.unit : ''}` : f.t === 'pick' ? Object.keys(f.o).map(v => `"${v}"`).join(' or ') : f.t === 'color' ? '"#rrggbb"' : f.t === 'pic' ? Object.keys(ART).map(v => `"${v}"`).join(' or ') : 'true or false'} (${f.label.toLowerCase()})`).join('; ');
export { TYPES, FORM, RADS };
