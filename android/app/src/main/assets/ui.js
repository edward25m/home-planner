'use strict';
/* Home Planner, the screens. Each section has its own colour. All choices about food, chores and prices are made in core.js. */
const TABS = { today: ['#FFC629', '#201512', 'Today'], meals: ['#E8452C', '#FFF9EC', 'Meals'], house: ['#2F9E55', '#FFFDF6', 'House'], shop: ['#FF8FB8', '#201512', 'Shop'], chores: ['#C9A6F5', '#201512', 'Chores'] };
const ui = { tab: 'today', day: '', meals: 'week', house: 'stock', shop: 'list', cat: 0, early: false, q: '', undo: null };
const n2 = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');

function toast(msg, undo) {
  const t = $('#toast'); ui.undo = undo || null; t.innerHTML = `<span class="grow">${esc(msg)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}`; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), undo ? 5000 : 2600);
}
const snap = () => JSON.stringify(S);
const undoTo = before => () => { S = JSON.parse(before); save(); render(); if ($('#overlay .store')) storeMode(); toast('Undone.'); };
function setTab(t) { ui.tab = t; ui.day = ''; render(); window.scrollTo(0, 0); }
function paintBars() { const c = TABS[ui.tab]; document.documentElement.style.setProperty('--c', c[0]); document.documentElement.style.setProperty('--k', c[1]); document.documentElement.toggleAttribute('data-dark', !!S.settings.dark); call('bars', c[0], S.settings.dark ? '#271C18' : '#FFFFFF'); }
function head(title, sub, extra = '') { $('#head').innerHTML = `<div class="top"><h1>${esc(title)}</h1><button class="round" data-act="settings" aria-label="Settings">${ic('gear')}</button></div>${sub ? `<p>${esc(sub)}</p>` : ''}${extra}`; }
const seg = (name, list) => `<div class="seg">${list.map(([v, t]) => `<button class="${ui[name] === v ? 'on' : ''}" aria-pressed="${ui[name] === v}" data-act="view" data-n="${name}" data-v="${v}">${t}</button>`).join('')}</div>`;
function render() {
  if (S.settings.fridge !== null) ensurePlan(); paintBars();
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<button data-tab="${k}" aria-current="${k === ui.tab ? 'page' : 'false'}" style="${k === ui.tab ? `background:${t[0]};color:${t[1]}` : ''}">${ic(k)}${t[2]}</button>`).join('');
  $('#main').innerHTML = { today: vToday, meals: vMeals, house: vHouse, shop: vShop, chores: vChores }[ui.tab]();
}

// ---------------------------------------------------------------- today
function vRow(d, o) {
  const dk = key(d), isT = dk === key(today()), x = describe(d, o), dn = isDone(d, o), now = nowMins(), late = isT && !dn && KEEP.includes(o.type) && Math.max(o.b, o.a + 30) < now;
  const act = o.type === 'meal' ? `data-act="meal" data-d="${dk}" data-s="${o.slot}"` : o.type === 'cook' ? `data-act="meal" data-d="${dk}" data-s="supper"` : o.type === 'shop' ? 'data-tab="shop"' : o.type === 'task' ? `data-act="task" data-id="${o.x.id}"` : o.type === 'chore' ? `data-act="chore" data-id="${o.c.id}"` : o.type === 'bill' ? `data-act="bill" data-id="${o.b2.id}"` : '';
  const ml = o.type === 'meal' || o.type === 'cook', lk = ml && !dn ? lackLine(d, o.type === 'cook' ? 'supper' : o.slot) : '';
  return `<div class="l time ${dn ? ml ? 'dn' : 'done dn' : ''} ${isT && !dn && o.b > o.a && now >= o.a && now < o.b ? 'now' : ''}"><span class="t">${clock(o.a)}</span>${rowPic(o, x)}<${act ? 'button' : 'div'} ${act}><b>${esc(x.name)}</b>${dn && ml ? '<small><span class="tag">Done</span></small>' : x.sub || late ? `<small>${late ? 'Still to do. ' : ''}${esc(x.sub)}</small>` : ''}</${act ? 'button' : 'div'}>${isT && o.type !== 'leave' ? dn ? `<button class="undo" data-act="done" data-d="${dk}" data-u="${esc(uidOf(o))}" aria-label="Undo: ${esc(x.name)}">Undo</button>` : `<button class="ck" data-act="done" data-d="${dk}" data-u="${esc(uidOf(o))}" aria-label="Done: ${esc(x.name)}"></button>` : '<span></span>'}</div>${lk}`;
}
const names = ks => ks.map(k => P(k).name.toLowerCase().replace(/ \(.*/, '')).join(', ').replace(/, ([^,]*)$/, ' and $1');
// The line under a meal when the planned one can't be cooked yet.
function lackLine(d, slot) {
  const u = key(d) + '|' + slot, e = S.instead[u], sh = shortOf[u], a = `data-act="planned" data-d="${key(d)}" data-s="${slot}"`;
  if (e && R(e.id)) return `<button class="lack" ${a}><span><b>Planned: ${esc(R(e.id).name)}</b><br>Not enough ingredients. No ${esc(names(e.miss))}.</span>${ic('fwd', 20)}</button>`;
  return sh ? `<button class="lack" ${a}><span><b>Not enough ingredients</b><br>Still to get: ${esc(names(sh))}.</span>${ic('fwd', 20)}</button>` : '';
}
// The next thing to cook today, with a big photo
function vHero(d, o) {
  const dk = key(d), x = describe(d, o), slot = o.type === 'cook' ? 'supper' : o.slot, a = `data-act="meal" data-d="${dk}" data-s="${slot}"`;
  return `<div class="hero"><button class="pic1" ${a} aria-label="${esc(x.name)}">${photo(bigSrc(x.r), x.name)}<span class="at">${clock(o.a)}</span></button><div class="in"><div class="row"><button class="grow" ${a}><h3>${esc(x.name)}</h3><small>${esc(x.sub)}</small></button><button class="ck" data-act="done" data-d="${dk}" data-u="${esc(uidOf(o))}" aria-label="Done: ${esc(x.name)}"></button></div>${lackLine(d, slot)}<button class="btn c w" ${o.type === 'cook' ? `data-act="prep" data-k="${dk}"` : `data-act="cook" data-id="${x.r.id}" data-d="${dk}" data-s="${slot}"`}>${ic('play', 20)} Start cooking</button></div></div>`;
}
// What to un-tick for a meal: a batch supper is ticked as the whole batch.
const mealUid = (d, slot) => slot === 'supper' && S.prepDone[key(d)] ? 'cook' : 'meal:' + slot;
function vToday() {
  const t = today(), d = ui.day && ui.day > key(t) ? parse(ui.day) : t, isT = key(d) === key(t), items = dayPlan(d), now = nowMins();
  const real = items.filter(o => o.type !== 'leave'), left = real.filter(o => !isDone(d, o)), why = holiday(d), sup = items.find(o => o.type === 'cook' || o.slot === 'supper');
  const sub = [d.getDate() + ' ' + MONTHS[d.getMonth()] + (why ? ', ' + why : !isWork(d) && d.getDay() > 0 && d.getDay() < 6 ? ', day off' : ''), isT ? (left.length ? n2(left.length, 'thing') + ' left' : 'all done. Rest') : '', sup && !isDone(d, sup) ? 'supper at ' + clock(sup.a) : ''].filter(Boolean).join(' · ');
  head(DAYS_LONG[d.getDay()], sub, `<div class="days">${Array.from({ length: 14 }, (_, i) => { const x = addDays(t, i); return `<button class="${key(x) === key(d) ? 'on' : ''}" data-act="day" data-k="${key(x)}">${i ? DAYS[x.getDay()] : 'Today'}<span class="t">${x.getDate()}</span></button>`; }).join('')}</div>`);
  const past = o => isT && (isDone(d, o) || (!KEEP.includes(o.type) && Math.max(o.b, o.a + 90) < now)); const gone = items.filter(past), rest = items.filter(o => !past(o));
  let h = (isT && S.news.length ? `<div class="card"><b>Added for you</b>${S.news.map(x => `<div class="l two"><span><b>${esc(P(x.k).name)}</b><small>${esc(x.t)}</small></span><button class="undo" style="background:none;color:inherit" data-act="dropNews" data-id="${esc(x.id)}">Remove</button></div>`).join('')}<button class="btn c s w" data-act="okNews">OK</button></div>` : '') + (gone.length ? `<button class="btn red" style="color:var(--soft);padding-left:0" data-act="early">${ui.early ? 'Hide' : 'Show'} earlier and finished (${gone.length})</button>${ui.early ? gone.map(o => vRow(d, o)).join('') : ''}` : '');
  const hero = isT && rest.find(o => (o.type === 'cook' || o.note === 'cook') && describe(d, o).r && bigSrc(describe(d, o).r)); h += rest.map(o => o === hero ? vHero(d, o) : vRow(d, o)).join('') || '<div class="empty">Nothing left for today.</div>';
  if (isT && !done(t, 'supper') && !S.prepDone[key(t)] && R(getMeal(t, 'supper'))) h += `<button class="btn w" data-act="tired">I'm tired, make supper easy</button>`;
  h += `<div class="chips" style="margin-top:14px"><button class="chip" data-act="task">${ic('plus', 18)} Add to ${isT ? 'my day' : 'this day'}</button><button class="chip ${S.guests[key(d)] ? 'on' : ''}" data-act="guests" data-d="${key(d)}">${S.guests[key(d)] ? n2(S.guests[key(d)], 'visitor') : 'Visitors'}</button><button class="chip" data-act="off" data-d="${key(d)}">${isWork(d) ? 'Day off' : 'I work this day'}</button></div>`;
  if (isT && call('canPin') && !S.settings.pinHidden) h += `<div class="card"><b>Put your day on the home screen</b><small>Tick things off without opening the app.</small><div class="row" style="margin-top:10px"><button class="btn s c" data-act="pin">Add widget</button><button class="btn s red" style="color:var(--soft)" data-act="hidePin">Not now</button></div></div>`;
  return h;
}

// ---------------------------------------------------------------- meals
function vMeals() {
  const s = seg('meals', [['week', 'Plan'], ['now', 'Cook now'], ['recipes', 'Recipes']]);
  if (ui.meals === 'now') return vCookNow(s); if (ui.meals === 'recipes') return vRecipes(s);
  const t = today(), b = Array.from({ length: 7 }, (_, i) => addDays(t, i)).filter(d => isPrepDay(d)); head('The plan', b.length ? 'You cook big ' + (b.length === 1 ? 'once' : b.length + ' times') + ' this week: ' + dayList(b) + '.' : 'No batch cooking this week.', s);
  let h = '';
  for (let i = 0; i < 14; i++) {
    const d = addDays(t, i), dk = key(d); h += `<h2>${i ? i === 1 ? 'Tomorrow' : DAYS_LONG[d.getDay()] : 'Today'} ${d.getDate()}${isPrepDay(d) ? ' <span class="tag">Batch day</span>' : ''}</h2>`;
    for (const sl of SLOTS) { const id = getMeal(d, sl), r = R(id); if (!id || id === 'skip') continue; const c = covered(d, sl), n = sl === 'supper' && c ? prepSession(d).boxes.length : 0;
      const dn = done(d, sl); h += `<div class="l m ${dn ? 'dn' : ''}">${r ? dish(r) : box(PIC.coin)}<button data-act="meal" data-d="${dk}" data-s="${sl}"><b>${esc(r ? r.name : sl === 'lunch' && isWork(d) ? 'Buy lunch' : 'Eat out')}</b><small>${slotLabel(sl, d)}${r ? c && sl === 'lunch' ? ', cooked ' + DAYS_LONG[c.getDay()] : c && sl === 'snack' ? ', already baked' : ', ' + r.mins + ' min' + (n ? ', plus ' + n2(n, 'lunch box', 'lunch boxes') : '') : ''}</small>${dn ? '<span class="tag" style="margin-top:4px">Done</span>' : ''}</button>${dn ? `<button class="undo" data-act="unmeal" data-d="${dk}" data-s="${sl}" aria-label="Undo: ${esc(mealName(id))}">Undo</button>` : ic('fwd', 20)}</div>${dn ? '' : lackLine(d, sl)}`; }
  }
  return h + `<button class="btn w" data-act="replan">Make a new plan</button><button class="btn o w" data-act="prefs">What I like to eat</button>`;
}
function vCookNow(s) {
  const l = canCook(), all = l.filter(x => !x.miss.length), eat = r => r.meals.includes('lunch') || r.meals.includes('supper'); head(all.length ? n2(all.length, 'dish', 'dishes') : 'Nearly there', all.length ? 'You can cook these now with what is at home.' : 'Nothing is complete yet. These need 1 or 2 things.', s);
  const row = ({ r, miss }) => `<button class="l m" style="width:100%" data-act="recipe" data-id="${r.id}">${dish(r)}<span><b>${esc(r.name)}</b><small>${r.mins} min${miss.length ? '. Missing ' + names(miss.map(i => i.k)) : ''}</small></span>${ic('fwd', 20)}</button>`;
  const part = (t, x) => x.length ? `<h2>${t}</h2>${x.map(row).join('')}` : ''; return part('Lunch and supper', all.filter(x => eat(x.r))) + part('Breakfast and snacks', all.filter(x => !eat(x.r))) + part('Missing 1 or 2 things', l.filter(x => x.miss.length && x.miss.length < 3)) + part('Missing more', l.filter(x => x.miss.length > 2)) || '<div class="empty">Tell the House section what you have, and dishes show up here.</div>';
}
function vRecipes(s) {
  head(n2(S.recipes.length, 'recipe'), 'Tap one to cook it or change it.', s); const q = ui.q.toLowerCase(), l = S.recipes.filter(r => !q || r.name.toLowerCase().includes(q)), no = r => r.ing.some(i => S.never[i.k]) || !r.meals.some(m => allowed(r, m));
  const g = [['Lunch and supper', r => !no(r) && (r.meals.includes('lunch') || r.meals.includes('supper'))], ['Breakfast', r => !no(r) && r.meals.includes('breakfast')], ['Snacks', r => !no(r) && r.meals.includes('snack')], ['Not in your plans', no]];
  return `<div class="row wrap" style="margin-top:12px"><button class="btn c s grow" data-act="addVideo">From a video link</button><button class="btn o s grow" data-act="newRecipe">Write my own</button></div><input id="rq" style="margin-top:12px" placeholder="Search" aria-label="Search recipes" value="${esc(ui.q)}">` +
    g.map(([t, f]) => { const x = l.filter(f); return x.length ? `<h2>${t}</h2>${x.map(r => `<button class="l m" style="width:100%" data-act="recipe" data-id="${r.id}">${dish(r)}<span><b>${esc(r.name)}</b><small>${r.mins} min, about ${K(portionCost(r))}${boxable(r) ? ', good for lunch boxes' : ''}</small></span>${ic('fwd', 20)}</button>`).join('')}` : ''; }).join('');
}
// Everything you can do with one meal
function mealSheet(dk, slot) {
  const d = parse(dk), id = getMeal(d, slot), r = R(id), c = covered(d, slot), t = today(), ready = isReady(d, slot), batch = slot === 'supper' && c, sess = batch ? prepSession(d) : null, can = d <= t || !r;
  const act = { d: `data-d="${dk}" data-s="${slot}"` };
  const big = photo(bigSrc(r), r && r.name), dn = done(d, slot);
  sheet(`${big}<div class="row">${big ? '' : `<div class="pic">${r ? plate(r) : box(PIC.coin)}</div>`}<div class="grow"><small>${slotLabel(slot, d)}, ${nice(d)}</small><h3>${esc(r ? r.name : id === 'out' ? (slot === 'lunch' && isWork(d) ? 'Buy lunch' : 'Eat out') : 'Nothing planned')}</h3></div></div>
   ${dn ? `<p><span class="tag">Done</span></p><button class="btn c w" data-act="unmeal" ${act.d}>Undo, I didn't ${r ? 'cook' : 'do'} this</button>` : lackLine(d, slot)}
   ${r && !dn ? `<p>${ready ? 'Already cooked. Heat it until it is steaming hot.' : batch ? `Cook ${sess.portions} portions in about ${sess.mins} min: supper and ${n2(sess.boxes.length, 'lunch box', 'lunch boxes')}.` : c && slot === 'lunch' ? 'Comes from the batch you cook on ' + DAYS_LONG[c.getDay()] + '.' : r.mins + ' min, about ' + K(mealCost(r, d, slot)) + '.'}</p>` : ''}
   ${r && !dn && !ready && !(c && slot === 'lunch') && can ? `<button class="btn c w" ${batch ? `data-act="prep" data-k="${dk}"` : `data-act="cook" data-id="${r.id}" ${act.d}`}>${ic('play', 20)} Start cooking</button>` : ''}
   ${d >= t && !done(d, slot) && !ready ? `<div class="row" style="margin-top:10px">${r ? `<button class="btn o s grow" data-act="swap" ${act.d}>${ic('swap', 20)} Swap it</button>` : ''}<button class="btn o s grow" data-act="pick" ${act.d}>Choose myself</button></div>` : ''}
   ${key(d) === key(t) && !done(d, slot) ? `<button class="btn o w" data-act="ateOut" ${act.d}>I ate out, ${K(S.settings.outCost)}</button>` : ''}
   ${r ? `<button class="btn red w" style="color:var(--ink)" data-act="recipe" data-id="${r.id}">See the recipe</button>` : ''}`);
}
const mealCost = (r, d, slot) => portionCost(r) * ppl(d, slot);
function pickSheet(dk, slot) {
  const d = parse(dk), b = batchDay(d, slot), miss = r => lackOf(r, ppl(d, slot)).length, fit = r => b ? boxable(r) : true, rs = S.recipes.filter(r => r.meals.includes(slot)).sort((a, x) => allowed(x, slot) - allowed(a, slot) || fit(x) - fit(a) || miss(a) - miss(x) || a.mins - x.mins);
  sheet(`<h3>${slotLabel(slot, d)}, ${DAYS_LONG[d.getDay()]}</h3>${b ? '<small>The first ones keep well, so they fill the lunch boxes too.</small>' : ''}<button class="l" style="width:100%" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="out">${box(PIC.coin)}<span><b>Buy food</b><small>About ${K(S.settings.outCost)}</small></span><span></span></button>` +
    rs.map(r => `<button class="l" style="width:100%" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="${r.id}">${dish(r)}<span><b>${esc(r.name)}</b><small>${r.mins} min, ${miss(r) ? 'missing ' + miss(r) : 'all at home'}${b && boxable(r) ? ', good for lunch boxes' : ''}</small></span>${getMeal(d, slot) === r.id ? ic('check', 20) : '<span></span>'}</button>`).join('') + `<button class="btn red w" data-act="setMeal" data-d="${dk}" data-s="${slot}" data-id="">Plan nothing here</button>`);
}
// The planned meal that has to wait for its ingredients
function plannedSheet(dk, slot) {
  const d = parse(dk), u = dk + '|' + slot, e = S.instead[u], r = R(e ? e.id : getMeal(d, slot)), miss = e ? e.miss : shortOf[u] || []; if (!r) return; const n = potSize(d, slot), cost = r.ing.filter(i => miss.includes(i.k)).reduce((a, i) => a + Math.ceil(Math.max(0, i.q * n - (S.kitchen[i.k] || 0)) / P(i.k).pack) * P(i.k).price, 0);
  sheet(`${photo(bigSrc(r), r.name)}<small>Planned for ${slotLabel(slot, d).toLowerCase()}, ${nice(d)}</small><h3>${esc(r.name)}</h3><p><b>Not enough ingredients.</b> ${r.mins} min to cook${cost ? ', about ' + K(cost) + ' to buy what is missing' : ''}.</p>
   ${r.ing.map(i => { const no = miss.includes(i.k); return `<div class="l two"><span><b>${esc(P(i.k).name)}</b><small>${fmtQty(i.q * n, P(i.k).unit)}</small></span>${no ? '<span class="tag" style="background:#E8452C;color:#fff">Missing</span>' : hasIt(i.k) ? ic('check') : '<small>Fine without</small>'}</div>`; }).join('')}
   ${e ? `<button class="btn c w" data-act="getPlanned" data-d="${dk}" data-s="${slot}">I can get them in time</button><small style="text-align:center;margin-top:6px">Puts this meal back and adds what is missing to your list.</small>` : `<button class="btn c w" data-act="swap" data-d="${dk}" data-s="${slot}">${ic('swap', 20)} Swap it</button>`}
   <button class="btn o w" data-act="recipe" data-id="${r.id}">See the recipe</button>${e ? `<button class="btn red w" style="color:var(--ink)" data-act="closeSheet">Keep ${esc(mealName(getMeal(d, slot)))}</button>` : ''}`);
}
function recipeSheet(id, keep) {
  const r = R(id); if (!r) return; const top = keep ? $('#sheet').scrollTop : 0, yt = vidId(r.video), th = r.thumb && r.thumb.startsWith('data:image/') ? r.thumb : yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : '', n = S.settings.people;
  const big = PHOTO[r.id] || !r.video ? photo(bigSrc(r), r.name) : '';
  sheet(`${big}<div data-recipe="${r.id}" class="row">${big || th ? '' : `<div class="pic">${plate(r)}</div>`}<div class="grow"><h3>${esc(r.name)}</h3><small>${r.mins} min, about ${K(portionCost(r) * n)}${r.prep ? `, keeps ${n2(r.keeps, 'day')} in the fridge` : ''}</small></div></div>
   ${r.sum ? `<p>${esc(r.sum)}</p>` : ''}${r.night ? `<p><b>Night before:</b> ${esc(r.night)}</p>` : ''}
   <div class="row" style="margin-top:12px"><button class="btn c s grow" data-act="cook" data-id="${r.id}">${ic('play', 20)} Cook now</button><button class="btn o s grow" data-act="tonight" data-id="${r.id}">Have it tonight</button></div>
   <h2>You need</h2>${r.ing.map(i => { const on = hasIt(i.k, i.q * n); return `<div class="l two"><span><b>${esc(P(i.k).name)}</b><small>${fmtQty(i.q * n, P(i.k).unit)}${on ? ', at home' : onList(i.k) ? ', on your list' : canSkip(r, i.k) ? ', not at home but fine without' : ', not at home'}</small></span>${on || onList(i.k) ? ic('check') : `<button class="btn o s" data-act="ingNeed" data-id="${r.id}" data-k="${i.k}" data-q="${i.q * n}">Add to list</button>`}</div>`; }).join('')}
   <h2>Steps</h2><ol>${r.steps.map(s => `<li>${esc(s.t)}${s.mins ? ` <b>${s.mins} min</b>` : ''}</li>`).join('')}</ol>
   <button class="vid" style="${th ? '' : 'aspect-ratio:auto;min-height:56px'}" data-act="video" data-id="${r.id}">${th ? `<img src="${esc(th)}" alt="" onerror="this.remove()">` : ''}<span>${r.video ? 'Watch the video' : 'Find a video'}</span></button>
   ${r.vd ? `<details style="margin-top:12px"><summary><b>What the video says</b></summary><p class="small" style="white-space:pre-line">${esc(r.vd)}</p></details>` : ''}
   <div class="row" style="margin-top:12px"><button class="btn o s grow" data-act="editRecipe" data-id="${r.id}">Change it</button><button class="btn red s" data-act="delRecipe" data-id="${r.id}">Delete</button></div>`);
  $('#sheet').scrollTop = top; if (!keep && r.video && r.vd === undefined) call('fetchVideo', r.video, r.id);
}
const vidId = u => { const m = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; };

// ---------------------------------------------------------------- house
const catOf = k => CAT_OF[k] === undefined ? (P(k).home ? 7 : 8) : CAT_OF[k];
const COUNT = ['bottle', 'jar', 'pack', 'bar', 'roll', 'can', 'tin', 'tube', 'pc', 'egg', 'loaf', 'head', 'bunch', 'sachet'];
const oneTap = p => p.inv || COUNT.includes(p.unit);
function vHouse() {
  const s = seg('house', [['stock', 'Inventory'], ['bills', 'Bills'], ['fix', 'To fix or buy']]);
  if (ui.house === 'bills') return vBills(s); if (ui.house === 'fix') return vFix(s);
  const all = Object.entries(S.prices).sort((a, b) => a[1].name.localeCompare(b[1].name)), ask = Object.keys(S.guess).filter(k => hasIt(k) && !P(k).keep); head(n2(all.filter(([k]) => hasIt(k)).length, 'thing'), "Tap what's finished. When the last one goes, it's on your list.", s);
  const tile = ([k, p]) => { const have = hasIt(k), want = onList(k), l = have && lasts(k); return `<div class="tw"><button class="tile ${have ? '' : 'no'}" data-act="tap" data-k="${k}">${thing(k)}<b>${esc(p.name)}</b><small>${have ? (S.guess[k] ? 'about ' : '') + homeQty(k) : want ? '' : 'None'}</small>${want ? '<span class="tag">On list</span>' : l && l.left <= 7 ? '<span class="tag">Low</span>' : ''}</button><button class="more" data-act="item" data-k="${k}" aria-label="More about ${esc(p.name)}">${ic('dots', 20)}</button></div>`; };
  let h = ask.length ? `<button class="btn c w" data-act="ask">Fix ${n2(ask.length, 'guessed amount')}</button>` : '';
  const own = all.filter(([k, p]) => p.keep && !S.never[k]);
  CATS.forEach((c, n) => { const l = all.filter(([k, p]) => !p.keep && !S.never[k] && catOf(k) === n); if (!l.length) return; const open = ui.cat === n; l.sort((a, b) => hasIt(b[0]) - hasIt(a[0]));
    h += `<button class="cat" data-act="cat" data-n="${n}" aria-expanded="${open}"><span class="t">${c}</span><small>${l.filter(([k]) => hasIt(k)).length} of ${l.length}</small>${ic(open ? 'minus' : 'plus', 22)}</button>${open ? `<div class="grid" style="margin:12px 0 18px">${l.map(tile).join('')}</div>` : ''}`; });
  h += `<button class="cat" data-act="cat" data-n="20" aria-expanded="${ui.cat === 20}"><span class="t">Things you own</span><small>${own.filter(([k]) => hasIt(k)).length}</small>${ic(ui.cat === 20 ? 'minus' : 'plus', 22)}</button>${ui.cat === 20 ? `<div class="chips" style="margin:12px 0 18px">${own.map(([k, p]) => `<button class="chip ${hasIt(k) ? 'on' : ''}" data-act="item" data-k="${k}">${esc(p.name)}</button>`).join('')}</div>` : ''}`;
  const nv = all.filter(([k]) => S.never[k]);
  if (nv.length) h += `<button class="cat" data-act="cat" data-n="21" aria-expanded="${ui.cat === 21}"><span class="t">Things I don't buy</span><small>${nv.length}</small>${ic(ui.cat === 21 ? 'minus' : 'plus', 22)}</button>${ui.cat === 21 ? `<small style="margin-top:10px">Tap one to bring it back.</small><div class="chips" style="margin:10px 0 18px">${nv.map(([k, p]) => `<button class="chip" data-act="unnever" data-k="${k}">${esc(p.name)}</button>`).join('')}</div>` : ''}`;
  return h + `<button class="btn w" data-act="newItem">${ic('plus', 20)} Add a thing</button>`;
}
const qWord = p => { const u = p.inv || p.unit; return u === 'pc' ? 'how many' : u === 'L' ? 'litres' : u === 'kg' ? 'kg' : fmtQty(2, u).slice(2); };
function itemSheet(k) {
  const p = P(k), have = hasIt(k), q = Math.round((S.kitchen[k] || 0) / per(p) * 100) / 100, l = lasts(k), hi = [...(S.hist[k] || [])].reverse(), same = hi.filter(x => !x.z || x.z === p.packName), shops = [...new Set(same.map(x => x.at).filter(Boolean))];
  sheet(`<div class="row"><div class="pic">${thing(k)}</div><div class="grow"><h3>${esc(p.name)}</h3><small>${have ? homeQty(k) + ' at home' : 'None at home'}${onList(k) ? ', on your list' : ''}</small></div></div>
   ${l ? `<p><b>One ${esc(p.packName)} lasts you about ${n2(Math.max(1, l.each), 'day')}.</b>${have ? ' What you have runs out around ' + nice(l.out) + '.' : ''}</p>` : have && !p.keep ? '<small style="margin-top:10px">Use it for a week or more and I can tell you how long it lasts.</small>' : ''}
   ${have && !oneTap(p) && !p.keep ? `<div class="chips" style="margin-top:12px">${[['Half left', .5], ['Nearly finished', .15], ['Finished', 0]].map(([t, f]) => `<button class="chip" data-act="portion" data-k="${k}" data-f="${f}">${t}</button>`).join('')}</div>` : ''}
   <label class="f" for="iQty">At home (${esc(qWord(p))})</label><input id="iQty" type="number" inputmode="decimal" min="0" step="any" value="${have ? q : ''}" placeholder="0">
   <div class="row"><div class="grow"><label class="f" for="iPrice">Price, ${esc(p.packName)}</label><input id="iPrice" type="number" inputmode="numeric" min="0" value="${p.price || ''}" placeholder="Not known"></div><div class="grow"><label class="f" for="iAt">Shop</label>${shopSelect('iAt', p.at)}</div></div>
   ${p.price && !p.paid ? '<small style="margin-top:6px">This price is a guess. Save it with a shop to make it real.</small>' : ''}
   <button class="btn c w" data-act="saveItem" data-k="${k}">Save</button>${p.keep ? '' : `<button class="btn o w" data-act="buy" data-k="${k}">I bought some</button>`}<button class="btn o w" data-act="want" data-k="${k}">${onList(k) ? 'Take it off my list' : 'Put it on my list'}</button>
   ${hi.length ? `<h2>What you paid</h2>${hi.slice(0, 12).map(x => `<div class="l two"><span><b>${esc(x.at || 'Shop not saved')}</b><small>${x.d ? nice(parse(x.d)) + ' ' + x.d.slice(0, 4) : 'From your earlier receipts'}${x.z && x.z !== p.packName ? ', ' + esc(x.z) : ''}</small></span><span class="t">${K(x.p)}</span></div>`).join('')}${shops.length > 1 ? `<small style="margin-top:8px">Lowest last price: ${(m => esc(m.at) + ' at ' + K(m.p))(shops.map(s => same.find(x => x.at === s)).sort((a, b) => a.p - b.p)[0])}.</small>` : ''}` : ''}
   <button class="btn red w" data-act="never" data-k="${k}">I don't buy this</button>`);
}
// Bought more or less than a full pack: type what you paid or how much you got, and the other one fills itself in.
const loose = k => { const p = P(k); return p.unit === 'kg' && p.pack <= 1 && !['cheese', 'margarine', 'spaghetti', 'macaroni', 'popcorn', 'phala'].includes(k); };
const r2 = x => String(Math.round(x * 1000) / 1000);
function buySheet(k, from) {
  const p = P(k), i = from ? shopList(0).items.find(x => x.k === k) : null, packs = i && i.packs || 0, ticked = from && S.bought[k], a = per(p);
  sheet(`<div class="row"><div class="pic">${thing(k)}</div><div class="grow"><h3>${esc(p.name)}</h3><small>How much did you buy?</small></div></div>
   <label class="f" for="buP">Price for ${esc(p.packName)}</label><input id="buP" type="number" inputmode="decimal" min="0" step="any" value="${p.price || ''}" placeholder="Not known">
   <div class="row"><div class="grow"><label class="f" for="buM">I paid (K)</label><input id="buM" type="number" inputmode="decimal" min="0" step="any" value="${packs && p.price ? Math.round(packs * p.price) : ''}"></div><div class="grow"><label class="f" for="buQ">I got (${esc(qWord(p))})</label><input id="buQ" type="number" inputmode="decimal" min="0" step="any" value="${packs ? r2(packs * p.pack / a) : ''}"></div></div>
   <small style="margin-top:6px">Type what you paid and I work out how much you got, or the other way round.</small>
   <label class="f" for="buA">Shop</label>${shopSelect('buA', p.at)}
   ${from || p.home ? '' : on01('buF', true, 'Add it to food money')}
   <button class="btn c w" data-act="saveBuy" data-k="${k}" data-from="${from || ''}">${from ? 'Put in the basket' : 'Save'}</button>${ticked ? `<button class="btn red w" data-act="tick" data-k="${k}" data-off="1">I didn't buy it</button>` : ''}`);
  $('#buM').dataset.k = k;
}
function buyMath(id) {
  const p = P($('#buM').dataset.k), a = per(p), pr = +$('#buP').value, m = +$('#buM').value, q = +$('#buQ').value; if (!(pr > 0)) return;
  if (id === 'buQ') $('#buM').value = q > 0 ? Math.round(q * a / p.pack * pr) : ''; else $('#buQ').value = m > 0 ? r2(m / pr * p.pack / a) : '';
}
const SHOPS = ['Chipiku', 'Sana', 'Game', 'Shoprite', 'Market', 'Small shop', 'Other'];
const shopSelect = (id, v) => `<select id="${id}"><option value="">Not sure</option>${(SHOPS.includes(v) || !v ? SHOPS : [v, ...SHOPS]).map(s => `<option ${s === v ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`;
function newItemSheet(from) {
  sheet(`<h3>Add a thing</h3><label class="f" for="niName">Name</label><input id="niName" placeholder="e.g. Honey">
   <label class="f" for="niCat">Where it belongs</label><select id="niCat">${CATS.map((c, i) => `<option value="${i}">${c}</option>`).join('')}</select>
   <div class="row"><div class="grow"><label class="f" for="niUnit">Count it in</label><select id="niUnit">${[['pc', 'pieces'], ['bottle', 'bottles'], ['pack', 'packs'], ['jar', 'jars'], ['tin', 'tins'], ['kg', 'kg'], ['L', 'litres'], ['tsp', 'teaspoons']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div><div class="grow"><label class="f" for="niPack">In one pack</label><input id="niPack" type="number" inputmode="decimal" step="any" min="0" value="1"></div></div>
   <div class="row"><div class="grow"><label class="f" for="niPrice">Price</label><input id="niPrice" type="number" inputmode="numeric" min="0" placeholder="Not known"></div><div class="grow"><label class="f" for="niQty">At home now</label><input id="niQty" type="number" inputmode="decimal" step="any" min="0" value="0"></div></div>
   <button class="btn c w" data-act="saveNew" data-from="${from || ''}">Add it</button>`);
}
function vBills(s) {
  const l = S.bills.map(b => ({ b, d: nextBill(b) })).sort((a, x) => a.d - x.d), nx = l[0], t = today(); const when = d => { const n = dayDiff(t, d); return n < 0 ? n2(-n, 'day') + ' late' : n === 0 ? 'due today' : n === 1 ? 'due tomorrow' : 'due ' + nice(d); };
  head('Bills', nx ? nx.b.name + ' is ' + when(nx.d) + '.' : 'Add a bill once and I remind you 3 days before.', s);
  return l.map(({ b, d }) => `<div class="l">${box(PIC.bill)}<button data-act="bill" data-id="${b.id}"><b>${esc(b.name)}</b><small>${b.amount ? K(b.amount) + ', ' : ''}${when(d)}</small></button><button class="ck" data-act="payBill" data-id="${b.id}" data-d="${key(d)}" aria-label="Paid: ${esc(b.name)}"></button></div>`).join('') +
    (S.bills.length ? '' : `<div class="chips" style="margin-top:16px">${['Rent', 'Water', 'Electricity', 'Internet'].map(x => `<button class="chip" data-act="bill" data-name="${x}">${ic('plus', 18)} ${x}</button>`).join('')}</div>`) + `<button class="btn w" data-act="bill">${ic('plus', 20)} Add a bill</button>`;
}
function billSheet(id, name) {
  const b = S.bills.find(x => x.id === id) || { name: name || '', amount: '', day: today().getDate() };
  sheet(`<h3>${id ? 'Change bill' : 'New bill'}</h3><label class="f" for="bName">Name</label><input id="bName" value="${esc(b.name)}" placeholder="e.g. Rent"><div class="row"><div class="grow"><label class="f" for="bAmt">Amount</label><input id="bAmt" type="number" inputmode="numeric" min="0" value="${b.amount || ''}" placeholder="If it's fixed"></div><div class="grow"><label class="f" for="bDay">Due on day</label><input id="bDay" type="number" inputmode="numeric" min="1" max="31" value="${b.day}"></div></div><small style="margin-top:6px">It comes back every month.</small><button class="btn c w" data-act="saveBill" data-id="${id || ''}">Save</button>${id ? `<button class="btn red w" data-act="delBill" data-id="${id}">Delete</button>` : ''}`);
}
function vFix(s) {
  const open = S.fixes.filter(f => !f.done), dn = S.fixes.filter(f => f.done), sum = open.reduce((a, f) => a + (+f.cost || 0), 0); head('To fix or buy', open.length ? n2(open.length, 'thing') + (sum ? ', about ' + K(sum) : '') + '.' : 'Broken things and things you want for the house.', s);
  const row = f => `<div class="l ${f.done ? 'done' : ''}">${box(PIC[f.kind === 'buy' ? 'basket' : 'tool'])}<button data-act="fix" data-id="${f.id}"><b>${esc(f.name)}</b><small>${f.kind === 'buy' ? 'Buy' : 'Fix'}${f.cost ? ', about ' + K(f.cost) : ''}</small></button><button class="ck ${f.done ? 'on' : ''}" data-act="fixDone" data-id="${f.id}" aria-label="Done: ${esc(f.name)}">${f.done ? ic('check') : ''}</button></div>`;
  return open.map(row).join('') + `<button class="btn w" data-act="fix">${ic('plus', 20)} Add something</button>` + (dn.length ? `<h2>Done</h2>${dn.slice(-10).map(row).join('')}` : '');
}
function fixSheet(id) {
  const f = S.fixes.find(x => x.id === id) || { name: '', cost: '', kind: 'fix' };
  sheet(`<h3>${id ? 'Change it' : 'Add to the list'}</h3><label class="f" for="fName">What is it?</label><input id="fName" value="${esc(f.name)}" placeholder="e.g. Leaking kitchen tap"><div class="row"><div class="grow"><label class="f" for="fKind">Fix or buy</label><select id="fKind"><option value="fix" ${f.kind === 'fix' ? 'selected' : ''}>Fix</option><option value="buy" ${f.kind === 'buy' ? 'selected' : ''}>Buy</option></select></div><div class="grow"><label class="f" for="fCost">About how much</label><input id="fCost" type="number" inputmode="numeric" min="0" value="${f.cost || ''}"></div></div><button class="btn c w" data-act="saveFix" data-id="${id || ''}">Save</button>${id ? `<button class="btn red w" data-act="delFix" data-id="${id}">Delete</button>` : ''}`);
}

// ---------------------------------------------------------------- shop
function shopLine(i) {
  const big = i.p.home ? 2 : i.p.shop === 'big' ? 0 : 1; return { ...i, g: big, sub: packText(i) + (i.p.price && !i.p.paid ? ', price is a guess' : i.p.at ? ', ' + i.p.at : ''), pr: i.p.price ? (i.p.paid ? '' : '~') + K(i.cost) : 'Add price' };
}
function packText(i) { const p = i.p; if (Math.abs(i.packs - Math.round(i.packs)) > 1e-6) return p.inv ? fmtQty(i.packs, p.inv) : fmtQty(i.packs * p.pack, p.unit); if (p.packName === 'each') return String(i.packs); if (p.pack === 1 && /^(head|bunch|loaf|1 kg|1 L)$/.test(p.packName)) return fmtQty(i.packs, p.unit); return i.packs > 1 ? i.packs + ' x ' + p.packName : p.packName; }
const GROUPS = ['Food, big shop', 'Food, market or small shop', 'For the house'];
function vShop() {
  const s = seg('shop', [['list', 'List'], ['next', 'Next week'], ['money', 'Food money']]); if (ui.shop === 'money') return vMoney(s);
  const off = ui.shop === 'next' ? 1 : 0, sl = shopList(off), lim = S.settings.shopLimit, blank = sl.buying.filter(i => !i.p.price).length, over = lim && sl.total > lim;
  head(K(sl.total), off ? 'A look ahead, ' + nice(sl.start) + ' to ' + nice(sl.end) + '.' : n2(sl.buying.length + sl.extras.length, 'thing') + ' to buy' + (blank ? ', ' + blank + ' without a price' : '') + '.', s);
  let h = over && !off ? `<div class="warn">${K(sl.total - lim)} over your limit of ${K(lim)}</div>` : '';
  if (!off) h += `<div class="row" style="margin-top:12px"><button class="btn c s grow" data-act="store">${ic('big', 22)} In the shop</button><button class="btn o s grow" data-act="whats">${ic('share', 20)} WhatsApp</button></div><button class="btn o s w" data-act="receipt">${ic('cam', 22)} Photo of a receipt</button>`;
  const ls = sl.buying.map(shopLine);
  GROUPS.forEach((g, n) => { const l = ls.filter(i => i.g === n); if (!l.length) return; h += `<h2>${g}</h2>` + l.map(i => `<div class="l ${i.bought ? 'done' : ''}" style="grid-template-columns:48px minmax(0,1fr) auto ${off ? '' : '46px'}">${thing(i.k)}<button data-act="item" data-k="${i.k}"><b>${esc(i.p.name)}</b><small>${esc(i.sub)}</small></button><button class="t" style="min-height:44px" data-act="price" data-k="${i.k}">${i.pr}</button>${off ? '' : `<button class="ck ${i.bought ? 'on' : ''}" data-act="tick" data-k="${i.k}" aria-label="In the basket: ${esc(i.p.name)}">${i.bought ? ic('check') : ''}</button>`}</div>`).join(''); });
  if (off) return h;
  if (sl.extras.length) h += '<h2>Also</h2>' + sl.extras.map(e => `<div class="l ${e.done ? 'done' : ''}">${box(PIC.note)}<button data-act="delX" data-id="${e.id}"><b>${esc(e.name)}</b><small>${e.price ? K(e.price) + '. ' : ''}Tap to remove</small></button><button class="ck ${e.done ? 'on' : ''}" data-act="tickX" data-id="${e.id}" aria-label="In the basket: ${esc(e.name)}">${e.done ? ic('check') : ''}</button></div>`).join('');
  if (!ls.length && !sl.extras.length) h += '<div class="empty">Nothing to buy. Tap what is finished in House and it shows up here.</div>';
  return h + `<div class="row" style="margin-top:16px"><input id="xname" class="grow" placeholder="Add something else" aria-label="Add something else"><button class="btn s" data-act="addX">Add</button></div><button class="btn c w" data-act="doneShop">Done shopping</button><button class="btn red w" style="color:var(--soft)" data-act="limit">${lim ? 'Spending limit: ' + K(lim) : 'Set a spending limit'}</button>`;
}
// Big letters, one tap per thing, for when you are walking in the shop
function storeMode() {
  const sl = shopList(0), ls = sl.buying.map(shopLine).sort((a, b) => !!a.bought - !!b.bought || a.g - b.g), lim = S.settings.shopLimit, left = lim - sl.ticked, top = $('#overlay').classList.contains('show') && $('.store') ? $('#overlay').scrollTop : 0;
  overlay(`<div class="head"><button class="round" data-act="closeOverlay" aria-label="Close">${ic('x')}</button><h1>${n2(ls.filter(i => !i.bought).length + sl.extras.filter(e => !e.done).length, 'thing')} left</h1></div><main class="store" style="min-height:calc(100vh - 150px)">${ls.map(i => `<button class="l ${i.bought ? 'done' : ''}" style="width:100%" data-act="tick" data-store="1" data-k="${i.k}"><span class="ck ${i.bought ? 'on' : ''}">${i.bought ? ic('check') : ''}</span><span><b>${esc(i.p.name)}</b><small>${esc(packText(i))}</small></span><span class="t">${i.p.price ? K(i.cost).slice(1) : '?'}</span></button>`).join('')}${sl.extras.map(e => `<button class="l ${e.done ? 'done' : ''}" style="width:100%" data-act="tickX" data-store="1" data-id="${e.id}"><span class="ck ${e.done ? 'on' : ''}">${e.done ? ic('check') : ''}</span><span><b>${esc(e.name)}</b></span><span></span></button>`).join('')}</main><div class="foot" style="margin:0">${lim && left < 0 ? `<div class="warn" style="margin:0 0 10px">${K(-left)} over your limit</div>` : ''}<div class="row"><div class="grow"><div class="big" style="font-size:28px">${K(sl.ticked)}</div>${lim ? (left >= 0 ? K(left) + ' left of ' + K(lim) : 'Limit ' + K(lim)) : 'in the basket'}</div><button class="btn" data-act="doneShop">Done</button></div></div>`);
  $('#overlay').scrollTop = top; call('keepScreenOn', true);
}
function shareText() {
  const sl = shopList(0), ls = sl.buying.map(shopLine).filter(i => !i.bought); let t = '*Shopping list*';
  GROUPS.forEach((g, n) => { const l = ls.filter(i => i.g === n); if (l.length) t += '\n\n*' + g + '*\n' + l.map(i => '- ' + i.p.name + ', ' + packText(i) + (i.p.price ? ' (' + (i.p.paid ? '' : 'about ') + K(i.cost) + ')' : '')).join('\n'); });
  if (sl.extras.length) t += '\n\n*Also*\n' + sl.extras.filter(e => !e.done).map(e => '- ' + e.name).join('\n'); return t + '\n\nTotal about ' + K(sl.total - sl.ticked);
}
function vMoney(s) {
  const t = today(), mk = key(t).slice(0, 7), m = S.spends.filter(x => x.date.slice(0, 7) === mk).sort((a, b) => b.date.localeCompare(a.date)), sp = m.reduce((a, x) => a + (+x.amount || 0), 0), bud = S.settings.foodBudget, left = bud - sp, days = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate() - t.getDate() + 1;
  head(left >= 0 ? K(left) + ' left' : K(-left) + ' over', `Food budget for ${MONTHS[t.getMonth()]}: ${K(bud)}.`, s);
  return `<div class="bar ${left < 0 ? 'over' : ''}" style="margin-top:18px"><i style="width:${bud ? Math.min(100, sp / bud * 100) : 0}%"></i></div><small>${K(sp)} spent${left > 0 ? '. About ' + K(left / days) + ' a day for ' + n2(days, 'day') : ''}.</small>
   <h2>Add food spending</h2><div class="row"><input id="spAmt" class="grow" type="number" inputmode="numeric" min="0" placeholder="Amount" aria-label="Amount"><div class="grow">${shopSelect('spAt', '')}</div></div><button class="btn c w" data-act="addSpend">Add</button>
   <h2>This month</h2>${m.map(x => `<div class="l two"><span><b>${esc(x.where || 'Food')}</b><small>${nice(parse(x.date))}${x.note ? ', ' + esc(x.note) : ''}</small></span><span class="row"><span class="t">${K(x.amount)}</span><button class="x" data-act="delSpend" data-id="${x.id}" aria-label="Remove">${ic('x', 18)}</button></span></div>`).join('') || '<div class="empty">No food spending yet.</div>'}`;
}
// ---------------------------------------------------------------- receipts
// A different pack size than the one saved, such as 2 kg sugar when the app knows the 20 kg bale
const newSize = i => { const p = S.prices[i.k]; if (!p) return 0; const z = sizeOf(i.name, p.unit); return z && Math.abs(z - p.pack) > 1e-6 ? z : 0; };
const sizeName = (z, u) => fmtQty(z, u) + (u === 'L' ? ' bottle' : ' pack');
let rec = null;
window.onReceiptBusy = () => { closeSheet(); closeOverlay(); ui.shop = 'list'; setTab('shop'); sheet('<h3>Reading the receipt</h3><p>This takes a few seconds. The very first time it needs internet and can take a minute or two.</p>'); };
window.onReceipt = function (json) {
  let j; try { j = JSON.parse(json); } catch (e) { j = { error: 1 }; } if (j.error === 2) { sheet('<h3>Not ready yet</h3><p>The first receipt needs internet, so your phone can fetch the part that reads text. Connect and try again. After that it works offline.</p><button class="btn c w" data-act="receipt">Try again</button>'); return; }
  if (j.error || !(j.lines || []).length) { sheet(`<h3>I couldn't read it</h3><p>Lay the receipt flat in good light and fill the picture with it. Take a long receipt in two photos.</p><button class="btn c w" data-act="receipt">Try again</button>`); return; }
  const r = parseReceipt(receiptRows(j.lines)); if (!r.items.length) { window.onReceipt('{"error":1}'); return; }
  rec = { shop: r.shop, total: r.total, stock: true, food: false, items: r.items.map(i => { const k = matchItem(i.name, S.prices); return { ...i, k: k || '', on: true }; }) }; closeSheet(); drawReceipt();
};
function drawReceipt() {
  const top = $('#overlay').scrollTop, opts = Object.entries(S.prices).sort((a, b) => a[1].name.localeCompare(b[1].name)), on = rec.items.filter(i => i.on), sum = on.reduce((a, i) => a + i.q * i.price, 0);
  overlay(`<div class="head"><button class="round" data-act="closeOverlay" aria-label="Close">${ic('x')}</button><h1>Check the receipt</h1></div><main><p>Untick what isn't yours. Fix anything I misread.</p><label class="f" for="rShop">Shop</label>${shopSelect('rShop', rec.shop)}
   ${rec.items.map((i, n) => `<div class="card" style="${i.on ? '' : 'opacity:.5'}"><div class="row"><input type="checkbox" id="ro${n}" data-r="${n}" data-f="on" ${i.on ? 'checked' : ''}><label class="grow" for="ro${n}"><b>${esc(i.name)}</b>${i.sure ? '' : '<small style="color:var(--red)">Check these numbers</small>'}</label></div><select style="margin-top:10px" data-r="${n}" data-f="k" aria-label="Which thing is it"><option value="">Only count the price</option><option value="__new" ${i.k === '__new' ? 'selected' : ''}>New thing, add it</option>${opts.map(([k, p]) => `<option value="${k}" ${k === i.k ? 'selected' : ''}>${esc(p.name)} (${esc(p.packName)})</option>`).join('')}</select>${newSize(i) ? `<small style="margin-top:6px">Saved as a ${sizeName(newSize(i), P(i.k).unit)}.</small>` : ''}<div class="row" style="margin-top:8px"><div style="width:84px"><small>How many</small><input type="number" inputmode="decimal" min="0" step="any" data-r="${n}" data-f="q" value="${i.q}"></div><div class="grow"><small>Price for one</small><input type="number" inputmode="numeric" min="0" data-r="${n}" data-f="price" value="${i.price}"></div></div></div>`).join('')}
   <div class="card"><div class="row"><input type="checkbox" id="rStock" ${rec.stock ? 'checked' : ''}><label for="rStock" class="grow"><b>Add them to House</b></label></div><div class="row" style="margin-top:12px"><input type="checkbox" id="rFood" ${rec.food ? 'checked' : ''}><label for="rFood" class="grow"><b>Count the food in my food money</b></label></div></div></main><div class="foot" style="margin:0"><div class="row"><div class="grow"><div class="big" style="font-size:26px">${K(sum)}</div>${rec.total > sum * .6 && rec.total < sum * 1.6 ? 'Receipt says ' + K(rec.total) : n2(on.length, 'thing')}</div><button class="btn" data-act="saveReceipt">Save</button></div></div>`);
  $('#overlay').scrollTop = top;
}
function readReceipt() { if ($('#rShop')) { rec.shop = $('#rShop').value; rec.stock = $('#rStock').checked; rec.food = $('#rFood').checked; } }

// ---------------------------------------------------------------- chores
function vChores() {
  const t = today(), l = choresOn(t), left = l.filter(c => !choreDoneOn(c.id, t)); head(left.length ? n2(left.length, 'small one') : 'All clean', left.length ? 'About ' + left.reduce((a, c) => a + c.mins, 0) + ' minutes. What you miss waits for tomorrow.' : 'Nothing else today.');
  const row = (c, d, tick) => `<div class="l ${tick && choreDoneOn(c.id, d) ? 'done' : ''}">${chorePic(c)}<button data-act="chore" data-id="${c.id}"><b>${esc(c.name)}</b><small>${c.mins} min</small></button>${tick ? `<button class="ck ${choreDoneOn(c.id, d) ? 'on' : ''}" data-act="done" data-d="${key(d)}" data-u="chore:${c.id}" aria-label="Done: ${esc(c.name)}">${choreDoneOn(c.id, d) ? ic('check') : ''}</button>` : '<span></span>'}</div>`;
  let h = l.map(c => row(c, t, 1)).join('') || '<div class="empty">No chores today.</div>'; h += '<h2>Coming up</h2>';
  for (let i = 1; i < 7; i++) { const d = addDays(t, i), x = choresOn(d).filter(c => c.every !== 1); h += `<div class="l two"><span><b>${i === 1 ? 'Tomorrow' : DAYS_LONG[d.getDay()]}</b><small>${x.map(c => esc(c.name)).join(', ') || 'Only the dishes'}</small></span><span></span></div>`; }
  return h + `<h2>All chores</h2>${S.chores.map(c => `<button class="l" style="width:100%" data-act="chore" data-id="${c.id}">${chorePic(c)}<span><b>${esc(c.name)}</b><small>${everyText(c)}, ${c.mins} min</small></span>${ic('fwd', 20)}</button>`).join('')}<button class="btn w" data-act="chore">${ic('plus', 20)} Add a chore</button>`;
}
const everyText = c => c.every ? (c.every === 1 ? 'Every day' : 'Every ' + c.every + ' days') + (c.we ? ', on days off' : '') : c.days.map(x => DAYS[x]).join(', ');
function choreSheet(id) {
  const c = S.chores.find(x => x.id === id) || { name: '', mins: 10, every: 7, time: '', we: false };
  sheet(`<h3>${id ? 'Change chore' : 'New chore'}</h3><label class="f" for="cName">What</label><input id="cName" value="${esc(c.name)}" placeholder="e.g. Water the plants"><div class="row"><div class="grow"><label class="f" for="cEvery">Every how many days</label><input id="cEvery" type="number" inputmode="numeric" min="1" max="180" value="${c.every || 7}"></div><div class="grow"><label class="f" for="cMins">Minutes</label><input id="cMins" type="number" inputmode="numeric" min="1" value="${c.mins}"></div></div><div class="row" style="margin-top:14px"><input type="checkbox" id="cWe" ${c.we ? 'checked' : ''}><label for="cWe"><b>Only on days off</b></label></div><label class="f" for="cTime">Fixed time (empty: I pick)</label><input id="cTime" type="time" value="${c.time || ''}"><button class="btn c w" data-act="saveChore" data-id="${id || ''}">Save</button>${id ? `<button class="btn red w" data-act="delChore" data-id="${id}">Delete</button>` : ''}`);
}
function taskSheet(id) {
  const x = S.tasks.find(t => t.id === id) || { name: '', date: ui.day || key(today()), time: '', mins: 30 };
  sheet(`<h3>${id ? 'Change it' : 'Add to my day'}</h3><label class="f" for="tName">What</label><input id="tName" value="${esc(x.name)}" placeholder="e.g. Study, church, call mum"><label class="f" for="tDate">Day</label><input id="tDate" type="date" value="${x.date}"><div class="row"><div class="grow"><label class="f" for="tTime">Time (empty: I pick)</label><input id="tTime" type="time" value="${x.time}"></div><div class="grow"><label class="f" for="tMins">Minutes</label><input id="tMins" type="number" inputmode="numeric" min="5" value="${x.mins}"></div></div><button class="btn c w" data-act="saveTask" data-id="${id || ''}">Save</button>${id ? `<button class="btn red w" data-act="delTask" data-id="${id}">Delete</button>` : ''}`);
}

// ---------------------------------------------------------------- sheets and full screens
function sheet(html) { $('#sheet').innerHTML = html; $('#sheet').classList.add('show'); $('#shade').classList.add('show'); $('#sheet').scrollTop = 0; }
function closeSheet() { $('#sheet').classList.remove('show'); $('#shade').classList.remove('show'); }
function overlay(html) { $('#overlay').innerHTML = html; $('#overlay').classList.add('show'); $('#overlay').scrollTop = 0; }
function closeOverlay() { $('#overlay').classList.remove('show'); $('#overlay').innerHTML = ''; call('keepScreenOn', false); if (timer.end) cancelTimer(); stopTick(); cook = null; draft = null; rec = null; }
const ovHead = (t, act, right = '') => `<div class="head"><button class="round" data-act="${act}" aria-label="Close">${ic('x')}</button><h1>${t}</h1>${right}</div>`;

// ---------------------------------------------------------------- recipes from videos
function videoSheet(link) {
  sheet(`<h3>Recipe from a video</h3><p>Paste a YouTube or TikTok link. Or in those apps tap Share and choose Home Planner.</p><label class="f" for="vLink">Link</label><input id="vLink" value="${esc(link || '')}" placeholder="https://youtu.be/..."><p id="vMsg" aria-live="polite"></p><button class="btn c w" data-act="getVideo">Get the recipe</button>`);
}
const WORDS = { rice: /\brice\b/, oil: /\boil\b/, salt: /\bsalt\b/, sugar: /\bsugar\b/, eggs: /\beggs?\b/, bread: /\bbread\b/, milk: /\bmilk\b/, tomato: /\btomato(es)?\b(?! paste| puree)/, tpaste: /tomato (paste|puree)/, onion: /\bonions?\b/, garlic: /\bgarlic\b/, pepper: /(bell|green|red|yellow) peppers?|capsicum/, carrot: /\bcarrots?\b/, cabbage: /\bcabbage\b/, potatoes: /(?<!sweet )\bpotato(es)?\b/, sweetpot: /sweet potato/, banana: /\bbananas?\b/, chicken: /\bchicken\b(?! (stock|broth|bouillon|cube))/, mince: /\bminced?\b (beef|meat)|(beef|meat) mince|ground beef/, goat: /\bgoat\b/, beef: /\bbeef\b(?! (stock|broth|mince|cube))/, pork: /\bpork\b/, beans: /(?<!green )\bbeans\b/, soya: /soya? (chunks|pieces)/, spaghetti: /spaghetti/, macaroni: /macaroni|penne|\bpasta\b/, noodles: /noodles/, flour: /\bflour\b/, bakingp: /baking powder/, yeast: /\byeast\b/, margarine: /margarine|\bbutter\b/, cheese: /\bcheese\b|cheddar/, curry: /\bcurry\b/, cubes: /stock cube|bouillon|royco|knorr|seasoning cube/, pbutter: /peanut butter/, groundnuts: /groundnuts|\bpeanuts\b/, ufa: /maize (meal|flour)|\bnsima\b/, rape: /\brape\b|sukuma/, tea: /\btea\b/ };
const typical = k => { const q = DEFAULT_RECIPES.flatMap(r => r.ing.filter(i => i[0] === k).map(i => i[1])).sort((a, b) => a - b); return q.length ? q[Math.floor(q.length / 2)] : 1; };
function draftFromVideo(v, link) {
  const title = (v.title || '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim(); const text = (v.title + '\n' + (v.desc || '')).toLowerCase();
  const ing = Object.keys(WORDS).filter(k => WORDS[k].test(text) && P(k).price !== undefined && S.prices[k]).filter((k, _, a) => !(k === 'beef' && a.includes('mince')) && !(k === 'groundnuts' && a.includes('pbutter'))).map(k => ({ k, q: typical(k) }));
  const lines = (v.desc || '').split('\n').map(l => l.trim()).filter(Boolean); const at0 = lines.findIndex(l => /^(method|directions?|instructions?|steps?|preparation|how to (make|prepare|cook))\b/i.test(l));
  const steps = (at0 >= 0 ? lines.slice(at0 + 1) : []).filter(l => l.length > 12 && !/https?:|#|subscribe|follow me|instagram|facebook/i.test(l)).slice(0, 15).map(l => { const m = /(\d+)(?:\s*(?:-|to)\s*\d+)?\s*min/i.exec(l); return { t: l.replace(/^(step\s*)?\d+[.):]\s*/i, ''), mins: m ? Math.min(240, +m[1]) : 0 }; });
  closeSheet();
  draft = { id: 'r' + uid(), name: title.slice(0, 60), emoji: '', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 3, first: '', night: '', video: link, vt: title, vc: v.author || '', vd: cleanDesc(v.desc), sum: '', thumb: v.thumb || '', ing: ing.length ? ing : [{ k: 'onion', q: 1 }], steps: steps.length ? steps : [{ t: 'Play the video and cook along.', mins: 0 }], isNew: true };
  drawEditor(); toast(ing.length ? 'Found ' + ing.length + ' ingredients. Check the amounts, then Save.' : 'The video lists no ingredients. Add them, then Save.');
}
const cleanDesc = t => (t || '').split('\n').filter(l => !/https?:|subscribe|follow me|instagram|facebook|^\s*#/i.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 900);
let wanted = '';
window.onVideo = function (json) {
  let v; try { v = JSON.parse(json); } catch (e) { return; }
  if (v.tag === 'new') { if (!wanted || !$('#vMsg')) return; const l = wanted; wanted = ''; if (v.error) { $('#vMsg').innerHTML = 'Could not read that video. Check your internet and the link. <button class="btn o s" style="margin-top:10px" data-act="byHand">Type it in myself</button>'; ui.link = l; } else draftFromVideo(v, l); return; }
  const r = R(v.tag); if (!r || v.error) return;
  r.vd = cleanDesc(v.desc); if (v.title) r.vt = v.title; r.vc = v.author || ''; save();
  if ($('#sheet').classList.contains('show') && $(`#sheet [data-recipe="${r.id}"]`)) recipeSheet(r.id, true);
};
const linkIn = t => { const m = /https:\/\/(?:[\w-]+\.)?(?:youtube\.com|youtu\.be|tiktok\.com)\/[^\s"'<>]+/i.exec(t || ''); return m ? m[0] : ''; };

// ---------------------------------------------------------------- first question and food choices
function setupView() {
  overlay(`<div class="cook"><div class="mid"><div class="pic">${box(PIC.pot)}</div><p class="step">Do you have a working fridge at home?</p><p>You cook twice a week and pack lunch for days. Cooked food left out overnight isn't safe, so I need to know.</p><button class="btn" data-act="setFridge" data-v="1">Yes, it works</button><button class="btn o" data-act="setFridge" data-v="0">No fridge</button></div></div>`);
}
function prefsSheet() {
  const s = S.settings, chips = (n, l) => `<div class="chips">${l.map(([v, t]) => `<button class="chip ${s[n].includes(v) ? 'on' : ''}" aria-pressed="${s[n].includes(v)}" data-act="pref" data-n="${n}" data-v="${v}">${t}</button>`).join('')}</div>`, num = (n, l, f = x => x) => `<div class="chips">${l.map(v => `<button class="chip ${s[n] === v ? 'on' : ''}" data-act="prefN" data-n="${n}" data-v="${v}">${f(v)}</button>`).join('')}</div>`;
  sheet(`<h3>What I like to eat</h3><label class="f">Main foods</label>${chips('bases', [['rice', 'Rice'], ['pasta', 'Pasta and noodles'], ['potato', 'Potatoes'], ['nsima', 'Nsima']])}<label class="f">Proteins</label>${chips('prots', [['chicken', 'Chicken and eggs'], ['meat', 'Beef, goat and pork'], ['beans', 'Beans and soya'], ['fish', 'Fish']])}<label class="f">Longest cooking on a work day</label>${num('quick', [20, 45, 90], v => v === 90 ? 'Any meal' : v + ' min')}<label class="f">Kitchen</label><div class="chips">${[['fridge', 'Fridge'], ['oven', 'Oven']].map(([n, t]) => `<button class="chip ${s[n] ? 'on' : ''}" aria-pressed="${!!s[n]}" data-act="prefB" data-n="${n}">${t}</button>`).join('')}</div><label class="f">I cook for</label>${num('people', [1, 2, 3, 4, 5])}<button class="btn c w" data-act="savePrefs">Make my plan</button>`);
}

// ---------------------------------------------------------------- recipe editor
let draft = null;
function editRecipe(id) { closeSheet(); const r = id ? R(id) : null; draft = r ? JSON.parse(JSON.stringify(r)) : { id: 'r' + uid(), name: '', emoji: '', meals: ['supper'], mins: 20, prep: false, keeps: 1, first: '', night: '', video: '', ing: [{ k: 'onion', q: 1 }], steps: [{ t: '', mins: 0 }], isNew: true }; drawEditor(); }
function drawEditor() {
  const r = draft, top = $('#overlay').classList.contains('show') ? $('#overlay').scrollTop : 0, opts = sel => Object.entries(S.prices).filter(([k, p]) => k === sel || !(p.home || S.never[k])).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(p.name)} (${p.unit === 'pc' ? 'pieces' : p.unit})</option>`).join('') + '<option value="__new">Something new</option>';
  overlay(ovHead(r.isNew ? 'New recipe' : 'Change recipe', 'closeOverlay', '<button class="btn s" data-act="saveRecipe">Save</button>') + `<main><label class="f" for="eName">Name</label><input id="eName" value="${esc(r.name)}"><label class="f">Good for</label><div class="chips">${SLOTS.map(m => `<button class="chip ${r.meals.includes(m) ? 'on' : ''}" data-act="eMeal" data-m="${m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div><div class="row"><div class="grow"><label class="f" for="eMins">Minutes</label><input id="eMins" type="number" inputmode="numeric" value="${r.mins}"></div><div class="grow"><label class="f" for="eKeeps">Keeps, days</label><input id="eKeeps" type="number" inputmode="numeric" value="${r.keeps}"></div></div><div class="row" style="margin-top:14px"><input type="checkbox" id="ePrep" ${r.prep ? 'checked' : ''}><label for="ePrep"><b>Good for lunch boxes</b></label></div>
   <h2>What goes in, for 1 person</h2>${r.ing.map((i, n) => `<div class="ing"><select data-ing="${n}" aria-label="Ingredient">${opts(i.k)}</select><input type="number" inputmode="decimal" step="any" data-q="${n}" value="${i.q}" aria-label="Amount"><button class="x" data-act="eDelIng" data-n="${n}" aria-label="Remove">${ic('x', 20)}</button></div>`).join('')}<button class="btn o s" data-act="eAddIng">Add one</button>
   <h2>Steps</h2>${r.steps.map((s, n) => `<div class="st"><textarea data-st="${n}" aria-label="Step ${n + 1}">${esc(s.t)}</textarea><input type="number" inputmode="numeric" data-sm="${n}" value="${s.mins || ''}" placeholder="min" aria-label="Minutes"><button class="x" data-act="eDelStep" data-n="${n}" aria-label="Remove">${ic('x', 20)}</button></div>`).join('')}<button class="btn o s" data-act="eAddStep">Add one</button>
   <h2>Extra</h2><label class="f" for="eFirst">Easy first step</label><input id="eFirst" value="${esc(r.first)}" placeholder="e.g. Put water on the stove"><label class="f" for="eNight">Do the night before</label><input id="eNight" value="${esc(r.night)}" placeholder="e.g. Soak the beans"><label class="f" for="eVideo">Video link</label><input id="eVideo" value="${esc(r.video)}"><label class="f" for="eSum">Short note</label><textarea id="eSum">${esc(r.sum || '')}</textarea></main>`); $('#overlay').scrollTop = top;
}
function readEditor() {
  const r = draft;
  r.name = $('#eName').value.trim(); r.mins = +$('#eMins').value || 0; r.keeps = Math.max(1, +$('#eKeeps').value || 1);
  r.prep = $('#ePrep').checked; r.first = $('#eFirst').value.trim(); r.night = $('#eNight').value.trim(); r.sum = $('#eSum').value.trim();
  const nv = $('#eVideo').value.trim(); if (nv !== r.video) { r.video = nv; r.thumb = ''; r.vt = ''; r.vc = ''; delete r.vd; }
  document.querySelectorAll('[data-ing]').forEach(e => { r.ing[+e.dataset.ing].k = e.value; });
  document.querySelectorAll('[data-q]').forEach(e => { r.ing[+e.dataset.q].q = +e.value || 0; });
  document.querySelectorAll('[data-st]').forEach(e => { r.steps[+e.dataset.st].t = e.value; });
  document.querySelectorAll('[data-sm]').forEach(e => { r.steps[+e.dataset.sm].mins = +e.value || 0; });
}

// ---------------------------------------------------------------- cook mode
let cook = null;
function startCook(title, steps, opts = {}) { closeSheet(); $('#toast').classList.remove('show'); cook = { title, steps, i: opts.tiny ? -1 : 0, tiny: opts.tiny || '', onFinish: opts.onFinish, recipe: opts.recipe || null, ing: opts.ing || '' }; call('keepScreenOn', true); drawCook(); }
function drawCook() {
  const c = cook, n = c.steps.length, st = c.i < 0 ? { t: c.tiny } : c.steps[c.i], last = c.i === n - 1, sr = st.rid ? R(st.rid) : c.recipe, pic = c.i < 0 || st.small ? bigSrc(sr) : stepPhoto(st.t, sr) ? src(stepPhoto(st.t, sr)) : last || !c.i ? bigSrc(sr) : '';
  overlay(`<div class="cook"><div class="row"><button class="round" data-act="closeOverlay" aria-label="Close">${ic('x')}</button><div class="grow"><b>${esc(c.title)}</b><small>${c.i < 0 ? 'Just start with this' : 'Step ' + (c.i + 1) + ' of ' + n}</small></div>${c.recipe ? `<button class="btn o s" data-act="video" data-id="${c.recipe.id}">Video</button>` : ''}</div><div class="dots">${c.steps.map((_, k) => `<i class="${k <= c.i ? 'on' : ''}"></i>`).join('')}</div>
   <div class="mid">${photo(pic)}${st.tag ? `<b>${esc(st.tag)}</b>` : ''}<p class="step ${st.small ? 'list' : ''}">${esc(st.t)}</p><div id="tbox">${st.mins ? `<button class="btn o" style="width:100%" data-act="stepTimer" data-m="${st.mins}">Start ${st.mins} min timer</button>` : ''}</div>${c.ing && c.i >= 0 ? `<details><summary><b>What do I need?</b></summary><p style="white-space:pre-line">${esc(c.ing)}</p></details>` : ''}</div>
   <div class="row"><button class="btn o" data-act="cookBack" ${c.i <= (c.tiny ? -1 : 0) ? 'disabled style="opacity:.35"' : ''}>Back</button><button class="btn grow" data-act="cookNext">${last ? 'Finished' : 'Done, next'}</button></div></div>`);
  if (timer.end) showTick();
}
function cookRecipe(id, dk, slot) {
  const r = R(id); if (!r) return; let n = dk ? ppl(parse(dk), slot) : S.settings.people; if (r.bake) n *= r.keeps;
  const ing = r.ing.map(i => P(i.k).name + ', ' + fmtQty(i.q * n, P(i.k).unit)).join('\n');
  startCook(r.name + (n > 1 ? ' for ' + n : ''), [{ t: 'Get these out on the counter:\n' + ing, small: true }, ...r.steps.map(s => ({ t: s.t, mins: s.mins }))], { tiny: r.first, recipe: r, ing, onFinish: () => { const before = snap(); if (dk) markCooked(parse(dk), slot); else { const t = today(), s = SLOTS.find(x => getMeal(t, x) === id && !done(t, x)); if (s) markCooked(t, s); else useUp(r.ing, n); } save(); toast('Enjoy. What you used is taken off House.', undoTo(before)); } });
}
function startPrep(k) {
  const d = parse(k), sess = prepSession(d); if (!sess.portions) { toast('Nothing to cook here.'); return; } const x = sess.list[0];
  startCook(x.r.name + ', ' + sess.portions + ' portions', prepSteps(sess), { tiny: x.r.first, recipe: x.r, onFinish: () => { const before = snap(); finishPrep(k); save(); toast(sess.boxes.length ? n2(sess.boxes.length, 'lunch box', 'lunch boxes') + ' ready. Well done.' : 'Supper is ready.', undoTo(before)); } });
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
    box.innerHTML = `<div class="timer">${Math.floor(left / 60)}:${pad(left % 60)}</div><button class="btn o" style="width:100%" data-act="cancelTimer">Cancel timer</button>`;
    if (!left) { stopTick(); timer.end = 0; box.innerHTML = `<div class="timer">Time's up</div>`; beep(); }
  };
  paint(); timer.h = setInterval(paint, 500);
}
function beep() { if (A) return; try { const ctx = new AudioContext(); const o = ctx.createOscillator(); o.connect(ctx.destination); o.frequency.value = 880; o.start(); setTimeout(() => o.stop(), 600); } catch (e) {} }

// ---------------------------------------------------------------- settings
const on01 = (id, on, t, s) => `<div class="row" style="padding:10px 0"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><label for="${id}" class="grow"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</label></div>`;
const tm = (id, t, v) => `<div class="grow"><label class="f" for="${id}">${t}</label><input id="${id}" type="time" value="${v}"></div>`;
const dayChips = (name, sel, multi) => `<div class="chips">${DAYS.map((d, i) => `<button class="chip ${(multi ? sel.includes(i) : sel === i) ? 'on' : ''}" data-act="setDay" data-name="${name}" data-i="${i}">${d}</button>`).join('')}</div>`;
function settingsView() {
  const s = S.settings, top = $('#sBudget') ? $('#overlay').scrollTop : 0, nOk = A ? call('notifOk') : true, xOk = A ? call('exactOk') : true;
  overlay(ovHead('Settings', 'closeSettings') + `<main>${A ? `<button class="btn c w" data-act="update">Check for updates</button><small style="text-align:center;margin-top:6px">You have version ${esc(call('version'))}</small>` : ''}
   <h2>Look</h2>${on01('sDark', s.dark, 'Dark mode')}
   <h2>Cooking</h2><label class="f">Batch days, for the lunch boxes</label>${dayChips('prepDays', s.prepDays, 1)}<div class="row">${tm('sPrepOff', 'Batch, day off', s.prepTimeOff)}${tm('sPrep', 'Batch, work day', s.prepTime)}</div><div class="row">${tm('sCook', 'Supper cooking', s.cookTime)}${tm('sLeave', 'Leave for work', s.leave)}</div><button class="btn o w" data-act="prefs2">What I like to eat</button>
   <h2>Money</h2><div class="row"><div class="grow"><label class="f" for="sBudget">Food budget a month</label><input id="sBudget" type="number" inputmode="numeric" min="0" value="${s.foodBudget}"></div><div class="grow"><label class="f" for="sOut">Buying a meal costs</label><input id="sOut" type="number" inputmode="numeric" min="0" value="${s.outCost}"></div></div><label class="f" for="sLimit">Shopping limit (empty: none)</label><input id="sLimit" type="number" inputmode="numeric" min="0" value="${s.shopLimit || ''}">
   <h2>Shopping day</h2>${dayChips('shopDay', s.shopDay)}<div class="row">${tm('sShop', 'Time', s.shopTime)}${tm('sChore', 'Day off chores from', s.choreStart)}</div>
   <h2>Hours I'm not free</h2><small>No chores or shopping go in these hours. Meals move around them.</small>${S.busy.length ? `<div class="chips" style="margin-top:12px">${S.busy.map((b, i) => `<button class="chip" data-act="delBusy" data-n="${i}" aria-label="Remove ${DAYS_LONG[b.d]} ${b.a} to ${b.b}">${DAYS[b.d]} ${b.a} to ${b.b} ${ic('x', 16)}</button>`).join('')}</div>` : ''}<label class="f" for="bDay">Day</label><select id="bDay">${DAYS_LONG.map((x, i) => `<option value="${i}" ${i === 6 ? 'selected' : ''}>${x}</option>`).join('')}</select><div class="row">${tm('bA', 'From', '')}${tm('bB', 'To', '')}</div><button class="btn o w" data-act="addBusy">Add these hours</button>
   <h2>Leave</h2><small>These days get a day-off plan: no lunch boxes and no early breakfast. Public holidays are in already, except Eid.</small><div class="row"><div class="grow"><label class="f" for="lvA">First day</label><input id="lvA" type="date"></div><div class="grow"><label class="f" for="lvB">Last day</label><input id="lvB" type="date"></div></div><button class="btn o w" data-act="leave">Add my leave</button>${Object.keys(S.off).filter(k => k >= key(today())).sort().length ? `<div class="chips" style="margin-top:12px">${Object.keys(S.off).filter(k => k >= key(today())).sort().map(k => `<button class="chip" data-act="unleave" data-k="${k}">${nice(parse(k))} ${ic('x', 16)}</button>`).join('')}</div>` : ''}
   <h2>Reminders</h2>${on01('sRem', s.reminders, 'Send me reminders')}${on01('sR1', s.remCook, 'Time to cook')}${on01('sR2', s.remNight, 'Soak beans or move frozen meat')}${on01('sR3', s.remChore, 'Chores')}${on01('sR4', s.remShop, 'Shopping day and low things')}${tm('sNight', 'Night-before jobs at', s.nightTime)}${nOk ? '' : '<button class="btn c w" data-act="askNotif">Allow notifications</button>'}${xOk ? '' : '<button class="btn o w" data-act="askExact">Make reminders arrive on time</button>'}
   <h2>Phone and data</h2>${call('canPin') ? '<button class="btn o w" data-act="pin">Add the home screen widget</button>' : ''}<button class="btn o w" data-act="backup">Back up my data</button><button class="btn o w" data-act="restore">Restore a backup</button><button class="btn o w" data-act="credits">Photo credits</button><button class="btn red w" data-act="reset">Delete everything and start again</button></main>`);
  $('#overlay').scrollTop = top;
}
function readSettings() {
  if (!$('#sBudget')) return; const s = S.settings, v = id => $('#' + id).value, c = id => $('#' + id).checked;
  Object.assign(s, { dark: c('sDark'), prepTimeOff: v('sPrepOff') || '17:30', prepTime: v('sPrep') || '19:00', cookTime: v('sCook') || '19:00', leave: v('sLeave') || '06:30', foodBudget: Math.max(0, +v('sBudget') || 0), outCost: Math.max(0, +v('sOut') || 0), shopLimit: Math.max(0, +v('sLimit') || 0), shopTime: v('sShop') || '13:00', choreStart: v('sChore') || '09:30', reminders: c('sRem'), remCook: c('sR1'), remNight: c('sR2'), remChore: c('sR3'), remShop: c('sR4'), nightTime: v('sNight') || '20:30' });
}

// ---------------------------------------------------------------- opened from a notification, the widget or a shared link
window.openRoute = function (route) {
  if (!route || route === 'timer' || S.settings.fridge === null) return; closeSheet(); closeOverlay();
  if (route.startsWith('video:')) { ui.meals = 'recipes'; setTab('meals'); const l = linkIn(route); videoSheet(l); if (l) ACTIONS.getVideo(); }
  else if (route === 'shop') { ui.shop = 'list'; setTab('shop'); } else if (route === 'meals') { ui.meals = 'week'; setTab('meals'); } else if (route === 'chores') setTab('chores'); else if (route === 'bills') { ui.house = 'bills'; setTab('house'); }
  else if (route.startsWith('prep:')) { setTab('today'); if (!S.prepDone[route.slice(5)] && route.slice(5) === key(today())) startPrep(route.slice(5)); }
  else if (route.startsWith('cook:')) { const [, dk, slot] = route.split(':'); setTab('today'); const id = getMeal(parse(dk), slot); if (R(id) && dk === key(today())) cookRecipe(id, dk, slot); }
  else if (route.startsWith('see:')) { const [, dk, type, id] = route.split(':'); setTab('today'); if (dk > key(today())) { ui.day = dk; render(); } if (type === 'meal') mealSheet(dk, id); else if (type === 'cook') mealSheet(dk, 'supper'); else if (type === 'shop') setTab('shop'); }
  else setTab('today');
};
window.onBack = function () {
  if ($('#sheet').classList.contains('show')) { closeSheet(); return true; }
  if ($('#overlay').classList.contains('show')) { if (S.settings.fridge === null) return false; if ($('#sBudget')) ACTIONS.closeSettings(); else { closeOverlay(); render(); } return true; }
  if (ui.tab !== 'today' || ui.day) { setTab('today'); return true; } return false;
};
window.onBackupLoaded = function (text) {
  const before = snap();
  try { const d = JSON.parse(text); if (!d.settings || !Array.isArray(d.recipes)) throw 0; S = d; bringUpToDate(); if (S.settings.fridge === null) { save(); render(); setupView(); return; } catchUp(); save(); closeOverlay(); render(); toast('Backup restored.'); }
  catch (e) { S = JSON.parse(before); toast('That file is not a Home Planner backup.'); }
};

// ---------------------------------------------------------------- what the buttons do
document.addEventListener('input', e => {
  const t = e.target; if (/^bu[PMQ]$/.test(t.id)) buyMath(t.id);
  if (t.id === 'rq') { ui.q = t.value; const p = t.selectionStart; render(); const n = $('#rq'); n.focus(); n.setSelectionRange(p, p); }
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.ing !== undefined && draft) { readEditor(); if (t.value === '__new') newItemSheet('recipe'); else drawEditor(); }
  if (t.dataset.r !== undefined && rec) { readReceipt(); const i = rec.items[+t.dataset.r], f = t.dataset.f; i[f] = f === 'on' ? t.checked : f === 'k' ? t.value : Math.max(0, +t.value || 0); if (f === 'q' || f === 'price') i.sure = true; drawReceipt(); }
  if (t.id === 'sDark') { readSettings(); save(); paintBars(); }
});
document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]'); if (tab) { closeSheet(); setTab(tab.dataset.tab); return; }
  const el = e.target.closest('[data-act]'); if (el && ACTIONS[el.dataset.act]) ACTIONS[el.dataset.act](el.dataset, el);
});
const val = id => $('#' + id).value.trim(), num = id => Math.max(0, +$('#' + id).value || 0);
const finish = msg => { save(); closeSheet(); render(); if (msg) toast(msg); };
const ACTIONS = {
  undo: () => { const u = ui.undo; ui.undo = null; $('#toast').classList.remove('show'); if (u) u(); },
  settings: () => { ui.pd = JSON.stringify(S.settings.prepDays); settingsView(); }, closeSettings: () => { readSettings(); if (ui.pd !== JSON.stringify(S.settings.prepDays)) replan(); save(); closeOverlay(); render(); }, closeOverlay: () => { closeOverlay(); render(); }, closeSheet: () => closeSheet(),
  view: d => { ui[d.n] = d.v; render(); window.scrollTo(0, 0); },
  day: d => { const x = $('.days').scrollLeft; ui.day = d.k === key(today()) ? '' : d.k; render(); $('.days').scrollLeft = x; },
  early: () => { ui.early = !ui.early; render(); },
  done: d => { const x = dayPlan(parse(d.d)).find(o => uidOf(o) === d.u), v = d.u.startsWith('chore:') ? !choreDoneOn(d.u.slice(6), parse(d.d)) : !(x && isDone(parse(d.d), x)), before = snap(); setDone(d.d, d.u, v); render(); if (v) toast(d.u === 'cook' ? 'Cooked. Your lunch boxes are ready.' : 'Done.', undoTo(before)); },
  tired: () => { const before = snap(), b = isPrepDay(today()), r = tired(); render(); toast(r ? r.name + ', ' + r.mins + ' min.' + (b ? ' Batch cooking moved to tomorrow.' : '') : 'I have nothing quicker.', undoTo(before)); },
  guests: d => { const g = S.guests[d.d] || 0; sheet(`<h3>Visitors</h3><p>I add their portions to the meals at home and to your list. ${nice(parse(d.d))}.</p><div class="chips">${[0, 1, 2, 3, 4, 5, 6, 8].map(n => `<button class="chip ${n === g ? 'on' : ''}" data-act="setGuests" data-d="${d.d}" data-v="${n}">${n || 'None'}</button>`).join('')}</div>`); },
  setGuests: d => { if (+d.v) S.guests[d.d] = +d.v; else delete S.guests[d.d]; finish(+d.v ? 'Portions added for ' + n2(+d.v, 'visitor') + '.' : 'Just you.'); },
  off: d => { const x = parse(d.d), before = snap(), o = isWork(x); setOff(x, o); render(); toast(o ? 'Day off. The plan is changed.' : 'Work day. The plan is changed.', undoTo(before)); },
  leave: () => { const a = $('#lvA').value, b = $('#lvB').value || a; if (!a || b < a) { toast('Pick the first and last day.'); return; } if (dayDiff(parse(a), parse(b)) > 120) { toast('That is more than 120 days.'); return; } readSettings(); for (let x = parse(a); key(x) <= b; x = addDays(x, 1)) if (isWork(x)) setOff(x, true); settingsView(); toast('Enjoy your leave.'); },
  unleave: d => { readSettings(); setOff(parse(d.k), false); settingsView(); },
  pin: () => call('pinWidget'), hidePin: () => { S.settings.pinHidden = true; save(); render(); },
  planned: d => plannedSheet(d.d, d.s), getPlanned: d => { const before = snap(), r = getPlanned(parse(d.d), d.s); closeSheet(); render(); if (r) toast(r.name + ' is back. What it needs is on your list.', undoTo(before)); },
  unmeal: d => { const before = snap(); setDone(d.d, mealUid(parse(d.d), d.s), false); closeSheet(); render(); toast('Not cooked. The ingredients are back in House.', undoTo(before)); },
  credits: () => sheet(`<h3>Photo credits</h3><p>The food photos are real, from Wikimedia Commons, cropped to fit. They show a similar dish, so yours can look different.</p>${Object.values(CREDITS).map(([t, a, l]) => `<button class="l two" style="width:100%" data-act="creditLink" data-t="${esc(t)}"><span><b style="overflow-wrap:anywhere">${esc(t.replace(/\.\w+$/, ''))}</b><small>${esc(a)}, ${esc(l)}</small></span>${ic('fwd', 20)}</button>`).join('')}`),
  creditLink: d => { const u = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(d.t.replace(/ /g, '_')); if (A) call('openUrl', u); else window.open(u, '_blank'); },
  addBusy: () => { const a = $('#bA').value, b = $('#bB').value; if (!a || !b || b <= a) { toast('Pick a start and a later end.'); return; } readSettings(); S.busy.push({ d: +$('#bDay').value, a, b }); save(); settingsView(); }, delBusy: d => { readSettings(); S.busy.splice(+d.n, 1); save(); settingsView(); },
  meal: d => mealSheet(d.d, d.s), pick: d => pickSheet(d.d, d.s),
  swap: d => { const r = swapMeal(parse(d.d), d.s); render(); if (r) mealSheet(d.d, d.s); else toast('Nothing else fits here.'); },
  setMeal: d => { const x = parse(d.d); if (d.id === 'out' || !d.id) { setMeal(x, d.s, d.id, { mine: true }); } else pickMeal(x, d.s, d.id); finish('Changed.'); },
  ateOut: d => { const before = snap(); ateOut(parse(d.d), d.s, S.settings.outCost); closeSheet(); render(); toast(K(S.settings.outCost) + ' added to food money.', undoTo(before)); },
  replan: () => { const before = snap(); replan(); render(); window.scrollTo(0, 0); toast('New plan. Meals you picked stayed.', undoTo(before)); },
  recipe: d => recipeSheet(d.id), tonight: d => { const before = snap(); pickMeal(today(), 'supper', d.id); closeSheet(); render(); toast(R(d.id).name + ' tonight.', undoTo(before)); },
  cook: d => cookRecipe(d.id, d.d, d.s), prep: d => startPrep(d.k), video: d => { const u = videoUrl(R(d.id)); if (A) call('openUrl', u); else window.open(u, '_blank'); },
  cookNext: () => { const c = cook; if (c.i >= c.steps.length - 1) { closeOverlay(); if (c.onFinish) c.onFinish(); render(); return; } c.i++; drawCook(); }, cookBack: () => { if (cook.i > (cook.tiny ? -1 : 0)) { cook.i--; drawCook(); } },
  stepTimer: d => startTimer(+d.m, cook ? cook.title : 'Timer'), cancelTimer: () => { cancelTimer(); if (cook) drawCook(); },
  ingNeed: d => { S.manual[d.k] = Math.max(S.manual[d.k] || 0, (S.kitchen[d.k] || 0) + 1e-3, +d.q); delete S.never[d.k]; save(); render(); recipeSheet(d.id, true); },
  prefs: () => prefsSheet(), prefs2: () => { readSettings(); save(); closeOverlay(); render(); prefsSheet(); }, pref: d => { const a = S.settings[d.n], i = a.indexOf(d.v); if (i < 0) a.push(d.v); else if (a.length > 1) a.splice(i, 1); else toast('Keep at least one.'); prefsSheet(); }, prefB: d => { S.settings[d.n] = !S.settings[d.n]; prefsSheet(); }, prefN: d => { S.settings[d.n] = +d.v; prefsSheet(); }, savePrefs: () => { replan(); finish('Your new plan is ready.'); },
  setFridge: d => { S.settings.fridge = d.v === '1'; replan(); closeOverlay(); render(); },
  setDay: d => { readSettings(); const s = S.settings, i = +d.i; if (d.name === 'prepDays') { const a = s.prepDays, j = a.indexOf(i); if (j >= 0) a.splice(j, 1); else a.push(i); a.sort(); } else s[d.name] = i; save(); settingsView(); },
  addVideo: () => videoSheet(''), byHand: () => { const l = ui.link; editRecipe(null); draft.video = l; drawEditor(); },
  getVideo: () => { const l = linkIn($('#vLink').value); if (!l) { $('#vMsg').textContent = 'That is not a YouTube or TikTok link.'; return; } wanted = l; $('#vMsg').textContent = 'Reading the video...'; if (A) call('fetchVideo', l, 'new'); else window.onVideo(JSON.stringify({ tag: 'new', error: 1 })); },
  newRecipe: () => editRecipe(null), editRecipe: d => editRecipe(d.id),
  delRecipe: d => { const before = snap(), n = R(d.id).name; S.recipes = S.recipes.filter(r => r.id !== d.id); for (const k in S.plan) if (parse(k) >= today()) for (const s of SLOTS) if (S.plan[k][s] === d.id) delete S.plan[k][s]; save(); closeSheet(); render(); toast(n + ' deleted.', undoTo(before)); },
  eMeal: d => { readEditor(); const m = draft.meals, i = m.indexOf(d.m); if (i < 0) m.push(d.m); else if (m.length > 1) m.splice(i, 1); drawEditor(); }, eAddIng: () => { readEditor(); draft.ing.push({ k: 'tomato', q: 1 }); drawEditor(); }, eDelIng: d => { readEditor(); draft.ing.splice(+d.n, 1); drawEditor(); }, eAddStep: () => { readEditor(); draft.steps.push({ t: '', mins: 0 }); drawEditor(); }, eDelStep: d => { readEditor(); draft.steps.splice(+d.n, 1); drawEditor(); },
  saveRecipe: () => { readEditor(); const r = draft; if (!r.name) { toast('Give it a name.'); return; } r.steps = r.steps.filter(s => s.t.trim()); if (!r.steps.length) { r.steps = [{ t: '', mins: 0 }]; drawEditor(); toast('Add at least one step.'); return; } r.ing = r.ing.filter(i => i.q > 0 && S.prices[i.k]); const nw = r.isNew; delete r.isNew; if (nw) S.recipes.push(r); else S.recipes[S.recipes.findIndex(x => x.id === r.id)] = r; save(); closeOverlay(); ui.meals = 'recipes'; render(); toast('Saved.'); },
  cat: d => { ui.cat = ui.cat === +d.n ? -1 : +d.n; render(); },
  tap: d => { const k = d.k, p = P(k); if (!hasIt(k) || !oneTap(p) || S.guess[k]) { itemSheet(k); return; } const before = snap(), had = S.kitchen[k], st = Math.min(had, per(p)); setQty(k, had - st); countUse(k, st); const gone = !S.kitchen[k]; if (gone) wantIt(k); save(); render(); toast(gone ? p.name + ' is finished. On your list.' : (p.inv || p.unit) === 'pc' ? 'One used. ' + homeQty(k) + ' left.' : 'One ' + (p.inv || p.unit) + ' finished. ' + homeQty(k) + ' left.', undoTo(before)); },
  item: d => itemSheet(d.k), ask: () => { const k = Object.keys(S.guess).find(x => hasIt(x) && !P(x).keep); if (k) itemSheet(k); },
  portion: d => { const before = snap(), k = d.k, had = S.kitchen[k], q = had * d.f; setQty(k, q); countUse(k, had - q); if (!q) wantIt(k); save(); closeSheet(); render(); toast(q ? P(k).name + ': ' + homeQty(k) + ' left.' : P(k).name + ' is finished. On your list.', undoTo(before)); },
  saveItem: d => { const k = d.k, p = P(k), q = num('iQty') * per(p), c = num('iPrice'), at0 = $('#iAt').value, had = S.kitchen[k] || 0, was = S.guess[k]; if (!was && q < had) countUse(k, had - q); setQty(k, q); if (c !== p.price || at0 !== (p.at || '')) { if (at0 || c !== p.price) addPrice(k, c, at0); } if (q) delete S.never[k]; save(); const nx = was && Object.keys(S.guess).find(x => hasIt(x) && !P(x).keep); if (nx) { render(); itemSheet(nx); toast('Saved. Next one.'); } else finish('Saved.'); },
  want: d => { if (onList(d.k)) delete S.manual[d.k]; else wantIt(d.k); finish(onList(d.k) ? 'On your list.' : 'Off your list.'); },
  never: d => { const before = snap(); S.never[d.k] = 1; S.kitchen[d.k] = 0; delete S.manual[d.k]; delete S.guess[d.k]; dropNever(); save(); closeSheet(); render(); toast('Left out of your plans and lists.', undoTo(before)); }, unnever: d => { delete S.never[d.k]; finish(P(d.k).name + ' is back.'); },
  newItem: () => newItemSheet(''),
  saveNew: d => { const name = val('niName'); if (!name) { toast('Give it a name.'); return; } const k = 'i' + uid(), c = +$('#niCat').value, unit = $('#niUnit').value, pack = num('niPack') || 1; S.prices[k] = { name, unit, pack, packName: pack === 1 ? (unit === 'pc' ? 'each' : unit === 'kg' ? '1 kg' : unit === 'L' ? '1 L' : unit) : fmtQty(pack, unit) + ' pack', price: 0, shop: 'big', home: c >= 5 && c <= 7, cat: c }; CAT_OF[k] = c; if (num('niPrice')) addPrice(k, num('niPrice'), ''); if (num('niQty')) setQty(k, num('niQty')); ui.cat = c;
    if (d.from === 'recipe' && draft) { const b = draft.ing.findIndex(i => i.k === '__new'); if (b >= 0) draft.ing[b].k = k; else draft.ing.push({ k, q: 1 }); save(); closeSheet(); drawEditor(); } else finish(name + ' added.'); },
  bill: d => billSheet(d.id, d.name), saveBill: d => { const name = val('bName'), day = Math.min(31, Math.max(1, Math.round(num('bDay')) || 1)); if (!name) { toast('Give it a name.'); return; } const t = today(), b = S.bills.find(x => x.id === d.id); if (b) Object.assign(b, { name, amount: num('bAmt'), day }); else { const nb = { id: 'b' + uid(), name, amount: num('bAmt'), day, paid: {}, from: key(t).slice(0, 7) }; if (billDay(nb, t.getFullYear(), t.getMonth()) < t) nb.from = key(new Date(t.getFullYear(), t.getMonth() + 1, 1)).slice(0, 7); S.bills.push(nb); } finish('Saved. I remind you 3 days before.'); },
  delBill: d => { const before = snap(); S.bills = S.bills.filter(b => b.id !== d.id); save(); closeSheet(); render(); toast('Deleted.', undoTo(before)); }, payBill: d => { const before = snap(); setDone(d.d, 'bill:' + d.id, true); render(); toast('Paid.', undoTo(before)); },
  fix: d => fixSheet(d.id), saveFix: d => { const name = val('fName'); if (!name) { toast('What is it?'); return; } const o = { name, kind: $('#fKind').value, cost: num('fCost') }, f = S.fixes.find(x => x.id === d.id); if (f) Object.assign(f, o); else S.fixes.push({ id: 'f' + uid(), ...o, done: '' }); finish('Saved.'); }, delFix: d => { S.fixes = S.fixes.filter(f => f.id !== d.id); finish('Deleted.'); }, fixDone: d => { const f = S.fixes.find(x => x.id === d.id); f.done = f.done ? '' : key(today()); finish(f.done ? 'Done.' : ''); },
  okNews: () => { S.news = []; save(); render(); }, dropNews: d => { const before = snap(); dropNews(d.id); render(); toast('Removed.', undoTo(before)); },
  buy: d => buySheet(d.k, d.from),
  saveBuy: d => {
    const k = d.k, p = P(k), before = snap(), m = num('buM'), at = $('#buA').value; let pr = num('buP'), q = num('buQ') * per(p); if (!q) { toast(pr ? 'Type what you paid or how much you got.' : 'Type how much you got.'); return; }
    if (!pr && m) pr = Math.round(m / q * p.pack); if (pr && (pr !== p.price || !p.paid || at !== (p.at || ''))) addPrice(k, pr, at);
    const add = x => { S.kitchen[k] = Math.max(0, (S.kitchen[k] || 0) + x); if (S.kitchen[k] < 1e-6) S.kitchen[k] = 0; }; delete S.never[k]; if (!S.use[k]) S.use[k] = { s: key(today()), n: 0 };
    if (d.from) { if (S.bought[k]) add(-S.bought[k] * p.pack); S.bought[k] = m && pr ? m / pr : q / p.pack; add(S.bought[k] * p.pack); finish(); if ($('#overlay .store')) storeMode(); toast(p.name + ', ' + fmtQty(q / per(p), p.inv || p.unit) + ' in the basket.', undoTo(before)); return; }
    const paid = m || q / p.pack * pr, food = $('#buF') && $('#buF').checked && paid; add(q); if (!onList(k)) delete S.manual[k]; if (food) S.spends.push({ id: uid(), date: key(today()), amount: Math.round(paid), where: at || 'Food shopping', note: p.name });
    finish(); toast(fmtQty(q / per(p), p.inv || p.unit) + ' added to House' + (food ? ', ' + K(paid) + ' to food money.' : '.'), undoTo(before));
  },
  tick: d => { const k = d.k, p = P(k); if (!d.off && loose(k)) { buySheet(k, 'list'); return; } if (d.off) closeSheet(); if (S.bought[k]) { S.kitchen[k] = Math.max(0, (S.kitchen[k] || 0) - S.bought[k] * p.pack); delete S.bought[k]; } else { const i = shopList(0).items.find(x => x.k === k); S.bought[k] = i.packs; S.kitchen[k] = (S.kitchen[k] || 0) + i.packs * p.pack; if (!S.use[k]) S.use[k] = { s: key(today()), n: 0 }; } save(); render(); if (d.store || (d.off && $('#overlay .store'))) storeMode(); },
  price: d => { const p = P(d.k); sheet(`<h3>${esc(p.name)}</h3><label class="f" for="pP">Price, ${esc(p.packName)}</label><input id="pP" type="number" inputmode="numeric" min="0" value="${p.price || ''}"><label class="f" for="pA">Shop</label>${shopSelect('pA', p.at)}<button class="btn c w" data-act="savePrice" data-k="${d.k}">Save the price</button><button class="btn o w" data-act="buy" data-from="list" data-k="${d.k}">I bought a different amount</button>`); }, savePrice: d => { addPrice(d.k, num('pP'), $('#pA').value); finish('Saved.'); },
  addX: () => { const n = val('xname'); if (!n) return; const k = Object.keys(S.prices).find(x => P(x).name.toLowerCase() === n.toLowerCase()); if (k) wantIt(k); else S.extras.push({ id: uid(), name: n, price: 0, done: false }); save(); render(); }, tickX: d => { const e = S.extras.find(x => x.id === d.id); e.done = !e.done; save(); render(); if (d.store) storeMode(); }, delX: d => { const before = snap(); S.extras = S.extras.filter(x => x.id !== d.id); save(); render(); toast('Removed.', undoTo(before)); },
  store: () => storeMode(), whats: () => { const t = shareText(); if (A) call('whatsapp', t); else { try { navigator.clipboard.writeText(t); } catch (e) {} toast('List copied.'); } },
  limit: () => sheet(`<h3>Spending limit</h3><p>I warn you when the list or your basket goes over this.</p><input id="lim" type="number" inputmode="numeric" min="0" value="${S.settings.shopLimit || ''}" placeholder="No limit" aria-label="Limit"><button class="btn c w" data-act="saveLimit">Save</button>`), saveLimit: () => { S.settings.shopLimit = num('lim'); finish('Saved.'); },
  doneShop: () => { const sl = shopList(0), b = sl.buying.filter(i => i.bought), food = b.filter(i => !i.p.home).reduce((a, i) => a + i.cost, 0), hs = b.filter(i => i.p.home).reduce((a, i) => a + i.cost, 0); if (!b.length && !sl.extras.some(e => e.done)) { toast('Tick what you bought first.'); return; } sheet(`<h3>Done shopping</h3><p>${n2(b.length, 'thing')} added to House.${hs ? ' Things for the house: ' + K(hs) + ', not counted as food.' : ''}</p><label class="f" for="dsAmt">What the food cost</label><input id="dsAmt" type="number" inputmode="numeric" min="0" value="${Math.round(food)}"><label class="f" for="dsAt">Shop</label>${shopSelect('dsAt', '')}<button class="btn c w" data-act="saveShop">Save</button><button class="btn o w" data-act="receipt" data-after="1">Photo of the receipt instead</button>`); },
  saveShop: () => { const a = num('dsAmt'), w = $('#dsAt').value; if (a) S.spends.push({ id: uid(), date: key(today()), amount: a, where: w || 'Food shopping', note: '' }); for (const k in S.bought) delete S.manual[k]; S.bought = {}; if (today().getDay() === S.settings.shopDay) { const k = key(today()); S.ticks[k] = S.ticks[k] || {}; S.ticks[k].shop = true; } S.extras = S.extras.filter(e => !e.done); closeOverlay(); finish(a ? K(a) + ' added to food money.' : 'Saved.'); },
  addSpend: () => { const a = num('spAmt'); if (!a) { toast('Type the amount.'); return; } S.spends.push({ id: uid(), date: key(today()), amount: a, where: $('#spAt').value || 'Food', note: '' }); save(); render(); toast('Added.'); }, delSpend: d => { const before = snap(); S.spends = S.spends.filter(s => s.id !== d.id); save(); render(); toast('Removed.', undoTo(before)); },
  receipt: d => { ui.after = !!d.after; sheet(`<h3>Photo of a receipt</h3><p>Lay it flat in good light. For a long one, take two photos. The photo is read on your phone and stays there.</p><button class="btn c w" data-act="snapR">${ic('cam', 22)} Take a photo</button><button class="btn o w" data-act="pickR">Choose a photo</button><p id="rMsg" aria-live="polite"></p>`); }, snapR: () => { call('receipt', true); }, pickR: () => { call('receipt', false); },
  saveReceipt: () => { readReceipt(); const before = snap(); let food = 0, n = 0; rec.items.filter(i => i.on && i.q && i.price).forEach(i => { let k = i.k; if (k === '__new') { k = 'i' + uid(); S.prices[k] = { name: i.name[0].toUpperCase() + i.name.slice(1).toLowerCase(), unit: 'pc', pack: 1, packName: 'each', price: 0, shop: 'big', cat: 8 }; CAT_OF[k] = 8; } if (!k) return; n++; const z = newSize({ ...i, k }); if (z) { S.prices[k].packName = sizeName(z, P(k).unit); if (S.bought[k]) { S.kitchen[k] = Math.max(0, S.kitchen[k] - S.bought[k] * P(k).pack); delete S.bought[k]; } S.prices[k].pack = z; } addPrice(k, i.price, rec.shop); delete S.never[k]; if (!P(k).home) food += i.q * i.price; if (rec.stock) { if (S.bought[k]) { S.kitchen[k] = Math.max(0, S.kitchen[k] - S.bought[k] * P(k).pack); delete S.bought[k]; } const g = S.guess[k]; setQty(k, (S.kitchen[k] || 0) + i.q * P(k).pack); if (g) S.guess[k] = g; } });
    if (rec.food && food) S.spends.push({ id: uid(), date: key(today()), amount: food, where: rec.shop || 'Food shopping', note: 'From receipt' }); if (rec.stock) for (const k in S.manual) if (!onList(k)) delete S.manual[k]; save(); closeOverlay(); render(); toast(n2(n, 'price') + ' saved.', undoTo(before)); },
  chore: d => choreSheet(d.id), saveChore: d => { const name = val('cName'); if (!name) { toast('Give it a name.'); return; } const o = { name, every: Math.max(1, Math.round(num('cEvery')) || 7), mins: num('cMins') || 10, we: $('#cWe').checked, time: $('#cTime').value }, c = S.chores.find(x => x.id === d.id); if (c) { Object.assign(c, o); delete c.days; } else S.chores.push({ id: 'c' + uid(), ...o }); finish('Saved.'); }, delChore: d => { const before = snap(); S.chores = S.chores.filter(c => c.id !== d.id); save(); closeSheet(); render(); toast('Deleted.', undoTo(before)); },
  task: d => taskSheet(d.id), saveTask: d => { const n = val('tName'); if (!n) { toast('What is it?'); return; } const o = { name: n, date: $('#tDate').value || key(today()), time: $('#tTime').value, mins: Math.max(5, num('tMins') || 30) }, x = S.tasks.find(t => t.id === d.id); if (x) Object.assign(x, o); else S.tasks.push({ id: 't' + uid(), ...o, done: '' }); finish('It is in your day.'); }, delTask: d => { const before = snap(); S.tasks = S.tasks.filter(t => t.id !== d.id); save(); closeSheet(); render(); toast('Deleted.', undoTo(before)); },
  askNotif: () => call('askNotif'), askExact: () => call('askExact'), update: () => call('checkUpdates'), restore: () => { if (A) call('loadBackup'); else toast('This works in the phone app.'); },
  backup: () => { readSettings(); save(); const f = 'home-planner-backup-' + key(today()) + '.json'; if (A) call('saveFile', JSON.stringify(S), f, 'application/json'); },
  reset: () => { sheet('<h3>Delete everything?</h3><p>Your inventory, prices, plans, bills and spending all go. Back up first if you might want them.</p><button class="btn w" style="background:#C22D15;color:#fff" data-act="reset2">Yes, delete it all</button><button class="btn o w" data-act="closeSheet">Keep my data</button>'); }, reset2: () => { S = fresh(); save(); closeSheet(); closeOverlay(); render(); setupView(); }
};

// ---------------------------------------------------------------- start
load();
for (const k in S.prices) if (CAT_OF[k] === undefined && S.prices[k].cat !== undefined) CAT_OF[k] = S.prices[k].cat;
takeTicks(); catchUp(); if (S.settings.fridge !== null) ensurePlan();
ui.cat = -1; render(); save(); if (S.settings.fridge === null) setupView();
const inbox = () => checkInbox(() => { render(); if ($('#overlay .store')) storeMode(); }); inbox();
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (saveTimer) saveNow(); return; } takeTicks(); catchUp(); if (!$('#overlay').classList.contains('show') && !$('#sheet').classList.contains('show')) render(); inbox(); });
