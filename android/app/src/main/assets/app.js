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
const SLOTS = ['breakfast', 'lunch', 'supper'];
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
  const plural = { bunch: 'bunches', loaf: 'loaves', head: 'heads', egg: 'eggs', bag: 'bags', cube: 'cubes', cup: 'cups', pack: 'packs' };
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
    first: r.first || '', night: r.night || '', video: '',
    ing: r.ing.map(([k, q]) => ({ k, q })), steps: r.steps.map(s => (s.ns ? { t: s.t, mins: s.mins || 0, ns: true } : { t: s.t, mins: s.mins || 0 }))
  }));
  return {
    v: 1,
    settings: {
      name: 'Edward', foodBudget: 150000, outCost: 3000,
      prepDays: [0, 3], prepTime: '09:00', shopDay: 6, shopTime: '08:00', planDay: 5, planTime: '19:00',
      cookTime: '17:45', packTime: '20:30', nightTime: '20:00', reminders: true
    },
    prices: JSON.parse(JSON.stringify(DEFAULT_PRICES)),
    recipes,
    plan: {}, cooked: {}, prepDone: {},
    shop: {},
    spends: [],
    chores: JSON.parse(JSON.stringify(DEFAULT_CHORES)),
    choreDone: {}
  };
}
function load() {
  let raw = A ? call('loadState') : localStorage.getItem(STORE);
  try { S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
  if (!S || !S.settings) S = fresh();
  // fill in anything a newer version added
  const f = fresh();
  for (const k of Object.keys(f)) if (S[k] === undefined) S[k] = f[k];
  for (const k of Object.keys(f.settings)) if (S.settings[k] === undefined) S.settings[k] = f.settings[k];
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const json = JSON.stringify(S);
    if (A) call('saveState', json); else localStorage.setItem(STORE, json);
    syncReminders();
  }, 250);
}

// ---------------------------------------------------------------- recipes & costs
const R = id => S.recipes.find(r => r.id === id);
const P = k => S.prices[k] || { name: k, unit: 'pc', pack: 1, packName: 'each', price: 0, shop: 'small', staple: false };
function portionCost(r) { return r.ing.reduce((s, i) => { const p = P(i.k); return s + (p.pack ? i.q / p.pack * p.price : 0); }, 0); }
function videoUrl(r) { return r.video || ('https://www.youtube.com/results?search_query=' + encodeURIComponent('how to cook ' + r.name.replace(/\(.*?\)/g, '') + ' Malawi')); }
function mealCost(id) { if (id === 'out') return S.settings.outCost; const r = R(id); return r ? portionCost(r) : 0; }
function getMeal(d, slot) { const p = S.plan[key(d)]; return p ? p[slot] : undefined; }
function setMeal(d, slot, id) { const k = key(d); S.plan[k] = S.plan[k] || {}; if (id) S.plan[k][slot] = id; else delete S.plan[k][slot]; save(); }
function mealName(id) { if (id === 'out') return '🍽️ Buy food / eat out'; if (id === 'skip') return '➖ Skip'; const r = R(id); return r ? r.emoji + ' ' + r.name : '—'; }

// ---------------------------------------------------------------- meal prep windows
function isPrepDay(d) { return S.settings.prepDays.includes(d.getDay()); }
function windowStart(d) { if (!S.settings.prepDays.length) return null; for (let i = 0; i < 7; i++) { const x = addDays(d, -i); if (isPrepDay(x)) return x; } return null; }
function windowEnd(start) { for (let i = 1; i <= 7; i++) { const x = addDays(start, i); if (isPrepDay(x)) return addDays(x, -1); } return addDays(start, 6); }
// Is this meal cooked ahead on a prep day?
function covered(d, slot) {
  const id = getMeal(d, slot); const r = R(id); if (!r || !r.prep) return null;
  const ws = windowStart(d); if (!ws) return null;
  if (dayDiff(ws, d) >= r.keeps) return null;
  return ws;
}
// Covered AND the prep is done or still coming up (not skipped).
function fromPrep(d, slot) { const c = covered(d, slot); if (!c) return false; return !!S.prepDone[key(c)] || dayDiff(today(), c) >= 0; }
function prepSession(start) {
  const end = windowEnd(start); const items = {};
  for (let d = start; d <= end; d = addDays(d, 1)) for (const slot of SLOTS) {
    if (covered(d, slot) && key(covered(d, slot)) === key(start)) { const id = getMeal(d, slot); items[id] = (items[id] || 0) + 1; }
  }
  const list = Object.entries(items).map(([id, n]) => ({ r: R(id), n })).sort((a, b) => b.r.mins - a.r.mins);
  const longest = list.length ? list[0].r.mins : 0;
  const total = list.length ? Math.round(longest + list.slice(1).reduce((s, x) => s + x.r.mins * 0.4, 0)) : 0;
  return { start, end, list, portions: list.reduce((s, x) => s + x.n, 0), mins: total };
}
function prepSteps(sess) {
  const steps = [];
  const need = {};
  sess.list.forEach(({ r, n }) => r.ing.forEach(i => { need[i.k] = (need[i.k] || 0) + i.q * n; }));
  steps.push({ t: 'Get everything out on the counter:\n' + Object.entries(need).map(([k, q]) => '• ' + P(k).name + ' – ' + fmtQty(q, P(k).unit)).join('\n'), small: true });
  sess.list.forEach(({ r, n }, idx) => {
    if (idx > 0) steps.push({ t: 'While that cooks, start the next dish: ' + r.emoji + ' ' + r.name + ' (' + n + ' portions).' });
    else steps.push({ t: 'Start the longest dish first: ' + r.emoji + ' ' + r.name + ' (' + n + ' portions).' });
    r.steps.forEach(s => { if (!s.ns) steps.push({ t: s.t, mins: s.mins, tag: r.name }); });
  });
  steps.push({ t: 'Let the food cool, then pack ' + sess.portions + ' portions into containers and put them in the fridge. Nsima is best made fresh each day.' });
  return steps;
}

// ---------------------------------------------------------------- shopping
// On or after a Friday/Saturday shop day, the list is for the coming week.
function shopBase(d) { const sd = S.settings.shopDay; return (sd >= 5 && d.getDay() >= sd) ? addDays(weekStart(d), 7) : weekStart(d); }
function shopWeek(off) { return addDays(shopBase(today()), 7 * off); }
function shopState(ws) { const k = key(ws); S.shop[k] = S.shop[k] || { checked: {}, need: {}, have: {}, extras: [] }; return S.shop[k]; }
function shopList(ws) {
  const need = {};
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i); for (const slot of SLOTS) { const r = R(getMeal(d, slot)); if (r) r.ing.forEach(x => { need[x.k] = (need[x.k] || 0) + x.q; }); } }
  const st = shopState(ws);
  const items = Object.entries(need).map(([k, q]) => {
    const p = P(k); const packs = Math.max(1, Math.ceil(q / p.pack - 1e-6));
    return { k, q, p, packs, cost: packs * p.price, staple: !!p.staple };
  }).sort((a, b) => a.p.name.localeCompare(b.p.name));
  const buying = items.filter(i => i.staple ? st.need[i.k] : !st.have[i.k]);
  const extrasCost = st.extras.reduce((s, e) => s + (+e.price || 0), 0);
  const total = buying.reduce((s, i) => s + i.cost, 0) + extrasCost;
  const ticked = buying.filter(i => st.checked[i.k]).reduce((s, i) => s + i.cost, 0) + st.extras.filter(e => e.done).reduce((s, e) => s + (+e.price || 0), 0);
  return { items, buying, total, ticked, st };
}
function weekMealsCost(ws) { let c = 0, n = 0; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); for (const s of SLOTS) { const id = getMeal(d, s); if (id && id !== 'skip') { c += mealCost(id); n++; } } } return { c, n }; }

// ---------------------------------------------------------------- streak
function cookedOn(d) { const c = S.cooked[key(d)]; return (c && Object.values(c).some(Boolean)) || S.prepDone[key(d)]; }
function streak() { let n = 0; let d = today(); if (!cookedOn(d)) d = addDays(d, -1); while (cookedOn(d) && n < 999) { n++; d = addDays(d, -1); } return n; }
function markCooked(d, slot, v = true) { const k = key(d); S.cooked[k] = S.cooked[k] || {}; S.cooked[k][slot] = v; save(); }

// ---------------------------------------------------------------- UI state
const ui = { tab: 'today', mealView: 'week', weekOff: 0, shopOff: 0, recipeQ: '', choreView: 'today' };
function setTab(t) { ui.tab = t; render(); window.scrollTo(0, 0); }

function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
  const titles = { today: 'Today', meals: 'Meals', shop: 'Shopping', chores: 'Chores', money: 'Food money' };
  $('#title').textContent = titles[ui.tab];
  $('#main').innerHTML = ({ today: vToday, meals: vMeals, shop: vShop, chores: vChores, money: vMoney })[ui.tab]();
}

// ---------------------------------------------------------------- TODAY
function nextUp() {
  const t = today(), now = new Date(); const h = now.getHours() + now.getMinutes() / 60;
  const order = h < 10 ? SLOTS : h < 14 ? ['lunch', 'supper'] : h < 21 ? ['supper'] : [];
  for (const s of order) { const id = getMeal(t, s); if (R(id) && !(S.cooked[key(t)] || {})[s]) return { d: t, slot: s, id }; }
  return null;
}
function choresOn(d) { return S.chores.filter(c => c.days.includes(d.getDay())); }
function vToday() {
  const t = today(); const hour = new Date().getHours();
  const hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  let h = `<div class="muted small" style="margin:2px 4px">${DAYS_LONG[t.getDay()]} ${t.getDate()} ${MONTHS[t.getMonth()]}</div>`;
  h += `<div class="big" style="margin:2px 4px 8px">${hi}, ${esc(S.settings.name)} 👋</div>`;

  // Prep day hero
  if (isPrepDay(t)) {
    const sess = prepSession(t);
    if (sess.portions && !S.prepDone[key(t)]) {
      h += `<div class="card hero"><div class="small muted">MEAL PREP DAY</div><div class="big" style="margin:4px 0">Cook ${sess.portions} meals in about ${sess.mins} min</div>
      <div class="small muted" style="margin-bottom:10px">${sess.list.map(x => esc(x.r.emoji + ' ' + x.r.name + ' ×' + x.n)).join('<br>')}</div>
      <button class="btn wide" data-act="prep" data-k="${key(t)}">▶ Start meal prep</button>
      <div class="small muted" style="margin-top:8px">You only have to do step 1. Most people keep going once they start.</div></div>`;
    } else if (S.prepDone[key(t)]) {
      h += `<div class="card"><span class="pill ok">✓ Meal prep done</span> <span class="muted small">Nice work. Your food is ready for the next days.</span></div>`;
    }
  }

  // Next thing to cook
  const nu = nextUp();
  if (nu) {
    const r = R(nu.id); const cov = covered(nu.d, nu.slot);
    const ready = cov && S.prepDone[key(cov)];
    h += `<div class="card ${isPrepDay(t) && !S.prepDone[key(t)] ? '' : 'hero'}"><div class="small muted">NEXT UP · ${slotLabel(nu.slot, t).toUpperCase()}</div>
      <div class="big" style="margin:4px 0">${esc(r.emoji + ' ' + r.name)}</div>`;
    if (ready) h += `<div class="small muted" style="margin-bottom:10px">Already cooked on prep day. Just warm it up.</div>
      <button class="btn wide" data-act="ate" data-d="${key(t)}" data-s="${nu.slot}">✓ Warmed up and eaten</button>`;
    else h += `<div class="small muted" style="margin-bottom:10px">First tiny step: ${esc(r.first || r.steps[0].t)}</div>
      <button class="btn wide" data-act="cook" data-id="${r.id}" data-d="${key(t)}" data-s="${nu.slot}">▶ Just do step 1</button>`;
    h += `</div>`;
  }

  // Today's meals
  h += `<div class="card"><h2>Today's meals</h2>`;
  let any = false;
  for (const s of SLOTS) {
    const id = getMeal(t, s); const done = (S.cooked[key(t)] || {})[s];
    any = any || !!id;
    h += `<div class="slot"><div class="lbl">${slotLabel(s, t)}</div><div class="meal ${id ? '' : 'empty'}">${id ? esc(mealName(id)) : 'Nothing planned'}</div>`;
    if (id && id !== 'skip') h += `<button class="check ${done ? 'on' : ''}" data-act="ate" data-d="${key(t)}" data-s="${s}" aria-label="Done">${done ? '✓' : ''}</button>`;
    else if (!id) h += `<button class="btn sm alt" data-act="pick" data-d="${key(t)}" data-s="${s}">Pick</button>`;
    h += `</div>`;
  }
  if (!any) h += `<div class="tip" style="margin-top:8px">No meals planned yet. Go to <b>Meals</b> and tap <b>Fill my week</b>. It takes 10 seconds.</div>`;
  h += `</div>`;

  // Just 5 minutes
  h += `<div class="card"><h2>Can't get started?</h2><div class="muted small" style="margin-bottom:10px">Set a 5-minute timer and do anything small: wash 3 dishes, chop 1 onion, wipe the counter. Stop after 5 minutes if you want.</div>
    <button class="btn orange wide" data-act="five">⏱ Just 5 minutes</button></div>`;

  // Chores today
  const ch = choresOn(t);
  if (ch.length) {
    const dn = S.choreDone[key(t)] || {};
    h += `<div class="card list"><h2>Chores today</h2>` + ch.map(c => `<div class="item ${dn[c.id] ? 'done' : ''}"><div class="emoji">${c.emoji}</div><div class="grow">${esc(c.name)}<div class="small muted">${c.mins} min${c.time ? ' · ' + c.time : ''}</div></div>
      ${dn[c.id] ? '' : `<button class="btn sm alt" data-act="choreTimer" data-id="${c.id}">Start</button>`}
      <button class="check ${dn[c.id] ? 'on' : ''}" data-act="chore" data-id="${c.id}" data-d="${key(t)}">${dn[c.id] ? '✓' : ''}</button></div>`).join('') + `</div>`;
  }

  // Tomorrow
  const tm = addDays(t, 1); const notes = [];
  for (const s of SLOTS) { const r = R(getMeal(tm, s)); if (r && r.night && !covered(tm, s)) notes.push('🌙 Tonight: ' + r.night + ' (' + r.name + ')'); }
  if (isPrepDay(tm)) { const sess = prepSession(tm); sess.list.forEach(x => { if (x.r.night) notes.push('🌙 Tonight: ' + x.r.night + ' (prep day tomorrow)'); }); if (sess.portions) notes.push('🍲 Tomorrow is meal prep day: ' + sess.portions + ' meals, about ' + sess.mins + ' min.'); }
  const lb = getMeal(tm, 'lunch'); if (lb && tm.getDay() >= 1 && tm.getDay() <= 5 && lb !== 'out' && lb !== 'skip') notes.push('🍱 Tomorrow\'s lunch box: ' + mealName(lb) + (fromPrep(tm, 'lunch') ? ' (from your prep, pack it tonight)' : ''));
  if (tm.getDay() === S.settings.shopDay) { const sl = shopList(shopWeek(0)); notes.push('🛒 Shopping tomorrow: ' + sl.buying.length + ' items, about ' + K(sl.total)); }
  if (notes.length) h += `<div class="card"><h2>Tomorrow</h2>${notes.map(n => `<div style="margin:6px 0">${esc(n)}</div>`).join('')}</div>`;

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
  h += `<div class="row" style="margin-bottom:6px"><button class="btn grow" data-act="fill">✨ Fill my week</button><button class="btn alt" data-act="copyWeek">Copy last week</button><button class="btn ghost" data-act="clearWeek">Clear</button></div>`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i); const isT = key(d) === key(today());
    h += `<div class="card day ${isT ? 'today' : ''}"><div class="row"><b class="grow">${DAYS_LONG[d.getDay()]} ${d.getDate()}${isT ? ' · today' : ''}</b>${isPrepDay(d) ? '<span class="pill o">🍲 Prep day</span>' : ''}${d.getDay() === S.settings.shopDay ? ' <span class="pill">🛒 Shop</span>' : ''}</div>`;
    for (const s of SLOTS) {
      const id = getMeal(d, s); const cov = covered(d, s);
      h += `<div class="slot" data-act="pick" data-d="${key(d)}" data-s="${s}"><div class="lbl">${slotLabel(s, d)}</div><div class="meal ${id ? '' : 'empty'}">${id ? esc(mealName(id)) : '+ add'}${cov ? `<div class="small muted">from ${DAYS[cov.getDay()]} prep</div>` : ''}</div></div>`;
    }
    h += `</div>`;
  }
  return h;
}
function vRecipes() {
  const q = ui.recipeQ.toLowerCase();
  const list = S.recipes.filter(r => !q || r.name.toLowerCase().includes(q));
  let h = `<div class="row" style="margin:8px 0"><input id="rq" placeholder="Search recipes" value="${esc(ui.recipeQ)}"><button class="btn" data-act="newRecipe">+ New</button></div>`;
  const groups = [['Breakfast', r => r.meals.includes('breakfast')], ['Lunch, lunch box and supper', r => !r.meals.includes('breakfast')]];
  for (const [g, f] of groups) {
    const rs = list.filter(f); if (!rs.length) continue;
    h += `<div class="section-t">${g}</div><div class="card list">` + rs.map(r => `<div class="item" data-act="recipe" data-id="${r.id}"><div class="emoji">${r.emoji}</div><div class="grow"><div>${esc(r.name)}</div><div class="small muted">${r.mins} min · ${K(portionCost(r))} per meal ${r.prep ? '· <span class="pill o">prep ahead</span>' : ''}</div></div><div class="muted">›</div></div>`).join('') + `</div>`;
  }
  if (!list.length) h += `<div class="empty-state">No recipes match.</div>`;
  return h;
}
function fillWeek() {
  const ws = addDays(weekStart(today()), 7 * ui.weekOff);
  const shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const bf = shuffle(S.recipes.filter(r => r.meals.includes('breakfast')));
  const mains = S.recipes.filter(r => !r.meals.includes('breakfast'));
  const prepM = shuffle(mains.filter(r => r.prep)); const freshM = shuffle(mains.filter(r => !r.prep));
  const bfPick = [bf[0], bf[1] || bf[0]].filter(Boolean);
  let pi = 0, fi = 0, wi = 0; let lunchR = null, supR = null, winKey = null;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i); if (d < today()) continue;
    const w = windowStart(d); const wk = w ? key(w) : 'none';
    if (wk !== winKey) { winKey = wk; lunchR = prepM[pi++ % Math.max(1, prepM.length)]; supR = prepM[pi++ % Math.max(1, prepM.length)]; wi = 0; }
    if (!getMeal(d, 'breakfast') && bfPick.length) setMeal(d, 'breakfast', bfPick[i % bfPick.length].id);
    if (!getMeal(d, 'lunch')) {
      const weekday = d.getDay() >= 1 && d.getDay() <= 5;
      const pick = weekday && lunchR && w && dayDiff(w, d) < lunchR.keeps ? lunchR : (freshM[fi++ % Math.max(1, freshM.length)] || lunchR);
      if (pick) setMeal(d, 'lunch', pick.id);
    }
    if (!getMeal(d, 'supper')) {
      const pick = supR && w && wi < 2 && dayDiff(w, d) < supR.keeps ? supR : (freshM[fi++ % Math.max(1, freshM.length)] || supR);
      if (pick) setMeal(d, 'supper', pick.id);
    }
    wi++;
  }
  save(); render(); toast('Week filled. Tap any meal to change it.');
}

// ---------------------------------------------------------------- SHOP
function vShop() {
  const ws = shopWeek(ui.shopOff); const sl = shopList(ws); const st = sl.st;
  let h = `<div class="row" style="margin:8px 0"><button class="iconbtn" data-act="shopWeek" data-n="-1">‹</button><div class="grow" style="text-align:center"><b>Food for ${nice(ws)} – ${nice(addDays(ws, 6))}</b><div class="small muted">About ${K(sl.total)} · in basket ${K(sl.ticked)}</div></div><button class="iconbtn" data-act="shopWeek" data-n="1">›</button></div>`;
  if (!sl.items.length && !st.extras.length) return h + `<div class="card empty-state">No meals planned for this week yet.<br><br><button class="btn" data-act="goPlan">Plan meals</button></div>`;
  const row = i => {
    const on = st.checked[i.k];
    const amt = packText(i);
    return `<div class="item ${on ? 'done' : ''}"><button class="check ${on ? 'on' : ''}" data-act="tick" data-k="${i.k}">${on ? '✓' : ''}</button><div class="grow">${esc(i.p.name)}<div class="small muted">${esc(amt)} · need ${fmtQty(i.q, i.p.unit)}</div></div>
      <button class="price small" data-act="price" data-k="${i.k}">${K(i.cost)} ✎</button><button class="btn ghost sm" data-act="have" data-k="${i.k}" title="I have it">✕</button></div>`;
  };
  const big = sl.buying.filter(i => i.p.shop === 'big' && !i.staple), small = sl.buying.filter(i => i.p.shop !== 'big' && !i.staple);
  const stapleBuy = sl.buying.filter(i => i.staple);
  if (big.length) h += `<div class="section-t">🏬 Big shop (Chipiku / Sana)</div><div class="card list">${big.map(row).join('')}</div>`;
  if (small.length) h += `<div class="section-t">🏪 Small shop / market near home</div><div class="card list">${small.map(row).join('')}</div>`;
  if (stapleBuy.length) h += `<div class="section-t">🧂 Pantry items you're buying</div><div class="card list">${stapleBuy.map(row).join('')}</div>`;
  if (st.extras.length) h += `<div class="section-t">➕ Extras</div><div class="card list">` + st.extras.map(e => `<div class="item ${e.done ? 'done' : ''}"><button class="check ${e.done ? 'on' : ''}" data-act="tickX" data-id="${e.id}">${e.done ? '✓' : ''}</button><div class="grow">${esc(e.name)}</div><span class="price small">${K(e.price)}</span><button class="btn ghost sm" data-act="delX" data-id="${e.id}">✕</button></div>`).join('') + `</div>`;
  h += `<div class="row" style="margin:8px 0"><input id="xname" placeholder="Add something else (e.g. soap)"><input id="xprice" type="number" inputmode="numeric" placeholder="K" style="width:90px"><button class="btn" data-act="addX">Add</button></div>`;

  const staples = sl.items.filter(i => i.staple && !st.need[i.k]);
  if (staples.length) h += `<div class="section-t">🧂 Pantry check: tap if you're running low</div><div class="card"><div class="chips">${staples.map(i => `<button class="chip" data-act="need" data-k="${i.k}">${esc(i.p.name)}</button>`).join('')}</div></div>`;
  const hidden = sl.items.filter(i => !i.staple && st.have[i.k]);
  if (hidden.length) h += `<div class="section-t">Already at home</div><div class="card"><div class="chips">${hidden.map(i => `<button class="chip" data-act="have" data-k="${i.k}">↩ ${esc(i.p.name)}</button>`).join('')}</div></div>`;

  h += `<div class="row" style="margin:14px 0"><button class="btn alt grow" data-act="shareList">Share list</button><button class="btn orange grow" data-act="doneShop">Done shopping</button></div>`;
  h += `<div class="small muted" style="margin:0 4px 10px">Prices are estimates. Tap a price to put in what you really paid. The app remembers it next time.</div>`;
  return h;
}
function packText(i) {
  const p = i.p;
  if (p.packName === 'each') return String(i.packs);
  if (p.pack === 1 && /^(head|bunch|loaf|1 kg|1 L)$/.test(p.packName)) return fmtQty(i.packs, p.unit);
  return i.packs + ' × ' + p.packName;
}
function shareText() {
  const ws = shopWeek(ui.shopOff); const sl = shopList(ws);
  const line = i => '☐ ' + i.p.name + ' – ' + packText(i);
  let t = '🛒 Shopping list (' + nice(ws) + ')\n';
  const big = sl.buying.filter(i => i.p.shop === 'big'), small = sl.buying.filter(i => i.p.shop !== 'big');
  if (big.length) t += '\nBig shop:\n' + big.map(line).join('\n');
  if (small.length) t += '\n\nSmall shop / market:\n' + small.map(line).join('\n');
  if (sl.st.extras.length) t += '\n\nExtras:\n' + sl.st.extras.map(e => '☐ ' + e.name).join('\n');
  return t + '\n\nAbout ' + K(sl.total);
}

// ---------------------------------------------------------------- CHORES
function vChores() {
  let h = `<div class="seg"><button class="${ui.choreView === 'today' ? 'on' : ''}" data-act="choreView" data-v="today">Today</button><button class="${ui.choreView === 'week' ? 'on' : ''}" data-act="choreView" data-v="week">This week</button><button class="${ui.choreView === 'all' ? 'on' : ''}" data-act="choreView" data-v="all">Edit chores</button></div>`;
  const t = today();
  if (ui.choreView === 'today') {
    const ch = choresOn(t); const dn = S.choreDone[key(t)] || {};
    const left = ch.filter(c => !dn[c.id]);
    h += `<div class="card"><div class="big">${left.length ? left.length + ' to do today' : 'All done today 🎉'}</div><div class="small muted">About ${left.reduce((s, c) => s + c.mins, 0)} minutes in total</div></div>`;
    if (left.length) h += `<button class="btn orange wide" data-act="choreTimer" data-id="${left.sort((a, b) => a.mins - b.mins)[0].id}">▶ Start with the quickest one</button>`;
    h += `<div class="card list">` + (ch.length ? ch.map(c => `<div class="item ${dn[c.id] ? 'done' : ''}"><div class="emoji">${c.emoji}</div><div class="grow">${esc(c.name)}<div class="small muted">${c.mins} min${c.time ? ' · reminder ' + c.time : ''}</div></div>${dn[c.id] ? '' : `<button class="btn sm alt" data-act="choreTimer" data-id="${c.id}">Start</button>`}<button class="check ${dn[c.id] ? 'on' : ''}" data-act="chore" data-id="${c.id}" data-d="${key(t)}">${dn[c.id] ? '✓' : ''}</button></div>`).join('') : '<div class="empty-state">No chores today. Rest.</div>') + `</div>`;
  } else if (ui.choreView === 'week') {
    const ws = weekStart(t);
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i); const ch = choresOn(d); const dn = S.choreDone[key(d)] || {};
      h += `<div class="card ${key(d) === key(t) ? 'day today' : 'day'}"><b>${DAYS_LONG[d.getDay()]} ${d.getDate()}</b>` + (ch.length ? ch.map(c => `<div class="slot ${dn[c.id] ? 'done' : ''}"><div class="emoji" style="font-size:18px">${c.emoji}</div><div class="grow">${esc(c.name)}</div><button class="check ${dn[c.id] ? 'on' : ''}" data-act="chore" data-id="${c.id}" data-d="${key(d)}">${dn[c.id] ? '✓' : ''}</button></div>`).join('') : '<div class="small muted">Free day</div>') + `</div>`;
    }
  } else {
    h += `<button class="btn wide" data-act="editChore" style="margin:8px 0">+ Add a chore</button><div class="card list">` + S.chores.map(c => `<div class="item" data-act="editChore" data-id="${c.id}"><div class="emoji">${c.emoji}</div><div class="grow">${esc(c.name)}<div class="small muted">${c.days.length === 7 ? 'Every day' : c.days.map(x => DAYS[x]).join(', ')} · ${c.mins} min${c.time ? ' · reminder ' + c.time : ''}</div></div><div class="muted">›</div></div>`).join('') + `</div>`;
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
  const d = parse(dk); const bf = slot === 'breakfast';
  const rs = S.recipes.filter(r => bf ? r.meals.includes('breakfast') : !r.meals.includes('breakfast'));
  const cur = getMeal(d, slot);
  sheet(`<h3>${slotLabel(slot, d)} · ${nice(d)}</h3><div class="list">` +
    rs.map(r => `<div class="item" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="${r.id}"><div class="emoji">${r.emoji}</div><div class="grow">${esc(r.name)}<div class="small muted">${r.mins} min · ${K(portionCost(r))}${r.prep ? ' · prep ahead' : ''}</div></div>${cur === r.id ? '✓' : ''}</div>`).join('') +
    `<div class="item" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="out"><div class="emoji">🍽️</div><div class="grow">Buy food / eat out<div class="small muted">${K(S.settings.outCost)}</div></div>${cur === 'out' ? '✓' : ''}</div>
     <div class="item" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id=""><div class="emoji">➖</div><div class="grow">Nothing planned</div></div></div>
     ${cur && R(cur) ? `<button class="btn wide" style="margin-top:10px" data-act="cook" data-id="${cur}" data-d="${dk}" data-s="${slot}">▶ Cook this now</button>` : ''}`);
}

function recipeSheet(id) {
  const r = R(id);
  sheet(`<div class="row"><div class="emoji" style="font-size:36px">${r.emoji}</div><div class="grow"><h3 style="margin:0">${esc(r.name)}</h3><div class="small muted">${r.mins} min · ${K(portionCost(r))} per meal${r.prep ? ` · keeps ${r.keeps} days` : ''}</div></div></div>
    ${r.night ? `<div class="tip" style="margin-top:10px">🌙 Night before: ${esc(r.night)}</div>` : ''}
    <div class="row" style="margin:12px 0"><button class="btn grow" data-act="cook" data-id="${r.id}">▶ Cook now</button><button class="btn alt grow" data-act="video" data-id="${r.id}">▶ Watch video</button></div>
    <div class="section-t">You need (1 meal)</div><div>${r.ing.map(i => `<div style="margin:5px 0">• ${esc(P(i.k).name)} – ${fmtQty(i.q, P(i.k).unit)}</div>`).join('')}</div>
    <div class="section-t">Steps</div><ol style="padding-left:20px;margin:6px 0">${r.steps.map(s => `<li style="margin:6px 0">${esc(s.t)}${s.mins ? ` <span class="muted small">(${s.mins} min)</span>` : ''}</li>`).join('')}</ol>
    <div class="row" style="margin-top:12px"><button class="btn alt grow" data-act="editRecipe" data-id="${r.id}">Edit recipe</button><button class="btn danger" data-act="delRecipe" data-id="${r.id}">Delete</button></div>`);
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
  const opts = sel => Object.entries(S.prices).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(p.name)} (${p.unit})</option>`).join('') + `<option value="__new">+ New ingredient…</option>`;
  overlay(`<header class="top"><button class="iconbtn" data-act="closeOverlay">✕</button><h1>${r.isNew ? 'New recipe' : 'Edit recipe'}</h1><button class="btn" data-act="saveRecipe">Save</button></header><main>
   <div class="card"><div class="row"><input id="eEmoji" value="${esc(r.emoji)}" style="width:64px;text-align:center;font-size:22px"><input id="eName" placeholder="Recipe name" value="${esc(r.name)}"></div>
   <label class="f">Meal</label><div class="chips">${['breakfast', 'lunch', 'supper'].map(m => `<button class="chip ${r.meals.includes(m) ? 'on' : ''}" data-act="eMeal" data-m="${m}">${m === 'lunch' ? 'Lunch / lunch box' : m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div>
   <div class="row"><div class="grow"><label class="f">Minutes</label><input id="eMins" type="number" value="${r.mins}"></div><div class="grow"><label class="f">Keeps (days)</label><input id="eKeeps" type="number" value="${r.keeps}"></div></div>
   <label class="f"><input type="checkbox" id="ePrep" ${r.prep ? 'checked' : ''} style="width:auto"> Good to cook ahead on meal prep day</label>
   <label class="f">Tiny first step (to help you start)</label><input id="eFirst" value="${esc(r.first)}" placeholder="e.g. Put a pot of water on the stove">
   <label class="f">Night-before reminder (optional)</label><input id="eNight" value="${esc(r.night)}" placeholder="e.g. Soak the beans tonight">
   <label class="f">YouTube or TikTok video link (optional)</label><input id="eVideo" value="${esc(r.video)}" placeholder="Paste a link to a video or Short"></div>
   <div class="card"><h2>Ingredients for 1 meal</h2>${r.ing.map((i, n) => `<div class="ingrow"><select data-ing="${n}">${opts(i.k)}</select><input type="number" step="any" data-q="${n}" value="${i.q}"><span class="small muted" style="width:38px">${esc(P(i.k).unit)}</span><button class="btn ghost sm" data-act="eDelIng" data-n="${n}">✕</button></div>`).join('')}
   <button class="btn alt sm" data-act="eAddIng">+ Ingredient</button></div>
   <div class="card"><h2>Steps</h2>${r.steps.map((s, n) => `<div class="steprow"><span class="muted">${n + 1}.</span><textarea data-st="${n}">${esc(s.t)}</textarea><input type="number" data-sm="${n}" value="${s.mins || ''}" placeholder="min"><button class="btn ghost sm" data-act="eDelStep" data-n="${n}">✕</button></div>`).join('')}
   <button class="btn alt sm" data-act="eAddStep">+ Step</button></div></main>`);
}
function readEditor() {
  const r = draft;
  r.emoji = $('#eEmoji').value.trim() || '🍲'; r.name = $('#eName').value.trim(); r.mins = +$('#eMins').value || 0; r.keeps = Math.max(1, +$('#eKeeps').value || 1);
  r.prep = $('#ePrep').checked; r.first = $('#eFirst').value.trim(); r.night = $('#eNight').value.trim(); r.video = $('#eVideo').value.trim();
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
    Object.entries(S.prices).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => `<div class="item" data-act="price" data-k="${k}"><div class="grow">${esc(p.name)}<div class="small muted">${esc(p.packName)} · ${p.shop === 'big' ? 'big shop' : 'small shop'}${p.staple ? ' · pantry' : ''}</div></div><div class="price">${K(p.price)}</div></div>`).join('') + `</div></main>`);
}

// ---------------------------------------------------------------- chore editor
function choreSheet(id) {
  const c = id ? S.chores.find(x => x.id === id) : { id: '', name: '', emoji: '🧽', days: [6], time: '', mins: 15 };
  sheet(`<h3>${id ? 'Edit chore' : 'New chore'}</h3>
   <div class="row"><input id="cEmoji" value="${esc(c.emoji)}" style="width:64px;text-align:center;font-size:22px"><input id="cName" value="${esc(c.name)}" placeholder="Chore name"></div>
   <label class="f">Days</label><div class="chips" id="cDays">${DAYS.map((d, i) => `<button class="chip ${c.days.includes(i) ? 'on' : ''}" data-act="cDay" data-i="${i}">${d}</button>`).join('')}</div>
   <div class="row"><div class="grow"><label class="f">Minutes</label><input id="cMins" type="number" value="${c.mins}"></div><div class="grow"><label class="f">Reminder time (optional)</label><input id="cTime" type="time" value="${c.time}"></div></div>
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
  const ing = r.ing.map(i => '• ' + P(i.k).name + ' – ' + fmtQty(i.q, P(i.k).unit)).join('\n');
  startCook(r.emoji + ' ' + r.name, r.steps.map(s => ({ t: s.t, mins: s.mins })), {
    tiny: r.first, recipe: r, ing,
    onFinish: () => { markCooked(dk ? parse(dk) : today(), slot || (r.meals.includes('breakfast') ? 'breakfast' : 'supper')); toast('Well done! Meal marked as cooked.'); }
  });
}
function startPrep(k) {
  const sess = prepSession(parse(k));
  if (!sess.portions) { toast('Nothing to prep. Plan prep-ahead meals first.'); return; }
  const first = sess.list[0].r.first;
  startCook('🍲 Meal prep', prepSteps(sess), { tiny: first, onFinish: () => { S.prepDone[k] = true; save(); toast('Meal prep done! ' + sess.portions + ' meals ready.'); } });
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
  <div class="card"><h2>Meal prep</h2><label class="f">Prep days (cook ahead for the next days)</label><div class="chips">${dayChips('prepDays', s.prepDays, true)}</div>
   <label class="f">Prep starts at</label><input id="sPrepTime" type="time" value="${s.prepTime}"></div>
  <div class="card"><h2>Shopping</h2><label class="f">Big shop day</label><div class="chips">${dayChips('shopDay', s.shopDay, false)}</div>
   <label class="f">Shop reminder at</label><input id="sShopTime" type="time" value="${s.shopTime}">
   <label class="f">Remind me to plan next week on</label><div class="chips">${dayChips('planDay', s.planDay, false)}</div><input id="sPlanTime" type="time" value="${s.planTime}" style="margin-top:6px"></div>
  <div class="card"><h2>Reminders on your phone</h2>
   <label class="f"><input type="checkbox" id="sRem" ${s.reminders ? 'checked' : ''} style="width:auto"> Send me reminders</label>
   <div class="row"><div class="grow"><label class="f">Start cooking supper</label><input id="sCook" type="time" value="${s.cookTime}"></div><div class="grow"><label class="f">Pack lunch box</label><input id="sPack" type="time" value="${s.packTime}"></div></div>
   <label class="f">Night-before jobs (e.g. soak beans)</label><input id="sNight" type="time" value="${s.nightTime}">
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
  s.reminders = v('sRem').checked; s.cookTime = v('sCook').value || '17:45'; s.packTime = v('sPack').value || '20:30'; s.nightTime = v('sNight').value || '20:00';
}

// ---------------------------------------------------------------- reminders
function syncReminders() {
  if (!A) return;
  const out = []; const now = Date.now(); const s = S.settings;
  const add = (when, title, text, route) => { if (when.getTime() > now + 30000) out.push({ id: hashId(title + when.getTime()), at: when.getTime(), title, text, route }); };
  if (s.reminders) {
    const t = today();
    for (let i = 0; i < 21; i++) {
      const d = addDays(t, i); const dk = key(d); const nx = addDays(d, 1);
      if (d.getDay() === s.shopDay) { const sl = shopList(shopBase(d)); add(at(d, s.shopTime), '🛒 Shopping day', sl.buying.length ? sl.buying.length + ' items on your list, about ' + K(sl.total) + '. Open the list.' : 'Plan next week\'s meals first, then your list fills itself.', 'shop'); }
      if (d.getDay() === s.planDay) add(at(d, s.planTime), '🗓️ Plan next week (2 minutes)', 'Tap "Fill my week" and change anything you don\'t feel like eating.', 'meals');
      if (isPrepDay(d)) { const sess = prepSession(d); if (sess.portions && !S.prepDone[dk]) add(at(d, s.prepTime), '🍲 Meal prep: ' + sess.portions + ' meals, about ' + sess.mins + ' min', 'Just step 1: ' + (sess.list[0].r.first || sess.list[0].r.steps[0].t), 'prep:' + dk); }
      // night-before jobs for tomorrow
      const nights = new Set();
      if (isPrepDay(nx)) prepSession(nx).list.forEach(x => x.r.night && nights.add(x.r.night));
      for (const sl of SLOTS) { const r = R(getMeal(nx, sl)); if (r && r.night && !covered(nx, sl)) nights.add(r.night); }
      if (nights.size) add(at(d, s.nightTime), '🌙 Quick job for tomorrow', [...nights].join(' '), 'today');
      // supper
      const sup = getMeal(d, 'supper'); const sr = R(sup);
      if (sr && !fromPrep(d, 'supper') && !(S.cooked[dk] || {}).supper) add(at(d, s.cookTime), '🍳 Tonight: ' + sr.name, 'Start with: ' + (sr.first || sr.steps[0].t), 'cook:' + dk + ':supper');
      else if (sr && fromPrep(d, 'supper')) add(at(d, s.cookTime), '🍽️ Supper is ready: ' + sr.name, 'It\'s from your meal prep. Just warm it up.', 'today');
      // lunch box for tomorrow
      const lb = getMeal(nx, 'lunch'); const lr = R(lb);
      if (lr && nx.getDay() >= 1 && nx.getDay() <= 5) add(at(d, s.packTime), '🍱 Lunch box for tomorrow', fromPrep(nx, 'lunch') ? 'Pack ' + lr.name + ' from the fridge now.' : lr.name + ' needs cooking. Do it tonight or early tomorrow.', 'today');
    }
    // chores
    for (const c of S.chores) if (c.time) for (let i = 0; i < 14; i++) { const d = addDays(t, i); if (c.days.includes(d.getDay()) && !(S.choreDone[key(d)] || {})[c.id]) add(at(d, c.time), c.emoji + ' ' + c.name, 'About ' + c.mins + ' min. Just start for 5 minutes.', 'chores'); }
  }
  out.sort((a, b) => a.at - b.at);
  call('schedule', JSON.stringify(out.slice(0, 120)));
}

// ---------------------------------------------------------------- routes (from notifications)
window.openRoute = function (route) {
  if (!route) return;
  if (route === 'timer') return;
  closeSheet(); closeOverlay();
  if (route === 'shop') setTab('shop');
  else if (route === 'meals') { ui.mealView = 'week'; setTab('meals'); }
  else if (route === 'chores') setTab('chores');
  else if (route.startsWith('prep:')) { setTab('today'); startPrep(route.slice(5)); }
  else if (route.startsWith('cook:')) { const [, dk, slot] = route.split(':'); setTab('today'); const id = getMeal(parse(dk), slot); if (R(id)) cookRecipe(id, dk, slot); }
  else setTab('today');
};
window.onBack = function () {
  if ($('#sheet').classList.contains('show')) { closeSheet(); return true; }
  if ($('#overlay').classList.contains('show')) { if ($('#sName')) { readSettings(); save(); } closeOverlay(); render(); return true; }
  if (ui.tab !== 'today') { setTab('today'); return true; }
  return false;
};
window.onBackupLoaded = function (text) {
  try { const d = JSON.parse(text); if (!d.settings || !d.recipes) throw 0; S = d; load_fix(); save(); closeOverlay(); render(); toast('Backup restored.'); }
  catch (e) { toast('That file is not a Home Planner backup.'); }
};
function load_fix() { const f = fresh(); for (const k of Object.keys(f)) if (S[k] === undefined) S[k] = f[k]; }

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
  mealView: d => { ui.mealView = d.v; render(); },
  choreView: d => { ui.choreView = d.v; render(); },
  week: d => { ui.weekOff += +d.n; render(); },
  shopWeek: d => { ui.shopOff += +d.n; render(); },
  goPlan: () => { ui.mealView = 'week'; setTab('meals'); },
  fill: () => fillWeek(),
  clearWeek: () => { if (!confirm('Clear all meals this week?')) return; const ws = addDays(weekStart(today()), 7 * ui.weekOff); for (let i = 0; i < 7; i++) delete S.plan[key(addDays(ws, i))]; save(); render(); },
  copyWeek: () => { const ws = addDays(weekStart(today()), 7 * ui.weekOff); let n = 0; for (let i = 0; i < 7; i++) { const d = addDays(ws, i), p = S.plan[key(addDays(d, -7))]; if (p) for (const s of SLOTS) if (p[s] && !getMeal(d, s)) { setMeal(d, s, p[s]); n++; } } render(); toast(n ? 'Copied ' + n + ' meals from last week.' : 'Nothing to copy.'); },
  pick: d => pickSheet(d.d, d.s),
  setMeal: d => { setMeal(parse(d.d), d.s, d.id); closeSheet(); render(); },
  ate: d => { const c = (S.cooked[d.d] || {})[d.s]; markCooked(parse(d.d), d.s, !c); render(); if (!c) toast('Ticked. 🔥'); },
  cook: d => cookRecipe(d.id, d.d, d.s),
  prep: d => startPrep(d.k),
  cookNext: () => { const c = cook; if (c.i >= c.steps.length - 1) { closeOverlay(); if (c.onFinish) c.onFinish(); render(); return; } c.i++; drawCook(); },
  cookBack: () => { if (cook.i > (cook.tiny ? -1 : 0)) { cook.i--; drawCook(); } },
  stepTimer: d => startTimer(+d.m, cook ? cook.title : 'Timer'),
  cancelTimer: () => { cancelTimer(); if (cook && $('#overlay').classList.contains('show') && $('.cook')) drawCook(); },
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
  savePrice: d => { const p = S.prices[d.k]; p.price = +$('#pPrice').value || 0; const on = $('#sheet .chip.on'); if (on) p.shop = on.dataset.v; save(); closeSheet(); if ($('#pricebook')) priceBook(); else render(); toast('Price saved.'); },
  prices: () => { readSettings(); save(); priceBook(); },
  newIng: () => ingredientSheet(false),
  saveIng: d => {
    const name = $('#niName').value.trim(); if (!name) { toast('Type a name.'); return; }
    const k = 'i' + uid();
    S.prices[k] = { name, unit: $('#niUnit').value, pack: +$('#niPack').value || 1, packName: $('#niPackName').value.trim() || 'each', price: +$('#niPrice').value || 0, shop: $('#niShop').value, staple: $('#niStaple').checked };
    save(); closeSheet();
    if (d.from === '1' && draft) { const bad = draft.ing.findIndex(i => i.k === '__new'); if (bad >= 0) draft.ing[bad].k = k; else draft.ing.push({ k, q: 1 }); drawEditor(); }
    else priceBook();
  },
  tick: d => { const st = shopState(shopWeek(ui.shopOff)); st.checked[d.k] = !st.checked[d.k]; save(); render(); },
  have: d => { const st = shopState(shopWeek(ui.shopOff)); const p = P(d.k); if (p.staple) st.need[d.k] = false; else st.have[d.k] = !st.have[d.k]; save(); render(); },
  need: d => { const st = shopState(shopWeek(ui.shopOff)); st.need[d.k] = true; save(); render(); },
  addX: () => { const n = $('#xname').value.trim(); if (!n) return; shopState(shopWeek(ui.shopOff)).extras.push({ id: uid(), name: n, price: +$('#xprice').value || 0, done: false }); save(); render(); },
  tickX: d => { const e = shopState(shopWeek(ui.shopOff)).extras.find(x => x.id === d.id); e.done = !e.done; save(); render(); },
  delX: d => { const st = shopState(shopWeek(ui.shopOff)); st.extras = st.extras.filter(x => x.id !== d.id); save(); render(); },
  shareList: () => { const t = shareText(); if (A) call('share', t); else { navigator.clipboard && navigator.clipboard.writeText(t); toast('List copied.'); } },
  doneShop: () => {
    const sl = shopList(shopWeek(ui.shopOff));
    sheet(`<h3>How much did you pay?</h3><div class="muted small">This goes into your food money for the month.</div>
      <label class="f">Total paid (K)</label><input id="dsAmt" type="number" inputmode="numeric" value="${Math.round(sl.ticked || sl.total)}">
      <label class="f">Where</label><select id="dsWhere"><option>Chipiku</option><option>Sana</option><option>Small shop</option><option>Market</option><option>Other</option></select>
      <button class="btn wide" style="margin-top:12px" data-act="saveShop">Save</button>`);
  },
  saveShop: () => { const amt = +$('#dsAmt').value || 0; if (amt > 0) S.spends.push({ id: uid(), date: key(today()), amount: amt, where: $('#dsWhere').value, note: 'Weekly shop' }); save(); closeSheet(); toast('Saved ' + K(amt) + ' to food money.'); render(); },
  addSpend: () => { const amt = +$('#spAmt').value || 0; if (!amt) { toast('Type the amount.'); return; } S.spends.push({ id: uid(), date: key(today()), amount: amt, where: $('#spWhere').value, note: $('#spNote').value.trim() }); save(); render(); toast('Added.'); },
  delSpend: d => { S.spends = S.spends.filter(s => s.id !== d.id); save(); render(); },
  exportCsv: () => { const rows = [['Date', 'Where', 'Note', 'Amount (MWK)']].concat(S.spends.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => [s.date, s.where, s.note || '', s.amount])); const csv = rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n'); if (A) call('saveFile', csv, 'food-spending.csv', 'text/csv'); else { navigator.clipboard && navigator.clipboard.writeText(csv); toast('Copied as CSV.'); } },
  editChore: d => choreSheet(d.id),
  cDay: (d, el) => el.classList.toggle('on'),
  saveChore: d => {
    const name = $('#cName').value.trim(); if (!name) { toast('Type a name.'); return; }
    const days = [...document.querySelectorAll('#cDays .chip.on')].map(x => +x.dataset.i); if (!days.length) { toast('Pick at least one day.'); return; }
    const c = { id: d.id || 'c' + uid(), name, emoji: $('#cEmoji').value.trim() || '🧽', days, mins: +$('#cMins').value || 10, time: $('#cTime').value };
    const i = S.chores.findIndex(x => x.id === c.id); if (i >= 0) S.chores[i] = c; else S.chores.push(c);
    save(); closeSheet(); render();
  },
  delChore: d => { S.chores = S.chores.filter(c => c.id !== d.id); save(); closeSheet(); render(); },
  setDay: (d) => {
    readSettings(); const s = S.settings; const i = +d.i;
    if (d.multi === '1') { const a = s[d.name]; const j = a.indexOf(i); if (j >= 0) a.splice(j, 1); else a.push(i); a.sort(); } else s[d.name] = i;
    save(); settingsView();
  },
  askNotif: () => call('askNotif'),
  askExact: () => call('askExact'),
  backup: () => { readSettings(); save(); const f = 'home-planner-backup-' + key(today()) + '.json'; if (A) call('saveFile', JSON.stringify(S), f, 'application/json'); else { const b = new Blob([JSON.stringify(S)], { type: 'application/json' }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = f; l.click(); } },
  restore: () => { if (A) call('loadBackup'); else toast('Restore works in the phone app.'); },
  update: () => call('checkUpdates'),
  reset: () => { if (!confirm('Delete all your plans, prices, spending and chores and start fresh?')) return; S = fresh(); save(); closeOverlay(); render(); toast('Started fresh.'); }
};

// ---------------------------------------------------------------- start
load();
render();
save();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#overlay').classList.contains('show')) render(); });
