// Picks a whole PC, and the screen and gear if asked, from priced products by simple rules: what fits, then the most frames for the money.
import { GPU, CPU, BOARD, find } from './catalog.js';
import { find as search, piece, load, chipOf, cpuOf, airRoom, HEX } from './library.js';
import { fps } from './rules.js';

const NEED = ['case', 'cpu', 'board', 'cooler', 'ram', 'gpu', 'ssd', 'psu', 'fans', 'monitor', 'keyboard', 'mouse', 'headset', 'gear'], all = (cat, test, more) => search('', { cat, priced: true, sort: 'low', limit: 4000, test: r => r.stock === 1 && test(r), ...more }).list;   // only what the shop had in stock
export const ready = () => Promise.all(NEED.map(load));
const amt = r => r.price[0], tone = (l, col) => col ? l.filter(r => r.col[0] === col) : l, near = (l, col, over) => { const a = l[0], b = tone(l, col)[0]; return b && (!a || amt(b) <= amt(a) * 1.35 + over) ? b : a; };
/* o: budget, res 0|1|2, gear true|false, col 'W'|'K'|'', small */
// first with comfortable choices; if the money doesn't stretch, again with a smaller drive, a Bronze supply and a board without wifi
export function build(o) { const a = pick(o, false); if (a.ok) return a; const b = pick(o, true); return b.ok ? { ...b, lean: true } : { ok: false, least: Math.min(a.least || Infinity, b.least || Infinity) }; }
function pick(o, lean) {
  const col = o.col, want = [];
  // graphics cards with test results, cheapest of each chip and cheapest in the chosen colour
  const chips = new Map(); for (const r of all('gpu', r => { const g = chipOf(r.chip); return !!g?.fps && !r.est; })) { const g = chipOf(r.chip), q = chips.get(g.id) || { g, any: null, tone: null }; q.any ||= r; if (r.col[0] === col) q.tone ||= r; chips.set(g.id, q); }
  const cards = [...chips.values()].flatMap(q => q.tone && amt(q.tone) <= amt(q.any) * 1.07 + 30 ? [{ g: q.g, r: q.tone }] : [{ g: q.g, r: q.any }]);
  const chipsC = new Map(); for (const r of all('cpu', r => !!cpuOf(r.name)?.score && ['AM5', 'LGA1851'].includes(r.sock))) if (!chipsC.has(cpuOf(r.name).id)) chipsC.set(cpuOf(r.name).id, { c: cpuOf(r.name), r });
  const forms = o.small ? ['matx', 'itx'] : ['atx', 'matx'], boards = {}; for (const s of ['AM5', 'LGA1851']) { const l = all('board', r => r.sock === s && r.ddr === 'DDR5' && forms.includes(r.form) && (lean || /wifi/i.test(r.name))); boards[s] = near(l, col, 60); }
  const kits = [32, 16].map(gb => near(all('ram', r => r.gb === gb && r.st === 2 && r.ddr === 'DDR5' && r.mhz >= 5200), col, 60)), drives = gb => all('ssd', r => r.gb >= gb && r.gb < gb * 1.3 && r.gen >= 4)[0], drive = drives(lean ? 480 : 1000), two = drives(lean ? 1000 : 2000);
  const coolers = all('cooler', r => !/L9|low/i.test(r.name)), air = near(coolers.filter(r => r.kind === 'd'), col, 25), aio = near(coolers.filter(r => r.rad === 360), col, 35), psus = all('psu', r => (lean ? /Gold|Platinum|Silver|Bronze/ : /Gold|Platinum/).test(r.eff) && r.form === 'ATX' && r.w >= 550);
  const boxes = all('case', r => !r.est && r.side === 'g' && r.g >= 300 && (o.small ? r.L * r.W * r.H < 42e6 && r.form !== 'itx' : true)), tint = tone(boxes, col), cases = tint.length > 3 ? tint : boxes;
  const extra = { screen: null, keys: null, mouse: null, headset: null }; let gear = 0; const gap = [1080, 1440, 2160][o.res], hz = [144, 165, 144][o.res];
  const screens = all('monitor', r => r.v === gap && r.h / r.v < 1.8 && r.d >= (o.res ? 26.5 : 23.5) && r.d <= 32.5 && r.hz >= hz); if (o.gear) {
    extra.screen = near(screens, col, 60); extra.keys = near(all('keyboard', r => amt(r) > 45 && !/combo/i.test(r.name)), col, 45); extra.mouse = near(all('mouse', r => amt(r) > 35 && r.wire === 0 || amt(r) > 29), col, 40); extra.headset = near(all('headset', r => r.mic === 1 && amt(r) > 45 && !/usb headset|h390|business/i.test(r.name)), col, 50); gear = Object.values(extra).reduce((s, r) => s + (r ? amt(r) : 0), 0); }
  // every sensible pair of card and processor, with the cheapest parts that suit them
  let best = null, least = Infinity; const at = o.res;
  for (const { g, r: card } of cards) for (const { c, r: chip } of chipsC.values()) for (const kit of kits) {
    const board = boards[c.socket]; if (!board || !kit) continue; const hot = c.peak > 180, cool = hot ? aio : air, load = c.peak + g.w + 75, watts = Math.max(g.psu, Math.ceil(load * 1.2 / 50) * 50), psu = near(psus.filter(p => p.w >= watts), col, 25), box = cases.find(b => b.g >= card.len + 20 && (hot ? b.L >= 415 : airRoom(b) >= cool.h + 1) && !(b.form === 'matx' && board.form === 'atx') && !(b.p && psu && b.p < (psu.len || 150))); if (!psu || !box || !cool || !drive) continue;
    const total = amt(card) + amt(chip) + amt(board) + amt(kit) + amt(cool) + amt(psu) + amt(box) + amt(drive) + gear; least = Math.min(least, total); if (total > o.budget) continue;
    const f = fps(g, c)[at], score = f * (kit.gb >= 32 ? 1 : o.budget >= 2200 ? .91 : .96) * (g.gb <= 8 && at ? .9 : g.gb < 12 && at === 2 ? .85 : 1) + (o.budget - total) / o.budget * 1.5; if (!best || score > best.score) best = { score, f: fps(g, c), g, c, card, chip, board, kit, cool, psu, box, drive, total };
  }
  if (!best) return { ok: false, least: Number.isFinite(least) ? least : 0 };
  // what is left goes on the things you see and use most
  let left = o.budget - best.total; const swap = (k, r, max = left) => { if (!r) return; const d = amt(r) - amt(best[k]); if (d > 0 && d <= max) { best[k] = r; left -= d; } };
  if (extra.screen) { const up = screens.filter(r => amt(r) - amt(extra.screen) <= left * .55 && (!col || r.col[0] === col || r.col[0] === extra.screen.col[0])).sort((a, b) => (/OLED/.test(b.panel) ? 220 : 0) + Math.min(b.hz, 280) - (/OLED/.test(a.panel) ? 220 : 0) - Math.min(a.hz, 280) || amt(a) - amt(b))[0]; if (up && amt(up) > amt(extra.screen)) { left -= amt(up) - amt(extra.screen); extra.screen = up; } }
  swap('drive', two, left * .6); if (!o.small && best.cool.kind) { const a = aio, b = cases.find(q => q.L >= 415 && q.g >= best.card.len + 20 && !(q.form === 'matx' && best.board.form === 'atx') && amt(q) >= amt(best.box)); if (a && b && o.budget >= 2600 && amt(a) + amt(b) - amt(best.cool) - amt(best.box) <= left * .7) { left -= amt(a) + amt(b) - amt(best.cool) - amt(best.box); best.cool = a; best.box = b; } }
  const nicer = cases.filter(q => amt(q) > amt(best.box) && amt(q) - amt(best.box) <= Math.min(left * .5, 110) && q.g >= best.card.len + 20 && (best.cool.rad ? q.L >= 415 : airRoom(q) >= best.cool.h + 1) && !(q.form === 'matx' && best.board.form === 'atx')).at(-1); if (nicer) swap('box', nicer);
  const fan = near(all('fans', r => r.size === 120 && r.q >= 3 && r.rgb === 1), col, 20), rows = { case: best.box, cpu: best.chip, board: best.board, cooler: best.cool, ram: best.kit, gpu: best.card, ssd: best.drive, psu: best.psu }; if (fan && amt(fan) * 2 <= left) { rows.fans = fan; left -= amt(fan) * 2; }   // most cases take four to six, so two packs
  return { ok: true, parts: Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, piece(r)])), gear: Object.fromEntries(Object.entries(extra).filter(([, r]) => r).map(([k, r]) => [k, piece(r)])), fps: best.f, total: o.budget - left, chip: best.g.name, cpu: best.c.name };
}
export { HEX, find };
