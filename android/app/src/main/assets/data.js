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
  { id: 'phala', name: 'Phala with peanut butter', emoji: '🥣', meals: ['breakfast'], mins: 15, prep: false, keeps: 1,
    first: 'Put a small pot with 2 cups of water on the stove.',
    ing: [['phala', 0.08], ['sugar', 0.02], ['pbutter', 0.02]],
    steps: [
      { t: 'Boil about 2 cups of water.', mins: 5 },
      { t: 'Mix the porridge flour with a little cold water into a paste.' },
      { t: 'Stir the paste into the boiling water. Keep stirring so no lumps form.', mins: 8 },
      { t: 'Add sugar and a spoon of peanut butter. Stir and serve.' }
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
  { id: 'laundry', name: 'Laundry', emoji: '🧺', days: [6], time: '10:00', mins: 60 },
  { id: 'iron', name: 'Iron work clothes for the week', emoji: '👔', days: [0], time: '16:00', mins: 40 },
  { id: 'bathroom', name: 'Clean bathroom and toilet', emoji: '🚿', days: [0], time: '', mins: 30 },
  { id: 'rubbish', name: 'Take out the rubbish', emoji: '🗑️', days: [2, 6], time: '', mins: 5 },
  { id: 'sheets', name: 'Change bed sheets', emoji: '🛏️', days: [6], time: '', mins: 15 },
  { id: 'fridge', name: 'Clear out old food from the fridge', emoji: '🧊', days: [5], time: '', mins: 10 }
];
