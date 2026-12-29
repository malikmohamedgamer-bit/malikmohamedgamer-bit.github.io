// Text and links from outside, made safe to keep and show.
export const text = (v, n = 90) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n) : '';
export const link = v => typeof v === 'string' && /^https:\/\/[^\s"'<>]+$/.test(v) && v.length < 600 ? v : '';
