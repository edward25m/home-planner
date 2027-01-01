'use strict';
/* Turns the words on a photographed receipt into items. Works on lines with positions: [{t, x, y, h}], already turned upright. */
const MONEY = /\d{1,3}(?:[.,]\s?\d{3})*[.,]\s?\d{2}(?!\d)|\d{1,3}(?:[.,]\s?\d{3})+(?![\d.,])/;
const toMoney = s => { const d = s.replace(/\s/g, ''); return +(/[.,]\d{2}$/.test(d) ? d.slice(0, -3) : d).replace(/[.,]/g, ''); }; // shelf prices have no tambala

// Words on the same line of paper come back as separate pieces, so put them together again.
function receiptRows(pieces) {
  const hs = pieces.map(p => p.h).sort((a, b) => a - b), h = hs[Math.floor(hs.length / 2)] || 10; const rows = [];
  [...pieces].sort((a, b) => a.y - b.y).forEach(p => { const r = rows.find(x => Math.abs(x.y - p.y) < h * 0.55); if (r) { r.p.push(p); r.y = r.p.reduce((s, q) => s + q.y, 0) / r.p.length; } else rows.push({ y: p.y, p: [p] }); });
  return rows.sort((a, b) => a.y - b.y).map(r => r.p.sort((a, b) => a.x - b.x).map(q => q.t).join(' '));
}
function parseReceipt(rows) {
  const all = rows.join(' ').toLowerCase(); const shop = /\bsana\b/.test(all) ? 'Sana' : /chipiku/.test(all) ? 'Chipiku' : /\bgame\b/.test(all) ? 'Game' : /shoprite/.test(all) ? 'Shoprite' : '';
  const items = []; let wait = null, total = 0;
  const M = MONEY.source, qtyOnly = new RegExp('^[^\\d]{0,2}(\\d{1,3})\\s*(?:EA)?\\s*[xX×*]\\s*(' + M + ')\\W*$'), inline = new RegExp('(\\d{1,3})\\s*(?:EA|FA)?\\s*[xX×*]\\s*(' + M + ')'), end = new RegExp('(' + M + ')\\s*[A-E8|]?\\W*$');
  for (const raw of rows) {
    const line = raw.replace(/\s+/g, ' ').trim(); if (!line) continue;
    if (/taxable|\bvat\b|^tot|total|\bcash\b(?! sale)|change|tender|card/i.test(line)) { const m = end.exec(line); if (m && /tot/i.test(line) && !/vat/i.test(line)) total = total || toMoney(m[1]); if (items.length) wait = null; if (/taxable|^tot/i.test(line) && items.length) { if (total) break; } continue; }
    const q = qtyOnly.exec(line); if (q) { wait = { q: +q[1], u: toMoney(q[2]) }; continue; }
    const inl = inline.exec(line); let name = '', n = 1, u = 0, t = 0;
    if (inl && inl.index > 2) { name = line.slice(0, inl.index); n = +inl[1]; u = toMoney(inl[2]); const m = end.exec(line.slice(inl.index + inl[0].length)); t = m ? toMoney(m[1]) : n * u; }
    else { const m = end.exec(line); if (!m && !wait) continue; if (m) { name = line.slice(0, m.index); t = toMoney(m[1]); } else name = line; if (wait) { n = wait.q; u = wait.u; t = t || n * u; } else u = t; }
    wait = null; name = name.replace(/[*_|~"]+/g, ' ').replace(/\s+/g, ' ').trim();
    if ((name.match(/[a-z]/gi) || []).length < 3 || !u || !n || /tin:|uin|receipt|doc id|date|tel|time|zno|serial|buyer/i.test(name)) continue;
    // A misread digit in one number is caught by the other two
    if (Math.abs(n * u - t) > 1 && t > 0) { if (u === t) n = 1; else if (n <= 60 && Math.abs(t / n - Math.round(t / n)) < 0.01) u = Math.round(t / n); else if (u > t) { n = 1; u = t; } }
    items.push({ name, q: n, price: Math.round(u), total: Math.round(t), sure: Math.abs(n * u - t) <= 1 });
  }
  return { shop, items, total };
}
function matchItem(name, prices) {
  const s = ' ' + name.toLowerCase().replace(/[^a-z0-9. ]+/g, ' ') + ' '; for (const k in RECEIPT_WORDS) if (prices[k] && RECEIPT_WORDS[k].test(s)) return k;
  const w = s.split(/\s+/).filter(x => x.length > 3); let best = '', n = 0;
  for (const k in prices) { if (!/^i/.test(k) || RECEIPT_WORDS[k]) continue; const c = prices[k].name.toLowerCase().split(/\W+/).filter(x => x.length > 3 && w.includes(x)).length; if (c > n) { n = c; best = k; } }
  return best;
}
// "SUGAR BROWN 1X20 KG" is 20, "OIL 750ML" is 0.75. Only for things counted in kg or litres.
function sizeOf(name, unit) {
  if (unit !== 'kg' && unit !== 'L') return 0; const m = new RegExp(unit === 'kg' ? '(\\d+(?:\\.\\d+)?)\\s*(kgs?|g|gm)\\b' : '(\\d+(?:\\.\\d+)?)\\s*(l|lt|ltr|litres?|ml)\\b', 'i').exec(name); if (!m) return 0;
  const n = +m[1] / (/^(g|gm|ml)$/i.test(m[2]) ? 1000 : 1); return n >= 0.02 && n <= 100 ? n : 0;
}
