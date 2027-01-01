'use strict';
/* Home Planner: meals, recipes, shopping, food money and chores. Works offline. */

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
const slotLabel = (slot, d) => slot === 'lunch' ? (d.getDay() >= 1 && d.getDay() <= 5 ? 'Lunch box' : 'Lunch') : slot[0].toUpperCase() + slot.slice(1);
const trim = n => { const r = Math.round(n * 10) / 10; return String(r); };
function fmtQty(q, unit) {
  if (unit === 'kg' && q < 1) return Math.max(10, Math.round(q * 1000 / 10) * 10) + ' g';
  if (unit === 'L' && q < 1) return Math.max(10, Math.round(q * 1000 / 10) * 10) + ' ml';
  if (unit === 'pc') return trim(q);
  const plural = { bunch: 'bunches', bottle: 'bottles', jar: 'jars', bar: 'bars', roll: 'rolls', can: 'cans', tin: 'tins', tube: 'tubes', box: 'boxes', sachet: 'sachets', loaf: 'loaves', head: 'heads', egg: 'eggs', bag: 'bags', cube: 'cubes', cup: 'cups', pack: 'packs' };
  return trim(q) + ' ' + (q > 1 && plural[unit] ? plural[unit] : unit);
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2200); }
function hm(t) { const [h, m] = (t || '00:00').split(':').map(Number); return [h || 0, m || 0]; }
function at(d, t) { const [h, m] = hm(t); const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0); return x; }
function hashId(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h % 2000000000) + 1000; }

// ---------------------------------------------------------------- state
const STORE = 'homeplanner_v1';
let S;
function fresh() {
  const recipes = DEFAULT_RECIPES.map(r => ({
    id: r.id, name: r.name, emoji: r.emoji, meals: r.meals.slice(), mins: r.mins, prep: r.prep, keeps: r.keeps,
    first: r.first || '', night: r.night || '', video: VIDEOS[r.id] ? 'https://www.youtube.com/watch?v=' + VIDEOS[r.id][0] : '',
    vt: VIDEOS[r.id] ? VIDEOS[r.id][1] : '', sum: VIDEOS[r.id] ? VIDEOS[r.id][2] : '', weekend: !!r.weekend, bake: !!r.bake, oven: !!r.oven, dry: !!r.dry,
    ing: r.ing.map(([k, q]) => ({ k, q })), steps: r.steps.map(s => (s.ns ? { t: s.t, mins: s.mins || 0, ns: true } : { t: s.t, mins: s.mins || 0 }))
  }));
  return {
    v: 4,
    settings: {
      name: 'Edward', foodBudget: 150000, outCost: 3000,
      people: 1, fridge: null, oven: true, bases: ['rice', 'pasta', 'potato'], prots: ['chicken', 'meat', 'beans'], leave: '06:30', eatBW: '08:30', eatLW: '12:30', bakeTime: '14:00', choreStart: '09:00',
      prepDays: [0, 2, 4], prepTime: '17:30', shopDay: 6, shopTime: '09:00', planDay: 5, planTime: '19:00',
      cookTime: '17:45', packTime: '20:30', nightTime: '20:00', reminders: true
    },
    prices: JSON.parse(JSON.stringify(DEFAULT_PRICES)),
    recipes,
    plan: {}, cooked: {}, prepDone: {},
    never: {}, guess: {}, kitchen: {}, bought: {}, manual: {}, extras: [], used: {}, cleared: {}, tasks: [], ticks: {},
    spends: [],
    chores: JSON.parse(JSON.stringify(DEFAULT_CHORES)),
    choreDone: {}
  };
}
function load() {
  let raw = A ? call('loadState') : localStorage.getItem(STORE);
  try { S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
  if (!S || !S.settings) S = fresh();
  const f = fresh();
  if ((S.v || 1) < 2) upgrade(f);
  if (S.v < 3) upgrade3();
  const v4 = S.v < 4;
  for (const k of Object.keys(f)) if (S[k] === undefined) S[k] = f[k];
  for (const k of Object.keys(f.settings)) if (S.settings[k] === undefined) S.settings[k] = f.settings[k];
  if (v4) upgrade4(f);
}
// Version 4: real prices from receipts, and everything at home counted on 1 January 2027.
function upgrade4(f) {
  for (const k in f.prices) if (!S.prices[k] || f.prices[k].paid) S.prices[k] = f.prices[k]; else if (f.prices[k].inv) Object.assign(S.prices[k], { inv: f.prices[k].inv, packName: f.prices[k].packName });
  for (const r of f.recipes) {
    const i = S.recipes.findIndex(x => x.id === r.id);
    if (i < 0) { if (['butterbread', 'seggs', 'stoastm', 'scones', 'goatrice'].includes(r.id)) S.recipes.push(r); }
    else if (['phala', 'eggcurry', 'chickenpasta'].includes(r.id) && S.recipes[i].ing.some(x => x.k === 'pbutter' || x.k === 'tpaste')) S.recipes[i] = r;
  }
  S.bought = {}; S.manual = {}; S.guess = {}; S.never = {};
  for (const k of [...STOCK.need, ...STOCK.never]) S.kitchen[k] = 0;
  Object.assign(S.kitchen, STOCK.have, STOCK.guess);
  for (const k in STOCK.guess) S.guess[k] = 1;
  for (const k of STOCK.never) S.never[k] = 1;
  for (const k of STOCK.need) wantIt(k);
  S.v = 4; dropNever();
}
// Version 3 gives everything a start time. Chore times you set yourself stay.
function upgrade3() { S.chores.forEach(c => { if (!c.mine) c.time = ''; }); if (S.settings.shopTime === '08:00') S.settings.shopTime = '09:00'; S.v = 3; }
// Version 1 was mostly empty. Keep what was typed in, add the new recipes, and let the planner start clean.
function upgrade(f) {
  for (const r of f.recipes) { const old = S.recipes.find(x => x.id === r.id); if (!old) S.recipes.push(r); else for (const k of ['vt', 'sum', 'weekend', 'bake', 'oven', 'dry']) if (old[k] === undefined) old[k] = r[k]; if (old && !old.video) old.video = r.video; }
  S.recipes.forEach(r => { if (r.sum === undefined) { r.sum = ''; r.vt = ''; } });
  for (const k in f.prices) if (!S.prices[k]) S.prices[k] = f.prices[k];
  for (const c of f.chores) if (!S.chores.find(x => x.id === c.id)) S.chores.push(c);
  const t = key(today()); for (const k in S.plan) if (k >= t) delete S.plan[k];
  S.settings.prepDays = f.settings.prepDays; S.settings.prepTime = f.settings.prepTime;
  S.v = 2; S.kitchen = {}; for (const k of Object.keys(f)) if (S[k] === undefined) S[k] = f[k];
  for (const k of Object.keys(f.settings)) if (S.settings[k] === undefined) S.settings[k] = f.settings[k];
  autoChores();
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const json = JSON.stringify(S);
    if (A) call('saveState', json); else localStorage.setItem(STORE, json);
    syncReminders(); syncWidget();
  }, 250);
}

// ---------------------------------------------------------------- recipes & costs
const R = id => S.recipes.find(r => r.id === id);
const P = k => S.prices[k] || { name: k, unit: 'pc', pack: 1, packName: 'each', price: 0, shop: 'small', staple: false };
function portionCost(r) { return r.ing.reduce((s, i) => { const p = P(i.k); return s + (p.pack ? i.q / p.pack * p.price : 0); }, 0); }
function videoUrl(r) { return r.video || ('https://www.youtube.com/results?search_query=' + encodeURIComponent('how to cook ' + r.name.replace(/\(.*?\)/g, '') + ' Malawi')); }
function mealCost(id) { if (id === 'out') return S.settings.outCost; const r = R(id); return r ? portionCost(r) * S.settings.people : 0; }
function getMeal(d, slot) { const p = S.plan[key(d)]; return p ? p[slot] : undefined; }
// opts.fresh: cooked on the day, not from a cooking day. opts.mine: picked by hand, so "New plan" keeps it.
function setMeal(d, slot, id, opts = {}) {
  const k = key(d); const p = S.plan[k] = S.plan[k] || {}; p.f = p.f || {}; p.m = p.m || {};
  p[slot] = id || 'skip'; p.f[slot] = !!opts.fresh; p.m[slot] = !!opts.mine; save();
}
function mealName(id) { if (id === 'out') return '🍽️ Buy food / eat out'; if (id === 'skip') return '➖ Skip'; const r = R(id); return r ? r.emoji + ' ' + r.name : '—'; }

// ---------------------------------------------------------------- meal prep windows
function isPrepDay(d) { return S.settings.prepDays.includes(d.getDay()); }
function windowStart(d) { if (!S.settings.prepDays.length) return null; for (let i = 0; i < 7; i++) { const x = addDays(d, -i); if (isPrepDay(x)) return x; } return null; }
function windowEnd(start) { for (let i = 1; i <= 7; i++) { const x = addDays(start, i); if (isPrepDay(x)) return addDays(x, -1); } return addDays(start, 6); }
// Which cooking day is this meal cooked on? Cooking happens in the evening, so a session feeds
// that day's supper up to lunch on the next cooking day.
function sessionDay(d, slot) { return windowStart(isPrepDay(d) && slot !== 'supper' ? addDays(d, -1) : d); }
function covered(d, slot) {
  const id = getMeal(d, slot); const r = R(id); if (!r) return null;
  if (r.bake) { let x = d, n = 0; while (n < r.keeps - 1 && getMeal(addDays(x, -1), slot) === id) { x = addDays(x, -1); n++; } return n ? x : null; }
  if (!r.prep || !S.settings.fridge || (slot !== 'lunch' && slot !== 'supper')) return null;
  if (S.plan[key(d)].f && S.plan[key(d)].f[slot]) return null;
  const ws = sessionDay(d, slot); if (!ws || dayDiff(ws, d) >= Math.min(3, r.keeps)) return null;
  if (ws < today() && !S.prepDone[key(ws)]) return null; // that cooking day was missed: cook it fresh
  return ws;
}
function isReady(d, slot) { const c = covered(d, slot); if (!c) return false; return R(getMeal(d, slot)).bake ? !!(S.cooked[key(c)] || {})[slot] : !!S.prepDone[key(c)]; }
function fromPrep(d, slot) { const c = covered(d, slot); return !!c && (isReady(d, slot) || dayDiff(today(), c) >= 0); }
function prepSession(start) {
  const end = addDays(windowEnd(start), 1); const items = {};
  for (let d = start; d <= end; d = addDays(d, 1)) for (const slot of SLOTS) {
    const r0 = R(getMeal(d, slot)); if (r0 && !r0.bake && covered(d, slot) && key(covered(d, slot)) === key(start)) { const id = getMeal(d, slot); items[id] = (items[id] || 0) + 1; }
  }
  const list = Object.entries(items).map(([id, n]) => ({ r: R(id), n })).sort((a, b) => b.r.mins - a.r.mins);
  const longest = list.length ? list[0].r.mins : 0;
  const total = list.length ? Math.round(longest + list.slice(1).reduce((s, x) => s + x.r.mins * 0.4, 0)) : 0;
  return { start, end, list, portions: list.reduce((s, x) => s + x.n, 0), mins: total };
}
function prepSteps(sess) {
  const steps = [];
  const need = {};
  sess.list.forEach(({ r, n }) => r.ing.forEach(i => { need[i.k] = (need[i.k] || 0) + i.q * n * S.settings.people; }));
  steps.push({ t: 'Get everything out on the counter:\n' + Object.entries(need).map(([k, q]) => '• ' + P(k).name + ' – ' + fmtQty(q, P(k).unit)).join('\n'), small: true });
  sess.list.forEach(({ r, n }, idx) => {
    if (idx > 0) steps.push({ t: 'While that cooks, start the next dish: ' + r.emoji + ' ' + r.name + ' (' + n + ' portions).' });
    else steps.push({ t: 'Start the longest dish first: ' + r.emoji + ' ' + r.name + ' (' + n + ' portions).' });
    r.steps.forEach(s => { if (!s.ns) steps.push({ t: s.t, mins: s.mins, tag: r.name }); });
  });
  steps.push({ t: 'Eat tonight\'s portion. Split the rest into shallow containers so it cools fast, and put it in the fridge within 1 hour.\n\nWhen you eat it later, heat it until it is steaming hot all through.' });
  return steps;
}

// ---------------------------------------------------------------- shopping
// List 0 runs up to the next shopping day (or past it, when that is today or tomorrow). List 1 is the week after.
function shopRange(off) {
  const t = today(); const n = (S.settings.shopDay - t.getDay() + 7) % 7;
  const end0 = addDays(t, n <= 1 ? n + 6 : n - 1);
  return off ? { start: addDays(end0, 7 * (off - 1) + 1), end: addDays(end0, 7 * off) } : { start: t, end: end0 };
}
function needFor(start, end) {
  const need = {};
  for (let d = start; d <= end; d = addDays(d, 1)) for (const slot of SLOTS) {
    const r = R(getMeal(d, slot)); if (!r || (S.cooked[key(d)] || {})[slot]) continue;
    if (key(d) === key(today()) && new Date().getHours() >= { breakfast: 11, lunch: 14, snack: 18, supper: 21 }[slot]) continue; // that meal has passed
    if (!r.bake && isReady(d, slot)) continue;
    r.ing.forEach(x => { need[x.k] = (need[x.k] || 0) + x.q * S.settings.people; });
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
// ---------------------------------------------------------------- what's in my kitchen
function hasIt(k, q) { const h = S.kitchen[k] || 0; return h > 1e-6 && h >= (q || 0) - 1e-6; }
function wantIt(k) { S.manual[k] = (S.kitchen[k] || 0) + P(k).pack; delete S.never[k]; }
function onList(k) { return S.manual[k] > (S.kitchen[k] || 0) + 1e-6; }
// At home some things are counted in bottles or boxes, not litres or teaspoons.
const per = p => p.inv ? p.pack : 1;
const homeQty = k => { const p = P(k); return fmtQty((S.kitchen[k] || 0) / per(p), p.inv || p.unit); };
const stepOf = p => p.inv ? p.pack : p.unit === 'kg' ? Math.min(0.5, p.pack) : 1;
function setQty(k, q) { q = Math.max(0, q); if (q < 1e-6) q = 0; S.kitchen[k] = q; delete S.guess[k]; if (!onList(k)) delete S.manual[k]; }
const priceText = (p, n) => p.price ? (p.paid ? '' : '~') + K(p.price * (n || 1)) : 'Add price';
// Meals with something you never use come off the plan, and the planner fills the gap.
function dropNever() {
  for (const k in S.plan) { const d = parse(k); if (d < today()) continue; const p = S.plan[k]; for (const s of SLOTS) { const r = R(p[s]); if (r && r.ing.some(i => S.never[i.k]) && !(p.m && p.m[s]) && !(S.cooked[k] || {})[s] && !isReady(d, s)) delete p[s]; } }
  ensurePlan();
}
function setHave(k, yes, q) {
  delete S.guess[k]; if (yes) delete S.never[k];
  if (yes) { const n = needFor(today(), shopRange(0).end)[k] || 0; S.kitchen[k] = Math.max(S.kitchen[k] || 0, n, q || 0, P(k).pack); delete S.manual[k]; }
  else { S.kitchen[k] = 0; if (q) S.manual[k] = Math.max(S.manual[k] || 0, q); }
}
function useUp(ing, n) { ing.forEach(i => { S.kitchen[i.k] = Math.max(0, (S.kitchen[i.k] || 0) - i.q * n * S.settings.people); }); }

// ---------------------------------------------------------------- the planner
function baseOf(r) { const h = k => r.ing.some(i => i.k === k); return h('ufa') ? 'nsima' : h('rice') ? 'rice' : (h('spaghetti') || h('macaroni') || h('noodles')) ? 'pasta' : (h('potatoes') || h('sweetpot')) ? 'potato' : ''; }
function protsOf(r) { const h = k => r.ing.some(i => i.k === k); const o = []; if (h('chicken') || h('eggs')) o.push('chicken'); if (h('beef') || h('mince') || h('pork') || h('goat')) o.push('meat'); if (h('usipa')) o.push('fish'); if (h('beans') || h('soya')) o.push('beans'); return o; }
function allowed(r, slot) {
  const s = S.settings; if (!r.meals.includes(slot) || (r.oven && !s.oven)) return false;
  if (r.ing.some(i => S.never[i.k]) || protsOf(r).some(p => !s.prots.includes(p))) return false;
  const b = baseOf(r); return slot === 'breakfast' || slot === 'snack' || !b || s.bases.includes(b);
}
// Pick the dish eaten longest ago, avoiding the same base or protein as the dishes just before it.
function choose(d, slot, test, near = []) {
  const all = S.recipes.filter(r => allowed(r, slot)); let pool = all.filter(test); if (!pool.length) pool = all; if (!pool.length) return null;
  const score = r => {
    let v = Math.random() * 4;
    for (let i = -14; i <= 14; i++) { const p = S.plan[key(addDays(d, i))]; if (p && SLOTS.some(s => p[s] === r.id)) v += (slot === 'breakfast' || slot === 'snack') ? (Math.abs(i) < 2 ? 20 : 2) : Math.max(3, 22 - Math.abs(i)); }
    for (const n of near) if (n) { if (n.id === r.id) v += 100; if (baseOf(n) === baseOf(r)) v += 5; if (protsOf(n).some(p => protsOf(r).includes(p))) v += 4; }
    return v;
  };
  return pool.map(r => [score(r), r]).sort((a, b) => a[0] - b[0])[0][1];
}
const isWork = d => d.getDay() >= 1 && d.getDay() <= 5;
const quickFor = (d, slot) => r => !r.bake && (r.dry ? slot === 'lunch' && isWork(d) : r.mins <= (slot === 'lunch' && isWork(d) ? 30 : 40));
function fillDay(d) {
  const has = s => getMeal(d, s) !== undefined; const we = !isWork(d);
  if (!has('breakfast')) { const r = choose(d, 'breakfast', r => we ? r.weekend : !r.weekend && r.mins <= 15, [R(getMeal(addDays(d, -1), 'breakfast'))]); if (r) setMeal(d, 'breakfast', r.id); }
  if (!has('snack')) {
    // Bake once at the weekend and snack on it for 3 days
    const prev = [1, 2].map(i => R(getMeal(addDays(d, -i), 'snack'))); const wd = d.getDay();
    let r = wd === 6 ? choose(d, 'snack', r => r.bake) : (wd === 0 && prev[0] && prev[0].bake) ? prev[0] : (wd === 1 && prev[0] && prev[0].bake && prev[1] === prev[0]) ? prev[0] : null;
    r = r || choose(d, 'snack', r => !r.bake, prev); if (r) setMeal(d, 'snack', r.id);
  }
  for (const slot of ['lunch', 'supper']) {
    if (has(slot)) continue;
    const ws = S.settings.fridge ? sessionDay(d, slot) : null; let pick = null;
    if (ws && ws >= today() && dayDiff(ws, d) < 3) {
      // One dish for suppers and another for lunches, at most 2 portions of each
      const mates = []; for (let x = ws; x <= d; x = addDays(x, 1)) for (const s of ['lunch', 'supper']) { const c = covered(x, s); if (c && key(c) === key(ws)) mates.push({ s, r: R(getMeal(x, s)) }); }
      const same = mates.filter(m => m.s === slot), other = mates.find(m => m.s !== slot);
      if (same.length === 1) pick = same[0].r;
      else if (!same.length) pick = choose(d, slot, r => r.prep && r.mins <= (isWork(ws) ? 60 : 120), [other && other.r, lastMain(ws)]);
      if (pick && pick.prep) { setMeal(d, slot, pick.id); continue; }
    }
    const lunch = R(getMeal(d, 'lunch')); pick = choose(d, slot, quickFor(d, slot), [lunch, lastMain(d)]);
    if (pick) setMeal(d, slot, pick.id, { fresh: true });
  }
}
function lastMain(d) { return R(getMeal(addDays(d, -1), 'supper')); }
function fillWeek0(ws) { for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if (d >= today()) fillDay(d); } }
// Keeps this week and the next two planned, without being asked.
function ensurePlan() { if (S.settings.fridge === null) return; for (let w = 0; w < 3; w++) { const ws = addDays(weekStart(today()), 7 * w); if (!S.cleared[key(ws)]) fillWeek0(ws); } }
function wipe(from, to) { for (let d = from; d <= to; d = addDays(d, 1)) { const p = S.plan[key(d)]; if (!p || d < today()) continue; for (const s of SLOTS) if (!(p.m && p.m[s]) && !(S.cooked[key(d)] || {})[s] && !isReady(d, s)) delete p[s]; } }
function replan() { wipe(today(), addDays(today(), 28)); ensurePlan(); save(); }
function swapMeal(d, slot) {
  const cur = R(getMeal(d, slot)); const ws = covered(d, slot); const group = [];
  if (ws && !isReady(d, slot)) for (let i = 0; i < 5; i++) { const x = addDays(ws, i); if (cur.bake ? getMeal(x, slot) === cur.id : ['lunch', 'supper'].includes(slot) && getMeal(x, slot) === cur.id && covered(x, slot) && key(covered(x, slot)) === key(ws)) group.push(x); }
  if (!group.length) group.push(d);
  const batch = ws && !isReady(d, slot) && !cur.bake;
  const r = choose(d, slot, x => (!cur || x.id !== cur.id) && (batch ? x.prep && x.mins <= (isWork(ws) ? 60 : 120) : cur && cur.bake ? x.bake : slot === 'breakfast' ? (isWork(d) ? !x.weekend && x.mins <= 15 : true) : slot === 'snack' ? !x.bake : quickFor(d, slot)(x)), [cur]);
  if (!r) return; group.forEach(x => setMeal(x, slot, r.id, { fresh: !batch && slot !== 'snack' })); toast('Changed to ' + r.name + (group.length > 1 ? ' (' + group.length + ' meals)' : ''));
}
function weekMealsCost(ws) { let c = 0, n = 0; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); for (const s of SLOTS) { const id = getMeal(d, s); if (id && id !== 'skip') { c += mealCost(id); n++; } } } return { c, n }; }

// ---------------------------------------------------------------- streak
function cookedOn(d) { const c = S.cooked[key(d)]; return (c && Object.values(c).some(Boolean)) || S.prepDone[key(d)]; }
function streak() { let n = 0; let d = today(); if (!cookedOn(d)) d = addDays(d, -1); while (cookedOn(d) && n < 999) { n++; d = addDays(d, -1); } return n; }
function markCooked(d, slot, v = true) {
  const k = key(d); const r = R(getMeal(d, slot)); const u = k + slot;
  if (r && v && !S.used[u] && !(isReady(d, slot) && !r.bake)) { useUp(r.ing, 1); S.used[u] = 1; }
  if (r && !v && S.used[u]) { r.ing.forEach(i => { S.kitchen[i.k] = (S.kitchen[i.k] || 0) + i.q * S.settings.people; }); delete S.used[u]; }
 S.cooked[k] = S.cooked[k] || {}; S.cooked[k][slot] = v; save(); }

// ---------------------------------------------------------------- pictures
function vidId(u) { const m = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; }
function pic(r, big) {
  const id = vidId(r.video); const src = r.thumb && r.thumb.startsWith('data:image/') ? r.thumb : id ? `https://i.ytimg.com/vi/${id}/${big ? 'hqdefault' : 'mqdefault'}.jpg` : '';
  return `<div class="${big ? 'hero-pic' : 'pic'}"><span>${esc(r.emoji)}</span>${src ? `<img src="${src}" alt="" onerror="this.remove()">` : ''}</div>`;
}
// ---------------------------------------------------------------- start times
const mm = t => { const [h, m] = hm(t); return h * 60 + m; };
const clock = m => { m = Math.max(0, Math.min(1439, m)); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
// When does a work-day lunch box that isn't left over from a cooking day get made?
function lunchWhen(d) { const r = R(getMeal(d, 'lunch')); return !r ? '' : fromPrep(d, 'lunch') ? 'packed' : (r.mins <= 30 || !S.settings.fridge) ? 'morning' : 'night'; }
// Everything in one day, in time order: meals, cooking, packing, shopping and chores.
function dayPlan(d) {
  const s = S.settings, out = [], dk = key(d), nx = addDays(d, 1), work = isWork(d); const id = x => getMeal(d, x), r = x => R(getMeal(d, x));
  const put = (a, mins, o) => { mins = Math.ceil(mins / 5) * 5; out.push({ a, b: a + mins, ...o }); return a + mins; };
  const meal = (slot, a, mins, note) => put(a, mins, { type: 'meal', slot, id: id(slot), note });
  const bf = r('breakfast'); const up = n => Math.ceil(n / 5) * 5; const bfAt = (work ? mm(s.leave) - 20 : mm(s.eatBW)) - (bf ? up(bf.mins) : 0);
  if (bf) meal('breakfast', bfAt, bf.mins, 'cook'); else if (id('breakfast') === 'out') meal('breakfast', bfAt, 0, '');
  const lu = r('lunch');
  if (work) {
    put(mm(s.leave), 0, { type: 'leave', emoji: '🚪', text: 'Leave for work', sub: lu ? 'Take your lunch box' : '' });
    if (lu && lunchWhen(d) === 'morning') put(bfAt - up(lu.mins), lu.mins, { type: 'make', emoji: '🍱', text: 'Make your lunch box: ' + lu.name, rid: lu.id, slot: 'lunch' });
    if (id('lunch') && id('lunch') !== 'skip') meal('lunch', 720, 0, 'at work');
  } else if (lu) { const ready = isReady(d, 'lunch') || fromPrep(d, 'lunch'); const n = ready ? 10 : up(lu.mins); meal('lunch', mm(s.eatLW) - n, n + 30, ready ? 'heat' : 'cook'); }
  else if (id('lunch') === 'out') meal('lunch', mm(s.eatLW), 30, '');
  const sn = r('snack'); if (sn) { if (sn.bake && !covered(d, 'snack')) meal('snack', mm(s.bakeTime), sn.mins, 'cook'); else meal('snack', work ? 600 : 945, 0, sn.bake ? 'made' : ''); }
  if (d.getDay() === s.shopDay) put(mm(s.shopTime), 90, { type: 'shop', emoji: '🛒', text: 'Food shopping' });
  // evening
  const sess = isPrepDay(d) && s.fridge ? prepSession(d) : null; const su = r('supper'); let free = mm(s.cookTime);
  const cs = covered(d, 'supper');
  if (sess && sess.portions) { free = put(mm(s.prepTime), sess.mins, { type: 'cook', emoji: '🍲', text: 'Cook ' + sess.portions + ' meals: ' + sess.list.map(x => x.r.name).join(', '), dk }); }
  if (su) {
    const today0 = cs && key(cs) === dk; const ready = !today0 && fromPrep(d, 'supper'); const n = today0 ? 0 : ready ? 10 : su.mins;
    free = meal('supper', Math.max(free, mm(s.cookTime)), n, today0 ? 'fresh' : ready ? 'heat' : 'cook') + 30;
  } else if (id('supper') === 'out') free = meal('supper', Math.max(free, 1110), 30, '');
  const nl = R(getMeal(nx, 'lunch'));
  if (nl && isWork(nx) && lunchWhen(nx) === 'night') free = put(free, nl.mins, { type: 'make', emoji: '🍱', text: "Cook tomorrow's lunch box: " + nl.name, rid: nl.id });
  // chores fit into the gaps: weekend mornings, or after supper on work days. Dishes always come after supper.
  const chores = key(d) === key(today()) ? choresToday() : choresOn(d);
  const fit = (from, n) => { let a = from; for (let again = true; again;) { again = false; for (const o of out) if (o.b > o.a && a < o.b && a + n > o.a) { a = o.b; again = true; } } return a; };
  chores.filter(c => c.time).forEach(c => put(mm(c.time), c.mins, { type: 'chore', c }));
  const tasks = tasksOn(d); tasks.filter(x => x.time && x.date === dk).forEach(x => put(mm(x.time), x.mins, { type: 'task', x }));
  chores.filter(c => !c.time && c.id === 'dishes').forEach(c => put(fit(free, c.mins), c.mins, { type: 'chore', c }));
  chores.filter(c => !c.time && c.id !== 'dishes').sort((a, b) => (work ? a.mins - b.mins : b.mins - a.mins)).forEach(c => put(fit(work ? free : mm(s.choreStart), c.mins), c.mins, { type: 'chore', c }));
  tasks.filter(x => !x.time || x.date !== dk).forEach(x => put(fit(work ? free : mm(s.choreStart), x.mins), x.mins, { type: 'task', x }));
  if (nl && isWork(nx) && lunchWhen(nx) === 'packed') put(fit(Math.max(mm(s.packTime), free), 5), 5, { type: 'pack', emoji: '🍱', text: "Pack tomorrow's lunch box: " + nl.name, rid: nl.id });
  const nights = nightJobs(d); if (nights.length) put(mm(s.nightTime), 0, { type: 'night', emoji: '🌙', text: nights.join(' ') });
  return out.sort((x, y) => x.a - y.a || x.b - y.b);
}
function nightJobs(d) {
  const nx = addDays(d, 1), n = new Set(); if (isPrepDay(nx)) prepSession(nx).list.forEach(x => x.r.night && n.add(x.r.night));
  for (const sl of SLOTS) { const r = R(getMeal(nx, sl)); if (r && r.night && !covered(nx, sl) && !(sl === 'lunch' && lunchWhen(nx) === 'night')) n.add(r.night); } return [...n];
}
const choreAt = (d, id) => { const o = dayPlan(d).find(x => x.type === 'chore' && x.c.id === id); return o ? clock(o.a) : ''; };
// One-off things you add yourself. Unfinished ones move to today.
function tasksOn(d) { const dk = key(d), tk = key(today()); return S.tasks.filter(x => x.date === dk ? !(dk < tk && !x.done) : dk === tk && x.date < dk && (!x.done || x.done === dk)); }
const uidOf = o => o.type === 'meal' ? 'meal:' + o.slot : o.type === 'chore' ? 'chore:' + o.c.id : o.type === 'task' ? 'task:' + o.x.id : o.type === 'make' && !o.slot ? 'makenight' : o.type;
const KEEP = ['chore', 'task', 'shop', 'cook', 'pack', 'night']; // still worth doing when late
function isDone(d, o) {
  const dk = key(d);
  if (o.type === 'meal') return !!(S.cooked[dk] || {})[o.slot];
  if (o.type === 'chore') return choreDoneOn(o.c, d);
  if (o.type === 'task') return !!o.x.done;
  if (o.type === 'cook') return !!S.prepDone[dk];
  return !!(S.ticks[dk] || {})[uidOf(o)];
}
// The one place that marks anything as done, from the app or from the widget.
function setDone(dk, u, v) {
  const [type, id] = [u.split(':')[0], u.split(':').slice(1).join(':')];
  if (type === 'meal') markCooked(parse(dk), id, v);
  else if (type === 'chore') { S.choreDone[dk] = S.choreDone[dk] || {}; S.choreDone[dk][id] = v; }
  else if (type === 'task') { const x = S.tasks.find(t => t.id === id); if (x) x.done = v ? dk : ''; }
  else if (type === 'cook') { if (v) finishPrep(dk); else unPrep(dk); }
  else { S.ticks[dk] = S.ticks[dk] || {}; S.ticks[dk][type] = v; }
  save();
}
// Everything shown about one line of the day, used by the Today page and the widget.
function describe(d, o) {
  const range = o.b > o.a + 2 ? clock(o.a) + ' to ' + clock(o.b) : '';
  if (o.type === 'meal') { const r = R(o.id); return { name: r ? r.name : mealName(o.id), emoji: r ? r.emoji : '🍽️', r, sub: slotLabel(o.slot, d) + ({ cook: ` · start cooking, ${r ? r.mins : 0} min`, heat: ' · already cooked, just heat it', fresh: ' · eat, straight from the pot', 'at work': ' · eat at work', made: ' · already baked' }[o.note] || '') }; }
  if (o.type === 'chore') return { name: o.c.name, emoji: o.c.emoji, sub: 'Chore · ' + range + (o.c.late ? ' · missed on ' + o.c.late : '') };
  if (o.type === 'task') return { name: o.x.name, emoji: o.x.emoji, sub: 'Task · ' + range + (o.x.date < key(d) ? ' · from ' + nice(parse(o.x.date)) : '') };
  if (o.type === 'shop') { const off = dayDiff(today(), d); const sl = off >= 0 && off <= 7 ? shopList(off <= 1 ? 0 : 1) : null; return { name: o.text, emoji: o.emoji, sub: sl ? sl.buying.length + ' things, about ' + K(sl.total) : range }; }
  return { name: o.text, emoji: o.emoji, sub: o.type === 'leave' ? o.sub : o.type === 'pack' ? 'From the fridge' : o.type === 'night' ? 'For tomorrow' : range };
}
const nowMins = () => new Date().getHours() * 60 + new Date().getMinutes();
function vRow(d, o) {
  const dk = key(d), isT = dk === key(today()), now = nowMins(), x = describe(d, o), done = isDone(d, o), u = uidOf(o);
  const open = x.r ? `data-act="recipe" data-id="${x.r.id}"` : o.rid ? `data-act="recipe" data-id="${o.rid}"` : o.type === 'shop' ? 'data-tab="shop"' : o.type === 'task' ? `data-act="task" data-id="${o.x.id}"` : o.type === 'chore' ? (isT && !done ? `data-act="choreTimer" data-id="${o.c.id}"` : `data-act="editChore" data-id="${o.c.id}"`) : o.type === 'cook' && isT && !done ? `data-act="prep" data-k="${dk}"` : '';
  const late = isT && !done && KEEP.includes(o.type) && o.b < now;
  return `<div class="tl ${done ? 'done' : ''} ${isT && !done && o.b > o.a && now >= o.a && now < o.b ? 'now' : ''}"><div class="tm ${late ? 'late' : ''}">${clock(o.a)}</div>${x.r ? pic(x.r) : `<div class="tic">${esc(x.emoji)}</div>`}<div class="grow" ${open}><div class="nm">${esc(x.name)}</div><div class="small muted">${late ? '<b class="late">Late</b> · ' : ''}${esc(x.sub)}</div></div>${isT && o.type !== 'leave' && o.id !== 'skip' ? `<button class="check ${done ? 'on' : ''}" data-act="done" data-d="${dk}" data-u="${esc(u)}" aria-label="Done">${done ? '✓' : ''}</button>` : ''}</div>`;
}
function vTimeline(d) {
  const items = dayPlan(d); if (!items.length) return '<div class="card empty-state">Nothing planned for this day.</div>';
  if (key(d) !== key(today())) return `<div class="card">${items.map(o => vRow(d, o)).join('')}</div>`;
  // Finished things and meals that have passed fold away, so the list starts at now
  const now = nowMins(); const past = o => isDone(d, o) || (!KEEP.includes(o.type) && Math.max(o.b, o.a + 60) < now);
  const gone = items.filter(past), left = items.filter(o => !past(o));
  return `<div class="card">${gone.length ? `<button class="btn ghost sm wide" data-act="early">${ui.early ? 'Hide' : 'Show'} finished and earlier (${gone.length})</button>${ui.early ? gone.map(o => vRow(d, o)).join('') : ''}` : ''}${left.map(o => vRow(d, o)).join('') || '<div class="empty-state">All done for today 🎉</div>'}</div>`;
}
// The single thing to do now: what is running, else what comes next, else what is late.
function rightNow() {
  const t = today(), now = nowMins(); const l = dayPlan(t).filter(o => o.type !== 'leave' && o.id !== 'skip' && !isDone(t, o));
  return l.find(o => o.a <= now && now < Math.max(o.b, o.a + 30)) || l.find(o => o.a > now) || l.find(o => KEEP.includes(o.type)) || null;
}
function vNow() {
  const t = today(), dk = key(t), o = rightNow(); if (!o) return '';
  const x = describe(t, o), now = nowMins(), r = x.r || R(o.rid); const wait = o.a - now;
  const when = wait > 0 ? (wait < 60 ? `IN ${wait} MIN` : 'NEXT') + ' · ' + clock(o.a) : now < Math.max(o.b, o.a + 30) ? 'NOW · ' + clock(o.a) : 'STILL TO DO · ' + clock(o.a);
  const done = `<button class="btn wide" data-act="done" data-d="${dk}" data-u="${esc(uidOf(o))}">✓ Done</button>`;
  let sub = x.sub, btn = done;
  if (o.type === 'meal' && o.note === 'cook') { sub = 'First tiny step: ' + (r.first || r.steps[0].t); btn = `<button class="btn wide" data-act="cook" data-id="${r.id}" data-d="${dk}" data-s="${o.slot}">▶ Just do step 1</button>`; }
  else if (o.type === 'cook') { sub = 'You only have to do step 1.'; btn = `<button class="btn wide" data-act="prep" data-k="${dk}">▶ Start cooking</button>`; }
  else if (o.type === 'make' && o.slot) btn = `<button class="btn wide" data-act="cookOnly" data-id="${o.rid}">▶ Start</button>`;
  else if (o.type === 'chore') btn = `<button class="btn wide" data-act="choreTimer" data-id="${o.c.id}">▶ Just do 5 minutes</button>`;
  else if (o.type === 'shop') btn = `<button class="btn wide" data-tab="shop">Open my list</button>`;
  return `<div class="card hero"><div class="row">${r ? `<div data-act="recipe" data-id="${r.id}">${pic(r)}</div>` : `<div style="font-size:34px">${esc(x.emoji)}</div>`}<div class="grow"><div class="small muted">${when}</div><div class="big">${esc(x.name)}</div></div></div><div class="small muted" style="margin:8px 0 10px">${esc(sub)}</div>${btn}</div>`;
}
// ---------------------------------------------------------------- home screen widget
function syncWidget() {
  if (!A || S.settings.fridge === null) return; const out = [];
  for (let i = 0; i < 14; i++) { const d = addDays(today(), i), dk = key(d); for (const o of dayPlan(d)) { if (o.id === 'skip') continue; const x = describe(d, o); out.push({ d: dk, u: uidOf(o), at: at(d, clock(o.a)).getTime(), end: at(d, clock(Math.max(o.b, o.a))).getTime(), t: clock(o.a), n: x.emoji + ' ' + x.name, s: x.sub, k: KEEP.includes(o.type), c: o.type !== 'leave', done: isDone(d, o) }); } }
  call('widget', JSON.stringify(out));
}
// Things ticked on the widget while the app was closed
function takeTicks() { let l; try { l = JSON.parse(call('takeTicks') || '[]'); } catch (e) { return; } l.forEach(x => setDone(x.d, x.u, x.v)); }
function taskSheet(id) {
  const x = S.tasks.find(t => t.id === id) || { id: '', name: '', emoji: '📌', date: ui.day || key(today()), time: '', mins: 30 };
  sheet(`<h3>${id ? 'Edit task' : 'Add to my day'}</h3>
   <div class="row"><input id="tEmoji" value="${esc(x.emoji)}" style="width:64px;text-align:center;font-size:22px"><input id="tName" value="${esc(x.name)}" placeholder="e.g. Study, church, call mum"></div>
   <label class="f">Day</label><input id="tDate" type="date" value="${x.date}">
   <div class="row"><div class="grow"><label class="f">Start time (empty: app picks)</label><input id="tTime" type="time" value="${x.time}"></div><div class="grow"><label class="f">Minutes</label><input id="tMins" type="number" inputmode="numeric" value="${x.mins}"></div></div>
   <button class="btn wide" style="margin-top:14px" data-act="saveTask" data-id="${x.id}">Save</button>
   ${id ? `<button class="btn danger wide" data-act="delTask" data-id="${id}">Delete task</button>` : `<button class="btn ghost wide" data-act="editChore">It repeats every week</button>`}`);
}
// ---------------------------------------------------------------- UI state
const ui = { tab: 'today', day: '', mealView: 'week', weekOff: 0, shopView: 'now', recipeQ: '', choreView: 'today' };
function setTab(t) { ui.tab = t; ui.day = ''; render(); window.scrollTo(0, 0); }

function render() {
  ensurePlan();
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
  const titles = { today: 'Today', meals: 'Meals', shop: 'Shopping', chores: 'Chores', money: 'Food money' };
  $('#title').textContent = titles[ui.tab];
  $('#main').innerHTML = ({ today: vToday, meals: vMeals, shop: vShop, chores: vChores, money: vMoney })[ui.tab]();
}

// ---------------------------------------------------------------- TODAY
const choreDoneOn = (c, d) => !!(S.choreDone[key(d)] || {})[c.id];
// Weekly chores you missed in the last 3 days come back today.
function choresToday() {
  const t = today(); const list = choresOn(t);
  for (const c of S.chores) if (c.days.length < 7 && !list.includes(c)) for (let i = 1; i <= 3; i++) { const d = addDays(t, -i); if (!c.days.includes(d.getDay()) || (c.since && key(d) < c.since)) continue; let done = false; for (let j = 1; j <= i; j++) done = done || choreDoneOn(c, addDays(t, -j)); if (!done) list.push({ ...c, late: DAYS[d.getDay()] }); break; }
  return list;
}
// Spreads weekly chores over the week: long ones at the weekend, little on cooking days.
function autoChores() {
  const load = [0, 1, 2, 3, 4, 5, 6].map(i => (S.settings.prepDays.includes(i) ? 35 : 0)); const t = key(today());
  if (S.settings.fridge === false) S.chores = S.chores.filter(c => c.id !== 'fridge');
  S.chores.forEach(c => { c.since = t; if (c.mine || c.days.length === 7) c.days.forEach(d => { load[d] += c.mins; }); });
  S.chores.filter(c => !c.mine && c.days.length < 7).sort((a, b) => b.mins - a.mins).forEach(c => {
    const n = c.days.length, days = [];
    while (days.length < n) { const best = [0, 1, 2, 3, 4, 5, 6].filter(d => !days.includes(d)).map(d => [load[d] + (c.mins >= 40 && d >= 1 && d <= 5 ? 80 : 0) + (days.some(x => Math.min((d - x + 7) % 7, (x - d + 7) % 7) < Math.floor(7 / n)) ? 60 : 0), d]).sort((a, b) => a[0] - b[0])[0][1]; days.push(best); load[best] += c.mins; }
    c.days = days.sort();
  });
}
function choresOn(d) { return S.chores.filter(c => c.days.includes(d.getDay())); }
function vToday() {
  const t = today(); const hour = new Date().getHours();
  const hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  let h = `<div class="muted small" style="margin:2px 4px">${DAYS_LONG[t.getDay()]} ${t.getDate()} ${MONTHS[t.getMonth()]}</div>`;
  h += `<div class="big" style="margin:2px 4px 8px">${hi}, ${esc(S.settings.name)} 👋</div>`;
  if (ui.day && ui.day <= key(t)) ui.day = '';
  h += `<div class="days">${Array.from({ length: 14 }, (_, i) => { const d = addDays(t, i), k = key(d); return `<button class="${(ui.day || key(t)) === k ? 'on' : ''}" data-act="day" data-k="${k}"><small>${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[d.getDay()]}</small><b>${d.getDate()}</b></button>`; }).join('')}</div>`;
  if (ui.day) {
    const d = parse(ui.day);
    return h + `<div class="section-t">${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${isPrepDay(d) ? ' · cooking day' : ''}</div>` + vTimeline(d) + `<button class="btn alt wide" data-act="task">+ Add to this day</button><button class="btn ghost wide" data-act="dayMeals" data-k="${ui.day}">Change these meals</button>`;
  }

  const items = dayPlan(t).filter(o => o.type !== 'leave' && o.id !== 'skip'); const dn = items.filter(o => isDone(t, o)).length;
  h += vNow() + `<div class="row" style="margin:14px 6px 0"><div class="grow small muted"><b>${dn} of ${items.length}</b> done today</div></div><div class="bar"><i style="width:${items.length ? Math.round(dn / items.length * 100) : 0}%"></i></div>` + vTimeline(t);
  if (!SLOTS.some(x => getMeal(t, x))) h += `<div class="tip">No meals planned. You cleared this week. Go to <b>Meals</b> and tap <b>New plan</b>.</div>`;
  h += `<button class="btn alt wide" data-act="task">+ Add to my day</button>`;
  if (call('canPin') && !S.settings.pinHidden) h += `<div class="card"><div class="row"><div class="grow"><b>See your day on the home screen</b><div class="small muted">Add the widget and tick things off without opening the app.</div></div></div><div class="row" style="margin-top:10px"><button class="btn grow" data-act="pin">Add widget</button><button class="btn ghost" data-act="hidePin">Not now</button></div></div>`;

  // Just 5 minutes
  h += `<div class="card"><h2>Can't get started?</h2><div class="muted small" style="margin-bottom:10px">Set a 5-minute timer and do anything small: wash 3 dishes, chop 1 onion, wipe the counter. Stop after 5 minutes if you want.</div>
    <button class="btn orange wide" data-act="five">⏱ Just 5 minutes</button></div>`;

  const st = streak();
  h += `<div class="card row"><div class="emoji">🔥</div><div class="grow"><b>${st} day${st === 1 ? '' : 's'}</b> of cooking at home in a row<div class="small muted">Tick meals as you eat them to keep it going.</div></div></div>`;
  return h;
}

// ---------------------------------------------------------------- MEALS
function vMeals() {
  let h = `<div class="seg"><button class="${ui.mealView === 'week' ? 'on' : ''}" data-act="mealView" data-v="week">Week plan</button><button class="${ui.mealView === 'recipes' ? 'on' : ''}" data-act="mealView" data-v="recipes">Recipes</button></div>`;
  return h + (ui.mealView === 'week' ? vWeek() : vRecipes());
}
function vWeek() {
  const ws = addDays(weekStart(today()), 7 * ui.weekOff); const we = addDays(ws, 6);
  const mc = weekMealsCost(ws);
  let h = `<div class="row" style="margin:8px 0"><button class="iconbtn" data-act="week" data-n="-1">‹</button><div class="grow" style="text-align:center"><b>${nice(ws)} – ${nice(we)}</b><div class="small muted">${mc.n} meals planned · about ${K(mc.c)}</div></div><button class="iconbtn" data-act="week" data-n="1">›</button></div>`;
  h += `<div class="row" style="margin-bottom:6px"><button class="btn grow" data-act="fill">✨ New plan</button><button class="btn alt" data-act="prefs">My food</button><button class="btn ghost" data-act="clearWeek">Clear</button></div>`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i); const isT = key(d) === key(today());
    if (d < today() && !SLOTS.some(x => getMeal(d, x))) continue;
    h += `<div class="card day ${isT ? 'today' : ''}" data-day="${key(d)}" style="scroll-margin-top:70px"><div class="row"><b class="grow">${DAYS_LONG[d.getDay()]} ${d.getDate()}${isT ? ' · today' : ''}</b>${isPrepDay(d) ? '<span class="pill o">🍲 Cook ' + S.settings.prepTime + '</span>' : ''}${d.getDay() === S.settings.shopDay ? ' <span class="pill">🛒 Shop</span>' : ''}</div>`;
    for (const s of SLOTS) {
      const id = getMeal(d, s); const cov = covered(d, s);
      const r = R(id); const past = d < today();
      h += `<div class="slot">${r ? `<div data-act="recipe" data-id="${r.id}">${pic(r)}</div>` : ''}<div class="meal ${id ? '' : 'empty'}" data-act="pick" data-d="${key(d)}" data-s="${s}"><div class="small muted">${slotLabel(s, d)}${cov && key(cov) !== key(d) ? ` · made ${DAYS[cov.getDay()]}` : ''}${(o => o ? ' · start ' + clock(o.a) : '')(dayPlan(d).find(o => o.type === 'meal' && o.slot === s && o.note === 'cook'))}</div>${id ? esc(r ? r.name : mealName(id)) : '+ add'}</div>${r && !past ? `<button class="iconbtn" data-act="swap" data-d="${key(d)}" data-s="${s}" aria-label="Swap this meal">↻</button>` : ''}</div>`;
    }
    h += `</div>`;
  }
  return h;
}
function vRecipes() {
  const q = ui.recipeQ.toLowerCase();
  const list = S.recipes.filter(r => !q || r.name.toLowerCase().includes(q));
  let h = `<div class="row" style="margin:8px 0"><input id="rq" placeholder="Search recipes" value="${esc(ui.recipeQ)}"><button class="btn" style="white-space:nowrap" data-act="newRecipe">+ New</button></div><button class="btn orange wide" data-act="addVideo">▶ Add a recipe from a video</button>`;
  const main = r => !r.meals.includes('breakfast') && !r.meals.includes('snack'); const ok = r => allowed(r, r.meals[0]);
  const groups = [['Breakfast', r => r.meals.includes('breakfast')], ['Lunch box and supper', r => main(r) && ok(r)], ['Snacks', r => r.meals.includes('snack')], ['Not used in your plans', r => main(r) && !ok(r)]];
  for (const [g, f] of groups) {
    const rs = list.filter(f); if (!rs.length) continue;
    h += `<div class="section-t">${g}</div><div class="card list">` + rs.map(r => `<div class="item" data-act="recipe" data-id="${r.id}">${pic(r)}<div class="grow"><div>${esc(r.name)}</div><div class="small muted">${r.mins} min · ${K(portionCost(r))} per meal ${r.prep ? '· <span class="pill o">prep ahead</span>' : ''}</div></div><div class="muted">›</div></div>`).join('') + `</div>`;
  }
  if (!list.length) h += `<div class="empty-state">No recipes match.</div>`;
  return h;
}
function fillWeek() {
  const ws = addDays(weekStart(today()), 7 * ui.weekOff); delete S.cleared[key(ws)];
  wipe(ws, addDays(ws, 6)); fillWeek0(ws); save(); render(); toast('New plan ready. Meals you picked yourself stayed.');
}

// ---------------------------------------------------------------- SHOP
function vShop() {
  const seg = [['now', 'This shop'], ['next', 'Next week'], ['kitchen', 'At home']];
  const h = `<div class="seg">${seg.map(([v, n]) => `<button class="${ui.shopView === v ? 'on' : ''}" data-act="shopView" data-v="${v}">${n}</button>`).join('')}</div>`;
  return h + (ui.shopView === 'kitchen' ? vKitchen() : vList(ui.shopView === 'next' ? 1 : 0));
}
function vKitchen() {
  const all = Object.entries(S.prices).sort((a, b) => a[1].name.localeCompare(b[1].name)); const ask = Object.keys(S.guess).filter(k => hasIt(k)).length;
  const row = ([k, p]) => {
    const have = hasIt(k), want = onList(k); const sub = [p.keep ? '' : have ? (S.guess[k] ? 'about ' : '') + homeQty(k) : want ? '' : 'none', want ? 'on your list' : ''].filter(Boolean).join(' · ');
    return `<div class="item"><div class="grow" role="button" data-act="item" data-k="${k}">${esc(p.name)}${sub ? `<div class="small ${want ? 'late' : 'muted'}">${sub}</div>` : ''}</div>` +
      (have && p.keep ? `<button class="btn ghost sm" data-act="item" data-k="${k}">✓ Have</button>` : have && S.guess[k] ? `<button class="btn alt sm" data-act="item" data-k="${k}">How much?</button>`
        : have ? `<div class="yn"><button data-act="less" data-k="${k}" aria-label="Less ${esc(p.name)}">−</button><button data-act="more" data-k="${k}" aria-label="More ${esc(p.name)}">+</button></div>`
          : `<div class="yn"><button data-act="item" data-k="${k}">Have</button><button class="${want ? 'no' : ''}" data-act="want" data-k="${k}">${want ? 'On list' : 'Need'}</button></div>`) + `</div>`; };
  let h = `<div class="card"><div class="big">${all.filter(([k]) => hasIt(k)).length} things at home</div><div class="small muted">Amounts go down by themselves when you mark meals as cooked. For the rest, tap − when you finish one. When it runs out it goes on your shopping list.</div>${ask ? `<div class="small late" style="margin-top:6px">${ask} amounts are my guess. Tap “How much?” to fix them.</div>` : ''}</div>`;
  CATS.forEach((c, n) => {
    const l = all.filter(([k]) => !S.never[k] && (CAT_OF[k] === undefined ? CATS.length - 1 : CAT_OF[k]) === n); if (!l.length) return;
    const open = ui.cat === n; l.sort((a, b) => hasIt(b[0]) - hasIt(a[0]));
    h += `<div class="card list"><button class="row" style="width:100%;text-align:left;min-height:32px" data-act="cat" data-n="${n}" aria-expanded="${open}"><b class="grow">${c}</b><span class="small muted">${l.filter(([k]) => hasIt(k)).length} of ${l.length} ${open ? '▴' : '▾'}</span></button>${open ? l.map(row).join('') : ''}</div>`;
  });
  const nv = all.filter(([k]) => S.never[k]);
  if (nv.length) h += `<div class="section-t">Things I don't buy</div><div class="card"><div class="small muted" style="margin-bottom:8px">The plan leaves these out. Tap one to bring it back.</div><div class="chips">${nv.map(([k, p]) => `<button class="chip" data-act="unnever" data-k="${k}">${esc(p.name)}</button>`).join('')}</div></div>`;
  return h + `<button class="btn alt wide" data-act="newIng2">+ Add something else</button>`;
}
function vList(off) {
  const sl = shopList(off);
  let h = `<div class="card"><div class="row"><div class="grow"><b>${nice(sl.start)} – ${nice(sl.end)}</b><div class="small muted">${sl.buying.length} things to buy</div></div><div style="text-align:right"><div class="big">${K(sl.total)}</div><div class="small muted">${off ? 'estimate' : 'in basket ' + K(sl.ticked)}</div></div></div>${sl.buying.some(i => !i.p.price) ? '<div class="small muted" style="margin-top:6px">' + sl.buying.filter(i => !i.p.price).length + ' things have no price yet, so the real total is higher.</div>' : ''}</div>`;
  if (!off && !Object.keys(S.kitchen).length) h += `<div class="card hero"><div class="big">What do you already have?</div><div class="small muted" style="margin:4px 0 10px">Tick it once and the app remembers. Your list gets shorter and cheaper.</div><button class="btn wide" data-act="shopView" data-v="kitchen">Check my kitchen</button></div>`;
  const row = i => { const on = !!i.bought;
    return `<div class="item ${on ? 'done' : ''}">${off ? '' : `<button class="check ${on ? 'on' : ''}" data-act="tick" data-k="${i.k}" aria-label="In basket">${on ? '✓' : ''}</button>`}<div class="grow">${esc(i.p.name)}<div class="small muted">${esc(packText(i))}${i.p.home ? '' : ' · need ' + fmtQty(i.q, i.p.unit)}${i.have > 0 && !on ? ', have ' + fmtQty(i.have, i.p.unit) : ''}${i.p.at ? ' · ' + esc(i.p.at) : ''}</div></div>
      <button class="price small" data-act="price" data-k="${i.k}">${priceText(i.p, i.packs)} ✎</button>${off || on ? '' : `<button class="btn alt sm" data-act="have" data-k="${i.k}">Have it</button>`}</div>`; };
  const home = sl.buying.filter(i => i.p.home), big = sl.buying.filter(i => !i.p.home && i.p.shop === 'big'), small = sl.buying.filter(i => !i.p.home && i.p.shop !== 'big');
  if (big.length) h += `<div class="section-t">🏬 Big shop (Chipiku / Sana) · ${K(big.reduce((s, i) => s + i.cost, 0))}</div><div class="card list">${big.map(row).join('')}</div>`;
  if (small.length) h += `<div class="section-t">🏪 Small shop / market · ${K(small.reduce((s, i) => s + i.cost, 0))}</div><div class="card list">${small.map(row).join('')}</div>`;
  if (home.length) h += `<div class="section-t">🧼 Cleaning, bathroom and house${home.some(i => i.cost) ? ' · ' + K(home.reduce((s, i) => s + i.cost, 0)) : ''}</div><div class="card list">${home.map(row).join('')}</div>`;
  if (off) return h + `<div class="small muted" style="margin:8px 4px">This is a look ahead. It moves to your shopping list when the time comes.</div>`;
  if (sl.extras.length) h += `<div class="section-t">➕ Extras</div><div class="card list">` + sl.extras.map(e => `<div class="item ${e.done ? 'done' : ''}"><button class="check ${e.done ? 'on' : ''}" data-act="tickX" data-id="${e.id}">${e.done ? '✓' : ''}</button><div class="grow">${esc(e.name)}</div><span class="price small">${K(e.price)}</span><button class="btn ghost sm" data-act="delX" data-id="${e.id}">✕</button></div>`).join('') + `</div>`;
  h += `<div class="row" style="margin:8px 0"><input id="xname" placeholder="Add something else (e.g. soap)"><input id="xprice" type="number" inputmode="numeric" placeholder="K" style="width:90px"><button class="btn" data-act="addX">Add</button></div>`;
  const got = sl.items.filter(i => !i.short && !i.bought);
  if (got.length) h += `<div class="section-t">✓ Already at home (tap if it's finished)</div><div class="card"><div class="chips">${got.map(i => `<button class="chip" data-act="dont" data-k="${i.k}">${esc(i.p.name)}</button>`).join('')}</div></div>`;
  h += `<div class="row" style="margin:14px 0"><button class="btn alt grow" data-act="shareList">Share list</button><button class="btn orange grow" data-act="doneShop">Done shopping</button></div>`;
  return h + `<div class="small muted" style="margin:0 4px 10px">A price with ~ is a guess. The others are what you really paid. Tap a price to change it.</div>`;
}
function packText(i) {
  const p = i.p;
  if (p.packName === 'each') return String(i.packs);
  if (p.pack === 1 && /^(head|bunch|loaf|1 kg|1 L)$/.test(p.packName)) return fmtQty(i.packs, p.unit);
  return i.packs + ' × ' + p.packName;
}
function shareText() {
  const sl = shopList(0);
  const line = i => '☐ ' + i.p.name + ' – ' + packText(i);
  let t = '🛒 Shopping list (' + nice(sl.start) + ' – ' + nice(sl.end) + ')\n';
  const big = sl.buying.filter(i => i.p.shop === 'big'), small = sl.buying.filter(i => i.p.shop !== 'big');
  if (big.length) t += '\nBig shop:\n' + big.map(line).join('\n');
  if (small.length) t += '\n\nSmall shop / market:\n' + small.map(line).join('\n');
  if (sl.extras.length) t += '\n\nExtras:\n' + sl.extras.map(e => '☐ ' + e.name).join('\n');
  return t + '\n\nAbout ' + K(sl.total);
}

// ---------------------------------------------------------------- CHORES
function vChores() {
  let h = `<div class="seg"><button class="${ui.choreView === 'today' ? 'on' : ''}" data-act="choreView" data-v="today">Today</button><button class="${ui.choreView === 'week' ? 'on' : ''}" data-act="choreView" data-v="week">This week</button><button class="${ui.choreView === 'all' ? 'on' : ''}" data-act="choreView" data-v="all">Edit chores</button></div>`;
  const t = today();
  if (ui.choreView === 'today') {
    const ch = choresToday(); const dn = S.choreDone[key(t)] || {};
    const when = Object.fromEntries(dayPlan(t).filter(o => o.type === 'chore').map(o => [o.c.id, o])); ch.sort((a, b) => when[a.id].a - when[b.id].a);
    const left = ch.filter(c => !dn[c.id]);
    h += `<div class="card"><div class="big">${left.length ? left.length + ' to do today' : 'All done today 🎉'}</div><div class="small muted">About ${left.reduce((s, c) => s + c.mins, 0)} minutes in total</div></div>`;
    if (left.length) h += `<button class="btn orange wide" data-act="choreTimer" data-id="${left.sort((a, b) => a.mins - b.mins)[0].id}">▶ Start with the quickest one</button>`;
    h += `<div class="card list">` + (ch.length ? ch.map(c => `<div class="item ${dn[c.id] ? 'done' : ''}"><div class="emoji">${c.emoji}</div><div class="grow">${esc(c.name)}<div class="small muted"><b>${clock(when[c.id].a)}</b> · ${c.mins} min${c.late ? ' · missed on ' + c.late : ''}</div></div>${dn[c.id] ? '' : `<button class="btn sm alt" data-act="choreTimer" data-id="${c.id}">Start</button>`}<button class="check ${dn[c.id] ? 'on' : ''}" data-act="chore" data-id="${c.id}" data-d="${key(t)}">${dn[c.id] ? '✓' : ''}</button></div>`).join('') : '<div class="empty-state">No chores today. Rest.</div>') + `</div>`;
  } else if (ui.choreView === 'week') {
    const ws = t;
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i); const pl = dayPlan(d).filter(o => o.type === 'chore'); const ch = pl.map(o => ({ ...o.c, at: clock(o.a) })); const dn = S.choreDone[key(d)] || {};
      h += `<div class="card ${key(d) === key(t) ? 'day today' : 'day'}"><b>${DAYS_LONG[d.getDay()]} ${d.getDate()}</b>` + (ch.length ? ch.map(c => `<div class="slot ${dn[c.id] ? 'done' : ''}"><div class="tm">${c.at}</div><div class="emoji" style="font-size:18px">${c.emoji}</div><div class="grow">${esc(c.name)}</div><button class="check ${dn[c.id] ? 'on' : ''}" data-act="chore" data-id="${c.id}" data-d="${key(d)}">${dn[c.id] ? '✓' : ''}</button></div>`).join('') : '<div class="small muted">Free day</div>') + `</div>`;
    }
  } else {
    h += `<div class="tip" style="margin:8px 0">The app picks the days: long jobs at the weekend, little on cooking days. If you change a chore, your days are kept.</div><div class="row"><button class="btn grow" data-act="editChore">+ Add a chore</button><button class="btn alt" data-act="spread">Spread again</button></div><div class="card list">` + S.chores.map(c => `<div class="item" data-act="editChore" data-id="${c.id}"><div class="emoji">${c.emoji}</div><div class="grow">${esc(c.name)}<div class="small muted">${c.days.length === 7 ? 'Every day' : c.days.map(x => DAYS[x]).join(', ')} · ${c.mins} min · ${c.time ? 'starts ' + c.time : 'app picks the time'}</div></div><div class="muted">›</div></div>`).join('') + `</div>`;
  }
  return h;
}

// ---------------------------------------------------------------- MONEY
function vMoney() {
  const t = today(); const mk = key(t).slice(0, 7);
  const month = S.spends.filter(s => s.date.slice(0, 7) === mk).sort((a, b) => b.date.localeCompare(a.date));
  const spent = month.reduce((s, x) => s + (+x.amount || 0), 0); const bud = S.settings.foodBudget;
  const pct = Math.min(100, bud ? spent / bud * 100 : 0);
  const daysIn = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); const left = daysIn - t.getDate() + 1;
  const ws = weekStart(t); const wc = weekMealsCost(ws);
  let h = `<div class="card"><div class="small muted">${MONTHS[t.getMonth()].toUpperCase()} FOOD BUDGET</div><div class="big" style="margin:4px 0">${K(spent)} <span class="muted small">of ${K(bud)}</span></div>
    <div class="bar ${spent > bud ? 'over' : ''}"><div style="width:${pct}%"></div></div>
    <div class="small muted" style="margin-top:8px">${spent > bud ? 'Over budget by ' + K(spent - bud) + '.' : K(bud - spent) + ' left for ' + left + ' days (' + K((bud - spent) / left) + ' a day).'}</div></div>`;
  h += `<div class="card"><h2>This week's meal plan</h2><div>${wc.n} meals cost about <b>${K(wc.c)}</b>${wc.n ? ' (' + K(wc.c / wc.n) + ' a meal)' : ''}.</div><div class="small muted" style="margin-top:4px">Buying lunch at work every weekday is about ${K(S.settings.outCost * 5)} a week. Check the lunch box costs in the plan.</div></div>`;
  h += `<div class="card"><h2>Add spending</h2><div class="row"><input id="spAmt" type="number" inputmode="numeric" placeholder="Amount (K)"><select id="spWhere" style="width:auto"><option>Chipiku</option><option>Sana</option><option>Small shop</option><option>Market</option><option>Ate out</option><option>Other</option></select></div>
    <div class="row" style="margin-top:8px"><input id="spNote" placeholder="Note (optional)"><button class="btn" data-act="addSpend">Add</button></div></div>`;
  h += `<div class="section-t">This month</div><div class="card list">` + (month.length ? month.map(s => `<div class="item"><div class="grow">${esc(s.where)}${s.note ? ' · <span class="muted">' + esc(s.note) + '</span>' : ''}<div class="small muted">${nice(parse(s.date))}</div></div><div class="price">${K(s.amount)}</div><button class="btn ghost sm" data-act="delSpend" data-id="${s.id}">✕</button></div>`).join('') : '<div class="empty-state">Nothing yet. Tap <b>Done shopping</b> on the Shop tab, or add spending above.</div>') + `</div>`;
  h += `<button class="btn alt wide" data-act="exportCsv" style="margin:6px 0 10px">Share spending as a spreadsheet (CSV)</button>`;
  return h;
}

// ---------------------------------------------------------------- sheets
function sheet(html) { $('#sheet').innerHTML = html; $('#sheet').classList.add('show'); $('#sheetbg').classList.add('show'); $('#sheet').scrollTop = 0; }
function closeSheet() { $('#sheet').classList.remove('show'); $('#sheetbg').classList.remove('show'); }
function overlay(html) { $('#overlay').innerHTML = html; $('#overlay').classList.add('show'); $('#overlay').scrollTop = 0; }
function closeOverlay() { $('#overlay').classList.remove('show'); $('#overlay').innerHTML = ''; call('keepScreenOn', false); if (timer.end) cancelTimer(); stopTick(); cook = null; draft = null; }

function pickSheet(dk, slot) {
  const d = parse(dk);
  const rs = S.recipes.filter(r => r.meals.includes(slot)).sort((a, b) => allowed(b, slot) - allowed(a, slot));
  const cur = getMeal(d, slot);
  sheet(`<h3>${slotLabel(slot, d)} · ${nice(d)}</h3><div class="list">` +
    rs.map(r => `<div class="item" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="${r.id}">${pic(r)}<div class="grow">${esc(r.name)}<div class="small muted">${r.mins} min · ${K(portionCost(r))}${r.prep ? ' · prep ahead' : ''}</div></div>${cur === r.id ? '✓' : ''}</div>`).join('') +
    `<div class="item" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="out"><div class="emoji">🍽️</div><div class="grow">Buy food / eat out<div class="small muted">${K(S.settings.outCost)}</div></div>${cur === 'out' ? '✓' : ''}</div>
     <div class="item" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id=""><div class="emoji">➖</div><div class="grow">Nothing planned</div></div></div>
     ${cur && R(cur) ? `<button class="btn wide" style="margin-top:10px" data-act="cook" data-id="${cur}" data-d="${dk}" data-s="${slot}">▶ Cook this now</button>` : ''}`);
}

function recipeSheet(id, keep) {
  const r = R(id); if (!r) return; const n = S.settings.people; const top = keep ? $('#sheet').scrollTop : 0; const yt = vidId(r.video);
  sheet(`<div data-recipe="${r.id}" style="position:relative" data-act="video" data-id="${r.id}">${pic(r, 1)}<div class="play">▶ ${r.video ? 'Watch the video' : 'Find a video'}</div></div>
    <h3 style="margin:12px 0 2px">${esc(r.name)}</h3><div class="small muted">${r.mins} min · about ${K(portionCost(r) * n)}${r.prep ? ` · keeps ${r.keeps} days in the fridge` : ''}</div>
    ${r.sum ? `<p style="margin:10px 0">${esc(r.sum)}</p>` : ''}
    ${yt ? `<div class="frames">${[1, 2, 3].map(i => `<img src="https://i.ytimg.com/vi/${yt}/mq${i}.jpg" alt="" loading="lazy" onerror="this.remove()">`).join('')}</div>` : ''}
    ${r.vt ? `<div class="small muted">Video: ${esc(r.vt)}${r.vc ? ' by ' + esc(r.vc) : ''}</div>` : ''}
    ${r.vd ? `<details style="margin-top:6px"><summary class="small muted">What the video says</summary><div class="small" style="white-space:pre-line;margin-top:6px">${esc(r.vd)}</div></details>` : ''}
    ${r.night ? `<div class="tip" style="margin-top:10px">🌙 Night before: ${esc(r.night)}</div>` : ''}
    <button class="btn wide" style="margin:12px 0" data-act="cook" data-id="${r.id}">▶ Cook now, step by step</button>
    <div class="section-t">Ingredients: do you have them?</div><div class="list">${r.ing.map(i => { const on = hasIt(i.k, i.q * n); return `<div class="item"><div class="grow">${esc(P(i.k).name)}<div class="small muted">${fmtQty(i.q * n, P(i.k).unit)}</div></div><div class="yn"><button class="${on ? 'on' : ''}" data-act="ingHave" data-id="${r.id}" data-k="${i.k}" data-qty="${i.q * n}">Have</button><button class="${on ? '' : 'no'}" data-act="ingNeed" data-id="${r.id}" data-k="${i.k}" data-qty="${i.q * n}">${S.manual[i.k] ? 'On list' : 'Need'}</button></div></div>`; }).join('')}</div>
    <button class="btn alt wide" style="margin-top:6px" data-act="ingAll" data-id="${r.id}">🛒 Put everything I need on the list</button>
    <div class="section-t">Steps</div><ol style="padding-left:20px;margin:6px 0">${r.steps.map(s => `<li style="margin:6px 0">${esc(s.t)}${s.mins ? ` <span class="muted small">(${s.mins} min)</span>` : ''}</li>`).join('')}</ol>
    <div class="row" style="margin-top:12px"><button class="btn alt grow" data-act="editRecipe" data-id="${r.id}">Edit recipe</button><button class="btn danger" data-act="delRecipe" data-id="${r.id}">Delete</button></div>`);
  $('#sheet').scrollTop = top;
  if (!keep && r.video && r.vd === undefined) call('fetchVideo', r.video, r.id);
}

// ---------------------------------------------------------------- recipes from videos
function videoSheet(link) {
  sheet(`<h3>Add a recipe from a video</h3><div class="muted small">Paste a YouTube or TikTok link. Or in YouTube or TikTok, tap Share and choose Home Planner.</div>
   <label class="f">Link</label><input id="vLink" value="${esc(link || '')}" placeholder="https://youtu.be/...">
   <div id="vMsg" class="small muted" style="margin-top:8px"></div><button class="btn wide" style="margin-top:12px" data-act="getVideo">Get the recipe</button>`);
}
const WORDS = { rice: /\brice\b/, oil: /\boil\b/, salt: /\bsalt\b/, sugar: /\bsugar\b/, eggs: /\beggs?\b/, bread: /\bbread\b/, milk: /\bmilk\b/, tomato: /\btomato(es)?\b(?! paste| puree)/, tpaste: /tomato (paste|puree)/, onion: /\bonions?\b/, garlic: /\bgarlic\b/, pepper: /(bell|green|red|yellow) peppers?|capsicum/, carrot: /\bcarrots?\b/, cabbage: /\bcabbage\b/, potatoes: /(?<!sweet )\bpotato(es)?\b/, sweetpot: /sweet potato/, banana: /\bbananas?\b/, chicken: /\bchicken\b(?! (stock|broth|bouillon|cube))/, mince: /\bminced?\b (beef|meat)|(beef|meat) mince|ground beef/, goat: /\bgoat\b/, beef: /\bbeef\b(?! (stock|broth|mince|cube))/, pork: /\bpork\b/, beans: /(?<!green )\bbeans\b/, soya: /soya? (chunks|pieces)/, spaghetti: /spaghetti/, macaroni: /macaroni|penne|\bpasta\b/, noodles: /noodles/, flour: /\bflour\b/, bakingp: /baking powder/, yeast: /\byeast\b/, margarine: /margarine|\bbutter\b/, cheese: /\bcheese\b|cheddar/, curry: /\bcurry\b/, cubes: /stock cube|bouillon|royco|knorr|seasoning cube/, pbutter: /peanut butter/, groundnuts: /groundnuts|\bpeanuts\b/, ufa: /maize (meal|flour)|\bnsima\b/, rape: /\brape\b|sukuma/, tea: /\btea\b/ };
const typical = k => { const q = DEFAULT_RECIPES.flatMap(r => r.ing.filter(i => i[0] === k).map(i => i[1])).sort((a, b) => a - b); return q.length ? q[Math.floor(q.length / 2)] : 1; };
function draftFromVideo(v, link) {
  const title = (v.title || '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim(); const text = (v.title + '\n' + (v.desc || '')).toLowerCase();
  const ing = Object.keys(WORDS).filter(k => WORDS[k].test(text) && P(k).price !== undefined && S.prices[k]).filter((k, _, a) => !(k === 'beef' && a.includes('mince')) && !(k === 'groundnuts' && a.includes('pbutter'))).map(k => ({ k, q: typical(k) }));
  const lines = (v.desc || '').split('\n').map(l => l.trim()).filter(Boolean); const at0 = lines.findIndex(l => /^(method|directions?|instructions?|steps?|preparation|how to (make|prepare|cook))\b/i.test(l));
  const steps = (at0 >= 0 ? lines.slice(at0 + 1) : []).filter(l => l.length > 12 && !/https?:|#|subscribe|follow me|instagram|facebook/i.test(l)).slice(0, 15).map(l => { const m = /(\d+)(?:\s*(?:-|to)\s*\d+)?\s*min/i.exec(l); return { t: l.replace(/^(step\s*)?\d+[.):]\s*/i, ''), mins: m ? Math.min(240, +m[1]) : 0 }; });
  closeSheet();
  draft = { id: 'r' + uid(), name: title.slice(0, 60), emoji: '🍲', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 3, first: '', night: '', video: link, vt: title, vc: v.author || '', vd: cleanDesc(v.desc), sum: '', thumb: v.thumb || '', ing: ing.length ? ing : [{ k: 'onion', q: 1 }], steps: steps.length ? steps : [{ t: 'Play the video and cook along.', mins: 0 }], isNew: true };
  drawEditor(); toast(ing.length ? 'Found ' + ing.length + ' ingredients. Check the amounts, then Save.' : 'The video lists no ingredients. Add them, then Save.');
}
const cleanDesc = t => (t || '').split('\n').filter(l => !/https?:|subscribe|follow me|instagram|facebook|^\s*#/i.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 900);
let wanted = '';
window.onVideo = function (json) {
  let v; try { v = JSON.parse(json); } catch (e) { return; }
  if (v.tag === 'new') { if (!wanted || !$('#vMsg')) return; const l = wanted; wanted = ''; if (v.error) { $('#vMsg').innerHTML = 'Could not read that video. Check your internet and the link. <button class="btn ghost sm" data-act="byHand">Type it in myself</button>'; ui.link = l; } else draftFromVideo(v, l); return; }
  const r = R(v.tag); if (!r || v.error) return;
  r.vd = cleanDesc(v.desc); if (v.title) r.vt = v.title; r.vc = v.author || ''; save();
  if ($('#sheet').classList.contains('show') && $(`#sheet [data-recipe="${r.id}"]`)) recipeSheet(r.id, true);
};
const linkIn = t => { const m = /https:\/\/(?:[\w-]+\.)?(?:youtube\.com|youtu\.be|tiktok\.com)\/[^\s"'<>]+/i.exec(t || ''); return m ? m[0] : ''; };

// ---------------------------------------------------------------- first question and food choices
function setupView() {
  overlay(`<div class="cook"><div class="step"><div style="font-size:54px">🍲</div><p>One question, then your plan is ready.</p><div>Do you have a working fridge at home?</div>
   <div class="muted small">It decides if you can cook once and eat for days. Cooked food left out overnight isn't safe to eat.</div>
   <button class="btn orange wide" data-act="setFridge" data-v="1">Yes, I have a fridge</button><button class="btn alt wide" data-act="setFridge" data-v="0">No fridge</button></div></div>`);
}
function prefsSheet() {
  const s = S.settings; const chips = (n, l) => `<div class="chips">${l.map(([v, t]) => `<button class="chip ${s[n].includes(v) ? 'on' : ''}" data-act="pref" data-n="${n}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const yes = (n, t) => `<button class="chip ${s[n] ? 'on' : ''}" data-act="prefB" data-n="${n}">${t}</button>`;
  sheet(`<h3>My food</h3><div class="small muted">Every plan follows this.</div>
   <label class="f">Main foods</label>${chips('bases', [['rice', 'Rice'], ['pasta', 'Pasta and noodles'], ['potato', 'Potatoes'], ['nsima', 'Nsima']])}
   <label class="f">Proteins</label>${chips('prots', [['chicken', 'Chicken and eggs'], ['meat', 'Beef, goat and pork'], ['beans', 'Beans and soya'], ['fish', 'Fish']])}
   <label class="f">Kitchen</label><div class="chips">${yes('fridge', 'Fridge')}${yes('oven', 'Oven')}</div>
   <label class="f">Cooking for how many people?</label><div class="chips">${[1, 2, 3, 4, 5, 6].map(n => `<button class="chip ${s.people === n ? 'on' : ''}" data-act="people" data-v="${n}">${n}</button>`).join('')}</div>
   <button class="btn wide" style="margin-top:16px" data-act="savePrefs">Make my plan</button>`);
}

// ---------------------------------------------------------------- recipe editor
let draft = null;
function editRecipe(id) {
  closeSheet();
  const r = id ? R(id) : null;
  draft = r ? JSON.parse(JSON.stringify(r)) : { id: 'r' + uid(), name: '', emoji: '🍲', meals: ['supper'], mins: 30, prep: false, keeps: 1, first: '', night: '', video: '', ing: [{ k: 'onion', q: 1 }], steps: [{ t: '', mins: 0 }], isNew: true };
  drawEditor();
}
function drawEditor() {
  const r = draft;
  const opts = sel => Object.entries(S.prices).filter(([k, p]) => k === sel || !(p.home || S.never[k])).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(p.name)} (${p.unit})</option>`).join('') + `<option value="__new">+ New ingredient…</option>`;
  overlay(`<header class="top"><button class="iconbtn" data-act="closeOverlay">✕</button><h1>${r.isNew ? 'New recipe' : 'Edit recipe'}</h1><button class="btn" data-act="saveRecipe">Save</button></header><main>
   <div class="card"><div class="row"><input id="eEmoji" value="${esc(r.emoji)}" style="width:64px;text-align:center;font-size:22px"><input id="eName" placeholder="Recipe name" value="${esc(r.name)}"></div>
   <label class="f">Meal</label><div class="chips">${SLOTS.map(m => `<button class="chip ${r.meals.includes(m) ? 'on' : ''}" data-act="eMeal" data-m="${m}">${m === 'lunch' ? 'Lunch / lunch box' : m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div>
   <div class="row"><div class="grow"><label class="f">Minutes</label><input id="eMins" type="number" value="${r.mins}"></div><div class="grow"><label class="f">Keeps (days)</label><input id="eKeeps" type="number" value="${r.keeps}"></div></div>
   <label class="f"><input type="checkbox" id="ePrep" ${r.prep ? 'checked' : ''} style="width:auto"> Good to cook ahead and keep in the fridge</label>
   <label class="f">Tiny first step (to help you start)</label><input id="eFirst" value="${esc(r.first)}" placeholder="e.g. Put a pot of water on the stove">
   <label class="f">Night-before reminder (optional)</label><input id="eNight" value="${esc(r.night)}" placeholder="e.g. Soak the beans tonight">
   <label class="f">YouTube or TikTok video link (optional)</label><input id="eVideo" value="${esc(r.video)}" placeholder="Paste a link to a video or Short">
   <label class="f">Short summary (optional)</label><textarea id="eSum">${esc(r.sum || '')}</textarea></div>
   <div class="card"><h2>Ingredients for 1 meal</h2>${r.ing.map((i, n) => `<div class="ingrow"><select data-ing="${n}">${opts(i.k)}</select><input type="number" step="any" data-q="${n}" value="${i.q}"><span class="small muted" style="width:38px">${esc(P(i.k).unit)}</span><button class="btn ghost sm" data-act="eDelIng" data-n="${n}">✕</button></div>`).join('')}
   <button class="btn alt sm" data-act="eAddIng">+ Ingredient</button></div>
   <div class="card"><h2>Steps</h2>${r.steps.map((s, n) => `<div class="steprow"><span class="muted">${n + 1}.</span><textarea data-st="${n}">${esc(s.t)}</textarea><input type="number" data-sm="${n}" value="${s.mins || ''}" placeholder="min"><button class="btn ghost sm" data-act="eDelStep" data-n="${n}">✕</button></div>`).join('')}
   <button class="btn alt sm" data-act="eAddStep">+ Step</button></div></main>`);
}
function readEditor() {
  const r = draft;
  r.emoji = $('#eEmoji').value.trim() || '🍲'; r.name = $('#eName').value.trim(); r.mins = +$('#eMins').value || 0; r.keeps = Math.max(1, +$('#eKeeps').value || 1);
  r.prep = $('#ePrep').checked; r.first = $('#eFirst').value.trim(); r.night = $('#eNight').value.trim(); r.sum = $('#eSum').value.trim();
  const nv = $('#eVideo').value.trim(); if (nv !== r.video) { r.video = nv; r.thumb = ''; r.vt = ''; r.vc = ''; delete r.vd; }
  document.querySelectorAll('[data-ing]').forEach(e => { r.ing[+e.dataset.ing].k = e.value; });
  document.querySelectorAll('[data-q]').forEach(e => { r.ing[+e.dataset.q].q = +e.value || 0; });
  document.querySelectorAll('[data-st]').forEach(e => { r.steps[+e.dataset.st].t = e.value; });
  document.querySelectorAll('[data-sm]').forEach(e => { r.steps[+e.dataset.sm].mins = +e.value || 0; });
}

// ---------------------------------------------------------------- price editor
function priceSheet(k, ws) {
  const p = P(k);
  sheet(`<h3>${esc(p.name)}</h3><div class="muted small">Put in what you actually pay. The app uses it for every list and recipe from now on.</div>
  <label class="f">Price per ${esc(p.packName)}</label><input id="pPrice" type="number" inputmode="numeric" value="${p.price}">
  <label class="f">Where you buy it</label><div class="chips"><button class="chip ${p.shop === 'big' ? 'on' : ''}" data-act="pShop" data-v="big">Big shop</button><button class="chip ${p.shop !== 'big' ? 'on' : ''}" data-act="pShop" data-v="small">Small shop / market</button></div>
  <button class="btn wide" style="margin-top:14px" data-act="savePrice" data-k="${k}">Save price</button>`);
}
function itemSheet(k) {
  const p = P(k), u = p.inv || p.unit; const word = u === 'pc' ? 'how many' : u === 'kg' ? 'kg' : u === 'L' ? 'litres' : fmtQty(2, u).slice(2); const q = Math.round((S.kitchen[k] || 0) / per(p) * 100) / 100;
  sheet(`<h3>${esc(p.name)}</h3><label class="f" for="iQty">At home (${word})</label><input id="iQty" type="number" inputmode="decimal" min="0" step="any" value="${hasIt(k) ? q : 1}">
   <label class="f" for="iPrice">Price per ${esc(p.packName)} (K)${p.at ? ' · paid at ' + esc(p.at) : p.price ? ' · a guess' : ''}</label><input id="iPrice" type="number" inputmode="numeric" min="0" value="${p.price || ''}" placeholder="Not known yet">
   <button class="btn wide" style="margin-top:14px" data-act="saveItem" data-k="${k}">Save</button>
   <div class="row" style="margin-top:8px"><button class="btn alt grow" data-act="want" data-k="${k}">${onList(k) ? 'Take off my list' : 'Put on my list'}</button><button class="btn danger" data-act="never" data-k="${k}">I don't buy this</button></div>`);
}
function ingredientSheet(fromEditor) {
  sheet(`<h3>New ingredient</h3>
   <label class="f">Name</label><input id="niName" placeholder="e.g. Okra">
   <div class="row"><div class="grow"><label class="f">Unit you measure in</label><select id="niUnit"><option>pc</option><option>kg</option><option>L</option><option>bunch</option><option>cup</option><option>tsp</option><option>pack</option></select></div>
   <div class="grow"><label class="f">Amount in one pack</label><input id="niPack" type="number" step="any" value="1"></div></div>
   <div class="row"><div class="grow"><label class="f">What you buy (e.g. 1 kg bag)</label><input id="niPackName" value="each"></div><div class="grow"><label class="f">Price (K)</label><input id="niPrice" type="number" value="0"></div></div>
   <label class="f">Where you buy it</label><select id="niShop"><option value="small">Small shop / market</option><option value="big">Big shop (Chipiku / Sana)</option></select>
   <label class="f"><input type="checkbox" id="niStaple" style="width:auto"> Pantry item (I usually have it at home)</label>
   <button class="btn wide" style="margin-top:12px" data-act="saveIng" data-from="${fromEditor ? 1 : 0}">Add ingredient</button>`);
}
function priceBook() {
  overlay(`<header class="top"><button class="iconbtn" data-act="settings">‹</button><h1>Prices</h1><button class="btn sm" data-act="newIng">+ Add</button></header><main id="pricebook"><div class="card list">` +
    Object.entries(S.prices).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => `<div class="item" data-act="price" data-k="${k}"><div class="grow">${esc(p.name)}<div class="small muted">${esc(p.packName)} · ${p.at ? 'paid at ' + esc(p.at) : p.price ? 'guess' : p.shop === 'big' ? 'big shop' : 'small shop'}</div></div><div class="price">${priceText(p)}</div></div>`).join('') + `</div></main>`);
}

// ---------------------------------------------------------------- chore editor
function choreSheet(id) {
  const c = id ? S.chores.find(x => x.id === id) : { id: '', name: '', emoji: '🧽', days: [6], time: '', mins: 15 };
  sheet(`<h3>${id ? 'Edit chore' : 'New chore'}</h3>
   <div class="row"><input id="cEmoji" value="${esc(c.emoji)}" style="width:64px;text-align:center;font-size:22px"><input id="cName" value="${esc(c.name)}" placeholder="Chore name"></div>
   <label class="f">Days</label><div class="chips" id="cDays">${DAYS.map((d, i) => `<button class="chip ${c.days.includes(i) ? 'on' : ''}" data-act="cDay" data-i="${i}">${d}</button>`).join('')}</div>
   <div class="row"><div class="grow"><label class="f">Minutes</label><input id="cMins" type="number" value="${c.mins}"></div><div class="grow"><label class="f">Start time (empty: app picks)</label><input id="cTime" type="time" value="${c.time}"></div></div>
   <button class="btn wide" style="margin-top:14px" data-act="saveChore" data-id="${c.id}">Save</button>
   ${id ? `<button class="btn danger wide" data-act="delChore" data-id="${id}">Delete chore</button>` : ''}`);
}

// ---------------------------------------------------------------- cook mode
let cook = null;
function startCook(title, steps, opts = {}) {
  cook = { title, steps, i: opts.tiny ? -1 : 0, tiny: opts.tiny || '', onFinish: opts.onFinish, recipe: opts.recipe || null, ing: opts.ing || '' };
  call('keepScreenOn', true);
  drawCook();
}
function drawCook() {
  const c = cook; const n = c.steps.length;
  const st = c.i < 0 ? { t: c.tiny } : c.steps[c.i];
  const last = c.i === n - 1;
  overlay(`<div class="cook"><div class="row"><button class="iconbtn" data-act="closeOverlay">✕</button><div class="grow"><b>${esc(c.title)}</b><div class="small muted">${c.i < 0 ? 'Just this one small thing' : 'Step ' + (c.i + 1) + ' of ' + n}</div></div>${c.recipe ? `<button class="btn alt sm" data-act="video" data-id="${c.recipe.id}">▶ Video</button>` : ''}</div>
    <div class="dots" style="margin-top:12px">${c.steps.map((_, k) => `<i class="${k <= c.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="step">${c.i < 0 ? '<span class="pill o">TINY FIRST STEP</span>' : (st.tag ? `<span class="pill">${esc(st.tag)}</span>` : '')}
      <p style="white-space:pre-line;${st.small ? 'font-size:19px' : ''}">${esc(st.t)}</p>
      ${st.mins || timer.end ? `<div id="tbox">${st.mins ? `<button class="btn alt wide" data-act="stepTimer" data-m="${st.mins}">⏱ Start ${st.mins} min timer</button>` : ''}</div>` : ''}
      ${c.i < 0 ? '<div class="muted">That\'s it. Do only this, then tap Done.</div>' : ''}
      ${c.ing && c.i >= 0 ? `<details><summary class="muted">What do I need?</summary><div class="small" style="white-space:pre-line;margin-top:6px">${esc(c.ing)}</div></details>` : ''}
    </div>
    <div class="row"><button class="btn alt" data-act="cookBack" ${c.i <= (c.tiny ? -1 : 0) ? 'disabled style="opacity:.4"' : ''}>‹ Back</button><button class="btn orange grow" data-act="cookNext">${c.i < 0 ? 'Done! What\'s next? ›' : last ? 'Finished 🎉' : 'Done ›'}</button></div></div>`);
  if (timer.end) showTick();
}
function cookRecipe(id, dk, slot) {
  const r = R(id); if (!r) return;
  closeSheet();
  let n = 1; if (r.bake && dk) while (n < r.keeps && getMeal(addDays(parse(dk), n), slot) === id) n++; else if (r.bake) n = r.keeps;
  const ing = (n > 1 ? 'For ' + n + ' days:\n' : '') + r.ing.map(i => '• ' + P(i.k).name + ' – ' + fmtQty(i.q * n * S.settings.people, P(i.k).unit)).join('\n');
  startCook(r.emoji + ' ' + r.name, r.steps.map(s => ({ t: s.t, mins: s.mins })), {
    tiny: r.first, recipe: r, ing,
    onFinish: () => { if (dk) markCooked(parse(dk), slot); else { const s = SLOTS.find(x => getMeal(today(), x) === id && !(S.cooked[key(today())] || {})[x]); if (s) markCooked(today(), s); else { useUp(r.ing, n); save(); } } toast('Well done! Your kitchen list is updated.'); }
  });
}
function finishPrep(k) {
  if (S.prepDone[k]) return; S.prepDone[k] = true; const sess = prepSession(parse(k));
  sess.list.forEach(x => useUp(x.r.ing, x.n)); save();
}
function unPrep(k) {
  if (!S.prepDone[k]) return; const sess = prepSession(parse(k)); delete S.prepDone[k];
  sess.list.forEach(x => x.r.ing.forEach(i => { S.kitchen[i.k] = (S.kitchen[i.k] || 0) + i.q * x.n * S.settings.people; })); save();
}
function startPrep(k) {
  const sess = prepSession(parse(k));
  if (!sess.portions) { toast('Nothing to cook ahead today.'); return; }
  const first = sess.list[0].r.first;
  startCook('🍲 Cooking day', prepSteps(sess), { tiny: first, onFinish: () => { finishPrep(k); toast('Cooking done! ' + sess.portions + ' meals ready.'); } });
}

// ---------------------------------------------------------------- timers
const timer = { end: 0, label: '', h: null };
function startTimer(mins, label) {
  timer.end = Date.now() + mins * 60000; timer.label = label;
  call('startTimer', Math.round(mins * 60), label);
  showTick();
}
function stopTick() { clearInterval(timer.h); timer.h = null; }
function cancelTimer() { timer.end = 0; call('cancelTimer'); stopTick(); }
function showTick() {
  stopTick();
  const paint = () => {
    const box = $('#tbox'); if (!box) return stopTick();
    const left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
    box.innerHTML = `<div class="timer">${Math.floor(left / 60)}:${pad(left % 60)}</div><button class="btn ghost wide" data-act="cancelTimer">Cancel timer</button>`;
    if (!left) { stopTick(); timer.end = 0; box.innerHTML = `<div class="timer">⏰ Done!</div>`; beep(); }
  };
  paint(); timer.h = setInterval(paint, 500);
}
function beep() { if (A) return; try { const ctx = new AudioContext(); const o = ctx.createOscillator(); o.connect(ctx.destination); o.frequency.value = 880; o.start(); setTimeout(() => o.stop(), 600); } catch (e) {} }
function fiveMinutes(label, after) {
  overlay(`<div class="cook"><div class="row"><button class="iconbtn" data-act="closeOverlay">✕</button><b class="grow">${esc(label)}</b></div>
   <div class="step" style="text-align:center"><p>Just 5 minutes.</p><div class="muted">You're allowed to stop when it rings. Starting is the hard part.</div><div id="tbox"></div></div>
   ${after ? `<button class="btn orange wide" data-act="chore" data-id="${after}" data-d="${key(today())}" data-close="1">✓ Finished the chore</button>` : `<button class="btn alt wide" data-act="closeOverlay">I'm done</button>`}</div>`);
  call('keepScreenOn', true);
  startTimer(5, label);
}

// ---------------------------------------------------------------- settings
function settingsView() {
  const s = S.settings;
  const dayChips = (name, sel, multi) => DAYS.map((d, i) => `<button class="chip ${(multi ? sel.includes(i) : sel === i) ? 'on' : ''}" data-act="setDay" data-name="${name}" data-i="${i}" data-multi="${multi ? 1 : 0}">${d}</button>`).join('');
  const notifOk = A ? call('notifOk') : true; const exactOk = A ? call('exactOk') : true;
  overlay(`<header class="top"><button class="iconbtn" data-act="closeSettings">✕</button><h1>Settings</h1></header><main>
  <div class="card"><label class="f">Your name</label><input id="sName" value="${esc(s.name)}">
   <label class="f">Monthly food budget (K)</label><input id="sBudget" type="number" value="${s.foodBudget}">
   <label class="f">Cost of buying a meal / lunch at work (K)</label><input id="sOut" type="number" value="${s.outCost}"></div>
  <div class="card list"><div class="item" data-act="prefs2"><div class="emoji">🍛</div><div class="grow">My food<div class="small muted">Main foods, proteins, fridge, oven, people</div></div>›</div></div>
  <div class="card"><h2>Cooking days</h2><label class="f">Cook extra on these evenings for the next days' lunch box and supper</label><div class="chips">${dayChips('prepDays', s.prepDays, true)}</div>
   <label class="f">Start cooking at</label><input id="sPrepTime" type="time" value="${s.prepTime}"></div>
  ${call('canPin') ? `<div class="card list"><div class="item" data-act="pin"><div class="emoji">📱</div><div class="grow">Home screen widget<div class="small muted">Your day, with ticks, on the home screen</div></div>›</div></div>` : ''}
  <div class="card"><h2>Meal times</h2><div class="small muted">Start times are worked out backwards from these. On work days, breakfast is ready 20 minutes before you leave.</div>
   <div class="row"><div class="grow"><label class="f">Leave for work</label><input id="sEB" type="time" value="${s.leave}"></div><div class="grow"><label class="f">Breakfast, weekend</label><input id="sEBW" type="time" value="${s.eatBW}"></div></div>
   <div class="row"><div class="grow"><label class="f">Lunch, weekend</label><input id="sELW" type="time" value="${s.eatLW}"></div><div class="grow"><label class="f">Weekend baking</label><input id="sBake" type="time" value="${s.bakeTime}"></div></div></div>
  <div class="card"><h2>Shopping</h2><label class="f">Big shop day</label><div class="chips">${dayChips('shopDay', s.shopDay, false)}</div>
   <label class="f">Shop reminder at</label><input id="sShopTime" type="time" value="${s.shopTime}">
   <label class="f">Remind me to look at next week's plan on</label><div class="chips">${dayChips('planDay', s.planDay, false)}</div><input id="sPlanTime" type="time" value="${s.planTime}" style="margin-top:6px"></div>
  <div class="card"><h2>Reminders on your phone</h2>
   <label class="f"><input type="checkbox" id="sRem" ${s.reminders ? 'checked' : ''} style="width:auto"> Send me reminders</label>
   <div class="row"><div class="grow"><label class="f">Start cooking supper</label><input id="sCook" type="time" value="${s.cookTime}"></div><div class="grow"><label class="f">Pack lunch box</label><input id="sPack" type="time" value="${s.packTime}"></div></div>
   <div class="row"><div class="grow"><label class="f">Night-before jobs</label><input id="sNight" type="time" value="${s.nightTime}"></div><div class="grow"><label class="f">Weekend chores from</label><input id="sChore" type="time" value="${s.choreStart}"></div></div>
   ${!notifOk ? `<button class="btn orange wide" style="margin-top:10px" data-act="askNotif">Allow notifications</button>` : ''}
   ${!exactOk ? `<div class="small muted" style="margin-top:10px">Reminders may come a few minutes late.</div><button class="btn alt wide" style="margin-top:6px" data-act="askExact">Make reminders arrive on time</button>` : ''}</div>
  <div class="card list"><div class="item" data-act="prices"><div class="emoji">🏷️</div><div class="grow">Prices<div class="small muted">Edit what things cost and where you buy them</div></div>›</div>
   <div class="item" data-act="backup"><div class="emoji">💾</div><div class="grow">Back up my data<div class="small muted">Save everything to one file</div></div>›</div>
   <div class="item" data-act="restore"><div class="emoji">📂</div><div class="grow">Restore from backup</div>›</div>
   ${A ? `<div class="item" data-act="update"><div class="emoji">⬇️</div><div class="grow">Check for updates<div class="small muted">Version ${esc(call('version'))}</div></div>›</div>` : ''}</div>
  <button class="btn danger wide" data-act="reset">Reset everything</button></main>`);
}
function readSettings() {
  const s = S.settings; const v = id => $('#' + id);
  if (!v('sName')) return;
  s.name = v('sName').value.trim() || 'Edward'; s.foodBudget = +v('sBudget').value || 0; s.outCost = +v('sOut').value || 0;
  s.prepTime = v('sPrepTime').value || '09:00'; s.shopTime = v('sShopTime').value || '08:00'; s.planTime = v('sPlanTime').value || '19:00';
  s.reminders = v('sRem').checked; s.cookTime = v('sCook').value || '17:45'; s.packTime = v('sPack').value || '20:30'; s.nightTime = v('sNight').value || '20:00'; s.choreStart = v('sChore').value || '09:00'; s.leave = v('sEB').value || '06:30'; s.eatBW = v('sEBW').value || '08:30'; s.eatLW = v('sELW').value || '12:30'; s.bakeTime = v('sBake').value || '14:00';
}

// ---------------------------------------------------------------- reminders
function syncReminders() {
  if (!A) return;
  const out = []; const now = Date.now(); const s = S.settings;
  const add = (when, title, text, route, key) => { if (when.getTime() > now + 30000) out.push({ id: hashId(title + when.getTime()), at: when.getTime(), title, text, route, key: key || '' }); };
  if (s.reminders) {
    const t = today();
    for (let i = 0; i < 21; i++) {
      const d = addDays(t, i); const dk = key(d); const nx = addDays(d, 1);
      if (d.getDay() === s.shopDay) { const sl = i < 7 ? shopList(i <= 1 ? 0 : 1) : null; add(at(d, s.shopTime), '🛒 Shopping day', sl ? sl.buying.length + ' things on your list, about ' + K(sl.total) + '.' : 'Your list is ready.', 'shop'); }
      if (d.getDay() === s.planDay) add(at(d, s.planTime), '🗓️ Next week\'s meals are planned', 'Have a look and swap anything you don\'t feel like eating.', 'meals');
      if (isPrepDay(d)) { const sess = prepSession(d); if (sess.portions && !S.prepDone[dk]) add(at(d, s.prepTime), '🍲 Cooking day: ' + sess.portions + ' meals, about ' + sess.mins + ' min', 'Just step 1: ' + (sess.list[0].r.first || sess.list[0].r.steps[0].t), 'prep:' + dk); }
      // night-before jobs for tomorrow
      const nights = new Set();
      if (isPrepDay(nx)) prepSession(nx).list.forEach(x => x.r.night && nights.add(x.r.night));
      for (const sl of SLOTS) { const r = R(getMeal(nx, sl)); if (r && r.night && !covered(nx, sl)) nights.add(r.night); }
      if (nights.size) add(at(d, s.nightTime), '🌙 Quick job for tomorrow', [...nights].join(' '), 'today');
      // supper
      const sup = getMeal(d, 'supper'); const sr = R(sup);
      const sc = covered(d, 'supper'); if (sc && key(sc) === dk) { /* the cooking day reminder covers it */ }
      else if (sr && !fromPrep(d, 'supper') && !(S.cooked[dk] || {}).supper) add(at(d, s.cookTime), '🍳 Tonight: ' + sr.name, 'Start with: ' + (sr.first || sr.steps[0].t), 'cook:' + dk + ':supper');
      else if (sr && fromPrep(d, 'supper')) add(at(d, s.cookTime), '🍽️ Supper is ready: ' + sr.name, 'You already cooked it. Heat it until steaming hot.', 'today');
      // lunch box for tomorrow
      const lb = getMeal(nx, 'lunch'); const lr = R(lb);
      if (lr && nx.getDay() >= 1 && nx.getDay() <= 5) add(at(d, s.packTime), '🍱 Lunch box for tomorrow', lunchWhen(nx) === 'packed' ? 'Pack ' + lr.name + ' from the fridge now.' : lunchWhen(nx) === 'night' ? lr.name + ' takes ' + lr.mins + ' min. Cook it tonight and put it in the fridge.' : 'Make ' + lr.name + ' in the morning (' + lr.mins + ' min)' + (lr.dry ? '.' : ' and pack it hot in a food flask.'), 'today');
    }
    // chores, at their start times
    for (let i = 0; i < 10; i++) { const d = addDays(t, i); for (const o of dayPlan(d)) if (o.type === 'chore' && !choreDoneOn(o.c, d)) add(at(d, clock(o.a)), o.c.emoji + ' ' + o.c.name, 'About ' + o.c.mins + ' min. Just start for 5 minutes.', 'today', key(d) + '|' + uidOf(o)); else if (o.type === 'task' && !o.x.done) add(at(d, clock(o.a)), o.x.emoji + ' ' + o.x.name, 'About ' + o.x.mins + ' min.', 'today', key(d) + '|' + uidOf(o)); }
  }
  out.sort((a, b) => a.at - b.at);
  call('schedule', JSON.stringify(out.slice(0, 120)));
}

// ---------------------------------------------------------------- routes (from notifications)
window.openRoute = function (route) {
  if (!route) return;
  if (route === 'timer') return;
  if (S.settings.fridge === null) return;
  closeSheet(); closeOverlay();
  if (route.startsWith('video:')) { ui.mealView = 'recipes'; setTab('meals'); const l = linkIn(route); videoSheet(l); if (l) ACTIONS.getVideo(); }
  else if (route === 'shop') setTab('shop');
  else if (route === 'meals') { ui.mealView = 'week'; setTab('meals'); }
  else if (route === 'chores') setTab('chores');
  else if (route.startsWith('prep:')) { setTab('today'); startPrep(route.slice(5)); }
  else if (route.startsWith('cook:')) { const [, dk, slot] = route.split(':'); setTab('today'); const id = getMeal(parse(dk), slot); if (R(id)) cookRecipe(id, dk, slot); }
  else if (route.startsWith('see:')) { setTab('today'); const [, dk, type, id] = route.split(':'); const d = parse(dk); if (dk > key(today())) { ui.day = dk; render(); } if (type === 'meal') { const r = R(getMeal(d, id)); if (r) recipeSheet(r.id); } else if (type === 'shop') setTab('shop'); }
  else setTab('today');
};
window.onBack = function () {
  if ($('#sheet').classList.contains('show')) { closeSheet(); return true; }
  if ($('#overlay').classList.contains('show')) { if (S.settings.fridge === null) return false; if ($('#sName')) { readSettings(); save(); } closeOverlay(); render(); return true; }
  if (ui.tab !== 'today') { setTab('today'); return true; }
  return false;
};
window.onBackupLoaded = function (text) {
  try { const d = JSON.parse(text); if (!d.settings || !d.recipes) throw 0; S = d; const f = fresh(); if ((S.v || 1) < 2) upgrade(f); if (S.v < 3) upgrade3(); load_fix(); if (S.settings.fridge === null) { save(); render(); setupView(); return; } save(); closeOverlay(); render(); toast('Backup restored.'); }
  catch (e) { toast('That file is not a Home Planner backup.'); }
};
function load_fix() { const f = fresh(); for (const k of Object.keys(f)) if (S[k] === undefined) S[k] = f[k]; for (const k of Object.keys(f.settings)) if (S.settings[k] === undefined) S.settings[k] = f.settings[k]; }

// ---------------------------------------------------------------- events
document.addEventListener('input', e => { if (e.target.id === 'rq') { ui.recipeQ = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#rq'); n.focus(); n.setSelectionRange(pos, pos); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.ing !== undefined && draft) {
    if (t.value === '__new') { readEditor(); ingredientSheet(true); return; }
    readEditor(); drawEditor();
  }
});
document.addEventListener('click', e => {
  const tabBtn = e.target.closest('[data-tab]'); if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, d = el.dataset;
  const act = ACTIONS[a]; if (act) { e.preventDefault(); act(d, el); }
});

const ACTIONS = {
  settings: () => settingsView(),
  closeSettings: () => { readSettings(); save(); closeOverlay(); render(); },
  closeOverlay: () => { closeOverlay(); render(); },
  closeSheet: () => closeSheet(),
  day: d => { const x = $('.days').scrollLeft; ui.day = d.k === key(today()) ? '' : d.k; render(); $('.days').scrollLeft = x; },
  dayMeals: d => { ui.weekOff = Math.round(dayDiff(weekStart(today()), weekStart(parse(d.k))) / 7); ui.mealView = 'week'; setTab('meals'); const c = $(`[data-day="${d.k}"]`); if (c) c.scrollIntoView(); },
  cookOnly: d => { const r = R(d.id); startCook(r.emoji + ' ' + r.name, r.steps, { tiny: r.first, recipe: r, onFinish: () => toast('Lunch box ready. Tick it when you eat it.') }); },
  mealView: d => { ui.mealView = d.v; render(); },
  choreView: d => { ui.choreView = d.v; render(); },
  week: d => { ui.weekOff += +d.n; render(); },
  shopView: d => { ui.shopView = d.v; render(); window.scrollTo(0, 0); },
  swap: d => { swapMeal(parse(d.d), d.s); render(); },
  prefs: () => prefsSheet(),
  prefs2: () => { readSettings(); save(); closeOverlay(); prefsSheet(); },
  pref: d => { const a = S.settings[d.n]; const i = a.indexOf(d.v); if (i >= 0) { if (a.length > 1) a.splice(i, 1); else toast('Keep at least one.'); } else a.push(d.v); prefsSheet(); },
  prefB: d => { S.settings[d.n] = !S.settings[d.n]; prefsSheet(); },
  people: d => { S.settings.people = +d.v; prefsSheet(); },
  savePrefs: () => { replan(); closeSheet(); render(); toast('Your new plan is ready.'); },
  setFridge: d => { S.settings.fridge = d.v === '1'; autoChores(); replan(); closeOverlay(); render(); toast('Your meals, shopping list and chores are ready.'); },
  spread: () => { autoChores(); save(); render(); toast('Chores spread over the week.'); },
  addVideo: () => videoSheet(''),
  getVideo: () => { const l = linkIn($('#vLink').value); if (!l) { $('#vMsg').textContent = 'That is not a YouTube or TikTok link.'; return; } wanted = l; $('#vMsg').textContent = 'Reading the video…'; if (A) call('fetchVideo', l, 'new'); else window.onVideo(JSON.stringify({ tag: 'new', error: 1 })); },
  byHand: () => { const l = ui.link; closeSheet(); editRecipe(null); draft.video = l; drawEditor(); },
  ingHave: d => { setHave(d.k, true, +d.qty); save(); render(); recipeSheet(d.id, true); },
  ingNeed: d => { setHave(d.k, false, +d.qty); save(); render(); recipeSheet(d.id, true); toast(P(d.k).name + ' is on your shopping list.'); },
  ingAll: d => { let n = 0; R(d.id).ing.forEach(i => { const q = i.q * S.settings.people; if (!hasIt(i.k, q)) { S.manual[i.k] = Math.max(S.manual[i.k] || 0, q); n++; } }); save(); render(); recipeSheet(d.id, true); toast(n ? n + ' things on your shopping list.' : 'You have everything.'); },
  cat: d => { ui.cat = ui.cat === +d.n ? -1 : +d.n; render(); },
  item: d => itemSheet(d.k),
  saveItem: d => {
    const v = $('#iQty').value, q = +v; if (v === '' || !(q >= 0)) { toast('Type an amount, 0 or more.'); return; } const p = S.prices[d.k];
    setQty(d.k, q * per(p)); const c = +$('#iPrice').value || 0; if (c !== p.price) { p.price = c; p.paid = c > 0; delete p.at; } save(); closeSheet(); render(); toast('Saved.');
  },
  more: d => { setQty(d.k, (S.kitchen[d.k] || 0) + stepOf(P(d.k))); save(); render(); },
  less: d => { const had = S.kitchen[d.k] || 0; setQty(d.k, had - stepOf(P(d.k))); if (!S.kitchen[d.k]) { wantIt(d.k); toast(P(d.k).name + ' is finished. It is on your shopping list.'); } save(); render(); },
  want: d => { if (onList(d.k)) delete S.manual[d.k]; else wantIt(d.k); save(); closeSheet(); render(); },
  never: d => { S.never[d.k] = 1; S.kitchen[d.k] = 0; delete S.manual[d.k]; delete S.guess[d.k]; dropNever(); save(); closeSheet(); render(); toast('Left out from now on.'); },
  unnever: d => { delete S.never[d.k]; save(); render(); toast(P(d.k).name + ' is back.'); },
  dont: d => { setHave(d.k, false); save(); render(); toast('Back on the list.'); },
  newIng2: () => ingredientSheet(false),
  goPlan: () => { ui.mealView = 'week'; setTab('meals'); },
  fill: () => fillWeek(),
  clearWeek: () => { if (!confirm('Clear all meals this week?')) return; const ws = addDays(weekStart(today()), 7 * ui.weekOff); S.cleared[key(ws)] = 1; for (let i = 0; i < 7; i++) delete S.plan[key(addDays(ws, i))]; save(); render(); },
  pick: d => pickSheet(d.d, d.s),
  setMeal: d => { const x = parse(d.d), r = R(d.id), c = r && r.prep && S.settings.fridge ? sessionDay(x, d.s) : null; setMeal(x, d.s, d.id, { mine: true, fresh: !(c && c >= today() && !S.prepDone[key(c)]) }); closeSheet(); render(); },
  ate: d => { const c = (S.cooked[d.d] || {})[d.s]; markCooked(parse(d.d), d.s, !c); render(); if (!c) toast('Ticked. 🔥'); },
  cook: d => cookRecipe(d.id, d.d, d.s),
  prep: d => startPrep(d.k),
  cookNext: () => { const c = cook; if (c.i >= c.steps.length - 1) { closeOverlay(); if (c.onFinish) c.onFinish(); render(); return; } c.i++; drawCook(); },
  cookBack: () => { if (cook.i > (cook.tiny ? -1 : 0)) { cook.i--; drawCook(); } },
  stepTimer: d => startTimer(+d.m, cook ? cook.title : 'Timer'),
  cancelTimer: () => { cancelTimer(); if (cook && $('#overlay').classList.contains('show') && $('.cook')) drawCook(); },
  done: d => { const [y, u] = [d.d, d.u]; const o = dayPlan(parse(y)).find(x => uidOf(x) === u); const v = !(o && isDone(parse(y), o)); setDone(y, u, v); render(); if (v) toast('Done. 💪'); },
  early: () => { ui.early = !ui.early; render(); },
  task: d => taskSheet(d.id),
  saveTask: d => { const n = $('#tName').value.trim(); if (!n) { toast('Give it a name first.'); return; } const o = S.tasks.find(t => t.id === d.id); const x = o || { id: 't' + uid(), done: '' }; Object.assign(x, { name: n, emoji: $('#tEmoji').value.trim() || '📌', date: $('#tDate').value || key(today()), time: $('#tTime').value, mins: Math.max(5, +$('#tMins').value || 30) }); if (!o) S.tasks.push(x); save(); closeSheet(); render(); toast('It is in your day.'); },
  delTask: d => { S.tasks = S.tasks.filter(t => t.id !== d.id); save(); closeSheet(); render(); },
  pin: () => { call('pinWidget'); },
  hidePin: () => { S.settings.pinHidden = true; save(); render(); toast('You can add it later in Settings.'); },
  five: () => fiveMinutes('Just 5 minutes'),
  choreTimer: d => { const c = S.chores.find(x => x.id === d.id); fiveMinutes(c.emoji + ' ' + c.name, c.id); },
  chore: d => { const k = d.d; S.choreDone[k] = S.choreDone[k] || {}; S.choreDone[k][d.id] = !S.choreDone[k][d.id]; save(); if (d.close) { cancelTimer(); closeOverlay(); toast('Chore done. 💪'); } render(); },
  video: d => { const r = R(d.id); const u = videoUrl(r); if (A) call('openUrl', u); else window.open(u, '_blank'); },
  recipe: d => recipeSheet(d.id),
  newRecipe: () => editRecipe(null),
  editRecipe: d => editRecipe(d.id),
  delRecipe: d => { if (!confirm('Delete this recipe?')) return; S.recipes = S.recipes.filter(r => r.id !== d.id); for (const k in S.plan) for (const s of SLOTS) if (S.plan[k][s] === d.id) delete S.plan[k][s]; save(); closeSheet(); render(); },
  eMeal: d => {
    readEditor();
    if (d.m === 'breakfast') draft.meals = ['breakfast'];
    else { let m = draft.meals.filter(x => x !== 'breakfast'); m = m.includes(d.m) ? m.filter(x => x !== d.m) : m.concat(d.m); draft.meals = m.length ? m : [d.m]; }
    drawEditor();
  },
  eAddIng: () => { readEditor(); draft.ing.push({ k: 'tomato', q: 1 }); drawEditor(); },
  eDelIng: d => { readEditor(); draft.ing.splice(+d.n, 1); drawEditor(); },
  eAddStep: () => { readEditor(); draft.steps.push({ t: '', mins: 0 }); drawEditor(); },
  eDelStep: d => { readEditor(); draft.steps.splice(+d.n, 1); drawEditor(); },
  saveRecipe: () => {
    readEditor(); const r = draft;
    if (!r.name) { toast('Give the recipe a name.'); return; }
    r.steps = r.steps.filter(s => s.t.trim()); if (!r.steps.length) { toast('Add at least one step.'); return; }
    r.ing = r.ing.filter(i => i.q > 0 && i.k !== '__new');
    const isNew = r.isNew; delete r.isNew;
    if (isNew) S.recipes.push(r); else S.recipes[S.recipes.findIndex(x => x.id === r.id)] = r;
    draft = null; save(); closeOverlay(); ui.mealView = 'recipes'; render(); toast('Recipe saved.');
  },
  price: d => priceSheet(d.k),
  pShop: (d, el) => { el.parentNode.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el)); },
  savePrice: d => { const p = S.prices[d.k]; const c = +$('#pPrice').value || 0; if (c !== p.price) { p.price = c; delete p.at; } p.paid = c > 0; const on = $('#sheet .chip.on'); if (on) p.shop = on.dataset.v; save(); closeSheet(); if ($('#pricebook')) priceBook(); else render(); toast('Price saved.'); },
  prices: () => { readSettings(); save(); priceBook(); },
  newIng: () => ingredientSheet(false),
  saveIng: d => {
    const name = $('#niName').value.trim(); if (!name) { toast('Type a name.'); return; }
    const k = 'i' + uid();
    S.prices[k] = { name, unit: $('#niUnit').value, pack: +$('#niPack').value || 1, packName: $('#niPackName').value.trim() || 'each', price: +$('#niPrice').value || 0, shop: $('#niShop').value, staple: $('#niStaple').checked, paid: +$('#niPrice').value > 0 };
    save(); closeSheet();
    if (d.from === '1' && draft) { const bad = draft.ing.findIndex(i => i.k === '__new'); if (bad >= 0) draft.ing[bad].k = k; else draft.ing.push({ k, q: 1 }); drawEditor(); }
    else if ($('#overlay').classList.contains('show')) priceBook(); else render();
  },
  tick: d => { const p = P(d.k); if (S.bought[d.k]) { S.kitchen[d.k] = Math.max(0, (S.kitchen[d.k] || 0) - S.bought[d.k] * p.pack); delete S.bought[d.k]; } else { const i = shopList(0).items.find(x => x.k === d.k); S.bought[d.k] = i.packs; S.kitchen[d.k] = (S.kitchen[d.k] || 0) + i.packs * p.pack; } save(); render(); },
  have: d => { setHave(d.k, true); save(); render(); toast('Got it. ' + P(d.k).name + ' is in your kitchen.'); },
  addX: () => { const n = $('#xname').value.trim(); if (!n) return; S.extras.push({ id: uid(), name: n, price: +$('#xprice').value || 0, done: false }); save(); render(); },
  tickX: d => { const e = S.extras.find(x => x.id === d.id); e.done = !e.done; save(); render(); },
  delX: d => { S.extras = S.extras.filter(x => x.id !== d.id); save(); render(); },
  shareList: () => { const t = shareText(); if (A) call('share', t); else { navigator.clipboard && navigator.clipboard.writeText(t); toast('List copied.'); } },
  doneShop: () => {
    const sl = shopList(0);
    sheet(`<h3>How much did you pay?</h3><div class="muted small">This goes into your food money for the month.</div>
      <label class="f">Total paid (K)</label><input id="dsAmt" type="number" inputmode="numeric" value="${Math.round(sl.ticked || sl.total)}">
      <label class="f">Where</label><select id="dsWhere"><option>Chipiku</option><option>Sana</option><option>Small shop</option><option>Market</option><option>Other</option></select>
      <button class="btn wide" style="margin-top:12px" data-act="saveShop">Save</button>`);
  },
  saveShop: () => { const amt = +$('#dsAmt').value || 0; if (amt > 0) S.spends.push({ id: uid(), date: key(today()), amount: amt, where: $('#dsWhere').value, note: 'Weekly shop' }); for (const k in S.bought) delete S.manual[k]; S.bought = {}; S.extras = S.extras.filter(e => !e.done); save(); closeSheet(); toast('Saved ' + K(amt) + ' to food money.'); render(); },
  addSpend: () => { const amt = +$('#spAmt').value || 0; if (!amt) { toast('Type the amount.'); return; } S.spends.push({ id: uid(), date: key(today()), amount: amt, where: $('#spWhere').value, note: $('#spNote').value.trim() }); save(); render(); toast('Added.'); },
  delSpend: d => { S.spends = S.spends.filter(s => s.id !== d.id); save(); render(); },
  exportCsv: () => { const rows = [['Date', 'Where', 'Note', 'Amount (MWK)']].concat(S.spends.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => [s.date, s.where, s.note || '', s.amount])); const csv = rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n'); if (A) call('saveFile', csv, 'food-spending.csv', 'text/csv'); else { navigator.clipboard && navigator.clipboard.writeText(csv); toast('Copied as CSV.'); } },
  editChore: d => choreSheet(d.id),
  cDay: (d, el) => el.classList.toggle('on'),
  saveChore: d => {
    const name = $('#cName').value.trim(); if (!name) { toast('Type a name.'); return; }
    const days = [...document.querySelectorAll('#cDays .chip.on')].map(x => +x.dataset.i); if (!days.length) { toast('Pick at least one day.'); return; }
    const c = { id: d.id || 'c' + uid(), name, emoji: $('#cEmoji').value.trim() || '🧽', days, mins: +$('#cMins').value || 10, time: $('#cTime').value, mine: true, since: key(today()) };
    const i = S.chores.findIndex(x => x.id === c.id); if (i >= 0) S.chores[i] = c; else S.chores.push(c);
    save(); closeSheet(); render();
  },
  delChore: d => { S.chores = S.chores.filter(c => c.id !== d.id); save(); closeSheet(); render(); },
  setDay: (d) => {
    readSettings(); const s = S.settings; const i = +d.i;
    if (d.multi === '1') { const a = s[d.name]; const j = a.indexOf(i); if (j >= 0) a.splice(j, 1); else a.push(i); a.sort(); autoChores(); wipe(today(), addDays(today(), 28)); } else s[d.name] = i;
    save(); settingsView();
  },
  askNotif: () => call('askNotif'),
  askExact: () => call('askExact'),
  backup: () => { readSettings(); save(); const f = 'home-planner-backup-' + key(today()) + '.json'; if (A) call('saveFile', JSON.stringify(S), f, 'application/json'); else { const b = new Blob([JSON.stringify(S)], { type: 'application/json' }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = f; l.click(); } },
  restore: () => { if (A) call('loadBackup'); else toast('Restore works in the phone app.'); },
  update: () => call('checkUpdates'),
  reset: () => { if (!confirm('Delete all your plans, prices, spending and chores and start fresh?')) return; S = fresh(); autoChores(); save(); closeOverlay(); render(); setupView(); }
};

// ---------------------------------------------------------------- start
load();
if (S.settings.fridge === null) autoChores();
takeTicks();
render();
save();
if (S.settings.fridge === null) setupView();
document.addEventListener('visibilitychange', () => { if (!document.hidden) takeTicks(); if (!document.hidden && !$('#overlay').classList.contains('show')) render(); });
