// The one thing that can ask Claude, and only when its button is tapped: modelling something no list or store has.
import { TYPES, PCF, describe, cleanAll, text, link, pieces } from './fields.js';

let sample = null; export const can = { ask: false, search: false };
export async function wake() { try { sample = await window.claude?.use?.('sample'); if (sample) { can.ask = true; can.search = !!(await sample.limits?.())?.webSearch; } } catch { sample = null; can.ask = false; } return can; }
const WORDS = { not_granted: 'You said no to using Claude on this page, so this can’t run.', sampling_disabled: 'Claude isn’t available on this page for your account.', rate_limited: 'You’ve reached your Claude limit for now. Try again later.', invalid_json: 'The answer came back scrambled. Try again.', refused: 'Claude won’t make that one. Try something else.', aborted: 'Stopped.' };
export const why = e => WORDS[e?.code] || (e?.name === 'AbortError' ? 'Stopped.' : 'That didn’t work. Try again in a moment.');
const ask = (prompt, { search = false, signal } = {}) => sample.json(prompt, { signal, modelTier: 'default', ...(search && can.search ? { webSearch: true } : {}) });

const DESK = Object.keys(TYPES).filter(t => t !== 'custom'), PARTS = ['case', 'board', 'cooler', 'ram', 'gpu', 'psu'];
const SHAPE_DOC = `"parts": 25 to 80 pieces that build it at its real size. Units are millimetres and degrees. The origin is the middle of its base: x to the right, y up from the surface it stands on, z toward the person using it. x, y, z is the centre of each piece.
Each piece: {"shape":"box|cylinder|sphere|ring|tube|panel|screen","x":0,"y":0,"z":0,"w":width,"h":height,"d":depth,"rx":0,"ry":0,"rz":0,"round":corner radius,"color":"#rrggbb","finish":"plastic|metal|satin|painted|rubber|fabric|leather|wood|mesh|glass|light|leaf","main":true on pieces in the body's main colour}
box: softened block. panel: flat plate w by h, d thick, facing z, with "round" corners; turn it with rx, ry, rz. cylinder: w is its diameter, h its length, "axis":"x|y|z", "top" is a different diameter at the far end. sphere: w, h, d. ring: w outer diameter, "thick", "axis" it faces. tube: "points":[[x,y,z],...] and "thick", for cables, hoses and bent rods. screen: a lit picture w by h facing z. finish "light" glows.
Repeat a piece in rows with "nx","ny","nz" and spacing "gx","gy","gz": use this for keys, vents, slats, buttons and feet.
Include the small things that make it read as real: seams, feet, ports, buttons, vents, screws, stands, cables. Pieces should touch or overlap; nothing floats. Do not include logos, brand names, writing or characters, and keep the shapes a plain version of the product.`;
const COMMON = `"name": full product name; "price_aud": current Australian price as a number, or null; "store": shop name; "url": https link to that price; "specs": up to 8 pairs ["label","value"] that matter to a buyer; "sure": "exact", "close" or "guess" for how well you know its real size.
Never make up a price or a link. Use null when you can't find one.`;

// any product at all, as a ready-made type with exact options or as its own set of pieces
export async function anything(what, signal) {
  const r = await ask(`You add products to a 3D planner for PCs and desk setups. Someone in Australia typed: ${JSON.stringify(text(what, 300))}
Find out its real size, colours and price${can.search ? ' (search the web)' : ''}. If they named a kind of thing and not a model, pick a popular current one, or make what they describe.
Answer with one JSON object only.
"type": the best match from this list, or "custom" when none is a good match.
Desk types and their options:
${DESK.map(t => `- ${t}: ${describe(TYPES[t].f)}`).join('\n')}
PC part types and their options:
${PARTS.map(t => `- ${t}: ${describe(PCF[t])}`).join('\n')}
- cpu, ssd: no options
"options": the options of that type, matched to the real product (sizes, colours, layout). Leave out any you don't know.
${COMMON}
For PC parts also give "facts": {"watts": most power it draws, "psu": watts of power supply its maker asks for (graphics card) or its own rating (power supply), "socket": "AM5", "form": largest board a case takes "itx|matx|atx", "gpu_max": longest card in mm a case takes, "air_max": tallest cooler in mm a case takes, "rad_top","rad_side","rad_front": biggest radiator in mm a case takes there, "gb": memory size, "ddr": "DDR5"} with only what applies.
For "custom" give "stands_on": "desk", "floor" or "wall", and:
${SHAPE_DOC}`, { search: true, signal });
  return sort(r);
}
function sort(r) {
  if (!r || typeof r !== 'object') throw { code: 'invalid_json' }; const type = TYPES[r.type] || PCF[r.type] ? r.type : 'custom', f = r.facts && typeof r.facts === 'object' ? r.facts : {}, n = (v, a, b) => Number.isFinite(Number(v)) && v !== null && Number(v) >= a && Number(v) <= b ? Number(v) : undefined;
  const out = { type, name: text(r.name) || 'Your own piece', p: type === 'custom' ? { parts: pieces(r.parts) } : cleanAll(PCF[type] || TYPES[type].f, r.options), specs: (Array.isArray(r.specs) ? r.specs : []).slice(0, 8).filter(s => Array.isArray(s) && s.length > 1).map(s => [text(String(s[0]), 40), text(String(s[1]), 90)]), sure: ['exact', 'close', 'guess'].includes(r.sure) ? r.sure : 'guess', on: ['desk', 'floor', 'wall'].includes(r.stands_on) ? r.stands_on : 'desk' };
  if (type === 'custom' && !out.p.parts.length) throw { code: 'invalid_json' };
  const price = n(r.price_aud, 1, 60000); if (price && link(r.url)) out.price = [price, { n: text(r.store, 40) || new URL(link(r.url)).hostname, u: link(r.url), d: today() }];
  const max = {}, put = (k, v) => { if (v !== undefined) max[k] = v; }; put('gpu', n(f.gpu_max, 100, 600)); put('air', n(f.air_max, 30, 250)); put('top', n(f.rad_top, 0, 480)); put('side', n(f.rad_side, 0, 480)); put('front', n(f.rad_front, 0, 480)); if (['itx', 'matx', 'atx'].includes(f.form)) max.form = f.form;
  const s = out.spec = { fps: null, score: null }; if (type === 'case') { s.max = max; } if (type === 'gpu') { s.w = n(f.watts, 20, 900) ?? 200; s.psu = n(f.psu, 200, 1600) ?? 0; s.gb = n(f.gb, 1, 128); } if (type === 'cpu') { s.peak = n(f.watts, 10, 500) ?? 150; s.w = s.peak; s.cores = n(f.cores, 1, 200); s.threads = n(f.threads, 1, 400); } if (type === 'psu') { s.w = n(f.psu, 200, 2500) ?? n(f.watts, 200, 2500) ?? 750; } if (type === 'cooler') s.max = n(f.heat, 40, 500) ?? 200; if (type === 'ram') { s.gb = n(f.gb, 2, 512); s.ddr = text(f.ddr, 5) || 'DDR5'; } if (type === 'board' || type === 'cpu') { if (/^[A-Za-z]{2,4}\s?\d{1,4}[a-z]?$/.test(f.socket || '')) s.socket = String(f.socket).replace(/\s/g, '').toUpperCase().replace('STR', 'sTR'); if (type === 'board') s.ddr = text(f.ddr, 5) || 'DDR5'; }
  return out;
}
const today = () => new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
