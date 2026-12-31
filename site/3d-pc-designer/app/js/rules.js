// What fits what, how much power it needs and how fast it should run.
import { find, PC } from './catalog.js';
import { FORM, RADS } from './plan.js';
import { panelSize } from './things.js';

const rank = { itx: 0, matx: 1, atx: 2 }, mm = v => Math.round(v) + ' mm';
// a part as it is now: the catalogue entry with the owner's own changes on top
export const part = (pc, cat) => { const o = pc[cat] || {}, e = find(cat, o.id) || {}, s = o.spec || {}, c = s.chip ? find(cat, s.chip) : null; return { ...e, ...(c ? { fps: c.fps, score: c.score, psu: c.psu } : {}), ...s, name: o.name || e.name || 'Your own', look: o }; };
export function parts(pc) { return Object.fromEntries(Object.keys(PC).map(c => [c, part(pc, c)])); }

export function draw(pc) { const p = parts(pc), cpu = p.cpu.peak || p.cpu.w || 100, gpu = p.gpu.w || 0; const rest = 45 + (pc.ram.sticks || 2) * 4 + 8 + (pc.cooler.kind === 'aio' ? 18 : 6); return { cpu, gpu, rest, total: cpu + gpu + rest, want: Math.max(p.gpu.psu || 0, Math.ceil((cpu + gpu + rest) * 1.2 / 50) * 50) }; }

export function check(d, world) {
  const out = [], say = (level, title, text, open) => out.push({ level, title, text, open }), P = world.pc.P, pc = d.pc;
  if (pc.on !== false && P) {
    const p = parts(pc), max = p.case.max || {}, F = FORM[pc.board.form], look = pc.case, e = draw(pc);
    p.cpu.socket === p.board.socket ? say('ok', 'Processor and motherboard', `Both use socket ${p.cpu.socket}.`, 'cpu') : say('bad', 'Processor and motherboard don’t match', `${p.cpu.name} needs socket ${p.cpu.socket}. ${p.board.name} has ${p.board.socket}.`, 'board');
    p.ram.ddr === p.board.ddr ? say('ok', 'Memory', `${p.ram.ddr} suits the board.${pc.ram.sticks > F.ram ? '' : ` ${pc.ram.sticks} of ${F.ram} slots used.`}`, 'ram') : say('bad', 'Wrong kind of memory', `The board takes ${p.board.ddr}, this kit is ${p.ram.ddr}.`, 'ram');
    if (pc.ram.sticks > F.ram) say('bad', 'Too many memory sticks', `${F.name === 'ATX' ? 'An' : 'A'} ${F.name} board has ${F.ram} slots and you chose ${pc.ram.sticks} sticks.`, 'ram');
    rank[pc.board.form] <= rank[max.form || 'atx'] ? say('ok', 'Motherboard in the case', `${F.name === 'ATX' ? 'An' : 'A'} ${F.name} board fits in ${p.case.name}.`, 'board') : say('bad', 'The motherboard is too big for the case', `${p.case.name} takes up to ${FORM[max.form].name}. This board is ${F.name}.`, 'case');
    if (p.case.est === 2) say('warn', 'The case size is an estimate', `The maker’s size for ${p.case.name} isn’t in the library. Check the longest card and radiator it takes before you buy.`, 'case');
    if (pc.gpu.id !== 'none') {
      const room = Math.min(max.gpu || 999, look.L - (P.dual ? 12 : 30) - (P.rad?.at === 'front' ? 56 : 0) - (P.dual ? 0 : 6)), left = room - pc.gpu.len;
      left >= 15 ? say('ok', 'Graphics card length', `${mm(pc.gpu.len)} card, ${mm(room)} of room.`, 'gpu') : left >= 0 ? say('warn', 'The graphics card only just fits', `${mm(pc.gpu.len)} card in ${mm(room)} of room. Check the exact card before you buy.`, 'gpu') : say('bad', 'The graphics card is too long', `${mm(pc.gpu.len)} card, but only ${mm(room)} of room${P.rad?.at === 'front' ? ' with the radiator at the front' : ''}.`, 'gpu');
      if (pc.gpu.mount !== 'vertical' && pc.gpu.tall + P.bz + 3 > look.W - 6) say('bad', 'The graphics card is too tall', `It would touch the glass: ${mm(pc.gpu.tall)} card in a ${mm(look.W)} wide case.`, 'gpu');
      // this case leaves out the top row of card openings, and some boards put the card's slot exactly there
      const flat = pc.gpu.mount !== 'vertical', gone = !!look.rows && P.sv < 150;
      if (gone && flat) say('bad', 'The graphics card won’t line up with this case', `${p.board.name} has its card slot in the top row, and this case has no opening there. Pick a motherboard with the slot one row lower, or stand the card up facing the glass with a riser cable.`, 'board');
      else if (!flat && P.dual) say('warn', 'The graphics card needs a riser cable', `${gone ? 'This motherboard’s card slot sits one row above the openings in this case, so the card has to stand facing the glass. ' : 'Standing the card up to face the glass '}${gone ? 'That takes' : 'takes'} a 200 mm PCIe riser cable, usually sold separately.`, 'gpu');
      else if (look.rows && pc.board.form === 'atx' && /gigabyte.*b850/i.test(p.board.name)) say('warn', 'Check where the card’s slot is', 'Some Gigabyte B850 boards have it in the top row, and this case has no opening there. Look at a photo of the board before you buy.', 'board');
      if (!P.floorRoom && pc.fans.floor && P.floorFans.length) say('warn', 'No room for fans under the graphics card', 'It hangs too low, so the floor fans are left out.', 'fans');
    } else say('warn', 'No graphics card', 'Fine for everyday work, but most new games need one.', 'gpu');
    if (look.top === 'glass' && P.rad?.at === 'top') say('bad', 'The radiator can’t go under a glass roof', 'Put it on the side, or swap the roof for the mesh one.', 'cooler');
    const k = pc.cooler; if (k.kind === 'aio') { const at = P.rad.at, m = max[at] ?? 0, n = +k.rad, len = P.rad.len; m >= n && len < (at === 'top' ? P.Lf : look.H) - 10 ? say('ok', 'Radiator', `${n} mm fits at the ${at}.${p.case.est ? ' That’s worked out from the case’s size, so check the maker’s page.' : ''}`, 'cooler') : say('bad', 'The radiator doesn’t fit there', m ? `The ${at} of this case takes up to ${m} mm. Yours is ${n} mm.` : `This case has no radiator space at the ${at}.`, 'cooler'); if ((k.mount || 'top') !== at) say('warn', 'Radiator moved to the top', `This case can’t hold one at the ${k.mount}.`, 'cooler'); }
    else { const room = Math.min(max.air || 999, look.W - P.bz - 10), t = k.tall || 155; t <= room ? say('ok', 'Cooler height', `${mm(t)} cooler, ${mm(room)} of room.`, 'cooler') : say('bad', 'The cooler is too tall', `${mm(t)} cooler, but only ${mm(room)} to the side panel.`, 'cooler'); if (pc.ram.tall > 40 && k.kind === 'dual') say('warn', 'Tall memory beside a big air cooler', `${mm(pc.ram.tall)} sticks can touch the front fan. Many people raise the fan or pick lower memory.`, 'ram'); }
    const heat = p.cooler.max || 200; e.cpu <= heat ? say('ok', 'Cooling', `Rated for about ${heat} W. The processor draws up to ${e.cpu} W.`, 'cooler') : say('warn', 'The cooler is small for this processor', `The processor can draw ${e.cpu} W and this cooler is comfortable up to about ${heat} W. It will run hot or slow down in long heavy work.`, 'cooler');
    const w = p.psu.w || 0; w >= e.want ? say('ok', 'Power supply', `${w} W. This build wants ${e.want} W or more.`, 'psu') : w >= e.total * 1.1 ? say('warn', 'The power supply is on the small side', `${w} W runs it, but ${e.want} W is the advice for these parts.`, 'psu') : say('bad', 'The power supply is too weak', `${w} W. This build wants ${e.want} W or more.`, 'psu');
    if ((pc.psu.len || 150) > (max.psu || 999)) say('bad', 'The power supply is too long', `${mm(pc.psu.len)} in a space for ${mm(max.psu)}.`, 'psu');
    if (p.ssd.gen === 5 && p.board.gen5 === false) say('warn', 'The drive will run slower here', 'It’s a PCIe 5.0 drive and this board’s main slot is PCIe 4.0. It works, at about half its top speed.', 'ssd');
  }
  const order = { bad: 0, warn: 1, ok: 2 }, sorted = () => out.sort((a, b) => order[a.level] - order[b.level]); if (d.solo) return sorted();
  // the desk
  const D = d.desk, on = [...d.items.filter(i => world.things.has(i.id)).map(i => ({ id: i.id, name: i.name || null, type: i.type, it: i })), ...(pc.on !== false ? [{ id: 'pc', type: 'pc', it: { ...pc, type: 'pc', on: pc.stand } }] : [])].filter(o => ((o.it.on || (o.type === 'pc' ? 'desk' : undefined)) ?? 'desk') === 'desk' && !['chair', 'rug', 'drawers', 'hexes', 'shelf', 'frame', 'mat', 'desk'].includes(o.type) && !(o.type === 'monitor' && o.it.p.mount === 'wall')), boxes = on.map(o => ({ ...o, b: world.box(o.id) })).filter(o => o.b), title = o => o.type === 'pc' ? 'The PC' : o.name || world.label(o.type), offs = [];
  for (const o of boxes) { const { min, max } = o.b, slack = o.type === 'monitor' ? 9 : .15; if (D.shape === 'straight' && (min.x < -D.w / 200 - slack || max.x > D.w / 200 + slack || (o.type !== 'monitor' && (max.z > D.d / 200 + .15 || min.z < -D.d / 200 - .5)))) offs.push(title(o)); }
  const hits = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], c = boxes[j]; if (a.type === 'monitor' && c.type !== 'monitor' && c.type !== 'pc' && c.type !== 'laptop') continue; if (c.type === 'monitor' && a.type !== 'monitor' && a.type !== 'pc' && a.type !== 'laptop') continue; const x = Math.min(a.b.max.x, c.b.max.x) - Math.max(a.b.min.x, c.b.min.x), z = Math.min(a.b.max.z, c.b.max.z) - Math.max(a.b.min.z, c.b.min.z), y = Math.min(a.b.max.y, c.b.max.y) - Math.max(a.b.min.y, c.b.min.y); if (x > .35 && z > .35 && y > .1) hits.push(title(a) + ' and ' + title(c).replace(/^The /, 'the ')); }
  if (offs.length) say('warn', 'Hanging over the desk edge', offs.join(', ') + '. Move it in, or use a bigger desk.', 'desk'); if (hits.length) say('warn', 'Things overlap on the desk', hits.slice(0, 3).join('; ') + '.', 'desk');
  if (!offs.length && !hits.length && boxes.length) say('ok', 'Desk space', `Everything fits on the ${D.w} × ${D.d} mm desk.`, 'desk');
  const near = d.items.filter(i => i.type === 'monitor' && i.p.diag >= 40 && D.d < 700 && i.p.mount !== 'wall')[0]; if (near) say('warn', 'A big screen on a shallow desk', `A ${near.p.diag}-inch screen is easier on the eyes with a desk 700 mm deep or more.`, 'desk');
  return sorted();
}

// Average frames per second. The card figures were measured with a Ryzen 7 9800X3D; a slower processor is estimated from its gaming score.
const LIMIT = 235 / 97, soft = (g, c) => Math.pow(Math.pow(g, -4) + Math.pow(c, -4), -.25);
export function fps(gpu, cpu) { if (!gpu?.fps) return null; const s = cpu?.score; return gpu.fps.map(v => s && s !== 97 ? v * soft(v, LIMIT * s) / soft(v, LIMIT * 97) : v); }
export { panelSize, RADS };
