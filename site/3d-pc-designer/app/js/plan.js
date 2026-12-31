// Works out where everything sits inside a case of any size. Millimetres; x rear to front, y up, z from the steel panel to the glass.
export const FORM = { itx: { name: 'Mini-ITX', w: 170, h: 170, ram: 2 }, matx: { name: 'Micro-ATX', w: 244, h: 244, ram: 4 }, atx: { name: 'ATX', w: 244, h: 305, ram: 4 } };
export const RADS = { 120: [1, 120], 240: [2, 120], 280: [2, 140], 360: [3, 120], 420: [3, 140] };
export function plan(pc) {
  const c = pc.case, { L, H, W, kind } = c, F = FORM[pc.board.form], dual = kind === 'dual', small = kind === 'small', itx = pc.board.form === 'itx';
  const P = { L, H, W, kind, dual, small, F, form: pc.board.form, low: dual && c.base === 'low', slant: dual && c.slant ? 10 * Math.PI / 180 : 0, curve: dual && c.corner === 'curve' ? Math.min(66, W * .22) : 0, wallS: dual && +c.wall === 140 ? 140 / 120 : 1, sv: pc.board.form === 'atx' && +pc.board.slot === 1 ? 142.7 : 163 };   // sv: how far down the board its main slot is
  P.tray = dual ? Math.max(60, W - 191) : 22; P.fs = dual ? c.strip || 36 : 0; P.by = H - (c.head || (dual ? 63 : 50)); P.bx = 7; P.bz = P.tray + 9.2; P.sx = itx ? -36 : 0;
  P.Lf = dual ? L : L - 22;                                               // where the frame ends and a front panel begins
  P.deck = kind === 'tower' ? 126 : 30;                                   // floor of the main chamber
  P.grom = dual && H - P.by > 88 ? { x: 220, y: P.by + 58 } : null; P.top = H - 10; P.rz = Math.max(W - 77, P.tray + 74); P.cx = P.bx + 131 + P.sx; P.cy = P.by - 83; P.port = (small ? P.bx + F.w : 251) + 5.4;
  P.card = { x: 4.4, y: P.by - P.sv, z: P.bz + 3 };
  const free = W - 6 - (P.bz + 43.4); P.rear = free >= 119 ? { s: 1, z: Math.min(P.tray + 118, W - 64), y: P.by - 62 } : free >= 84 ? { s: Math.min(.92, free / 122), z: W - 6 - free / 2, y: P.by - 58 } : null;
  P.rears = P.rear ? [P.rear] : []; if (dual && +c.exhaust === 2 && P.rear?.s === 1 && H > 400) { P.rear.y = H - 70; P.rears.push({ ...P.rear, y: H - 190.5 }); }
  const row = (from, to, n, step) => { const mid = (from + to) / 2; return Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * step); };
  const along = Math.min(3, Math.floor((P.Lf - 24) / 120));
  P.topFans = row(9, P.Lf - 15, along, 120); P.floorFans = dual ? row(9, P.Lf - 15, along, 120) : small ? row(9, P.Lf - 15, Math.min(2, along), 120) : [];
  P.wallX = dual ? (281 + L - 10) / 2 : 0; P.sideFans = dual && L - 291 > 118 * P.wallS ? row(48, H - 32, Math.min(3, Math.floor((H - 74) / (120 * P.wallS))), 120 * P.wallS) : [];
  const fz = (P.tray + W) / 2; P.frontZ = fz; P.frontFans = dual || small ? [] : row(P.deck > 100 ? 40 : 34, H - 24, Math.min(3, Math.floor((H - 70) / 120)), Math.min(140, (H - 64) / Math.min(3, Math.floor((H - 70) / 120))));
  P.slots = []; for (let i = 0; i < (small ? 4 : c.rows || 7); i++) { const y = P.by - (c.rows ? 163 : P.sv) - 6 - 20.32 * i; if (y > (kind === 'tower' ? 136 : 42)) P.slots.push(y); }
  P.psu = dual ? { x: 6, y: 42, z: 4 } : kind === 'tower' ? { x: 6, y: 27, z: Math.min(W - 10, W / 2 + 77) } : { x: P.Lf - 6, y: Math.max(34, H - 190), z: 16 };
  P.floorRoom = P.card.y - (pc.gpu.id === 'none' ? 0 : pc.gpu.thick) + 8 > 55 || pc.gpu.mount === 'vertical';
  P.stand = pc.gpu.mount === 'vertical' ? { y: Math.max(P.deck, 44) + (P.deck > 100 ? 4 : 32), z: W - 18 - pc.gpu.thick } : null;   // a card facing the glass
  // cooler
  const k = pc.cooler; if (k.kind === 'aio') {
    const [n, s] = RADS[k.rad] || [3, 120]; let at = k.mount || 'top'; if (at === 'side' && !dual || at === 'front' && kind !== 'tower') at = 'top';
    const len = n * s + 36; P.rad = { n, s, at, len };
    if (at === 'top') P.rad.c = Math.min(P.Lf - 16 - (n * s / 2 + 22), Math.max(n * s / 2 + 16, P.Lf - 16 - (n * s / 2 + 22) - (P.curve ? 26 : 0)));
    else P.rad.c = at === 'side' ? H / 2 + 4 : (H + (P.deck > 100 ? 40 : 34)) / 2 - 4;
  }
  return P;
}
