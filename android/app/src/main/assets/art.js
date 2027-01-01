'use strict';
/* All pictures are drawn here in code: plates made from a recipe's own ingredients, jars and bottles, and small icons. */
const INK = '#201512';
const box = (s, v = 52) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${s}</svg>`;
const BASE = { rice: '#FFF3D6', pasta: '#FFD15C', potato: '#F5B84B', nsima: '#FFFDF6', bread: '#D98F45', '': '#F3DFB6' };
const PROT = { chicken: '#E9A15A', eggs: '#FFB000', beef: '#7C3A25', mince: '#8F4A2E', pork: '#E58C7C', goat: '#8A4630', beans: '#7E2B2B', soya: '#B77B3C', cheese: '#FFC629' };
const VEG = { tomato: '#E8452C', pepper: '#2F9E55', cabbage: '#8CC63F', carrot: '#FF8A3C', onion: '#D9B3E6', rape: '#2F7D32', nkhwani: '#2F7D32', garlic: '#FFF3D6' };
function plate(r) {
  if (!r) return box(`<circle cx="26" cy="26" r="25" fill="${INK}"/><circle cx="26" cy="26" r="21" fill="#fff"/><circle cx="26" cy="26" r="14" fill="none" stroke="#E9DCC2" stroke-width="3"/>`);
  const ks = r.ing.map(i => i.k), has = k => ks.includes(k);
  if (r.bake) return box(`<path d="M5 27c0-3 42-3 42 0l-3 14c0 4-4 6-8 6H16c-4 0-8-2-8-6Z" fill="${INK}"/><circle cx="16" cy="23" r="10" fill="#D98F45"/><circle cx="36" cy="23" r="10" fill="#D98F45"/><circle cx="26" cy="17" r="11" fill="#F0B060"/><circle cx="23" cy="14" r="2.5" fill="#FFE3A8"/><circle cx="31" cy="18" r="2" fill="#FFE3A8"/>`);
  if (has('popcorn') || has('groundnuts') && ks.length < 4) { const c = has('popcorn') ? '#FFF3CF' : '#C77F3A'; return box(`<path d="M9 22h34l-5 26H14Z" fill="#E8452C"/><path d="M18 22h6l-1 26h-5ZM30 22h6l-4 26h-4Z" fill="#fff"/>${[[14, 18], [22, 13], [31, 13], [38, 18], [26, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="${INK}" stroke-width="2"/>`).join('')}`); }
  if (has('phala')) return box(`<path d="M3 24h46c0 15-9 24-23 24S3 39 3 24Z" fill="#E8452C"/><ellipse cx="26" cy="24" rx="23" ry="8" fill="${INK}"/><ellipse cx="26" cy="24" rx="19" ry="5.5" fill="#FFE9C2"/><path d="M36 22 47 5" stroke="#9A8C80" stroke-width="4" stroke-linecap="round"/>`);
  const bread = has('bread'), base = baseOf(r);
  const prot = Object.keys(PROT).find(k => has(k)), veg = Object.keys(VEG).filter(k => has(k)).slice(0, 3);
  if (bread || has('flour')) return box(`<path d="M8 8h36c6 0 7 9 2 12v22c0 3-2 5-5 5H11c-3 0-5-2-5-5V20C1 17 2 8 8 8Z" fill="#B96F2C"/><path d="M11 13h30c3 0 3 4 0 6v20c0 2-1 3-3 3H14c-2 0-3-1-3-3V19c-3-2-3-6 0-6Z" fill="#FFE3A8"/>${has('eggs') ? '<path d="M16 29c-2-8 6-12 11-10s11 3 9 10-7 9-12 8-7-3-8-8Z" fill="#fff"/><circle cx="26" cy="28" r="5" fill="#FFB000"/>' : has('cheese') ? '<path d="M15 21h22v8l-4 6-4-4-5 6-5-5-4 2Z" fill="#FFC629"/>' : prot ? `<circle cx="21" cy="26" r="5" fill="${PROT[prot]}"/><circle cx="31" cy="25" r="5" fill="${PROT[prot]}"/><circle cx="26" cy="33" r="5" fill="${PROT[prot]}"/>` : '<rect x="19" y="22" width="14" height="11" rx="2" fill="#FFC629"/>'}`);
  const noodle = base === 'pasta' ? '<path d="M12 22c4-3 6 3 10 0M11 29c4-3 7 3 11 0M14 36c3-3 5 2 8 0" stroke="#D98F00" stroke-width="2.5" fill="none" stroke-linecap="round"/>' : base === 'rice' ? '<path d="m13 22 3 2m2 4 3-1m-8 5 3 2m1-15 3 1m-1 14 3-1" stroke="#D9C08A" stroke-width="2.5" stroke-linecap="round"/>' : base === 'potato' ? '<path d="M12 23h8M14 30h8M13 36h6" stroke="#FFE08A" stroke-width="4" stroke-linecap="round"/>' : '';
  const pc = PROT[prot] || '#E8452C';
  return box(`<circle cx="26" cy="26" r="25" fill="${INK}"/><circle cx="26" cy="26" r="21.5" fill="#fff"/><path d="M9 27c0-11 8-15 17-15v29C16 42 9 37 9 27Z" fill="${BASE[base]}"/>${noodle}<path d="M28 12c9 0 15 6 15 14s-6 15-15 15Z" fill="${pc}"/>${prot === 'eggs' ? '<ellipse cx="35" cy="26" rx="7" ry="8" fill="#fff"/><circle cx="35" cy="26" r="4" fill="#FFB000"/>' : ''}${veg.map((v, i) => `<circle cx="${[32, 37, 31][i]}" cy="${[18, 33, 36][i]}" r="${3.6 - i * .3}" fill="${VEG[v]}"/>`).join('')}`);
}
const PIC = {
  lunchbox: `<rect x="3" y="14" width="46" height="31" rx="8" fill="#E8452C"/><rect x="3" y="14" width="46" height="11" rx="5" fill="#FF8FB8"/><path d="M18 14V9h16v5" fill="none" stroke="${INK}" stroke-width="4"/><rect x="21" y="21" width="10" height="8" rx="2" fill="${INK}"/>`,
  sponge: `<rect x="4" y="18" width="44" height="26" rx="8" fill="#FFC629"/><rect x="4" y="34" width="44" height="10" rx="5" fill="#2F9E55"/><circle cx="15" cy="26" r="3" fill="#E09B00"/><circle cx="27" cy="24" r="2" fill="#E09B00"/><circle cx="37" cy="28" r="3" fill="#E09B00"/><circle cx="37" cy="10" r="5" fill="#C9A6F5"/><circle cx="26" cy="8" r="3" fill="#C9A6F5"/>`,
  broom: `<path d="M37 4 25 27" stroke="#9A5B2B" stroke-width="5" stroke-linecap="round"/><path d="M17 23 32 31 28 48 5 38Z" fill="#FF8A3C"/><path d="m17 23 15 8-2 6-17-9Z" fill="${INK}"/>`,
  pot: `<path d="M6 20h40v17c0 7-5 10-10 10H16c-5 0-10-3-10-10Z" fill="#2F9E55"/><rect x="2" y="17" width="48" height="7" rx="3.5" fill="${INK}"/><circle cx="26" cy="12" r="4" fill="#E8452C"/>`,
  basket: `<path d="M5 22h42l-5 22c-1 3-2 4-5 4H15c-3 0-4-1-5-4Z" fill="#FF8FB8"/><path d="M17 27v15M26 27v15M35 27v15" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M14 22 21 6M38 22 31 6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><rect x="2" y="19" width="48" height="7" rx="3.5" fill="${INK}"/>`,
  shirt: `<path d="M17 6 3 15l6 11 5-3v24h24V23l5 3 6-11L35 6c-2 7-16 7-18 0Z" fill="#FF8A3C"/><path d="M17 6c2 7 16 7 18 0" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="26" cy="24" r="2" fill="${INK}"/><circle cx="26" cy="33" r="2" fill="${INK}"/>`,
  bed: `<rect x="3" y="12" width="6" height="34" rx="3" fill="${INK}"/><rect x="43" y="22" width="6" height="24" rx="3" fill="${INK}"/><rect x="7" y="28" width="38" height="12" fill="#C9A6F5"/><rect x="10" y="20" width="14" height="10" rx="4" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  bin: `<path d="M10 16h32l-3 30c0 2-2 3-4 3H17c-2 0-4-1-4-3Z" fill="#2F9E55"/><rect x="6" y="10" width="40" height="7" rx="3.5" fill="${INK}"/><rect x="20" y="4" width="12" height="7" rx="3" fill="${INK}"/><path d="M21 23v18M31 23v18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  tap: `<path d="M8 20h22c9 0 13 5 13 12v3H32v-2c0-2-1-3-4-3H8Z" fill="#C9A6F5"/><rect x="4" y="15" width="7" height="20" rx="3" fill="${INK}"/><rect x="16" y="7" width="16" height="5" rx="2.5" fill="${INK}"/><path d="M24 12v8" stroke="${INK}" stroke-width="5"/><path d="M37 39c4 5 4 9 0 9s-4-4 0-9Z" fill="#FF8FB8"/>`,
  door: `<rect x="11" y="4" width="30" height="45" rx="3" fill="${INK}"/><rect x="15" y="8" width="22" height="41" fill="#E8452C"/><circle cx="32" cy="30" r="2.5" fill="#FFC629"/>`,
  moon: `<path d="M34 5a22 22 0 1 0 12 33A19 19 0 0 1 34 5Z" fill="#FFC629"/><circle cx="41" cy="14" r="3" fill="#FF8A3C"/><circle cx="33" cy="24" r="2" fill="#FF8A3C"/>`,
  bill: `<path d="M9 4h34v44l-6-4-5 4-6-4-6 4-5-4-6 4Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M16 15h20M16 23h20M16 31h11" stroke="#E8452C" stroke-width="4" stroke-linecap="round"/>`,
  note: `<rect x="6" y="6" width="40" height="40" rx="6" fill="#FF8FB8"/><path d="m15 27 8 8 15-18" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  coin: `<circle cx="26" cy="26" r="23" fill="${INK}"/><circle cx="26" cy="26" r="18" fill="#FFC629"/><path d="M20 15v22M32 15 21 26l11 11" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  tool: `<path d="M34 5a12 12 0 0 0-12 16L5 38l9 9 17-17a12 12 0 0 0 16-12l-7 5-8-3-2-8Z" fill="#FF8A3C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
};
const CHORE_PIC = [[/laundr|iron|cloth|shirt/, 'shirt'], [/bed|sheet/, 'bed'], [/rubbish|bin|trash/, 'bin'], [/toilet|sink|shower|bath|water/, 'tap'], [/sweep|mop|floor|dust|living/, 'broom'], [/fridge|old food/, 'bin']];
const chorePic = c => box(PIC[(CHORE_PIC.find(([re]) => re.test(c.name.toLowerCase())) || [0, 'sponge'])[1]]);
// A real photo when there is one, then the picture from a saved video, then the drawing.
const src = (n, s) => 'photos/' + n + (s ? '_s' : '') + '.webp';
const dish = r => r && PHOTO[r.id] ? `<img class="ph" loading="lazy" src="${src(PHOTO[r.id], 1)}" alt="">` : r && /^data:image\//.test(r.thumb || '') ? `<img class="ph" loading="lazy" src="${esc(r.thumb)}" alt="">` : plate(r);
const bigSrc = r => !r ? '' : PHOTO[r.id] ? src(PHOTO[r.id]) : /^data:image\//.test(r.thumb || '') ? r.thumb : vidId(r.video) ? `https://i.ytimg.com/vi/${vidId(r.video)}/hqdefault.jpg` : '';
const photo = (u, name = '') => u ? `<img class="big-ph" src="${esc(u)}" alt="${esc(name)}" onerror="this.remove()">` : '';
function rowPic(o, x) { return x.r ? dish(x.r) : o.type === 'chore' ? chorePic(o.c) : o.type === 'meal' ? box(PIC.coin) : box(PIC[{ leave: 'door', shop: 'basket', night: 'moon', bill: 'bill', task: 'note', cook: 'pot' }[o.type] || 'note']); }

// Things in the house: a shape and two colours
const SHAPE = {
  bottle: (a, b) => `<rect x="20" y="2" width="12" height="9" rx="2" fill="${INK}"/><path d="M20 10h12c0 7 8 7 8 15v20c0 3-2 5-5 5H17c-3 0-5-2-5-5V25c0-8 8-8 8-15Z" fill="${a}" stroke="${INK}" stroke-width="2.5"/><rect x="12" y="28" width="28" height="12" fill="${b}"/>`,
  jar: (a, b) => `<rect x="12" y="4" width="28" height="9" rx="3" fill="${b}" stroke="${INK}" stroke-width="2.5"/><rect x="9" y="13" width="34" height="36" rx="8" fill="${a}" stroke="${INK}" stroke-width="2.5"/><rect x="10" y="25" width="32" height="13" fill="${b}"/>`,
  bag: (a, b) => `<path d="M12 7h28l-3 6c6 8 8 32 4 36H11c-4-4-2-28 4-36Z" fill="${a}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="26" cy="32" r="9" fill="${b}"/>`,
  pack: (a, b) => `<path d="M9 5h34v42H9Z" fill="${a}" stroke="${INK}" stroke-width="2.5"/><path d="M9 5h34v8H9ZM9 40h34v7H9Z" fill="${b}"/><circle cx="26" cy="27" r="8" fill="#fff"/>`,
  bar: (a, b) => `<rect x="4" y="17" width="44" height="24" rx="9" fill="${a}" stroke="${INK}" stroke-width="2.5"/><rect x="13" y="24" width="26" height="10" rx="5" fill="${b}"/><circle cx="40" cy="10" r="4" fill="#C9A6F5"/><circle cx="31" cy="8" r="2.5" fill="#C9A6F5"/>`,
  roll: (a, b) => `<rect x="9" y="10" width="34" height="34" rx="4" fill="${a}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="26" cy="10" rx="17" ry="6" fill="${a}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="26" cy="10" rx="6" ry="2.5" fill="${b}"/>`,
  can: (a, b) => `<rect x="19" y="2" width="14" height="8" rx="2" fill="${INK}"/><rect x="14" y="10" width="24" height="39" rx="5" fill="${a}" stroke="${INK}" stroke-width="2.5"/><rect x="15" y="22" width="22" height="14" fill="${b}"/>`,
  tube: (a, b) => `<path d="M12 4h28l-5 36H17Z" fill="${a}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="m14 15 24 0-2 11H16Z" fill="${b}"/><rect x="19" y="40" width="14" height="9" rx="2" fill="${INK}"/>`,
  veg: (a, b) => `<circle cx="26" cy="30" r="19" fill="${a}" stroke="${INK}" stroke-width="2.5"/><path d="M26 13c-2-6 2-9 8-10 0 6-3 9-8 10Zm0 0c-4-4-9-4-12 0 4 3 9 3 12 0Z" fill="${b}" stroke="${INK}" stroke-width="2"/><path d="M15 26c1-5 4-7 7-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  meat: (a, b) => `<path d="M7 27C5 13 19 4 32 8s16 15 12 26-16 14-24 11S9 38 7 27Z" fill="${a}" stroke="${INK}" stroke-width="2.5"/><path d="M14 27c-1-9 8-14 16-11" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="33" cy="27" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`,
  egg: (a, b) => `<path d="M26 5c9 0 15 14 15 24s-6 18-15 18-15-8-15-18S17 5 26 5Z" fill="${a}" stroke="${INK}" stroke-width="2.5"/><path d="M19 22c1-5 3-8 6-9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  loaf: (a, b) => `<path d="M9 9h34c7 0 7 10 2 13v22c0 2-1 3-3 3H10c-2 0-3-1-3-3V22C2 19 2 9 9 9Z" fill="${a}" stroke="${INK}" stroke-width="2.5"/><path d="M17 16v8M26 16v8M35 16v8" stroke="${b}" stroke-width="4" stroke-linecap="round"/>`,
  thing: (a, b) => `<rect x="6" y="14" width="40" height="33" rx="7" fill="${a}" stroke="${INK}" stroke-width="2.5"/><path d="M18 14V7h16v7" fill="none" stroke="${INK}" stroke-width="4"/><rect x="6" y="25" width="40" height="8" fill="${b}"/>`
};
const LOOK = {
  oil: ['bottle', '#FFC629', '#E8452C'], salt: ['bag', '#fff', '#FF8A3C'], sugar: ['bag', '#D98F45', '#fff'], cubes: ['pack', '#FFC629', '#E8452C'], tsauce: ['bottle', '#E8452C', '#fff'], soysauce: ['bottle', '#5A2A1E', '#FF8A3C'], worcester: ['bottle', '#7E3A22', '#FFC629'], mayo: ['jar', '#FFF3CF', '#2F9E55'], gravy: ['pack', '#A3562B', '#FFC629'], bpepper: ['bottle', '#3A2A24', '#FF8FB8'], turmeric: ['pack', '#FFB000', '#E8452C'], ricespice: ['pack', '#FF8A3C', '#2F9E55'], curry: ['jar', '#FFB000', '#7E2B2B'], vinegar: ['bottle', '#FFF3CF', '#8CC63F'], margarine: ['jar', '#FFE14D', '#E8452C'], pbutter: ['jar', '#C77F3A', '#E8452C'], tpaste: ['can', '#E8452C', '#fff'],
  rice: ['bag', '#FFF9EC', '#2F9E55'], ufa: ['bag', '#FFF9EC', '#FFC629'], beans: ['bag', '#9E3B33', '#FFF3CF'], groundnuts: ['bag', '#D98F45', '#FFF3CF'], phala: ['bag', '#FFE3A8', '#E8452C'], flour: ['bag', '#fff', '#FF8FB8'], spaghetti: ['pack', '#FFD15C', '#E8452C'], macaroni: ['pack', '#FFD15C', '#2F9E55'], noodles: ['pack', '#FF8A3C', '#FFC629'], soya: ['bag', '#B77B3C', '#FFC629'],
  chicken: ['meat', '#F0B060', '#FFE3A8'], beef: ['meat', '#B5432A', '#F2A093'], mince: ['meat', '#C4543B', '#F2A093'], pork: ['meat', '#F2A093', '#fff'], goat: ['meat', '#9E4630', '#F2A093'], eggs: ['egg', '#F3C48B', '#fff'], milk: ['bottle', '#fff', '#FF8FB8'], cheese: ['pack', '#FFC629', '#FF8A3C'], bread: ['loaf', '#D98F45', '#FFE3A8'],
  tomato: ['veg', '#E8452C', '#2F9E55'], onion: ['veg', '#D08BC4', '#8CC63F'], garlic: ['veg', '#FFF3E0', '#8CC63F'], pepper: ['veg', '#2F9E55', '#8CC63F'], carrot: ['veg', '#FF8A3C', '#2F9E55'], cabbage: ['veg', '#A9D46A', '#2F9E55'], potatoes: ['veg', '#D9A55B', '#8CC63F'],
  tea: ['pack', '#E8452C', '#FFC629'], decaf: ['jar', '#5A2A1E', '#E8452C'], sobo: ['bottle', '#FF8A3C', '#fff'], coke: ['bottle', '#5A1E14', '#E8452C'], dragon: ['can', '#2B1B17', '#E8452C'], washpowder: ['bag', '#FFE14D', '#2F9E55'], greensoap: ['bar', '#6DBE57', '#A9DE97'], dishwash: ['bottle', '#FFE14D', '#2F9E55'], bleach: ['bottle', '#fff', '#E8452C'], pinegel: ['bottle', '#2F9E55', '#FFC629'], stasoft: ['pack', '#C9A6F5', '#fff'], glade: ['can', '#C9A6F5', '#fff'],
  toiletpaper: ['roll', '#fff', '#C99A6A'], protex: ['bar', '#FFF9EC', '#FF8FB8'], dettol: ['bar', '#FF8A3C', '#FFD0A8'], toothpaste: ['tube', '#fff', '#E8452C'], vaseline: ['jar', '#FFF3CF', '#FFC629'], deodorant: ['can', '#3A2A24', '#FF8FB8'], kiwi: ['can', '#3A2A24', '#E8452C']
};
const UNIT_SHAPE = { bottle: 'bottle', jar: 'jar', pack: 'pack', bar: 'bar', roll: 'roll', can: 'can', tin: 'can', tube: 'tube', kg: 'bag', egg: 'egg', loaf: 'loaf', bag: 'pack', tsp: 'jar', tbsp: 'can', L: 'bottle', bunch: 'veg', head: 'veg', sachet: 'pack' };
const HUES = [['#FFC629', '#E8452C'], ['#FF8FB8', '#fff'], ['#6DBE57', '#FFE14D'], ['#FF8A3C', '#fff'], ['#C9A6F5', '#FFC629']];
function thing(k) { const l = LOOK[k]; if (l) return box(SHAPE[l[0]](l[1], l[2])); let h = 0; for (const c of k) h += c.charCodeAt(0); const p = P(k), [a, b] = HUES[h % 5]; return box(SHAPE[p.home ? UNIT_SHAPE[p.unit] || 'thing' : UNIT_SHAPE[p.unit] || 'veg'](a, b)); }

const IC = {
  today: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  meals: '<path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM2 11h20M9 7c-1-2 1-2 0-4M14 7c-1-2 1-2 0-4"/>',
  house: '<path d="m3 11 9-8 9 8M5.5 9.5V20h13V9.5M10 20v-6h4v6"/>',
  shop: '<path d="M4 10h16l-2 10H6ZM8 10l3-7M16 10l-3-7"/>',
  chores: '<path d="M17 2l-5 9M8 10l8 4-2 8L3 17Z"/>',
  gear: '<path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.8"/><circle cx="9" cy="17" r="2.8"/>',
  x: '<path d="M5 5l14 14M19 5 5 19"/>', back: '<path d="M15 4l-8 8 8 8"/>', fwd: '<path d="M9 4l8 8-8 8"/>', check: '<path d="M4 13l5 5L20 6"/>', plus: '<path d="M12 4v16M4 12h16"/>', minus: '<path d="M4 12h16"/>', swap: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>', dots: '<path d="M5 12h.1M12 12h.1M19 12h.1"/>', play: '<path d="M8 5l11 7-11 7Z"/>', cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4Z"/><circle cx="12" cy="13" r="3.2"/>', share: '<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>', big: '<path d="M3 19 9 5l6 14M5 14h8M16 19l3-8 3 8M17 17h4"/>'
};
const ic = (n, s = 24) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
