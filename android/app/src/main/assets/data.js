// Starting data for Home Planner. Everything here can be edited inside the app.
// Prices are rough Malawi Kwacha estimates; the app learns your real prices when you edit them while shopping.

const DEFAULT_PRICES = {
  ufa:        { name: 'Maize flour (ufa woyera)', unit: 'kg', pack: 10, packName: '10 kg bag', price: 22000, shop: 'big', staple: true },
  rice:       { name: 'Rice', unit: 'kg', pack: 5, packName: '5 kg bag', price: 18000, shop: 'big', staple: true },
  oil:        { name: 'Cooking oil', unit: 'L', pack: 2, packName: '2 L bottle', price: 12000, shop: 'big', staple: true },
  salt:       { name: 'Salt', unit: 'kg', pack: 0.5, packName: '500 g pack', price: 800, shop: 'big', staple: true },
  sugar:      { name: 'Sugar', unit: 'kg', pack: 2, packName: '2 kg pack', price: 7000, shop: 'big', staple: true },
  tea:        { name: 'Tea bags', unit: 'bag', pack: 100, packName: 'box of 100', price: 4500, shop: 'big', staple: true },
  cubes:      { name: 'Stock cubes (Royco/Knorr)', unit: 'cube', pack: 12, packName: 'pack of 12', price: 1500, shop: 'big', staple: true },
  curry:      { name: 'Curry powder', unit: 'tsp', pack: 40, packName: 'small tin', price: 1800, shop: 'big', staple: true },
  phala:      { name: 'Porridge flour (likuni phala)', unit: 'kg', pack: 1, packName: '1 kg pack', price: 2800, shop: 'big', staple: true },
  pbutter:    { name: 'Peanut butter', unit: 'kg', pack: 0.4, packName: '400 g jar', price: 4500, shop: 'big', staple: true },
  spaghetti:  { name: 'Spaghetti', unit: 'kg', pack: 0.5, packName: '500 g pack', price: 2200, shop: 'big', staple: false },
  soya:       { name: 'Soya pieces', unit: 'kg', pack: 0.5, packName: '500 g pack', price: 3000, shop: 'big', staple: false },
  beans:      { name: 'Dry beans', unit: 'kg', pack: 1, packName: '1 kg', price: 3500, shop: 'big', staple: false },
  nsinjiro:   { name: 'Groundnut flour (nsinjiro)', unit: 'kg', pack: 0.5, packName: '500 g', price: 3000, shop: 'small', staple: false },
  chicken:    { name: 'Chicken pieces', unit: 'kg', pack: 1, packName: '1 kg', price: 9000, shop: 'big', staple: false },
  beef:       { name: 'Beef (stewing)', unit: 'kg', pack: 1, packName: '1 kg', price: 10000, shop: 'big', staple: false },
  mince:      { name: 'Beef mince', unit: 'kg', pack: 0.5, packName: '500 g', price: 5500, shop: 'big', staple: false },
  usipa:      { name: 'Usipa (dried)', unit: 'kg', pack: 0.25, packName: 'small bag', price: 2500, shop: 'small', staple: false },
  eggs:       { name: 'Eggs', unit: 'egg', pack: 30, packName: 'tray of 30', price: 9000, shop: 'big', staple: false },
  bread:      { name: 'Bread', unit: 'loaf', pack: 1, packName: 'loaf', price: 2000, shop: 'small', staple: false },
  milk:       { name: 'Milk', unit: 'L', pack: 1, packName: '1 L', price: 2500, shop: 'small', staple: false },
  tomato:     { name: 'Tomatoes', unit: 'pc', pack: 1, packName: 'each', price: 200, shop: 'small', staple: false },
  onion:      { name: 'Onions', unit: 'pc', pack: 1, packName: 'each', price: 250, shop: 'small', staple: false },
  garlic:     { name: 'Garlic', unit: 'head', pack: 1, packName: 'head', price: 500, shop: 'small', staple: false },
  pepper:     { name: 'Green pepper', unit: 'pc', pack: 1, packName: 'each', price: 300, shop: 'small', staple: false },
  carrot:     { name: 'Carrots', unit: 'pc', pack: 1, packName: 'each', price: 200, shop: 'small', staple: false },
  cabbage:    { name: 'Cabbage', unit: 'pc', pack: 1, packName: 'head', price: 1500, shop: 'small', staple: false },
  rape:       { name: 'Rape (mpiru)', unit: 'bunch', pack: 1, packName: 'bunch', price: 500, shop: 'small', staple: false },
  nkhwani:    { name: 'Pumpkin leaves (nkhwani)', unit: 'bunch', pack: 1, packName: 'bunch', price: 500, shop: 'small', staple: false },
  potatoes:   { name: 'Irish potatoes', unit: 'kg', pack: 1, packName: '1 kg', price: 1500, shop: 'small', staple: false },
  sweetpot:   { name: 'Sweet potatoes', unit: 'kg', pack: 1, packName: '1 kg', price: 1200, shop: 'small', staple: false },
  banana:     { name: 'Bananas', unit: 'pc', pack: 1, packName: 'each', price: 150, shop: 'small', staple: false }
};

// Quantities are for ONE portion (one person, one meal).
// prep: good for cooking ahead on meal-prep day. keeps: days it stays good in the fridge.
// first: the tiny first step shown when you just need to get started.
// night: something to do the night before (shown as a reminder).
const NSIMA_STEPS = [
  { t: 'Nsima: boil water in a pot (about 2 cups per portion).', mins: 8, ns: true },
  { t: 'Mix a little flour with cold water, add it to the boiling water and stir. Let this porridge cook.', mins: 5, ns: true },
  { t: 'Add the rest of the flour bit by bit, turning hard with the nsima stick until thick and smooth.', mins: 5, ns: true },
  { t: 'Cover and leave on low heat, then shape with a wet spoon.', mins: 3, ns: true }
];

const DEFAULT_RECIPES = [
  // ---------- Breakfast ----------
  { id: 'phala', name: 'Phala with milk', emoji: '🥣', meals: ['breakfast'], mins: 15, prep: false, keeps: 1,
    first: 'Put a small pot with 2 cups of water on the stove.',
    ing: [['phala', 0.08], ['sugar', 0.02], ['milk', 0.1]],
    steps: [
      { t: 'Boil about 2 cups of water.', mins: 5 },
      { t: 'Mix the porridge flour with a little cold water into a paste.' },
      { t: 'Stir the paste into the boiling water. Keep stirring so no lumps form.', mins: 8 },
      { t: 'Stir in the milk and sugar. Serve.' }
    ] },
  { id: 'eggsbread', name: 'Tea, bread and eggs', emoji: '🍳', meals: ['breakfast'], mins: 10, prep: false, keeps: 1,
    first: 'Fill the kettle and switch it on.',
    ing: [['bread', 0.25], ['eggs', 2], ['tea', 1], ['sugar', 0.02], ['milk', 0.1], ['oil', 0.01]],
    steps: [
      { t: 'Boil water for tea.', mins: 3 },
      { t: 'Heat a little oil in a pan, crack in 2 eggs and fry (or scramble).', mins: 4 },
      { t: 'Make tea with milk and sugar. Slice the bread and serve.' }
    ] },
  { id: 'sweetpot', name: 'Sweet potatoes and tea', emoji: '🍠', meals: ['breakfast'], mins: 25, prep: true, keeps: 3,
    first: 'Wash the sweet potatoes in the sink.',
    ing: [['sweetpot', 0.4], ['tea', 1], ['sugar', 0.02], ['milk', 0.1]],
    steps: [
      { t: 'Wash the sweet potatoes and put them in a pot. Cover with water.' },
      { t: 'Boil until soft (a knife goes in easily).', mins: 20 },
      { t: 'Make tea and serve. On prep day: cool, then keep in the fridge and warm up each morning.' }
    ] },
  { id: 'omelette', name: 'Egg and veg omelette with bread', emoji: '🥚', meals: ['breakfast'], mins: 15, prep: false, keeps: 1,
    first: 'Take out 2 eggs, a tomato and an onion.',
    ing: [['eggs', 2], ['onion', 0.5], ['tomato', 1], ['pepper', 0.25], ['bread', 0.25], ['oil', 0.01], ['salt', 0.002]],
    steps: [
      { t: 'Chop the onion, tomato and green pepper small.' },
      { t: 'Beat the eggs with a pinch of salt.' },
      { t: 'Fry the vegetables in a little oil.', mins: 3 },
      { t: 'Pour in the eggs, cook until set, then fold. Serve with bread.', mins: 4 }
    ] },

  // ---------- Lunch / supper ----------
  { id: 'chicken', name: 'Nsima with chicken stew', emoji: '🍗', meals: ['lunch', 'supper'], mins: 50, prep: true, keeps: 3,
    first: 'Take the chicken out and put it in a bowl in the sink.',
    ing: [['ufa', 0.2], ['chicken', 0.25], ['tomato', 1], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [
      { t: 'Wash the chicken pieces.' },
      { t: 'Boil the chicken with a little salt and water until nearly soft.', mins: 20 },
      { t: 'Chop onion and tomatoes while it boils.' },
      { t: 'Fry onion in oil until soft, add tomatoes and cook down.', mins: 6 },
      { t: 'Add the chicken, a stock cube and a little water. Simmer.', mins: 10 },
      ...NSIMA_STEPS
    ] },
  { id: 'beef', name: 'Nsima with beef stew', emoji: '🥩', meals: ['lunch', 'supper'], mins: 70, prep: true, keeps: 3,
    first: 'Put the beef in a pot with water and turn on the stove.',
    ing: [['ufa', 0.2], ['beef', 0.2], ['tomato', 1], ['onion', 0.5], ['potatoes', 0.15], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [
      { t: 'Put the beef in a pot with water and a little salt. Boil until soft.', mins: 40 },
      { t: 'Chop onion, tomatoes and potatoes while it boils.' },
      { t: 'Fry the onion, add tomatoes and cook down.', mins: 6 },
      { t: 'Add beef, potatoes, a stock cube and some of the beef water. Simmer until potatoes are soft.', mins: 15 },
      ...NSIMA_STEPS
    ] },
  { id: 'beans', name: 'Nsima with beans', emoji: '🫘', meals: ['lunch', 'supper'], mins: 120, prep: true, keeps: 4,
    first: 'Rinse the soaked beans and put them in a pot of water.',
    night: 'Soak the beans in a bowl of water tonight.',
    ing: [['ufa', 0.2], ['beans', 0.1], ['tomato', 1], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [
      { t: 'Rinse the beans you soaked last night. Cover with fresh water.' },
      { t: 'Boil until soft. Add water if it gets low.', mins: 90 },
      { t: 'Fry chopped onion and tomatoes in oil.', mins: 6 },
      { t: 'Add the beans, a stock cube and salt. Simmer until thick.', mins: 10 },
      ...NSIMA_STEPS
    ] },
  { id: 'mpiru', name: 'Nsima with mpiru and nsinjiro', emoji: '🥬', meals: ['lunch', 'supper'], mins: 30, prep: false, keeps: 1,
    first: 'Wash the rape leaves in a bowl of water.',
    ing: [['ufa', 0.2], ['rape', 0.5], ['nsinjiro', 0.05], ['tomato', 1], ['onion', 0.5], ['salt', 0.002]],
    steps: [
      { t: 'Wash and chop the rape. Chop tomato and onion.' },
      { t: 'Boil a little water with the tomato and onion.', mins: 3 },
      { t: 'Add the rape and cook.', mins: 5 },
      { t: 'Mix the groundnut flour with a little water and stir it in. Simmer.', mins: 8 },
      ...NSIMA_STEPS
    ] },
  { id: 'nkhwani', name: 'Nsima with nkhwani and nsinjiro', emoji: '🌿', meals: ['lunch', 'supper'], mins: 35, prep: false, keeps: 1,
    first: 'Start picking the pumpkin leaves off the stems.',
    ing: [['ufa', 0.2], ['nkhwani', 0.5], ['nsinjiro', 0.05], ['tomato', 1], ['salt', 0.002]],
    steps: [
      { t: 'Peel the strings off the leaves and wash them.' },
      { t: 'Boil the leaves with chopped tomato in a little water.', mins: 8 },
      { t: 'Stir in the groundnut flour mixed with water. Simmer.', mins: 8 },
      ...NSIMA_STEPS
    ] },
  { id: 'usipa', name: 'Nsima with usipa and tomato', emoji: '🐟', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 2,
    first: 'Put the usipa in a bowl of warm water.',
    ing: [['ufa', 0.2], ['usipa', 0.06], ['tomato', 1], ['onion', 0.5], ['oil', 0.02], ['salt', 0.002]],
    steps: [
      { t: 'Soak and wash the usipa well in warm water.', mins: 5 },
      { t: 'Fry onion in oil, add chopped tomatoes and cook down.', mins: 6 },
      { t: 'Add the usipa and a little water. Simmer.', mins: 10 },
      ...NSIMA_STEPS
    ] },
  { id: 'soya', name: 'Nsima with soya pieces', emoji: '🍲', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 3,
    first: 'Boil the kettle for the soya pieces.',
    ing: [['ufa', 0.2], ['soya', 0.05], ['tomato', 1], ['onion', 0.5], ['carrot', 0.5], ['oil', 0.02], ['cubes', 0.5], ['curry', 0.5]],
    steps: [
      { t: 'Soak the soya pieces in hot water, then squeeze out the water.', mins: 10 },
      { t: 'Fry onion and carrot, add tomatoes and curry powder.', mins: 6 },
      { t: 'Add the soya and a stock cube with a little water. Simmer.', mins: 8 },
      ...NSIMA_STEPS
    ] },
  { id: 'chips', name: 'Chips and eggs (chipsi mazira)', emoji: '🍟', meals: ['lunch', 'supper'], mins: 30, prep: false, keeps: 1,
    first: 'Peel one potato. Just one.',
    ing: [['potatoes', 0.3], ['eggs', 2], ['oil', 0.05], ['salt', 0.002], ['tomato', 1], ['cabbage', 0.15]],
    steps: [
      { t: 'Peel and cut the potatoes into chips. Rinse and dry them.' },
      { t: 'Heat oil and fry the chips until golden.', mins: 12 },
      { t: 'Beat the eggs, pour over the chips in a pan and cook like an omelette.', mins: 5 },
      { t: 'Serve with sliced tomato and cabbage salad.' }
    ] },

  // ---------- Good for the work lunch box ----------
  { id: 'ricebeans', name: 'Rice and beans', emoji: '🍛', meals: ['lunch', 'supper'], mins: 110, prep: true, keeps: 4,
    first: 'Rinse the soaked beans and put them on to boil.',
    night: 'Soak the beans in a bowl of water tonight.',
    ing: [['rice', 0.1], ['beans', 0.1], ['tomato', 1], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [
      { t: 'Boil the soaked beans until soft.', mins: 90 },
      { t: 'Rinse the rice and cook it with salted water (2 cups water per cup rice).', mins: 20 },
      { t: 'Fry onion and tomatoes, add the beans and a stock cube. Simmer.', mins: 10 },
      { t: 'Pack rice and beans into lunch boxes once cool.' }
    ] },
  { id: 'friedrice', name: 'Fried rice with vegetables and egg', emoji: '🍚', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 3,
    first: 'Rinse the rice and put it on to cook.',
    ing: [['rice', 0.1], ['eggs', 1], ['carrot', 0.5], ['pepper', 0.25], ['onion', 0.5], ['cabbage', 0.1], ['oil', 0.02], ['cubes', 0.5]],
    steps: [
      { t: 'Cook the rice and let it cool a little (cold rice fries best).', mins: 20 },
      { t: 'Chop carrot, green pepper, onion and cabbage small.' },
      { t: 'Fry the vegetables in oil.', mins: 5 },
      { t: 'Push them aside, scramble the egg in the pan.', mins: 2 },
      { t: 'Add the rice and a crumbled stock cube. Fry and mix well.', mins: 5 }
    ] },
  { id: 'spag', name: 'Spaghetti with mince', emoji: '🍝', meals: ['lunch', 'supper'], mins: 35, prep: true, keeps: 3,
    first: 'Put a big pot of water on to boil.',
    ing: [['spaghetti', 0.1], ['mince', 0.12], ['tomato', 1.5], ['onion', 0.5], ['garlic', 0.1], ['carrot', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [
      { t: 'Boil water with salt for the spaghetti.', mins: 8 },
      { t: 'Chop onion, garlic, carrot and tomatoes.' },
      { t: 'Fry onion and garlic, add mince and brown it.', mins: 8 },
      { t: 'Add carrot, tomatoes and a stock cube. Simmer.', mins: 12 },
      { t: 'Cook the spaghetti in the boiling water, then drain.', mins: 10 },
      { t: 'Mix with the sauce or keep separate in the lunch boxes.' }
    ] },
  { id: 'chickenrice', name: 'Chicken and rice lunch box', emoji: '🍱', meals: ['lunch', 'supper'], mins: 45, prep: true, keeps: 3,
    first: 'Wash the chicken and put it on to boil.',
    ing: [['rice', 0.1], ['chicken', 0.2], ['tomato', 1], ['onion', 0.5], ['cabbage', 0.1], ['carrot', 0.5], ['oil', 0.02], ['cubes', 0.5]],
    steps: [
      { t: 'Boil the chicken with salt until nearly soft.', mins: 20 },
      { t: 'Cook the rice.', mins: 20 },
      { t: 'Fry onion and tomatoes, add chicken and a stock cube. Simmer.', mins: 10 },
      { t: 'Make a quick cabbage and carrot salad.' },
      { t: 'Pack rice, chicken and salad into lunch boxes once cool.' }
    ] }
];

const DEFAULT_CHORES = [
  { id: 'dishes', name: 'Wash the dishes', emoji: '🍽️', days: [0, 1, 2, 3, 4, 5, 6], time: '', mins: 15 },
  { id: 'sweep', name: 'Sweep and mop', emoji: '🧹', days: [3, 6], time: '', mins: 30 },
  { id: 'laundry', name: 'Laundry', emoji: '🧺', days: [6], time: '', mins: 60 },
  { id: 'iron', name: 'Iron work clothes for the week', emoji: '👔', days: [0], time: '', mins: 40 },
  { id: 'bathroom', name: 'Clean bathroom and toilet', emoji: '🚿', days: [0], time: '', mins: 30 },
  { id: 'rubbish', name: 'Take out the rubbish', emoji: '🗑️', days: [2, 6], time: '', mins: 5 },
  { id: 'sheets', name: 'Change bed sheets', emoji: '🛏️', days: [6], time: '', mins: 15 },
  { id: 'fridge', name: 'Clear out old food from the fridge', emoji: '🧊', days: [5], time: '', mins: 10 }
];

// ================================================================ version 2
Object.assign(DEFAULT_PRICES, {
  flour:     { name: 'Bread / cake flour', unit: 'kg', pack: 2, packName: '2 kg pack', price: 6500, shop: 'big', staple: true },
  bakingp:   { name: 'Baking powder', unit: 'tsp', pack: 20, packName: '100 g tin', price: 1500, shop: 'big', staple: true },
  yeast:     { name: 'Instant yeast', unit: 'tsp', pack: 3, packName: '10 g sachet', price: 700, shop: 'big', staple: true },
  margarine: { name: 'Margarine', unit: 'kg', pack: 0.5, packName: '500 g tub', price: 4500, shop: 'big', staple: true },
  macaroni:  { name: 'Macaroni', unit: 'kg', pack: 0.5, packName: '500 g pack', price: 2200, shop: 'big', staple: false },
  noodles:   { name: 'Instant noodles', unit: 'pack', pack: 1, packName: 'pack', price: 900, shop: 'big', staple: false },
  cheese:    { name: 'Cheese', unit: 'kg', pack: 0.25, packName: '250 g block', price: 6500, shop: 'big', staple: false },
  pork:      { name: 'Pork pieces', unit: 'kg', pack: 0.5, packName: '500 g', price: 5000, shop: 'big', staple: false },
  tpaste:    { name: 'Tomato paste', unit: 'tbsp', pack: 5, packName: 'small tin', price: 900, shop: 'big', staple: true },
  groundnuts:{ name: 'Groundnuts', unit: 'kg', pack: 0.5, packName: '500 g', price: 2500, shop: 'small', staple: false },
  popcorn:   { name: 'Popcorn maize', unit: 'kg', pack: 0.5, packName: '500 g', price: 1800, shop: 'big', staple: true }
});

DEFAULT_RECIPES.push(
  { id: 'pancakes', name: 'Pancakes', emoji: '🥞', meals: ['breakfast'], mins: 20, prep: false, keeps: 1, weekend: true,
    first: 'Take out a bowl and crack 1 egg into it.',
    ing: [['flour', 0.1], ['eggs', 1], ['milk', 0.15], ['sugar', 0.02], ['bakingp', 1], ['oil', 0.01]],
    steps: [{ t: 'Whisk the egg, milk and sugar in a bowl.' }, { t: 'Mix in the flour and baking powder until just smooth. A few small lumps are fine.' }, { t: 'Heat a little oil in a pan on medium heat.', mins: 2 }, { t: 'Pour in a small ladle of batter. Flip when bubbles show on top, then cook the other side. Repeat.', mins: 10 }] },
  { id: 'frenchtoast', name: 'French toast', emoji: '🍞', meals: ['breakfast'], mins: 12, prep: false, keeps: 1, weekend: true,
    first: 'Take out 2 eggs and the bread.',
    ing: [['bread', 0.25], ['eggs', 2], ['milk', 0.05], ['sugar', 0.01], ['margarine', 0.01]],
    steps: [{ t: 'Beat the eggs, milk and sugar in a flat bowl.' }, { t: 'Melt the margarine in a pan on medium heat.', mins: 1 }, { t: 'Dip the bread slices so both sides are wet.' }, { t: 'Fry until golden on both sides and the egg is set.', mins: 6 }] },
  { id: 'pbtoast', name: 'Peanut butter bread, banana and tea', emoji: '🥜', meals: ['breakfast'], mins: 5, prep: false, keeps: 1,
    first: 'Switch the kettle on.',
    ing: [['bread', 0.25], ['pbutter', 0.03], ['banana', 1], ['tea', 1], ['sugar', 0.02], ['milk', 0.1]],
    steps: [{ t: 'Boil water for tea.', mins: 3 }, { t: 'Spread peanut butter on the bread and slice the banana on top.' }, { t: 'Make the tea and eat.' }] },

  { id: 'beefpotato', name: 'Beef and potato stew', emoji: '🥘', meals: ['lunch', 'supper'], mins: 60, prep: true, keeps: 3,
    first: 'Put the beef in a pot with water and turn on the stove.',
    ing: [['beef', 0.2], ['potatoes', 0.35], ['carrot', 1], ['tomato', 1.5], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [{ t: 'Boil the beef in water with a little salt until soft.', mins: 35 }, { t: 'While it boils, peel and cut the potatoes and carrots. Chop onion and tomatoes.' }, { t: 'Fry the onion in oil, add tomatoes and cook down.', mins: 6 }, { t: 'Add the beef, potatoes, carrots, stock cube and some beef water. Simmer until the potatoes are soft.', mins: 18 }] },
  { id: 'soyarice', name: 'Soya pieces curry with rice', emoji: '🍛', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 3,
    first: 'Boil the kettle for the soya pieces.',
    ing: [['rice', 0.1], ['soya', 0.05], ['tomato', 1.5], ['onion', 0.5], ['garlic', 0.1], ['curry', 1], ['oil', 0.02], ['cubes', 0.5]],
    steps: [{ t: 'Put the rice on to cook with salted water.', mins: 18 }, { t: 'Soak the soya pieces in hot water, then squeeze the water out.', mins: 8 }, { t: 'Fry onion and garlic. Add curry powder, then tomatoes, and cook down.', mins: 7 }, { t: 'Add the soya, stock cube and a little water. Simmer.', mins: 8 }] },
  { id: 'pilau', name: 'Beef pilau', emoji: '🍚', meals: ['lunch', 'supper'], mins: 60, prep: true, keeps: 3,
    first: 'Put the beef in a pot with water and turn on the stove.',
    ing: [['rice', 0.1], ['beef', 0.15], ['onion', 1], ['tomato', 1], ['garlic', 0.15], ['curry', 1], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.002]],
    steps: [{ t: 'Boil the beef until soft. Keep the water: it is your stock.', mins: 30 }, { t: 'Slice the onion and fry it slowly until dark brown. This gives pilau its colour.', mins: 8 }, { t: 'Add garlic, curry powder (or pilau spice), tomato and the beef. Fry.', mins: 5 }, { t: 'Add the rice, stock cube and stock (2 cups per cup of rice). Cover and cook on low.', mins: 18 }] },
  { id: 'eggcurry', name: 'Egg curry with rice', emoji: '🥚', meals: ['lunch', 'supper'], mins: 30, prep: true, keeps: 3,
    first: 'Put 2 eggs in a pot of water and turn on the stove.',
    ing: [['rice', 0.1], ['eggs', 2], ['tomato', 2.5], ['onion', 0.5], ['garlic', 0.1], ['curry', 1], ['oil', 0.02], ['salt', 0.002]],
    steps: [{ t: 'Boil the eggs until hard.', mins: 10 }, { t: 'Cook the rice at the same time.', mins: 18 }, { t: 'Fry onion and garlic, add curry powder, and the tomatoes. Cook down until thick.', mins: 8 }, { t: 'Peel the eggs, add them with a little water and simmer.', mins: 5 }] },
  { id: 'chickenpasta', name: 'Chicken tomato pasta', emoji: '🍝', meals: ['lunch', 'supper'], mins: 35, prep: true, keeps: 3,
    first: 'Put a pot of water on to boil.',
    ing: [['macaroni', 0.1], ['chicken', 0.2], ['tomato', 3], ['onion', 0.5], ['garlic', 0.1], ['pepper', 0.5], ['oil', 0.02], ['cubes', 0.5]],
    steps: [{ t: 'Cut the chicken into small pieces. Take it off the bone if you can.' }, { t: 'Fry the chicken until golden and cooked through, with no pink inside.', mins: 12 }, { t: 'Cook the macaroni in salted boiling water, then drain.', mins: 10 }, { t: 'Add onion, garlic, pepper, tomatoes and stock cube to the chicken. Simmer.', mins: 10 }, { t: 'Mix the pasta into the sauce.' }] },
  { id: 'pastabake', name: 'Mince pasta bake', emoji: '🧀', meals: ['lunch', 'supper'], mins: 55, prep: true, keeps: 3, oven: true,
    first: 'Turn the oven on to 190°C.',
    ing: [['macaroni', 0.1], ['mince', 0.12], ['tomato', 2], ['onion', 0.5], ['garlic', 0.1], ['cheese', 0.04], ['oil', 0.01], ['cubes', 0.5]],
    steps: [{ t: 'Heat the oven to 190°C. Boil the macaroni until almost soft, then drain.', mins: 9 }, { t: 'Fry onion and garlic, add mince and brown it.', mins: 8 }, { t: 'Add tomatoes and stock cube. Simmer.', mins: 10 }, { t: 'Mix with the macaroni in an oven dish. Grate the cheese on top.' }, { t: 'Bake until golden.', mins: 20 }] },
  { id: 'roast', name: 'Roast chicken, potatoes and carrots', emoji: '🍗', meals: ['lunch', 'supper'], mins: 60, prep: true, keeps: 3, oven: true,
    first: 'Turn the oven on to 200°C.',
    ing: [['chicken', 0.3], ['potatoes', 0.35], ['carrot', 1], ['onion', 0.5], ['garlic', 0.1], ['curry', 0.5], ['oil', 0.02], ['salt', 0.003]],
    steps: [{ t: 'Heat the oven to 200°C. Cut the potatoes, carrots and onion into chunks.' }, { t: 'Rub the chicken and vegetables with oil, salt, garlic and curry powder on one tray.' }, { t: 'Roast until the chicken juices run clear. Turn once halfway.', mins: 45 }] },
  { id: 'porkpotato', name: 'Pork with potatoes and peppers', emoji: '🥓', meals: ['lunch', 'supper'], mins: 40, prep: true, keeps: 3,
    first: 'Peel one potato. Just one.',
    ing: [['pork', 0.2], ['potatoes', 0.35], ['onion', 1], ['pepper', 1], ['garlic', 0.1], ['oil', 0.03], ['salt', 0.003]],
    steps: [{ t: 'Cut the potatoes into small cubes and fry until golden and soft. Take them out.', mins: 14 }, { t: 'Cut the pork small and fry it until cooked through, with no pink inside.', mins: 14 }, { t: 'Add sliced onion, green pepper and garlic.', mins: 5 }, { t: 'Put the potatoes back, add salt and mix.', mins: 2 }] },
  { id: 'noodles', name: 'Egg and vegetable noodles', emoji: '🍜', meals: ['lunch', 'supper'], mins: 15, prep: false, keeps: 1,
    first: 'Put a small pot of water on to boil.',
    ing: [['noodles', 1.5], ['eggs', 2], ['carrot', 0.5], ['pepper', 0.5], ['onion', 0.5], ['cabbage', 0.1], ['oil', 0.02]],
    steps: [{ t: 'Cook the noodles in boiling water and drain.', mins: 3 }, { t: 'Scramble the eggs in a pan and take them out.', mins: 2 }, { t: 'Fry the sliced vegetables.', mins: 4 }, { t: 'Add noodles, eggs and the flavour sachet. Fry together.', mins: 3 }] },
  { id: 'pbsand', name: 'Peanut butter sandwich, banana and groundnuts', emoji: '🥪', meals: ['lunch'], mins: 5, prep: false, keeps: 1, dry: true,
    first: 'Take out the bread.',
    ing: [['bread', 0.35], ['pbutter', 0.04], ['banana', 1], ['groundnuts', 0.05]],
    steps: [{ t: 'Make 2 peanut butter sandwiches.' }, { t: 'Pack them with a banana and a handful of groundnuts.' }] },

  { id: 'sbanana', name: 'Bananas', emoji: '🍌', meals: ['snack'], mins: 1, prep: false, keeps: 1, first: 'Take 2 bananas.', ing: [['banana', 2]], steps: [{ t: 'Peel and eat. Pack them if you are at work.' }] },
  { id: 'snuts', name: 'Roasted groundnuts', emoji: '🥜', meals: ['snack'], mins: 12, prep: false, keeps: 1, first: 'Put a dry pan on low heat.', ing: [['groundnuts', 0.08], ['salt', 0.001]], steps: [{ t: 'Roast the groundnuts in a dry pan on low heat. Keep stirring.', mins: 10 }, { t: 'Sprinkle with a little salt and let them cool.' }] },
  { id: 'spopcorn', name: 'Popcorn', emoji: '🍿', meals: ['snack'], mins: 8, prep: false, keeps: 1, first: 'Put a pot with a lid on the stove.', ing: [['popcorn', 0.05], ['oil', 0.02], ['salt', 0.001]], steps: [{ t: 'Heat the oil with 3 kernels in a pot, lid on, until they pop.', mins: 3 }, { t: 'Add the rest, put the lid back and shake until the popping slows.', mins: 4 }, { t: 'Add salt.' }] },
  { id: 'stoast', name: 'Peanut butter toast', emoji: '🍞', meals: ['snack'], mins: 5, prep: false, keeps: 1, first: 'Take out 2 slices of bread.', ing: [['bread', 0.15], ['pbutter', 0.02]], steps: [{ t: 'Toast the bread in a dry pan.', mins: 3 }, { t: 'Spread with peanut butter.' }] },
  { id: 'mandasi', name: 'Mandasi', emoji: '🍩', meals: ['snack'], mins: 80, prep: false, keeps: 3, bake: true, first: 'Put the flour in a big bowl.',
    ing: [['flour', 0.1], ['sugar', 0.02], ['yeast', 0.6], ['salt', 0.001], ['oil', 0.04]],
    steps: [{ t: 'Mix the flour, sugar, salt and yeast. Stir in warm water until you have a thick, sticky batter.' }, { t: 'Cover and leave somewhere warm until it doubles.', mins: 50 }, { t: 'Heat the oil. Scoop in small balls and fry until brown all round. Never leave hot oil alone.', mins: 15 }, { t: 'Drain and cool. Keep them in a closed container.' }] },
  { id: 'bananabread', name: 'Banana bread', emoji: '🍌', meals: ['snack'], mins: 70, prep: false, keeps: 3, bake: true, oven: true, first: 'Turn the oven on to 175°C.',
    ing: [['banana', 1], ['flour', 0.08], ['eggs', 0.67], ['margarine', 0.03], ['sugar', 0.03], ['bakingp', 0.5]],
    steps: [{ t: 'Heat the oven to 175°C and grease a loaf tin.' }, { t: 'Mash the bananas. Mix in melted margarine, sugar and eggs.' }, { t: 'Fold in the flour and baking powder.' }, { t: 'Bake until a knife comes out clean. A small loaf may be ready early, so check at 35 minutes.', mins: 45 }, { t: 'Cool and slice.' }] }
);

// video id, video title, short summary
const VIDEOS = {
  omelette: ['iQa-A07-Q_M', 'Omelette Recipe', 'Fry the vegetables first, pour the eggs over, then fold. Keep the heat medium so it stays soft.'],
  pancakes: ['t3Hh7Bkl6t8', 'Budget-Friendly Pancakes', 'One bowl, cheap ingredients. Flip each pancake when bubbles show on top.'],
  frenchtoast: ['StP4lVaAvy8', 'Easy French Toast In a Pan', 'Dip bread in egg and milk, then fry until golden. Great for bread that is a day old.'],
  chicken: ['jPZU8iXVnII', 'Tasty Chicken Stew Recipe', 'Soft chicken in a thick tomato and onion gravy. Served here with nsima.'],
  chickenrice: ['jPZU8iXVnII', 'Tasty Chicken Stew Recipe', 'Soft chicken in a thick tomato and onion gravy with rice. Warms up well for the lunch box.'],
  beefpotato: ['jxr_gUeI1Sg', 'Beef Stew Recipe Kenya style', 'Boil the beef soft first, then simmer it with potatoes and carrots in tomato gravy. A full meal in one pot.'],
  beef: ['jxr_gUeI1Sg', 'Beef Stew Recipe Kenya style', 'Boil the beef soft first, then simmer it in tomato gravy. Served here with nsima.'],
  ricebeans: ['2lZ9Xeb78qQ', 'One Pot Rice and Beans Recipe', 'Cheap, filling and good for lunch boxes. Soak the beans the night before so they cook faster.'],
  friedrice: ['fpgEkE3cyO4', 'Vegetable Egg Fried Rice at Home', 'Cooked rice fried with egg and chopped vegetables. Use a hot pan and keep it moving.'],
  spag: ['Q_CKfRnTZxs', 'Easy Spaghetti & Mince Meat', 'Brown the mince well, then simmer with tomatoes and carrot. The sauce tastes better the next day.'],
  soyarice: ['oow6pCwiLZE', 'Soya Chunks Curry Recipe', 'Low-cost protein. Soak and squeeze the soya pieces so they take in the curry sauce.'],
  soya: ['oow6pCwiLZE', 'Soya Chunks Curry Recipe', 'Low-cost protein. Soak and squeeze the soya pieces so they take in the sauce.'],
  chips: ['DlZ9KMJAXLc', 'Chips Mayai, Malawian food recipes', 'Fried chips held together with egg, like a thick omelette. Best eaten fresh.'],
  roast: ['q_Srzjxon2w', 'One Pan Oven Roasted Chicken, Potatoes and Carrots', 'Everything goes on one tray and the oven does the work. About 10 minutes of effort.'],
  pilau: ['vod0sEAF6A4', 'Kenyan Beef Pilau', 'Dark fried onions give the colour. The rice cooks in the beef stock, all in one pot.'],
  eggcurry: ['2qduPlGiHV8', 'Spicy Egg Curry Recipe', 'Boiled eggs in a quick tomato curry sauce over rice. Leave out chilli if you want it mild.'],
  pastabake: ['b6LqY3VSYQ4', 'How to make a simple Pasta Bake', 'Mince sauce mixed with macaroni, topped with cheese and baked golden. Cuts into neat lunch portions.'],
  noodles: ['GwgeGrr7eLM', 'How to cook noodles with egg and vegetables', 'The 15-minute emergency supper: noodles, egg and whatever vegetables you have.'],
  chickenpasta: ['kfVCvpU2Wyo', 'Chicken Tomato Pasta', 'Golden chicken pieces in tomato and garlic sauce, mixed into pasta.'],
  porkpotato: ['pIcyo-OsSSk', 'Pork and Potatoes with Onions and Peppers', 'Fry the potatoes and pork separately so both go golden, then mix with onion and pepper.'],
  mandasi: ['-AbT_YTwjnM', 'How to Make Mandasi, Malawian Recipe', 'Yeast batter fried in small balls. Make a batch at the weekend for 3 days of snacks.'],
  bananabread: ['5469ibR20RM', 'The Easiest Way To Make Banana Bread', 'Very ripe bananas make it sweet. One bowl, then the oven does the rest.']
};
DEFAULT_CHORES.push(
  { id: 'kitchen', name: 'Wipe kitchen counters and stove', emoji: '🧽', days: [1, 4], time: '', mins: 10 },
  { id: 'dust', name: 'Dust and tidy the living room', emoji: '🛋️', days: [6], time: '', mins: 20 },
  { id: 'oven', name: 'Clean the oven', emoji: '🔥', days: [6], time: '', mins: 25 }
);

// ---------------------------------------------------------------- what Edward really pays, and what is at home (1 January 2027)
// paid: the price comes from a receipt. inv: count it at home in this word instead of the recipe unit. keep: a thing you own, not one you use up.
const PAID = {
  oil:    { name: 'Cooking oil', unit: 'L', pack: 2, packName: '2 L bottle', price: 17625, at: 'Sana', inv: 'bottle' },
  salt:   { name: 'Salt', unit: 'kg', pack: 2, packName: '2 kg pack', price: 3775, at: 'Sana' },
  sugar:  { name: 'Sugar (brown)', unit: 'kg', pack: 20, packName: '20 kg bale', price: 100000, at: 'Chipiku' },
  tea:    { name: 'Rooibos tea bags', unit: 'bag', pack: 40, packName: 'box of 40', price: 8645, at: 'Chipiku' },
  cubes:  { name: 'Stock cubes', unit: 'cube', pack: 24, packName: 'pack of 24', price: 6800, at: 'Game' }
};
for (const k in PAID) Object.assign(DEFAULT_PRICES[k], PAID[k], { paid: true });
Object.assign(DEFAULT_PRICES.curry, { inv: 'box', packName: 'box' });
Object.assign(DEFAULT_PRICES.bakingp, { inv: 'tin' }); Object.assign(DEFAULT_PRICES.tpaste, { inv: 'tin' }); Object.assign(DEFAULT_PRICES.yeast, { inv: 'sachet' });
DEFAULT_PRICES.goat = { name: 'Goat meat', unit: 'kg', pack: 1, packName: '1 kg', price: 10000, shop: 'small', staple: false };

const CATS = ['Sauces, spices and basics', 'Rice, flour and dry food', 'Meat, eggs and dairy', 'Vegetables and fruit', 'Tea, coffee and drinks', 'Cleaning and laundry', 'Bathroom and personal care', 'House and kitchen things', 'Other'];
const CAT_OF = {};
[['oil', 'salt', 'sugar', 'cubes', 'curry', 'pbutter', 'margarine', 'tpaste'],
 ['ufa', 'rice', 'phala', 'spaghetti', 'macaroni', 'noodles', 'soya', 'beans', 'nsinjiro', 'groundnuts', 'flour', 'bakingp', 'yeast', 'popcorn', 'usipa'],
 ['chicken', 'beef', 'mince', 'pork', 'goat', 'eggs', 'milk', 'cheese', 'bread'],
 ['tomato', 'onion', 'garlic', 'pepper', 'carrot', 'cabbage', 'rape', 'nkhwani', 'potatoes', 'sweetpot', 'banana'], ['tea']].forEach((l, i) => l.forEach(k => { CAT_OF[k] = i; }));

// key, name, category, unit, units in a pack, what you buy, price (0: not known yet), shop it was bought at
[['tsauce', 'Tomato sauce', 0, 'bottle', 1, '350 ml bottle', 7148, 'Chipiku'], ['soysauce', 'Soya sauce', 0, 'bottle', 1, '250 ml bottle', 5845, 'Chipiku'],
 ['worcester', 'Worcester sauce', 0, 'bottle', 1, 'bottle', 8000, 'Game'], ['mayo', 'Mayonnaise', 0, 'jar', 1, '250 g jar', 7895, 'Chipiku'],
 ['gravy', 'Gravy powder', 0, 'pack', 1, '115 g pack', 5145, 'Chipiku'], ['bpepper', 'Black pepper', 0, 'bottle', 1, '100 ml bottle', 10495, 'Chipiku'],
 ['turmeric', 'Turmeric', 0, 'pack', 1, '60 g pack', 8195, 'Chipiku'], ['ricespice', 'Spice for rice', 0, 'pack', 1, '89 g refill', 3495, 'Chipiku'],
 ['vinegar', 'Vinegar', 0, 'bottle', 1, 'bottle', 0, ''],
 ['decaf', 'Nescafe decaf', 4, 'jar', 1, '200 g jar', 32895, 'Chipiku'], ['sobo', 'Sobo 2 L', 4, 'bottle', 1, '2 L bottle', 12000, 'Game'],
 ['coke', 'Coca-Cola 300 ml', 4, 'bottle', 1, '300 ml bottle', 1148, 'Sana'], ['dragon', 'Dragon energy drink', 4, 'bottle', 1, '500 ml bottle', 3295, 'Chipiku'],
 ['washpowder', 'Washing powder', 5, 'pack', 1, '2 kg pack', 19595, 'Chipiku'], ['greensoap', 'Green soap bars', 5, 'bar', 30, 'box of 30', 24215, 'Sana'],
 ['dishwash', 'Dishwashing liquid', 5, 'bottle', 1, '750 ml bottle', 7295, 'Chipiku'], ['bleach', 'Thick bleach', 5, 'bottle', 1, '750 ml bottle', 6245, 'Chipiku'],
 ['pinegel', 'Mr Sheen pine gel', 5, 'bottle', 1, '1 L bottle', 15978, 'Chipiku'], ['stasoft', 'Sta-soft', 5, 'pack', 1, '500 ml refill', 13315, 'Chipiku'],
 ['scourer', 'Scourers', 5, 'pc', 1, 'each', 1138, 'Chipiku'], ['glade', 'Glade air freshener', 5, 'can', 1, '180 ml can', 8445, 'Chipiku'],
 ['binbags', 'Bin bags', 5, 'pack', 1, 'pack', 0, ''], ['floorpolish', 'Floor polish', 5, 'tin', 1, 'tin', 0, ''], ['insect', 'Insect spray', 5, 'can', 1, 'can', 0, ''],
 ['brush', 'Brush', 5, 'pc', 1, 'each', 10000, 'Game', 1], ['broom', 'Broom', 5, 'pc', 1, 'each', 0, '', 1], ['mop', 'Mop', 5, 'pc', 1, 'each', 0, '', 1], ['bucket', 'Bucket', 5, 'pc', 1, 'each', 0, '', 1], ['cloths', 'Cleaning cloths', 5, 'pc', 1, 'each', 0, '', 1],
 ['toiletpaper', 'Toilet paper', 6, 'roll', 18, 'pack of 18', 25000, 'Game'], ['protex', 'Protex soap', 6, 'bar', 4, 'pack of 4', 11000, 'Game'],
 ['dettol', 'Dettol soap', 6, 'bar', 1, 'bar', 4700, 'Game'], ['toothpaste', 'Toothpaste (Colgate Total)', 6, 'tube', 1, '75 ml tube', 14598, 'Chipiku'],
 ['vaseline', 'Vaseline petroleum jelly', 6, 'jar', 1, 'jar', 7000, 'Game'], ['deodorant', 'Spray deodorant', 6, 'can', 1, 'can', 9900, 'Game'],
 ['rollon', 'Roll-on deodorant', 6, 'pc', 1, 'each', 9500, 'Game'], ['kiwi', 'Kiwi shoe polish', 6, 'pc', 1, '100 ml', 11588, 'Chipiku'],
 ['toothbrush', 'Toothbrush', 6, 'pc', 1, 'each', 0, '', 1], ['lotion', 'Body lotion', 6, 'bottle', 1, 'bottle', 0, ''], ['cottonbuds', 'Cotton buds', 6, 'pack', 1, 'pack', 0, ''],
 ['shampoo', 'Shampoo', 6, 'bottle', 1, 'bottle', 0, ''], ['razors', 'Razors', 6, 'pc', 1, 'each', 0, ''],
 ['matches', 'Matches or lighter', 7, 'pc', 1, 'each', 0, '', 1], ['batteries', 'Batteries', 7, 'pc', 1, 'each', 0, ''], ['foil', 'Foil', 7, 'roll', 1, 'roll', 0, ''],
 ['candles', 'Candles', 7, 'pc', 1, 'each', 0, ''], ['bulbs', 'Light bulbs (spare)', 7, 'pc', 1, 'each', 0, ''], ['plasters', 'Plasters', 7, 'pack', 1, 'pack', 0, ''],
 ['lunchbox', 'Lunch box', 7, 'pc', 1, 'each', 0, '', 1], ['containers', 'Food containers', 7, 'pc', 1, 'each', 0, '', 1], ['pots', 'Pots', 7, 'pc', 1, 'each', 0, '', 1], ['fryingpan', 'Frying pan', 7, 'pc', 1, 'each', 0, '', 1],
 ['bakingtray', 'Baking tray', 7, 'pc', 1, 'each', 0, '', 1], ['knife', 'Sharp knife', 7, 'pc', 1, 'each', 0, '', 1], ['board', 'Chopping board', 7, 'pc', 1, 'each', 0, '', 1]
].forEach(([k, name, cat, unit, pack, packName, price, at, keep]) => {
  DEFAULT_PRICES[k] = { name, unit, pack, packName, price, shop: 'big', staple: true };
  if (at) Object.assign(DEFAULT_PRICES[k], { at, paid: true }); if (keep) DEFAULT_PRICES[k].keep = true; if (cat > 4) DEFAULT_PRICES[k].home = true;
  CAT_OF[k] = cat;
});

// The stock count. guess: he has it but gave no amount, so the app asks.
const STOCK = {
  have: { oil: 12, salt: 2, sugar: 20, cubes: 60, tsauce: 1, soysauce: 1, worcester: 1, mayo: 1, gravy: 1, bpepper: 1, turmeric: 1, ricespice: 1, curry: 100, beef: 0.5, cabbage: 1,
    tea: 40, decaf: 1, sobo: 1, coke: 2, dragon: 1, washpowder: 2, greensoap: 10, dishwash: 2, bleach: 2, pinegel: 1, stasoft: 1, scourer: 2, glade: 1, toiletpaper: 18, protex: 12, dettol: 2,
    toothpaste: 1, vaseline: 1, deodorant: 3, rollon: 1, kiwi: 1,
    brush: 1, broom: 1, mop: 1, bucket: 1, cloths: 1, toothbrush: 1, matches: 1, lunchbox: 1, containers: 1, pots: 1, fryingpan: 1, bakingtray: 1, knife: 1, board: 1 },
  guess: { vinegar: 1, ufa: 10, rice: 5, beans: 1, groundnuts: 0.5, phala: 1, tomato: 6, onion: 6, potatoes: 2, lotion: 1, batteries: 1, binbags: 1 },
  need: ['margarine', 'spaghetti', 'macaroni', 'noodles', 'soya', 'flour', 'bakingp', 'yeast', 'popcorn', 'chicken', 'mince', 'pork', 'goat', 'eggs', 'milk', 'cheese', 'bread', 'garlic', 'pepper', 'carrot', 'floorpolish', 'insect', 'cottonbuds', 'foil', 'binbags'],
  never: ['tpaste', 'pbutter', 'nsinjiro', 'usipa', 'rape', 'nkhwani', 'sweetpot', 'banana', 'razors', 'shampoo', 'candles', 'bulbs', 'plasters']
};

// Recipes that replace the peanut butter and banana ones
DEFAULT_RECIPES.push(
  { id: 'butterbread', name: 'Bread, margarine and rooibos', emoji: '🍞', meals: ['breakfast'], mins: 5, prep: false, keeps: 1, first: 'Put the kettle on.',
    ing: [['bread', 0.25], ['margarine', 0.015], ['tea', 1], ['sugar', 0.02], ['milk', 0.1]], steps: [{ t: 'Boil water and make the tea with milk and sugar.', mins: 4 }, { t: 'Spread margarine on the bread.' }] },
  { id: 'seggs', name: 'Boiled eggs', emoji: '🥚', meals: ['snack'], mins: 12, prep: false, keeps: 1, first: 'Put 2 eggs in a small pot of water.',
    ing: [['eggs', 2], ['salt', 0.001]], steps: [{ t: 'Cover the eggs with water and boil.', mins: 10 }, { t: 'Cool them in cold water, peel and add a little salt.' }] },
  { id: 'stoastm', name: 'Toast with margarine', emoji: '🍞', meals: ['snack'], mins: 5, prep: false, keeps: 1, first: 'Take out 2 slices of bread.',
    ing: [['bread', 0.15], ['margarine', 0.01]], steps: [{ t: 'Toast the bread in a dry pan.', mins: 3 }, { t: 'Spread with margarine.' }] },
  { id: 'scones', name: 'Plain scones', emoji: '🧁', meals: ['snack'], mins: 35, prep: false, keeps: 3, bake: true, oven: true, first: 'Turn the oven on to 200°C.',
    ing: [['flour', 0.1], ['margarine', 0.02], ['sugar', 0.015], ['milk', 0.06], ['bakingp', 1]],
    steps: [{ t: 'Heat the oven to 200°C and grease a baking tray.' }, { t: 'Rub the margarine into the flour, sugar and baking powder until it looks like crumbs.', mins: 5 }, { t: 'Stir in the milk to make a soft dough. Do not knead it.' }, { t: 'Press it out about 2 cm thick, cut into rounds and put on the tray.' }, { t: 'Bake until risen and golden.', mins: 14 }] },
  { id: 'goatrice', name: 'Goat stew with rice', emoji: '🍛', meals: ['lunch', 'supper'], mins: 90, prep: true, keeps: 3, first: 'Put the goat meat in a pot and cover it with water.',
    ing: [['rice', 0.1], ['goat', 0.2], ['tomato', 1.5], ['onion', 0.5], ['garlic', 0.1], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]],
    steps: [{ t: 'Boil the goat with a little salt until soft. Top up the water if it gets low. Keep the water: it is your stock.', mins: 60 }, { t: 'Cook the rice in salted water.', mins: 18 }, { t: 'Fry the onion and garlic in oil. Add the tomatoes and cook until thick.', mins: 10 }, { t: 'Add the goat, a stock cube and some of its water. Simmer.', mins: 12 }] }
);

// ---------------------------------------------------------------- version 5: quick suppers, small chores
const q5 = (id, name, mins, first, ing, steps, meals = ['supper', 'lunch']) => ({ id, name, emoji: '', meals, mins, prep: false, keeps: 1, first, ing, steps: steps.map(s => (Array.isArray(s) ? { t: s[0], mins: s[1] } : { t: s })) });
const QUICK = [
  q5('eggnoodle', 'Instant noodles with egg', 10, 'Put a pot of water on the stove.', [['noodles', 1.5], ['eggs', 2], ['onion', 0.25], ['tomato', 1]], [['Boil the water. Chop the onion and tomato while you wait.', 4], ['Add the noodles, onion and tomato.', 3], ['Stir in the flavour sachet. Break in the eggs and stir until they are set.', 2]]),
  q5('cheesetoast', 'Toasted cheese and tomato sandwich', 8, 'Take out 4 slices of bread.', [['bread', 0.3], ['cheese', 0.05], ['tomato', 1], ['margarine', 0.01]], ['Slice the cheese and tomato and make 2 sandwiches.', ['Spread margarine on the outside and toast in a pan on low heat, both sides, until the cheese melts.', 6]]),
  q5('tomatoeggs', 'Eggs in tomato sauce with bread', 18, 'Chop half an onion.', [['eggs', 2], ['tomato', 3], ['onion', 0.5], ['garlic', 0.1], ['curry', 0.5], ['bread', 0.25], ['oil', 0.02], ['salt', 0.002]], [['Fry the onion and garlic in oil.', 4], ['Add chopped tomatoes, curry powder and salt. Cook until thick.', 7], ['Break the eggs into the sauce. Put a lid on and cook until they are set.', 5], 'Eat with the bread.']),
  q5('macncheese', 'Stove macaroni cheese', 18, 'Put a pot of salted water on the stove.', [['macaroni', 0.1], ['cheese', 0.06], ['milk', 0.15], ['margarine', 0.015], ['flour', 0.01], ['salt', 0.002]], [['Cook the macaroni in boiling salted water, then drain.', 10], ['In another pot melt the margarine and stir in the flour.', 1], ['Add the milk a little at a time. Stir until it thickens.', 4], 'Take it off the heat, stir in the grated cheese and mix in the macaroni.']),
  q5('spagegg', 'Garlic and tomato spaghetti with egg', 18, 'Put a pot of salted water on the stove.', [['spaghetti', 0.1], ['eggs', 2], ['tomato', 2], ['onion', 0.5], ['garlic', 0.2], ['oil', 0.02], ['salt', 0.002]], [['Cook the spaghetti.', 11], ['While it cooks, fry the onion and garlic. Add the tomatoes.', 7], ['Push the sauce aside, scramble the eggs in the same pan.', 2], 'Drain the spaghetti and mix it all together.']),
  q5('mincenoodles', 'Mince and vegetable noodles', 18, 'Take the mince out of the fridge.', [['noodles', 1.5], ['mince', 0.12], ['onion', 0.5], ['carrot', 0.5], ['cabbage', 0.1], ['soysauce', 0.05], ['oil', 0.01]], [['Fry the mince until brown all through, with no pink left.', 7], ['Add sliced onion, carrot and cabbage.', 5], ['Cook the noodles in boiling water and drain.', 3], ['Mix everything with a splash of soya sauce.', 1]]),
  q5('chickenspag', 'Quick chicken spaghetti', 20, 'Put a pot of salted water on the stove.', [['spaghetti', 0.1], ['chicken', 0.18], ['onion', 0.5], ['pepper', 0.5], ['soysauce', 0.05], ['garlic', 0.1], ['oil', 0.02]], [['Cook the spaghetti.', 11], 'Cut the chicken off the bone into thin strips.', ['Fry the strips until golden and cooked through, with no pink inside.', 8], ['Add onion, pepper and garlic.', 3], 'Mix in the spaghetti and a splash of soya sauce.']),
  q5('potatohash', 'Potato and egg hash', 20, 'Wash 2 potatoes.', [['potatoes', 0.3], ['eggs', 2], ['onion', 0.5], ['pepper', 0.25], ['oil', 0.03], ['salt', 0.002]], ['Cut the potatoes into very small cubes. Small cubes cook fast.', ['Fry them with a lid on, turning now and then, until soft and golden.', 12], ['Add the onion and pepper.', 3], ['Break in the eggs and cook until set.', 3]]),
  q5('soyanoodles', 'Soya pieces and noodles', 18, 'Put the soya pieces in a bowl of hot water.', [['soya', 0.05], ['noodles', 1], ['tomato', 2], ['onion', 0.5], ['curry', 0.5], ['oil', 0.02]], [['Soak the soya pieces in hot water, then squeeze the water out.', 6], ['Fry the onion and soya pieces.', 4], ['Add the tomatoes and curry powder.', 5], ['Cook the noodles, drain and mix them in.', 3]]),
  q5('mincetoast', 'Mince and peppers on toast', 18, 'Take the mince out of the fridge.', [['mince', 0.12], ['pepper', 0.5], ['onion', 0.5], ['tomato', 1.5], ['bread', 0.25], ['cubes', 0.5], ['oil', 0.01]], [['Fry the mince until brown all through, with no pink left.', 7], ['Add onion, pepper, tomatoes and a crumbled stock cube. Cook until thick.', 8], 'Toast the bread and pile it on.']),
  q5('cabbagepasta', 'Cabbage and egg macaroni', 18, 'Put a pot of salted water on the stove.', [['macaroni', 0.1], ['cabbage', 0.15], ['carrot', 0.5], ['eggs', 2], ['onion', 0.5], ['soysauce', 0.05], ['oil', 0.02]], [['Cook the macaroni.', 10], ['Fry the onion, carrot and thinly sliced cabbage.', 6], ['Push aside and scramble the eggs.', 2], 'Mix in the macaroni and a splash of soya sauce.'])
];
DEFAULT_RECIPES.push(...QUICK);

// every: days between. we: only on days off, because it takes longer.
const CHORES5 = [
  ['dishes', 'Wash the dishes', 1, 10], ['sweep', 'Sweep the kitchen', 2, 5], ['kitchen', 'Wipe the stove and counters', 3, 5], ['rubbish', 'Take out the rubbish', 3, 3], ['toilet', 'Clean the toilet', 4, 5],
  ['bathroom', 'Clean the sink and shower', 7, 10], ['fridge', 'Throw out old food from the fridge', 7, 5], ['dust', 'Dust and tidy the living room', 7, 10], ['mop', 'Mop the floors', 7, 15], ['bedroom', 'Tidy the bedroom', 5, 5],
  ['laundry', 'Do the laundry', 7, 45, 1], ['iron', 'Iron work clothes', 7, 30, 1], ['sheets', 'Change the bed sheets', 14, 10, 1], ['oven', 'Clean the oven', 30, 20, 1]
].map(([id, name, every, mins, we]) => ({ id, name, every, mins, we: !!we, time: '' }));

// Public holidays. Eid follows the moon, so he marks that day off himself.
const HOLIDAYS = { '01-01': 'New Year', '01-15': 'John Chilembwe Day', '03-03': "Martyrs' Day", '05-01': 'Labour Day', '05-14': 'Kamuzu Day', '07-06': 'Independence Day', '10-15': "Mother's Day", '12-25': 'Christmas Day', '12-26': 'Boxing Day' };

// How a line on a receipt is recognised
const RECEIPT_WORDS = {
  oil: /cooking oil|kukoma|sunfoil/, salt: /\bsalt\b/, sugar: /\bsugar\b/, cubes: /\bcubes?\b|royco/, tsauce: /tomato sauce|ketchup/, soysauce: /soya? sauce/, worcester: /worcester/, mayo: /\bmayo/, gravy: /gravy|grvy|bisto/, bpepper: /black pepper/, turmeric: /turmeric/, ricespice: /spice for rice/, curry: /\bcurry\b/, vinegar: /vinegar/, margarine: /margarine|blue ?band|stork/,
  ufa: /maize (flour|meal)|\bufa\b/, rice: /\brice\b(?! ref)/, spaghetti: /spaghetti/, macaroni: /macaroni/, noodles: /noodles|indomie/, soya: /soya? (pieces|chunks|mince)/, beans: /\bbeans\b/, groundnuts: /groundnut|peanuts/, phala: /likuni|porridge/, flour: /(bread|cake|wheat) flour/, bakingp: /baking powder/, yeast: /yeast/, popcorn: /popcorn/,
  chicken: /\bchicken\b(?!.*(cube|12s|flav))/, mince: /\bmince\b/, beef: /\bbeef\b/, pork: /\bpork\b/, goat: /\bgoat\b/, eggs: /\beggs?\b/, milk: /\bmilk\b/, cheese: /^(?!.*(crunch|munch|snack)).*\bcheese\b/, bread: /\bbread\b/, tomato: /\btomato(es)?\b(?! sauce)/, onion: /\bonions?\b/, garlic: /\bgarlic\b/, carrot: /carrots?/, cabbage: /cabbage/, potatoes: /potato(es)?/,
  tea: /rooibos/, decaf: /decaf/, sobo: /\bsobo\b/, coke: /coca|\bcoke\b/, dragon: /dragon/, washpowder: /w.?powder|washing powder|sunlight|\bomo\b|\bsurf\b(?! clean)/, greensoap: /green soap|u.?fresh/, dishwash: /d.?wash|dish ?wash/, bleach: /bleach/, pinegel: /pine gel|sheen/, stasoft: /sta.?soft/, scourer: /scourer/, glade: /\bglade\b/, binbags: /bin (bag|liner)|refuse/, floorpolish: /floor polish|cobra/, insect: /insect|doom|mortein|baygon/,
  toiletpaper: /toilet (paper|roll|tissue)/, protex: /protex/, dettol: /dettol/, toothpaste: /colgate|toothpaste/, vaseline: /vaseline(?!.*(lot|repair))/, lotion: /lotion|b.?lot\b/, rollon: /roll.?on/, deodorant: /deodorant|\bdeo\b/, kiwi: /kiwi/, toothbrush: /toothbrush/, cottonbuds: /cotton bud|earbud/, shampoo: /shampoo/, matches: /matches|lighter/, batteries: /batter(y|ies)/, foil: /\bfoil\b/, candles: /candle/, bulbs: /\bbulb/
};

// ================================================================ version 6: all meals, prices nearer to what shops really charge
// Guesses raised in line with the prices Edward really paid. They stay marked as guesses until he saves a real one.
const GUESS6 = { ufa: 28000, rice: 28000, curry: 4500, phala: 5000, soya: 5500, beans: 5500, chicken: 14000, beef: 16000, mince: 9500, pork: 8500, goat: 19500, milk: 4500, tomato: 300, onion: 400, garlic: 1000, pepper: 500, carrot: 350, cabbage: 2500, potatoes: 2500, flour: 12000, bakingp: 3500, yeast: 1500, margarine: 9500, macaroni: 4500, spaghetti: 4500, noodles: 1800, cheese: 14000, groundnuts: 4500, popcorn: 3500, eggs: 15000 };
const OLD5 = {}; for (const k in GUESS6) { OLD5[k] = DEFAULT_PRICES[k].price; DEFAULT_PRICES[k].price = GUESS6[k]; }
Object.assign(DEFAULT_PRICES.bread, { price: 4800, paid: true }); DEFAULT_PRICES.goat.paid = true;
const q6 = (id, name, mins, keeps, first, ing, steps, more = {}) => ({ id, name, emoji: '', meals: ['lunch', 'supper'], mins, prep: keeps > 1, keeps, first, ing, steps: steps.map(s => (Array.isArray(s) ? { t: s[0], mins: s[1] } : s.t ? s : { t: s })), ...more });
const MORE6 = [
  q6('nsimacab', 'Nsima with cabbage and tomato', 30, 1, 'Cut a quarter of the cabbage.', [['ufa', 0.2], ['cabbage', 0.2], ['tomato', 2], ['onion', 0.5], ['oil', 0.02], ['salt', 0.003]], ['Slice the cabbage thin. Chop the onion and tomatoes.', ['Fry the onion in oil until soft.', 3], ['Add the tomatoes and salt. Cook down.', 5], ['Add the cabbage. Stir, put the lid on and cook until soft but still a little crunchy.', 7], ...NSIMA_STEPS]),
  q6('nsimaegg', 'Nsima with eggs and tomato', 30, 1, 'Chop half an onion.', [['ufa', 0.2], ['eggs', 2], ['tomato', 2], ['onion', 0.5], ['oil', 0.02], ['salt', 0.003]], ['Chop the onion and tomatoes.', ['Fry the onion and tomatoes in oil with a little salt until thick.', 8], ['Break the eggs into the sauce. Put the lid on and cook until they are set.', 5], ...NSIMA_STEPS]),
  q6('nsimabeefcab', 'Nsima with beef and cabbage', 65, 1, 'Put the beef in a pot with water and turn on the stove.', [['ufa', 0.2], ['beef', 0.2], ['cabbage', 0.15], ['tomato', 1.5], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]], [['Cut the beef small. Boil it in water with a little salt until soft.', 40], 'While it boils, slice the cabbage and chop the onion and tomatoes.', ['Fry the onion, add the tomatoes and cook down.', 6], ['Add the beef, a stock cube and a little beef water. Simmer.', 6], ['Add the cabbage and cook until soft.', 6], ...NSIMA_STEPS]),
  q6('cabrice', 'Rice with cabbage and tomato', 30, 3, 'Rinse the rice and put it on to cook.', [['rice', 0.1], ['cabbage', 0.2], ['tomato', 2], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.002]], [['Cook the rice with salted water.', 18], 'Slice the cabbage thin. Chop the onion and tomatoes.', ['Fry the onion and tomatoes in oil until thick.', 7], ['Add the cabbage and a stock cube. Cook until soft.', 7], 'Serve on the rice.']),
  q6('beefcurryrice', 'Beef and potato curry with rice', 65, 3, 'Put the beef in a pot with water and turn on the stove.', [['rice', 0.1], ['beef', 0.15], ['potatoes', 0.15], ['tomato', 1.5], ['onion', 0.5], ['curry', 1], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]], [['Cut the beef small. Boil it in water with a little salt until soft.', 35], 'Peel the potatoes and cut them in chunks. Chop the onion and tomatoes.', ['Fry the onion, add the curry powder and tomatoes. Cook down.', 7], ['Add the beef, potatoes, stock cube and some beef water. Simmer until the potatoes are soft.', 18], ['While it simmers, cook the rice.', 18]]),
  q6('beefcabrice', 'Beef and cabbage with rice', 55, 3, 'Put the beef in a pot with water and turn on the stove.', [['rice', 0.1], ['beef', 0.15], ['cabbage', 0.15], ['tomato', 1], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['soysauce', 0.05]], [['Cut the beef thin and small. Boil it in a little water until soft.', 30], ['Cook the rice at the same time.', 18], ['Let the beef water dry up, add oil and fry the beef brown.', 5], ['Add the onion and tomato and fry.', 5], ['Add the sliced cabbage, a stock cube and a splash of soya sauce. Cook until soft.', 6]]),
  q6('beeffried', 'Beef fried rice with egg', 50, 3, 'Rinse the rice and put it on to cook.', [['rice', 0.1], ['beef', 0.12], ['eggs', 1], ['onion', 0.5], ['cabbage', 0.1], ['carrot', 0.5], ['oil', 0.02], ['soysauce', 0.05]], [['Cook the rice and let it cool a little.', 18], ['Cut the beef very small. Boil it in a little water until soft, then let the water dry up.', 25], ['Add oil and fry the beef with the onion, carrot and cabbage.', 7], ['Push it aside and scramble the egg in the same pan.', 2], ['Add the rice and soya sauce. Fry and mix well.', 4]]),
  q6('cabpotcurry', 'Cabbage and potato curry with rice', 40, 3, 'Peel one potato. Just one.', [['rice', 0.1], ['cabbage', 0.15], ['potatoes', 0.2], ['tomato', 1.5], ['onion', 0.5], ['curry', 1], ['oil', 0.02], ['salt', 0.003]], ['Peel the potatoes and cut them in small cubes. Slice the cabbage. Chop the onion and tomatoes.', ['Cook the rice.', 18], ['Fry the onion in oil. Add the curry powder and tomatoes and cook down.', 7], ['Add the potatoes and a little water. Cook with the lid on until nearly soft.', 10], ['Add the cabbage and salt. Cook until everything is soft.', 7]]),
  q6('tomrice', 'Tomato rice', 30, 3, 'Chop half an onion.', [['rice', 0.12], ['tomato', 2], ['onion', 0.5], ['cubes', 0.5], ['ricespice', 0.03], ['oil', 0.02], ['salt', 0.002]], ['Chop the onion and tomatoes small.', ['Fry the onion in oil until golden.', 4], ['Add the tomatoes, spice for rice and a stock cube. Cook down.', 6], ['Add the rice and water (2 cups per cup of rice). Put the lid on and cook on low heat until dry.', 18]]),
  q6('beefspag', 'Beef spaghetti', 55, 3, 'Put the beef in a pot with water and turn on the stove.', [['spaghetti', 0.1], ['beef', 0.15], ['tomato', 2], ['onion', 0.5], ['garlic', 0.1], ['cubes', 0.5], ['oil', 0.02]], [['Cut the beef very small. Boil it in a little water until soft.', 30], ['Fry the onion and garlic. Add the tomatoes and a stock cube and cook down.', 8], ['Add the beef and simmer.', 6], ['Cook the spaghetti in boiling salted water, then drain.', 11], 'Mix the spaghetti into the sauce.']),
  q6('spagtom', 'Spaghetti in tomato and onion sauce', 25, 3, 'Put a pot of salted water on the stove.', [['spaghetti', 0.12], ['tomato', 3], ['onion', 1], ['garlic', 0.1], ['cubes', 0.5], ['oil', 0.02]], [['Cook the spaghetti.', 11], 'While it cooks, chop the onion and tomatoes.', ['Fry the onion and garlic until soft.', 4], ['Add the tomatoes and a stock cube. Cook until thick.', 8], 'Drain the spaghetti and mix it in.']),
  q6('beefmash', 'Mashed potatoes with beef gravy', 60, 3, 'Put the beef in a pot with water and turn on the stove.', [['potatoes', 0.4], ['beef', 0.2], ['onion', 1], ['gravy', 0.1], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]], [['Cut the beef small. Boil it in water until soft. Keep the water.', 40], ['Peel the potatoes, cut them and boil them until soft.', 18], ['Fry the onion brown. Add the beef.', 6], ['Mix the gravy powder with a cup of beef water, pour it in and stir until thick.', 5], 'Drain and mash the potatoes with a little oil and salt. Add milk or margarine if you have it.']),
  q6('potegg', 'Potato and egg curry', 35, 3, 'Put 2 eggs in a pot of water and turn on the stove.', [['potatoes', 0.3], ['eggs', 2], ['tomato', 2], ['onion', 0.5], ['curry', 1], ['oil', 0.02], ['salt', 0.003]], [['Boil the eggs until hard.', 10], 'Peel the potatoes and cut them in cubes. Chop the onion and tomatoes.', ['Fry the onion, add the curry powder and tomatoes and cook down.', 7], ['Add the potatoes and a cup of water. Simmer until soft.', 14], 'Peel the eggs, put them in the sauce and warm through.']),
  q6('beanpotato', 'Beans and potato stew', 115, 4, 'Rinse the soaked beans and put them on to boil.', [['beans', 0.1], ['potatoes', 0.25], ['tomato', 1.5], ['onion', 0.5], ['oil', 0.02], ['cubes', 0.5], ['salt', 0.003]], [['Boil the soaked beans in fresh water until soft.', 90], 'Peel the potatoes and cut them in cubes. Chop the onion and tomatoes.', ['Fry the onion and tomatoes in oil.', 6], ['Add the beans, potatoes, a stock cube and some water. Simmer until the potatoes are soft.', 16]], { night: 'Soak the beans in a bowl of water tonight.' }),
  q6('boiledeggs', 'Boiled eggs and tea', 14, 1, 'Put 2 eggs in a pot of water.', [['eggs', 2], ['tea', 1], ['sugar', 0.02], ['salt', 0.001]], [['Boil the eggs until hard.', 10], 'Make the tea. Peel the eggs and add a little salt.'], { meals: ['breakfast'] }),
  q6('potatotea', 'Fried potatoes and tea', 25, 1, 'Wash 2 potatoes.', [['potatoes', 0.25], ['onion', 0.25], ['oil', 0.03], ['salt', 0.002], ['tea', 1], ['sugar', 0.02]], ['Cut the potatoes into small cubes.', ['Fry the potatoes with a lid on, turning now and then, until soft and golden.', 13], ['Add the onion and salt.', 3], 'Make the tea and eat.'], { meals: ['breakfast'], weekend: true })
];
DEFAULT_RECIPES.push(...MORE6);
// Fine to leave out when it is not at home, unless the dish is named after it.
const EXTRA_OK = ['garlic', 'pepper', 'carrot', 'cubes', 'curry', 'soysauce', 'ricespice', 'gravy'];
