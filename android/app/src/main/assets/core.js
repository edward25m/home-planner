'use strict';
/* Home Planner, the engine: saved data, planner, shopping, chores and the day. No screens here: those are in ui.js. */

// ---------------------------------------------------------------- phone bridge
const A = window.Android || null;
function call(name, ...args) { try { if (A && typeof A[name] === 'function') return A[name](...args); } catch (e) { console.log(e); } return undefined; }

// ---------------------------------------------------------------- helpers
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const K = n => 'K' + Math.round(n || 0).toLocaleString('en-US');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SLOTS = ['breakfast', 'lunch', 'snack', 'supper'];
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const dayDiff = (a, b) => Math.round((parse(key(b)) - parse(key(a))) / 86400000);
const weekStart = d => addDays(d, -d.getDay()); // weeks run Sunday to Saturday
const nice = d => DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
const uid = () => Math.random().toString(36).slice(2, 9);
const trim = n => { const r = Math.round(n * 10) / 10; return String(r); };
function fmtQty(q, unit) {
  if (unit === 'kg' && q > 0 && q < 0.005) return 'a pinch';
  if (unit === 'kg' && q < 1) return Math.max(10, Math.round(q * 1000 / 10) * 10) + ' g';
  if (unit === 'L' && q < 1) return Math.max(10, Math.round(q * 1000 / 10) * 10) + ' ml';
  if (unit === 'pc') return trim(q);
  if (q > 0 && q < 0.3 && ['bottle', 'jar', 'pack'].includes(unit)) return unit === 'bottle' ? 'a splash' : 'a spoon';
  const plural = { bunch: 'bunches', bottle: 'bottles', jar: 'jars', bar: 'bars', roll: 'rolls', can: 'cans', tin: 'tins', tube: 'tubes', box: 'boxes', sachet: 'sachets', loaf: 'loaves', head: 'heads', egg: 'eggs', bag: 'bags', cube: 'cubes', cup: 'cups', pack: 'packs' };
  return trim(q) + ' ' + (q > 1 && plural[unit] ? plural[unit] : unit);
}
function hm(t) { const [h, m] = (t || '00:00').split(':').map(Number); return [h || 0, m || 0]; }
function at(d, t) { const [h, m] = hm(t); const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0); return x; }
function hashId(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h % 2000000000) + 1000; }

// ---------------------------------------------------------------- state
const STORE = 'homeplanner_v1';
let S;
const SNACKS5 = ['butterbread', 'seggs', 'stoastm', 'scones', 'goatrice'];
function fresh() {
  const recipes = DEFAULT_RECIPES.map(r => ({
    id: r.id, name: r.name, emoji: r.emoji, meals: r.meals.slice(), mins: r.mins, prep: r.prep, keeps: r.keeps,
    first: r.first || '', night: r.night || '', video: VIDEOS[r.id] ? 'https://www.youtube.com/watch?v=' + VIDEOS[r.id][0] : '',
    vt: VIDEOS[r.id] ? VIDEOS[r.id][1] : '', sum: VIDEOS[r.id] ? VIDEOS[r.id][2] : '', weekend: !!r.weekend, bake: !!r.bake, oven: !!r.oven, dry: !!r.dry,
    ing: r.ing.map(([k, q]) => ({ k, q })), steps: r.steps.map(s => (s.ns ? { t: s.t, mins: s.mins || 0, ns: true } : { t: s.t, mins: s.mins || 0 }))
  }));
  return {
    v: 8, got: {}, gotFrom: key(today()), news: [],
    settings: {
      name: 'Edward', foodBudget: 150000, outCost: 3000, shopLimit: 0, dark: false,
      people: 1, fridge: null, oven: true, bases: ['rice', 'pasta', 'potato', 'nsima'], prots: ['chicken', 'meat', 'beans'], leave: '06:30', eatBW: '08:30', eatLW: '12:30', bakeTime: '14:00', choreStart: '09:30',
      prepDays: [0, 3], prepTime: '19:00', prepTimeOff: '17:30', shopDay: 6, shopTime: '13:00', cookTime: '19:00', nightTime: '20:30', quick: 90,
      reminders: true, remCook: true, remNight: true, remChore: true, remShop: true
    },
    prices: JSON.parse(JSON.stringify(DEFAULT_PRICES)), recipes,
    plan: {}, instead: {}, busy: [{ d: 6, a: '08:00', b: '12:00' }], cooked: {}, prepDone: {}, batchOn: {}, batchOff: {}, caught: '', guests: {}, off: {}, work: {},
    never: {}, guess: {}, kitchen: {}, bought: {}, manual: {}, extras: [], used: {}, tasks: [], ticks: {},
    hist: {}, use: {}, trip: {}, spends: [], bills: [], fixes: [],
    chores: JSON.parse(JSON.stringify(CHORES5)), choreDone: {}
  };
}
function load() {
  const raw = A ? call('loadState') : localStorage.getItem(STORE);
  try { S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
  if (!S || !S.settings) S = fresh(); bringUpToDate();
}
// Takes data from any older version, or from a backup, to this version.
function bringUpToDate() {
  const f = fresh(), v = S.v || 1; if (v < 8) f.gotFrom = '';
  if (v < 2) { for (const r of f.recipes) if (!S.recipes.find(x => x.id === r.id)) S.recipes.push(r); S.recipes.forEach(r => { if (r.sum === undefined) { r.sum = ''; r.vt = ''; } }); S.plan = {}; S.kitchen = {}; }
  for (const k of Object.keys(f)) if (S[k] === undefined) S[k] = f[k];
  for (const k of Object.keys(f.settings)) if (S.settings[k] === undefined) S.settings[k] = f.settings[k];
  if (v < 4) upgrade4(f); if (v < 5) upgrade5(f); if (v < 6) upgrade6(f); if (v < 7) upgrade7(); S.v = 8;
}
// Version 4: real prices from receipts, and everything at home counted on 1 January 2027.
function upgrade4(f) {
  for (const k in f.prices) if (!S.prices[k] || f.prices[k].paid) S.prices[k] = f.prices[k]; else if (f.prices[k].inv) Object.assign(S.prices[k], { inv: f.prices[k].inv, packName: f.prices[k].packName });
  for (const r of f.recipes) {
    const i = S.recipes.findIndex(x => x.id === r.id);
    if (i < 0) { if (SNACKS5.includes(r.id)) S.recipes.push(r); }
    else if (['phala', 'eggcurry', 'chickenpasta'].includes(r.id) && S.recipes[i].ing.some(x => x.k === 'pbutter' || x.k === 'tpaste')) S.recipes[i] = r;
  }
  S.bought = {}; S.manual = {}; S.guess = {}; S.never = {};
  for (const k of [...STOCK.need, ...STOCK.never]) S.kitchen[k] = 0;
  Object.assign(S.kitchen, STOCK.have, STOCK.guess);
  for (const k in STOCK.guess) S.guess[k] = 1;
  for (const k of STOCK.never) S.never[k] = 1;
  for (const k of STOCK.need) wantIt(k);
}
// Version 5: two batch days that fill the lunch boxes, quick suppers, small chores, and prices remembered per shop.
function upgrade5(f) {
  const s = S.settings, n = f.settings;
  for (const k of ['prepDays', 'prepTime', 'prepTimeOff', 'cookTime', 'nightTime', 'choreStart', 'quick']) s[k] = n[k];
  for (const r of f.recipes) if (QUICK.some(q => q.id === r.id) && !S.recipes.some(x => x.id === r.id)) S.recipes.push(r);
  const om = S.recipes.find(r => r.id === 'omelette'); if (om && !om.meals.includes('supper')) om.meals.push('supper');
  for (const k in S.prices) { const p = S.prices[k]; if (p.paid && p.price && !S.hist[k]) S.hist[k] = [{ d: '', p: p.price, at: p.at || '' }]; }
  const mine = S.chores.filter(c => c.mine && !f.chores.some(x => x.id === c.id)).map(c => ({ id: c.id, name: c.name, every: 0, days: c.days, mins: c.mins, time: c.time || '', mine: true }));
  S.chores = f.chores.concat(mine);
  const t = today(); for (const k in S.plan) { const d = parse(k), p = S.plan[k]; if (d < t) continue; for (const sl of SLOTS) if (!(p.m && p.m[sl]) && !(S.cooked[k] || {})[sl]) delete p[sl]; }
  S.caught = key(t); for (let i = 1; i < 4; i++) S.batchOff[key(addDays(t, -i))] = S.prepDone[key(addDays(t, -i))] ? 0 : 1; // old cooking days are not owed
  for (const k in S.kitchen) if (S.kitchen[k] > 0 && !S.use[k]) S.use[k] = { s: key(t), n: 0 };
}
// Version 6: every meal counts, not only quick ones. Prices nearer to real ones, and what he said is at home.
function upgrade6(f) {
  const s = S.settings; s.quick = 90; if (!s.bases.includes('nsima')) s.bases.push('nsima'); if (s.shopDay === 6 && s.shopTime === '09:00') s.shopTime = '13:00';
  for (const r of f.recipes) if (MORE6.some(q => q.id === r.id) && !S.recipes.some(x => x.id === r.id)) S.recipes.push(r);
  const sp = S.prices.spaghetti; for (const k in GUESS6) { const p = S.prices[k]; if (p && !p.paid && p.price === OLD5[k]) p.price = k === 'macaroni' && sp && sp.paid ? sp.price : GUESS6[k]; }
  if (!S.prices.bread.paid) addPrice('bread', 4800, '');
  for (const [k, q] of [['tomato', 6], ['onion', 6], ['cabbage', 1]]) { if (!hasIt(k)) { S.kitchen[k] = q; S.guess[k] = 1; S.use[k] = { s: key(today()), n: 0 }; } delete S.manual[k]; delete S.never[k]; }
  wipe(nextShop(), addDays(today(), 28)); // meals before the next shop stay, so he sees what each one is missing
}
// Version 7: the goat meat bought on 1 January 2027, unless he already typed it in himself.
function upgrade7() {
  const q = 0.805, day = '2027-01-01', g = S.prices.goat; if (!g || (g.paid && g.price === 19500)) return;
  addPrice('goat', 19500, '', day); S.kitchen.goat = (S.kitchen.goat || 0) + q; if (!S.use.goat) S.use.goat = { s: day, n: 0 }; delete S.manual.goat; delete S.never.goat; delete S.guess.goat;
  S.spends.push({ id: uid(), date: day, amount: 15700, where: 'Goat meat', note: '' });
  // Use it in the next batch while it is fresh.
  const t = today(); if (key(t) > '2027-01-03' || !R('goatrice')) return;
  for (let i = 0; i < 3; i++) { const b = addDays(t, i); if (!isPrepDay(b) || S.prepDone[key(b)] || done(b, 'supper')) continue;
    for (let j = 0; j <= 3; j++) { const d = addDays(b, j), s = j ? 'lunch' : 'supper', c = batchDay(d, s), p = S.plan[key(d)]; if (c && key(c) === key(b) && !(p && p.m && p.m[s])) setMeal(d, s, 'goatrice'); } return; }
}
// ---- things added for him from outside: a small list on GitHub, so a purchase or price needs no new version (see README)
const INBOX = 'https://raw.githubusercontent.com/edward25m/home-planner/main/purchases.json';
const okNum = x => typeof x === 'number' && isFinite(x) && x >= 0 && x < 1e8;
function takeInbox(items) {
  if (!Array.isArray(items)) return 0; let n = 0;
  for (const e of items.slice(-500)) {
    if (!e || typeof e.id !== 'string' || S.got[e.id] || !/^[a-zA-Z0-9]{2,24}$/.test(e.k || '') || !/^\d{4}-\d\d-\d\d$/.test(e.date || '')) continue;
    S.got[e.id] = 1; if (e.date < S.gotFrom) continue; const k = e.k, w = e.new; let p = Object.hasOwn(S.prices, k) ? S.prices[k] : null; const made = !p;
    if (!p) { if (!w || !w.name || !(w.pack > 0)) continue; const c = okNum(w.cat) && w.cat < 9 ? w.cat : 8; p = S.prices[k] = { name: String(w.name), unit: String(w.unit || 'pc'), pack: w.pack, packName: String(w.packName || 'each'), price: 0, shop: 'big', home: c >= 5 && c <= 7, cat: c }; CAT_OF[k] = c; }
    const old = { price: p.price, paid: !!p.paid, at: p.at || '' }, shop = typeof e.shop === 'string' ? e.shop : ''; if (okNum(e.price) && e.price) addPrice(k, e.price, shop || p.at || '', e.date);
    let q = okNum(e.qty) ? e.qty : okNum(e.paid) && p.price ? e.paid / p.price * p.pack : 0; const paid = okNum(e.paid) ? e.paid : q ? Math.round(q / p.pack * p.price) : 0, rec = { id: e.id, k, q: 0, sp: '', made, old, d: e.date };
    if (okNum(e.left)) { rec.q = e.left - (S.kitchen[k] || 0); setQty(k, e.left); } else if (q) { rec.q = q; S.kitchen[k] = (S.kitchen[k] || 0) + q; if (!S.use[k]) S.use[k] = { s: key(today()), n: 0 }; }
    if (rec.q > 0) { delete S.never[k]; if (!onList(k)) delete S.manual[k]; } if (e.list) wantIt(k);
    if (q && paid && e.food !== false && !p.home) { rec.sp = uid(); S.spends.push({ id: rec.sp, date: e.date, amount: paid, where: shop || 'Food shopping', note: p.name }); }
    const amt = x => fmtQty(x / per(p), p.inv || p.unit); rec.t = [q ? amt(q) + (paid ? ' for ' + K(paid) : '') : okNum(e.left) ? amt(e.left) + ' at home' : '', okNum(e.price) && e.price ? K(p.price) + ' for ' + p.packName : '', e.list ? 'on your list' : ''].filter(Boolean).join(', '); if (rec.t) { S.news.push(rec); n++; }
  }
  if (S.news.length > 20) S.news = S.news.slice(-20); if (n) save(); return n;
}
function dropNews(id) { // that one was wrong: take it out again
  const i = S.news.findIndex(x => x.id === id), x = S.news[i]; if (!x) return; S.news.splice(i, 1); if (x.q) S.kitchen[x.k] = Math.max(0, (S.kitchen[x.k] || 0) - x.q); if (x.sp) S.spends = S.spends.filter(s => s.id !== x.sp);
  const p = S.prices[x.k]; if (x.made) { if (!S.recipes.some(r => r.ing.some(g => g.k === x.k))) { delete S.prices[x.k]; delete S.kitchen[x.k]; delete S.manual[x.k]; delete S.hist[x.k]; delete S.use[x.k]; } } else if (p && p.price !== x.old.price) { Object.assign(p, { price: x.old.price, paid: x.old.paid }); if (x.old.at) p.at = x.old.at; else delete p.at; const h = S.hist[x.k]; if (h && h.length) h.pop(); }
  save();
}
let askedAt = 0;
function checkInbox(then) { if (S.settings.fridge === null || Date.now() - askedAt < 60000) return; askedAt = Date.now(); fetch(INBOX + '?t=' + Math.floor(askedAt / 60000), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => { if (j && takeInbox(j.items)) then(); }).catch(() => {}); }
let saveTimer, chorePlan = null;
function save() {
  chorePlan = null; clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 250);
}
function saveNow() { clearTimeout(saveTimer); const json = JSON.stringify(S); if (A) call('saveState', json); else localStorage.setItem(STORE, json); syncReminders(); syncWidget(); }

// ---------------------------------------------------------------- what kind of day is it
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1); }
const holCache = {};
// A holiday on a weekend moves to the next working day.
function holidaysOf(y) {
  if (holCache[y]) return holCache[y]; const o = {}, e = easter(y);
  o[key(addDays(e, -2))] = 'Good Friday'; o[key(addDays(e, 1))] = 'Easter Monday';
  Object.keys(HOLIDAYS).sort().forEach(k => { let d = parse(y + '-' + k); const we = d.getDay() === 0 || d.getDay() === 6; if (we) o[key(d)] = HOLIDAYS[k]; while (d.getDay() === 0 || d.getDay() === 6 || o[key(d)]) d = addDays(d, 1); o[key(d)] = HOLIDAYS[k]; });
  return holCache[y] = o;
}
const holiday = d => holidaysOf(d.getFullYear())[key(d)] || '';
const isWork = d => { const k = key(d); return S.work[k] ? true : S.off[k] ? false : d.getDay() >= 1 && d.getDay() <= 5 && !holiday(d); };
const slotLabel = (slot, d) => slot === 'lunch' ? (isWork(d) ? 'Lunch box' : 'Lunch') : slot[0].toUpperCase() + slot.slice(1);
const ppl = (d, slot) => S.settings.people + (slot === 'lunch' && isWork(d) ? 0 : (S.guests[key(d)] || 0));

// ---------------------------------------------------------------- recipes, meals and costs
const R = id => S.recipes.find(r => r.id === id);
const P = k => S.prices[k] || { name: k, unit: 'pc', pack: 1, packName: 'each', price: 0, shop: 'small' };
function portionCost(r) { return r.ing.reduce((s, i) => { const p = P(i.k); return s + (p.pack ? i.q / p.pack * p.price : 0); }, 0); }
function videoUrl(r) { return r.video || ('https://www.youtube.com/results?search_query=' + encodeURIComponent('how to cook ' + r.name.replace(/\(.*?\)/g, ''))); }
function getMeal(d, slot) { const p = S.plan[key(d)]; return p ? p[slot] : undefined; }
// opts.fresh: cooked on its own, not part of a batch. opts.mine: picked by hand, so a new plan keeps it.
function setMeal(d, slot, id, opts = {}) { const k = key(d); const p = S.plan[k] = S.plan[k] || {}; p.f = p.f || {}; p.m = p.m || {}; p[slot] = id || 'skip'; p.f[slot] = !!opts.fresh; p.m[slot] = !!opts.mine; }
function mealName(id) { if (id === 'out') return 'Buy food'; if (id === 'skip') return 'Nothing planned'; const r = R(id); return r ? r.name : 'Nothing planned'; }
const done = (d, slot) => !!(S.cooked[key(d)] || {})[slot];

// ---------------------------------------------------------------- batch cooking
// A batch cooked in the evening feeds that supper and the lunch boxes of the next 3 work days.
const isPrepDay = d => { const k = key(d); return S.settings.fridge !== false && !S.batchOff[k] && (!!S.batchOn[k] || S.settings.prepDays.includes(d.getDay())); };
function batchDay(d, slot) {
  if (slot === 'supper') return isPrepDay(d) ? d : null; if (slot !== 'lunch' || !isWork(d)) return null;
  for (let i = 1; i <= 3; i++) { const x = addDays(d, -i); if (isPrepDay(x)) return x; } return null;
}
function covered(d, slot) {
  const id = getMeal(d, slot), r = R(id); if (!r) return null;
  if (r.bake) { let x = d, n = 0; while (n < r.keeps - 1 && getMeal(addDays(x, -1), slot) === id) { x = addDays(x, -1); n++; } return n ? x : null; }
  if (!boxable(r) || (S.plan[key(d)].f || {})[slot]) return null; const b = batchDay(d, slot); if (!b) return null;
  return b < today() && !S.prepDone[key(b)] ? null : b;
}
function isReady(d, slot) { const c = covered(d, slot); if (!c) return false; return R(getMeal(d, slot)).bake ? done(c, slot) : !!S.prepDone[key(c)]; }
function prepSession(b) {
  const items = {}; const boxes = [];
  for (let i = 0; i <= 3; i++) { const d = addDays(b, i); for (const slot of i ? ['lunch'] : ['supper']) { const c = covered(d, slot), r = R(getMeal(d, slot)); if (!c || !r || r.bake || key(c) !== key(b)) continue; items[r.id] = (items[r.id] || 0) + ppl(d, slot); if (slot === 'lunch') boxes.push(d); } }
  const list = Object.entries(items).map(([id, n]) => ({ r: R(id), n })).sort((a, b) => b.r.mins - a.r.mins);
  const mins = list.length ? Math.round(list[0].r.mins + list.slice(1).reduce((s, x) => s + x.r.mins * 0.4, 0)) : 0;
  return { b, list, boxes, portions: list.reduce((s, x) => s + x.n, 0), mins };
}
// Nsima is made fresh, so those dishes don't go into lunch boxes.
const boxable = r => r.prep && baseOf(r) !== 'nsima';
const dayList = l => l.map(d => DAYS[d.getDay()]).join(', ').replace(/, ([^,]*)$/, ' and $1');
function prepSteps(sess) {
  const steps = [], need = {};
  sess.list.forEach(({ r, n }) => r.ing.forEach(i => { need[i.k] = (need[i.k] || 0) + i.q * n; }));
  steps.push({ t: 'Get these out on the counter:\n' + Object.entries(need).map(([k, q]) => P(k).name + ', ' + fmtQty(q, P(k).unit)).join('\n'), small: true });
  sess.list.forEach(({ r, n }, i) => { if (sess.list.length > 1) steps.push({ t: (i ? 'While that cooks, start ' : 'Start with ') + r.name + ' (' + n + ' portions).' }); r.steps.forEach(s => { if (!s.ns) steps.push({ t: s.t, mins: s.mins, tag: r.name, rid: r.id }); }); });
  const b = sess.boxes.length;
  steps.push({ t: b ? 'Eat your supper. Put the rest into ' + b + ' lunch box' + (b > 1 ? 'es' : '') + ' for ' + dayList(sess.boxes) + ', spread thin so it cools fast. Into the fridge within 1 hour.' + (b > 2 ? '\n\nIf you have a freezer, freeze the ' + DAYS_LONG[sess.boxes[b - 1].getDay()] + ' box and move it to the fridge the night before.' : '') + '\n\nHeat each box until it is steaming hot all through.' : 'Eat your supper. Cool what is left fast and put it in the fridge within 1 hour.' });
  return steps;
}
function finishPrep(k) { if (S.prepDone[k]) return; const d = parse(k), sess = prepSession(d); sess.list.forEach(x => useUp(x.r.ing, x.n)); S.prepDone[k] = { l: sess.list.map(x => [x.r.id, x.n]) }; S.cooked[k] = S.cooked[k] || {}; S.cooked[k].supper = true; }
function unPrep(k) { const pd = S.prepDone[k]; if (!pd) return; (pd.l || []).forEach(([id, n]) => { const r = R(id); if (r) useUp(r.ing, -n); }); delete S.prepDone[k]; if (S.cooked[k]) S.cooked[k].supper = false; }

// ---------------------------------------------------------------- shopping
// List 0 runs to the next shopping day (or past it, when that is today or tomorrow).
function shopRange(off) {
  const t = today(), n = (S.settings.shopDay - t.getDay() + 7) % 7, end0 = addDays(t, n <= 1 ? n + 6 : n - 1);
  return off ? { start: addDays(end0, 7 * (off - 1) + 1), end: addDays(end0, 7 * off) } : { start: t, end: end0 };
}
function needFor(start, end) {
  const need = {}, now = new Date().getHours();
  for (let d = start; d <= end; d = addDays(d, 1)) for (const slot of SLOTS) {
    const r = R(getMeal(d, slot)); if (!r || done(d, slot)) continue;
    if (key(d) === key(today()) && now >= { breakfast: 11, lunch: 14, snack: 18, supper: 22 }[slot]) continue;
    if (!r.bake && isReady(d, slot)) continue;
    r.ing.forEach(x => { need[x.k] = (need[x.k] || 0) + x.q * ppl(d, slot); });
  }
  return need;
}
function shopList(off = 0) {
  const { start, end } = shopRange(off); const need = needFor(start, end); const left = { ...S.kitchen };
  if (off) { const before = needFor(today(), addDays(start, -1)); for (const k in before) left[k] = Math.max(0, (left[k] || 0) - before[k]); }
  else for (const k in S.manual) need[k] = Math.max(need[k] || 0, S.manual[k]);
  const keys = new Set(Object.keys(need)); if (!off) Object.keys(S.bought).forEach(k => keys.add(k));
  const items = [...keys].map(k => {
    const p = P(k), q = need[k] || 0, have = left[k] || 0, short = q - have > 1e-6, bought = off ? 0 : (S.bought[k] || 0);
    const packs = bought || (short ? Math.max(1, Math.ceil((q - have) / p.pack - 1e-6)) : 0);
    return { k, q, p, have, short, bought, packs, cost: packs * p.price };
  }).sort((a, b) => a.p.name.localeCompare(b.p.name));
  const buying = items.filter(i => i.short || i.bought); const extras = off ? [] : S.extras;
  const xc = extras.reduce((s, e) => s + (+e.price || 0), 0);
  const total = buying.reduce((s, i) => s + i.cost, 0) + xc;
  const ticked = buying.filter(i => i.bought).reduce((s, i) => s + i.cost, 0) + extras.filter(e => e.done).reduce((s, e) => s + (+e.price || 0), 0);
  return { items, buying, extras, total, ticked, start, end };
}
// ---------------------------------------------------------------- what's in the house
function hasIt(k, q) { const h = S.kitchen[k] || 0; return h > 1e-6 && h >= (q || 0) - 1e-6; }
function wantIt(k) { S.manual[k] = (S.kitchen[k] || 0) + P(k).pack; delete S.never[k]; }
function onList(k) { return S.manual[k] > (S.kitchen[k] || 0) + 1e-6; }
// At home some things are counted in bottles or boxes, not litres or teaspoons.
const per = p => p.inv ? p.pack : 1;
const homeQty = k => { const p = P(k); return fmtQty((S.kitchen[k] || 0) / per(p), p.inv || p.unit); };
const stepOf = p => p.inv ? p.pack : p.unit === 'kg' ? Math.min(0.5, p.pack) : 1;
function setQty(k, q) { q = Math.max(0, q); if (!S.use[k] && q > 0) S.use[k] = { s: key(today()), n: 0 }; if (q < 1e-6) q = 0; S.kitchen[k] = q; delete S.guess[k]; if (!onList(k)) delete S.manual[k]; }
const priceText = (p, n) => p.price ? (p.paid ? '' : '~') + K(p.price * (n || 1)) : 'Add price';
function setHave(k, yes, q) {
  delete S.guess[k]; if (yes) delete S.never[k];
  if (yes) { const n = needFor(today(), shopRange(0).end)[k] || 0; setQty(k, Math.max(S.kitchen[k] || 0, n, q || 0, P(k).pack)); delete S.manual[k]; }
  else { S.kitchen[k] = 0; if (q) S.manual[k] = Math.max(S.manual[k] || 0, q); }
}
function countUse(k, n) { const u = S.use[k] = S.use[k] || { s: key(today()), n: 0 }; u.n = Math.max(0, u.n + n); }
function useUp(ing, n) { ing.forEach(i => { const had = S.kitchen[i.k] || 0, q = i.q * n; S.kitchen[i.k] = Math.max(0, had - q); countUse(i.k, n > 0 ? Math.min(had, q) : q); }); }
// How fast does it go? Needs a week of use before it says anything.
function lasts(k) {
  const u = S.use[k]; if (!u || !u.n) return null; const days = dayDiff(parse(u.s), today()); if (days < 7) return null;
  const rate = u.n / days, left = (S.kitchen[k] || 0) / rate; return { left: Math.round(left), out: addDays(today(), Math.round(left)), each: Math.round(P(k).pack / rate) };
}
function lowItems() { return Object.keys(S.prices).filter(k => hasIt(k) && !S.never[k] && !P(k).keep).map(k => ({ k, l: lasts(k) })).filter(x => x.l && x.l.left <= 7); }
function addPrice(k, price, at, d) { const p = S.prices[k]; if (!p) return; p.price = price; p.paid = price > 0; if (at) p.at = at; else delete p.at; if (!price) return; const h = S.hist[k] = S.hist[k] || [], dk = d || key(today()), l = h[h.length - 1]; if (l && l.d === dk && (l.at === at || !l.at) && (!l.z || l.z === p.packName)) Object.assign(l, { p: price, at: at || '' }); else h.push({ d: dk, p: price, at: at || '', z: p.packName }); if (h.length > 40) h.shift(); }

// ---------------------------------------------------------------- the planner
function baseOf(r) { const h = k => r.ing.some(i => i.k === k); return h('ufa') ? 'nsima' : h('rice') ? 'rice' : (h('spaghetti') || h('macaroni') || h('noodles')) ? 'pasta' : (h('potatoes') || h('sweetpot')) ? 'potato' : ''; }
function protsOf(r) { const h = k => r.ing.some(i => i.k === k); const o = []; if (h('chicken') || h('eggs')) o.push('chicken'); if (h('beef') || h('mince') || h('pork') || h('goat')) o.push('meat'); if (h('usipa')) o.push('fish'); if (h('beans') || h('soya')) o.push('beans'); return o; }
function allowed(r, slot) {
  const s = S.settings; if (!r.meals.includes(slot) || (r.oven && !s.oven)) return false;
  if (r.ing.some(i => S.never[i.k]) || protsOf(r).some(p => !s.prots.includes(p))) return false;
  const b = baseOf(r); return slot === 'breakfast' || slot === 'snack' || !b || s.bases.includes(b);
}
// ---- what is missing at home
const EXTRA_WORD = { pepper: 'pepper', curry: 'curry', carrot: 'carrot', garlic: 'garlic', gravy: 'gravy' };
const canSkip = (r, k) => EXTRA_OK.includes(k) && !(EXTRA_WORD[k] && r.name.toLowerCase().includes(EXTRA_WORD[k])) || k === 'milk' && r.ing.some(i => i.k === 'tea' || i.k === 'phala');
const lackOf = (r, n, left = S.kitchen) => r.ing.filter(i => (left[i.k] || 0) < i.q * n - 1e-6 && !canSkip(r, i.k));
// The next time he shops. Meals before that have to come from what is at home.
function nextShop() { const t = today(); let n = (S.settings.shopDay - t.getDay() + 7) % 7; if (!n && ((S.ticks[key(t)] || {}).shop || new Date().getHours() >= 17)) n = 7; return addDays(t, n); }
function fromHome(d, slot) { const s = nextShop(); return d < s || (key(d) === key(s) && (slot === 'breakfast' || slot === 'lunch')); }
const potSize = (d, slot) => { const b = batchDay(d, slot); if (!b) return ppl(d, slot); let n = ppl(b, 'supper'); for (let i = 1; i <= 3; i++) { const x = addDays(b, i), c = batchDay(x, 'lunch'); if (c && key(c) === key(b)) n += ppl(x, 'lunch'); } return n; };
const luck = (d, slot, r) => hashId(key(d) + slot + r.id) % 1000 / 1000;
// Picks the dish eaten longest ago, avoiding the same base or protein as its neighbours, and things at home before things to buy.
function choose(d, slot, test, near = []) {
  const home = fromHome(d, slot), used = needFor(today(), d), left = {}, n = potSize(d, slot); for (const k in S.kitchen) left[k] = Math.max(0, S.kitchen[k] - (used[k] || 0));
  const all = S.recipes.filter(r => allowed(r, slot)); const pool = all.filter(test); if (!pool.length) return null;
  const score = r => {
    let v = Math.random() * 5 + r.mins / 40 + lackOf(r, r.bake ? r.keeps : n, left).length * (home ? 12 : 0.6);
    for (let i = -14; i <= 14; i++) { const p = S.plan[key(addDays(d, i))]; if (p && SLOTS.some(s => p[s] === r.id)) v += (slot === 'breakfast' || slot === 'snack') ? (Math.abs(i) < 2 ? 20 : 2) : Math.max(3, 22 - Math.abs(i)); }
    for (const n of near) if (n) { if (n.id === r.id) v += 100; if (baseOf(n) === baseOf(r)) v += 5; if (protsOf(n).some(p => protsOf(r).includes(p))) v += 4; }
    return v;
  };
  return pool.map(r => [score(r), r]).sort((a, b) => a[0] - b[0])[0][1];
}
const quickTest = d => r => !r.bake && r.mins <= (isWork(d) ? S.settings.quick : Math.max(130, S.settings.quick));
const batchTest = b => r => boxable(r) && !r.bake && r.mins <= (isWork(b) ? 70 : 130);
// The dish already planned for a batch, so its lunch boxes match its supper.
function batchDish(b) { for (let i = 0; i <= 3; i++) { const d = addDays(b, i), s = i ? 'lunch' : 'supper', r = R(getMeal(d, s)), c = covered(d, s); if (r && c && key(c) === key(b)) return r; } return null; }
function fillDay(d) {
  const has = s => getMeal(d, s) !== undefined, off = !isWork(d), prev = s => R(getMeal(addDays(d, -1), s)), set = (s, r, o) => { if (r) setMeal(d, s, r.id, o); };
  if (!has('breakfast')) set('breakfast', choose(d, 'breakfast', r => off ? r.weekend || r.mins <= 20 : !r.weekend && r.mins <= 15, [prev('breakfast')]) );
  if (!has('snack')) { if (!off) setMeal(d, 'snack', ''); else { const y = prev('snack'); set('snack', d.getDay() === 6 ? choose(d, 'snack', r => r.bake) : y && y.bake ? y : choose(d, 'snack', r => !r.bake, [y])); } }
  for (const slot of ['lunch', 'supper']) {
    if (has(slot)) continue; const b = batchDay(d, slot);
    if (b && (b >= today() || S.prepDone[key(b)])) { const r = batchDish(b) || (b >= today() ? choose(b, 'supper', batchTest(b), [R(getMeal(addDays(b, -1), 'supper')), R(getMeal(addDays(b, -3), 'supper'))]) : null); if (r) { set(slot, r); continue; } }
    if (slot === 'lunch' && !off) { setMeal(d, 'lunch', 'out'); continue; } // no box ready: buy lunch that day
    set(slot, choose(d, slot, quickTest(d), [R(getMeal(d, 'lunch')), prev('supper')]), { fresh: true });
  }
}
// Keeps this week and the next two planned, without being asked.
function ensurePlan() { if (S.settings.fridge === null) return; for (let i = 0; i < 21; i++) fillDay(addDays(today(), i)); homeCheck(); }
// A planned meal that can't be cooked with what is at home gives its place to one that can. The planned one is remembered,
// shown next to it, and comes back by itself when its ingredients are in the house.
let shortOf = {};
function homeCheck() {
  const t = today(), tk = key(t), old = S.instead || {}, now = new Date().getHours(), left = { ...S.kitchen }; S.instead = {}; shortOf = {};
  for (const u in old) {
    const [dk, slot] = u.split('|'), e = old[u], d = parse(dk), p = S.plan[dk]; if (dk < tk || !p || p[slot] !== e.now || (p.m || {})[slot] || !R(e.id)) continue;
    const b = batchDay(d, slot); if (done(d, slot) || isReady(d, slot) || (b && (S.prepDone[key(b)] || (slot === 'lunch' && done(b, 'supper'))))) { S.instead[u] = e; continue; }
    p[slot] = e.id; p.f[slot] = e.f;
  }
  const use = (r, n) => r.ing.forEach(i => { left[i.k] = Math.max(0, (left[i.k] || 0) - i.q * n); }), seen = {};
  for (let d = t, end = nextShop(); d <= end; d = addDays(d, 1)) for (const slot of SLOTS) {
    const dk = key(d), u = dk + '|' + slot, r = R(getMeal(d, slot)); if (!r || seen[u] || S.instead[u] || done(d, slot) || isReady(d, slot) || !fromHome(d, slot)) continue;
    if (dk === tk && now >= { breakfast: 11, lunch: 14, snack: 18, supper: 23 }[slot]) continue;
    const c = covered(d, slot); if (c && key(c) !== dk) continue; if (slot === 'lunch' && isWork(d)) continue;
    const cells = potOf(d, slot); cells.forEach(([x, s]) => { seen[key(x) + '|' + s] = 1; }); const size = m => cells.slice(0, m).reduce((a, [x, s]) => a + ppl(x, s), 0);
    const lack = lackOf(r, size(cells.length), left); if (!lack.length) { use(r, size(cells.length)); continue; }
    const miss = lack.map(i => i.k); cells.forEach(([x, s]) => { shortOf[key(x) + '|' + s] = miss; }); if (((S.plan[dk] || {}).m || {})[slot]) continue;
    const s = subFor(d, slot, r, cells.length, size, left, (old[u] || {}).now); if (!s) continue;
    cells.forEach(([x, sl], i) => { const k = key(x), p = S.plan[k], id = i < s.m ? s.r.id : 'out'; S.instead[k + '|' + sl] = { id: r.id, f: !!p.f[sl], now: id, miss }; p[sl] = id; p.f[sl] = s.m === 1 && !boxable(s.r); delete shortOf[k + '|' + sl]; });
    use(s.r, size(s.m));
  }
}
function subFor(d, slot, r, cells, size, left, was, not) {
  const work = isWork(d), isT = key(d) === key(today()), recent = r => { let v = 0; for (let i = -3; i <= 3; i++) { const p = S.plan[key(addDays(d, i))]; if (i && p && SLOTS.some(s => p[s] === r.id)) v += 8 - Math.abs(i); } const y = R(getMeal(d, slot === 'supper' ? 'lunch' : 'supper')); return v + (y && y.id === r.id ? 20 : y && slot !== 'breakfast' && baseOf(y) === baseOf(r) ? 2 : 0); };
  for (let m = cells; m > 0; m--) {
    const ok = S.recipes.filter(x => x.id !== r.id && x.id !== not && allowed(x, slot) && !x.bake && !(x.night && isT) && (m === 1 || boxable(x)) && x.mins <= (slot === 'breakfast' ? (work ? 15 : 40) : work ? 90 : 130) && !lackOf(x, size(m), left).length);
    if (!ok.length) continue; const keep = ok.find(x => x.id === was); if (keep) return { r: keep, m };
    return { r: ok.map(x => [luck(d, slot, x) * 4 + x.mins / 40 + recent(x), x]).sort((a, b) => a[0] - b[0])[0][1], m };
  }
  return null;
}
// "I can get them": the planned meal is back for good and what it needs is on the list.
function getPlanned(d, slot) {
  const e = S.instead[key(d) + '|' + slot]; if (!e) return null; const r = R(e.id), pot = [];
  for (const u in S.instead) { const [k, s] = u.split('|'), x = parse(k); if (S.instead[u].id === e.id && x >= d && dayDiff(d, x) <= 3 && !done(x, s)) pot.push([u, k, s]); }
  pot.forEach(([u, k, s]) => { const p = S.plan[k]; p[s] = e.id; p.f[s] = S.instead[u].f; p.m = p.m || {}; p.m[s] = true; delete S.instead[u]; });
  const n = pot.reduce((a, [, k, s]) => a + ppl(parse(k), s), 0); lackOf(r, n).forEach(i => { S.manual[i.k] = Math.max(S.manual[i.k] || 0, i.q * n); }); save(); return r;
}
function wipe(from, to, slots = SLOTS) { for (let d = from; d <= to; d = addDays(d, 1)) { const p = S.plan[key(d)]; if (!p || d < today()) continue; for (const s of slots) if (!(p.m && p.m[s]) && !done(d, s) && !isReady(d, s)) delete p[s]; } }
function replan() { wipe(today(), addDays(today(), 28)); ensurePlan(); save(); }
function dropNever() { for (const k in S.plan) { const d = parse(k), p = S.plan[k]; if (d < today()) continue; for (const s of SLOTS) { const r = R(p[s]); if (r && r.ing.some(i => S.never[i.k]) && !(p.m && p.m[s]) && !done(d, s) && !isReady(d, s)) delete p[s]; } } ensurePlan(); }
// All the meals that come out of the same pot as this one.
function potOf(d, slot) {
  const c = covered(d, slot), id = getMeal(d, slot), r = R(id); if (!r) return [[d, slot]]; const out = [];
  if (r.bake) { let x = c || d; while (getMeal(x, slot) === id && out.length < r.keeps) { out.push([x, slot]); x = addDays(x, 1); } return out; }
  if (!c) return [[d, slot]]; for (let i = 0; i <= 3; i++) { const x = addDays(c, i), s = i ? 'lunch' : 'supper'; if (getMeal(x, s) === id && covered(x, s) && key(covered(x, s)) === key(c) && !done(x, s)) out.push([x, s]); } return out;
}
function swapMeal(d, slot) {
  if (isReady(d, slot)) return null; const u = key(d) + '|' + slot, e = S.instead[u];
  if (e) { // swapping one that came from the cupboard gives another one from the cupboard
    const cells = Object.keys(S.instead).filter(x => S.instead[x].id === e.id && S.instead[x].now === e.now && x >= u).map(x => x.split('|')).map(([k, s]) => [parse(k), s]), size = m => cells.slice(0, m).reduce((a, [x, s]) => a + ppl(x, s), 0), x = subFor(d, slot, R(e.id), cells.length, size, S.kitchen, '', e.now);
    if (!x) return null; cells.forEach(([y, s], i) => { const k = key(y), id = i < x.m ? x.r.id : 'out'; S.instead[k + '|' + s].now = id; S.plan[k][s] = id; S.plan[k].f[s] = x.m === 1 && !boxable(x.r); }); save(); return x.r;
  }
  const cur = R(getMeal(d, slot)), pot = potOf(d, slot), c = covered(d, slot), batch = c && cur && !cur.bake;
  const r = choose(d, slot, x => (!cur || x.id !== cur.id) && (batch ? batchTest(c)(x) : cur && cur.bake ? x.bake : slot === 'breakfast' ? (isWork(d) ? !x.weekend && x.mins <= 15 : true) : slot === 'snack' ? !x.bake : quickTest(d)(x)), [cur]);
  if (!r) return null; pot.forEach(([x, s]) => setMeal(x, s, r.id, { fresh: !batch && slot !== 'snack' })); save(); return r;
}
// Put a dish you picked yourself into the plan. In a batch it fills the whole pot when it keeps well.
function pickMeal(d, slot, id) {
  const r = R(id), pot = potOf(d, slot), c = covered(d, slot) || batchDay(d, slot); const ok = r && boxable(r) && c && (c >= today() && !S.prepDone[key(c)]);
  if (ok && pot.length > 1) pot.forEach(([x, s]) => setMeal(x, s, id, { mine: true })); else setMeal(d, slot, id, { mine: true, fresh: !ok }); save();
}
// The easiest supper: shortest first, and things already at home before things to buy.
function easiest(d, not) { const miss = r => lackOf(r, ppl(d, 'supper')).length; return S.recipes.filter(r => allowed(r, 'supper') && !r.bake && r.mins <= 20 && r.id !== not).sort((a, b) => a.mins + miss(a) * 20 - b.mins - miss(b) * 20)[0]; }
// Two cooking evenings in a row is too much, so a batch moved next to another one replaces it.
function dropNext(d) { const x = addDays(d, 1); if (isPrepDay(x)) { S.batchOff[key(x)] = 1; delete S.batchOn[key(x)]; } }
function moveBatch(from, to) {
  const dish = batchDish(from), f = key(from), k = key(to); S.batchOff[f] = 1; delete S.batchOn[f]; if (!isPrepDay(to)) { S.batchOn[k] = 1; delete S.batchOff[k]; dropNext(to); }
  wipe(today(), addDays(to, 3), ['lunch', 'supper']); if (dish && getMeal(to, 'supper') === undefined) setMeal(to, 'supper', dish.id); ensurePlan(); save();
}
function tired() {
  const t = today(), cur = getMeal(t, 'supper'); if (isPrepDay(t) && !S.prepDone[key(t)]) moveBatch(t, addDays(t, 1));
  const r = easiest(t, cur); if (r) setMeal(t, 'supper', r.id, { mine: true, fresh: true }); save(); return r;
}
// A missed batch day moves forward by itself.
function catchUp() {
  const t = today(), k = key(t); if (S.caught === k || S.settings.fridge === null) return; S.caught = k;
  for (let i = 2; i >= 1; i--) { const x = addDays(t, -i), xk = key(x); if (!isPrepDay(x) || S.prepDone[xk] || done(x, 'supper')) continue;
    const r = R(getMeal(x, 'supper')), had = isPrepDay(t); S.batchOff[xk] = 1; delete S.batchOn[xk]; if (!had) { S.batchOn[k] = 1; delete S.batchOff[k]; dropNext(t); }
    wipe(t, addDays(t, 3), ['lunch', 'supper']); if (!had && r && boxable(r) && getMeal(t, 'supper') === undefined) setMeal(t, 'supper', r.id); }
  ensurePlan(); save();
}
function setOff(d, off) { const k = key(d); delete S.off[k]; delete S.work[k]; if (isWork(d) === off) (off ? S.off : S.work)[k] = 1; wipe(d, addDays(d, 3)); ensurePlan(); save(); }
function ateOut(d, slot, cost) { const k = key(d); const u = k + slot; if (S.used[u]) markCooked(d, slot, false); setMeal(d, slot, 'out', { mine: true }); S.cooked[k] = S.cooked[k] || {}; S.cooked[k][slot] = true; if (cost) S.spends.push({ id: uid(), date: k, amount: cost, where: 'Ate out', note: slotLabel(slot, d) }); ensurePlan(); save(); }
function markCooked(d, slot, v = true) {
  const k = key(d), r = R(getMeal(d, slot)), u = k + slot, was = isReady(d, slot) && !(r && r.bake);
  if (r && v && !S.used[u] && !was) { useUp(r.ing, ppl(d, slot)); S.used[u] = ppl(d, slot); }
  if (r && !v && S.used[u]) { useUp(r.ing, -(+S.used[u] || 1)); delete S.used[u]; }
  S.cooked[k] = S.cooked[k] || {}; S.cooked[k][slot] = v;
}
function canCook() {
  return S.recipes.filter(r => !r.ing.some(i => S.never[i.k])).map(r => ({ r, miss: lackOf(r, S.settings.people) })).sort((a, b) => a.miss.length - b.miss.length || a.r.mins - b.r.mins);
}

// ---------------------------------------------------------------- chores: a few small ones each day
const choreDoneOn = (id, d) => !!(S.choreDone[key(d)] || {})[id];
// Each day takes the ones that have waited longest until the day is full. What you miss simply waits for tomorrow.
function planChores() {
  if (chorePlan && chorePlan.day === key(today())) return chorePlan.days; const t = today(), last = {}, days = {};
  // A chore that was never ticked counts from a fixed day, spread out so they don't all come at once.
  const start = c => { for (let i = 1; i <= Math.max(40, c.every * 2); i++) if (choreDoneOn(c.id, addDays(t, -i))) return addDays(t, -i); if (!c.s) { let h = 0; for (const x of c.id) h = (h * 31 + x.charCodeAt(0)) % 97; c.s = key(addDays(t, -(h % Math.max(1, c.every)) - 1)); } return parse(c.s); };
  S.chores.forEach(c => { if (c.every) last[c.id] = start(c); });
  for (let i = 0; i < 21; i++) {
    const d = addDays(t, i), work = isWork(d); let room = isPrepDay(d) ? 8 : work ? 15 : 75; const out = [];
    S.chores.forEach(c => { if (c.every ? c.every === 1 : c.days.includes(d.getDay())) out.push(c); });
    S.chores.filter(c => c.every > 1 && (!c.we || !work)).map(c => ({ c, w: dayDiff(last[c.id], d) / c.every })).filter(x => x.w >= 1 || (!i && choreDoneOn(x.c.id, d))).sort((a, b) => b.w - a.w)
      .forEach(x => { if (x.c.mins <= room || (!i && choreDoneOn(x.c.id, d))) { out.push(x.c); room -= x.c.mins; last[x.c.id] = d; } });
    days[key(d)] = out;
  }
  chorePlan = { day: key(t), days }; return days;
}
const choresOn = d => planChores()[key(d)] || [];

// ---------------------------------------------------------------- bills
function billDay(b, y, m) { return new Date(y, m, Math.min(b.day, new Date(y, m + 1, 0).getDate())); }
const billPaid = (b, d) => !!(b.paid || {})[key(d).slice(0, 7)];
function nextBill(b) { const t = today(); for (let i = -1; i < 3; i++) { const d = billDay(b, t.getFullYear(), t.getMonth() + i); if (key(d).slice(0, 7) < (b.from || '')) continue; if (!billPaid(b, d)) return d; } return billDay(b, t.getFullYear(), t.getMonth() + 3); }
const billsOn = d => S.bills.filter(b => key(billDay(b, d.getFullYear(), d.getMonth())) === key(d) && key(d).slice(0, 7) >= (b.from || ''));

// ---------------------------------------------------------------- the day in time order
const mm = t => { const [h, m] = hm(t); return h * 60 + m; };
const clock = m => { m = Math.max(0, Math.min(1439, m)); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
const nowMins = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
function dayPlan(d) {
  const s = S.settings, out = [], dk = key(d), work = isWork(d), id = x => getMeal(d, x), r = x => R(getMeal(d, x)), up = n => Math.ceil(n / 5) * 5;
  const put = (a, mins, o) => { mins = up(mins); out.push({ a, b: a + mins, ...o }); return a + mins; };
  // Hours he can't use on this weekday. A meal is ready before they start, or begins when they end.
  const busy = S.busy.filter(x => +x.d === d.getDay()), free0 = (a, n) => { busy.forEach(x => { if (a < mm(x.b) && a + n > mm(x.a)) a = mm(x.b); }); return a; };
  const meal = (slot, a, mins, note) => put(a, mins, { type: 'meal', slot, id: id(slot), note });
  let eatB = mm(s.eatBW); busy.forEach(x => { if (eatB > mm(x.a) && eatB <= mm(x.b)) eatB = mm(x.a) - 15; });
  const bf = r('breakfast'); if (bf) meal('breakfast', (work ? mm(s.leave) - 20 : eatB) - up(bf.mins), bf.mins, 'cook'); else if (id('breakfast') === 'out') meal('breakfast', work ? 420 : mm(s.eatBW), 0, '');
  const lu = r('lunch');
  if (work) { put(mm(s.leave), 0, { type: 'leave', text: lu ? 'Leave. Take your lunch box' : 'Leave for work' }); if (lu || id('lunch') === 'out') meal('lunch', 720, 0, lu ? 'box' : ''); }
  else if (lu) meal('lunch', free0(mm(s.eatLW) - up(lu.mins), lu.mins), lu.mins + 20, 'cook'); else if (id('lunch') === 'out') meal('lunch', mm(s.eatLW), 30, '');
  const taken = () => out.concat(S.busy.filter(x => +x.d === d.getDay()).map(x => ({ a: mm(x.a), b: mm(x.b) })));
  const fit = (from, n) => { let a = from; for (let again = true; again;) { again = false; for (const o of taken()) if (o.b > o.a && a < o.b && a + n > o.a) { a = o.b; again = true; } } return a; };
  if (d.getDay() === s.shopDay) put(fit(mm(s.shopTime), 90), 90, { type: 'shop' });
  const sn = r('snack'); if (sn) { if (sn.bake && !covered(d, 'snack')) meal('snack', fit(mm(s.bakeTime), sn.mins), sn.mins, 'cook'); else meal('snack', 945, 0, sn.bake ? 'made' : ''); }
  let free = mm(s.cookTime); const sess = isPrepDay(d) ? S.prepDone[dk] ? { done: 1 } : prepSession(d) : null, su = r('supper'), inPot = su && covered(d, 'supper');
  if (sess && (sess.done || sess.portions)) { free = put(mm(work ? s.prepTime : s.prepTimeOff), sess.done ? 60 : sess.mins, { type: 'cook', dk }) + 20; if (su && !inPot) free = meal('supper', Math.max(free, mm(s.cookTime)), su.mins, 'cook') + 20; }
  else if (su) free = meal('supper', Math.min(free, Math.max(work ? 1090 : 0, 1215 - up(su.mins))), su.mins, 'cook') + 20; // long ones start earlier, to eat by about 20:15 else if (id('supper') === 'out') free = meal('supper', free, 30, '');
  const ch = choresOn(d), tasks = tasksOn(d), from = work || d.getDay() === 7 ? free : mm(s.choreStart);
  billsOn(d).forEach(b => put(work ? 1095 : free0(600, 5), 0, { type: 'bill', b2: b }));
  ch.filter(c => c.time).forEach(c => put(free0(mm(c.time), c.mins), c.mins, { type: 'chore', c }));
  tasks.filter(x => x.time && x.date === dk).forEach(x => put(mm(x.time), x.mins, { type: 'task', x }));
  ch.filter(c => !c.time && c.id === 'dishes').forEach(c => put(fit(free, c.mins), c.mins, { type: 'chore', c }));
  ch.filter(c => !c.time && c.id !== 'dishes').sort((a, b) => work ? a.mins - b.mins : b.mins - a.mins).forEach(c => put(fit(from, c.mins), c.mins, { type: 'chore', c }));
  tasks.filter(x => !x.time || x.date !== dk).forEach(x => put(fit(from, x.mins), x.mins, { type: 'task', x }));
  const n = nightJobs(d); if (n.length) put(Math.max(mm(s.nightTime), 0), 0, { type: 'night', text: n.join(' ') });
  return out.sort((x, y) => x.a - y.a || x.b - y.b);
}
const MEATS = { chicken: 'chicken', beef: 'beef', mince: 'mince', pork: 'pork', goat: 'goat meat' };
// Tonight's jobs for tomorrow: soak beans, and move frozen meat to the fridge.
function nightJobs(d) {
  const nx = addDays(d, 1), n = new Set(), rs = []; if (isPrepDay(nx)) prepSession(nx).list.forEach(x => rs.push(x.r));
  for (const s of SLOTS) { const r = R(getMeal(nx, s)); if (r && !covered(nx, s)) rs.push(r); }
  rs.forEach(r => { if (r.night) n.add(r.night); r.ing.forEach(i => { if (MEATS[i.k]) n.add('If the ' + MEATS[i.k] + ' is frozen, move it to the fridge.'); }); }); return [...n];
}
// One-off things you add yourself. Unfinished ones move to today.
function tasksOn(d) { const dk = key(d), tk = key(today()); return S.tasks.filter(x => x.date === dk ? !(dk < tk && !x.done) : dk === tk && x.date < dk && (!x.done || x.done === dk)); }
const uidOf = o => o.type === 'meal' ? 'meal:' + o.slot : o.type === 'chore' ? 'chore:' + o.c.id : o.type === 'task' ? 'task:' + o.x.id : o.type === 'bill' ? 'bill:' + o.b2.id : o.type;
const KEEP = ['chore', 'task', 'shop', 'cook', 'night', 'bill']; // still worth doing when late
function isDone(d, o) {
  const dk = key(d); if (o.type === 'meal') return done(d, o.slot); if (o.type === 'chore') return choreDoneOn(o.c.id, d); if (o.type === 'task') return !!o.x.done; if (o.type === 'bill') return billPaid(o.b2, d); if (o.type === 'cook') return !!S.prepDone[dk];
  return !!(S.ticks[dk] || {})[uidOf(o)];
}
// The one place that marks anything as done, from the app or from the widget.
function setDone(dk, u, v) {
  const type = u.split(':')[0], id = u.slice(type.length + 1);
  if (type === 'meal') markCooked(parse(dk), id, v);
  else if (type === 'chore') { S.choreDone[dk] = S.choreDone[dk] || {}; S.choreDone[dk][id] = v; }
  else if (type === 'task') { const x = S.tasks.find(t => t.id === id); if (x) x.done = v ? dk : ''; }
  else if (type === 'bill') { const b = S.bills.find(x => x.id === id); if (b) { b.paid = b.paid || {}; if (v) b.paid[dk.slice(0, 7)] = key(today()); else delete b.paid[dk.slice(0, 7)]; } }
  else if (type === 'cook') { if (v) finishPrep(dk); else unPrep(dk); }
  else { S.ticks[dk] = S.ticks[dk] || {}; S.ticks[dk][type] = v; }
  save();
}
// Name and small print for one line of the day, used by Today and the widget.
function describe(d, o) {
  const len = o.b - o.a;
  if (o.type === 'meal') {
    const r = R(o.id), out = o.id === 'out', g = S.guests[key(d)] && ppl(d, o.slot) > S.settings.people ? ', for ' + ppl(d, o.slot) : '';
    return { r, name: out ? (o.slot === 'lunch' && isWork(d) ? 'Buy lunch' : 'Eat out') : r ? r.name : mealName(o.id), sub: out ? 'About ' + K(S.settings.outCost) : o.note === 'box' ? (isReady(d, 'lunch') ? 'Lunch box. Heat it until steaming hot' : 'Lunch box') : o.note === 'made' ? 'Already baked' : slotLabel(o.slot, d) + ', ' + r.mins + ' min' + g };
  }
  if (o.type === 'cook') { if (S.prepDone[o.dk]) { const l = S.prepDone[o.dk].l || [], r = l.length ? R(l[0][0]) : null; return { r, name: r ? r.name : 'Batch cooking', sub: 'Cooked and packed' }; } const s = prepSession(d), b = s.boxes.length; return { r: s.list[0].r, name: s.list.map(x => x.r.name).join(' and '), sub: 'Cook ' + s.portions + ', ' + s.mins + ' min. ' + (b ? 'Supper and ' + b + ' lunch box' + (b > 1 ? 'es' : '') : 'Supper') }; }
  if (o.type === 'chore') return { name: o.c.name, sub: o.c.mins + ' min' };
  if (o.type === 'task') return { name: o.x.name, sub: o.x.mins + ' min' };
  if (o.type === 'bill') return { name: 'Pay ' + o.b2.name, sub: o.b2.amount ? K(o.b2.amount) : 'Due today' };
  if (o.type === 'shop') { const n = key(d) <= key(addDays(today(), 1)) ? shopList(0).buying.length : 0; return { name: 'Food shopping', sub: n ? n + ' things on your list' : 'Big shop' }; }
  if (o.type === 'night') return { name: 'Get ready for tomorrow', sub: o.text };
  return { name: o.text, sub: '' };
}

// ---------------------------------------------------------------- widget and reminders
function syncWidget() {
  if (!A || S.settings.fridge === null) return; const out = [];
  for (let i = 0; i < 14; i++) { const d = addDays(today(), i), dk = key(d); for (const o of dayPlan(d)) { const x = describe(d, o); out.push({ d: dk, u: uidOf(o), at: at(d, clock(o.a)).getTime(), end: at(d, clock(Math.max(o.b, o.a))).getTime(), t: clock(o.a), n: x.name, s: x.sub, k: KEEP.includes(o.type), c: o.type !== 'leave', done: isDone(d, o) }); } }
  call('widget', JSON.stringify(out));
}
// Things ticked on the widget while the app was closed
function takeTicks() { let l; try { l = JSON.parse(call('takeTicks') || '[]'); } catch (e) { return; } l.forEach(x => setDone(x.d, x.u, x.v)); }
function reminderList() {
  const out = [], now = Date.now(), s = S.settings; if (!s.reminders || s.fridge === null) return out;
  const add = (when, title, text, route, k) => { if (when.getTime() > now + 30000) out.push({ id: hashId(title + when.getTime()), at: when.getTime(), title, text, route, key: k || '' }); };
  for (let i = 0; i < 14; i++) {
    const d = addDays(today(), i), dk = key(d); let first = true;
    for (const o of dayPlan(d)) {
      if (isDone(d, o)) continue; const x = describe(d, o), u = dk + '|' + uidOf(o), t = at(d, clock(o.a));
      if (o.type === 'cook' && s.remCook) add(t, 'Cook now, pack lunch for days', x.name + '. Just start: ' + (x.r.first || x.r.steps[0].t), 'prep:' + dk, u);
      else if (o.type === 'meal' && o.slot === 'supper' && o.note === 'cook' && s.remCook) add(t, x.name + ', ' + x.r.mins + ' min', 'Just start: ' + (x.r.first || x.r.steps[0].t), 'cook:' + dk + ':supper', u);
      else if (o.type === 'night' && s.remNight) add(t, 'Quick job for tomorrow', o.text, 'today', u);
      else if (o.type === 'chore' && s.remChore && first) { first = false; const l = dayPlan(d).filter(y => y.type === 'chore' && !isDone(d, y)); add(t, l.length > 1 ? l.length + ' small chores' : o.c.name, l.map(y => y.c.name).join(', ') + '. About ' + l.reduce((a, y) => a + y.c.mins, 0) + ' min.', 'chores', l.length > 1 ? '' : u); }
      else if (o.type === 'task' && (o.x.time || isWork(d))) add(t, o.x.name, 'On your list for today.', 'today', u);
      else if (o.type === 'shop' && s.remShop) { const sl = i < 7 ? shopList(i <= 1 ? 0 : 1) : null, low = i < 2 ? lowItems() : []; add(t, 'Shopping day', (sl ? sl.buying.length + ' things, about ' + K(sl.total) + '.' : 'Your list is ready.') + (low.length ? ' Running low: ' + low.map(y => P(y.k).name).join(', ') + '.' : ''), 'shop', u); }
      else if (o.type === 'bill') add(t, 'Due today: ' + o.b2.name, o.b2.amount ? K(o.b2.amount) : 'Tick it when it is paid.', 'bills', u);
    }
    billsOn(addDays(d, 3)).forEach(b => { if (!billPaid(b, addDays(d, 3))) add(at(d, '18:15'), b.name + ' is due in 3 days', b.amount ? K(b.amount) : '', 'bills'); });
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 120);
}
function syncReminders() { if (A) call('schedule', JSON.stringify(reminderList())); }
