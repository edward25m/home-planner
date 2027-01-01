# Home Planner

Android app for meals, the house, shopping and chores. Works offline.

## Install
Open the latest release, download **HomePlanner.apk** on your phone and open it. Later updates: Settings > Check for updates.

## Features
- **Today**: the whole day in time order, an "I'm tired" button, visitors, days off, own tasks
- **Meals**: three weeks planned by itself. Two batch days fill the lunch boxes, other suppers take 20 minutes or less. A missed batch moves forward. Public holidays and leave get a day-off plan
- **Cook now**: what can be cooked with what is at home. Cook mode with big steps, timers and video. Recipes from YouTube and TikTok links
- **House**: inventory with one tap when something is finished, how long things last, bills, things to fix or buy
- **Shop**: list with prices and total, big-letter shop mode, spending limit, WhatsApp, prices remembered per shop, receipt photos read on the phone, food budget
- **Photos**: real food photos in every meal and cooking step, kept inside the app. Credits: [photos/CREDITS.md](android/app/src/main/assets/photos/CREDITS.md)
- **From home first**: suggests meals from what is in the house and shows which planned meal is short of ingredients
- **Chores**: a few small ones each day; missed ones wait for the next day
- Home screen widget, reminders, backup and restore, dark mode

## Code
`android/app/src/main/assets`: `data.js` (recipes, prices, chores), `core.js` (planner and saved data), `receipt.js` (receipt lines to items), `art.js` (drawings), `ui.js` (screens).
`android/app/src/main/java`: reminders, widget, updates, receipt text reading.
Fonts: Bagel Fat One and Figtree (SIL Open Font License, see `assets/fonts/LICENSE.txt`).

## Adding purchases and prices without an update
The app reads `purchases.json` (on `main`) each time it is opened with internet, and adds every entry it has not seen before. Changing only that file does not build a new version. GitHub can take about 5 minutes to serve a change. Keep old entries, never reuse an `id`, and only put in things that are fine to be public.

```json
{ "items": [
  { "id": "2027-01-02-beef", "date": "2027-01-02", "k": "beef", "price": 18000, "paid": 9000, "shop": "Market" },
  { "id": "2027-01-02-eggs", "date": "2027-01-02", "k": "eggs", "price": 14500, "qty": 30 },
  { "id": "2027-01-02-bread-price", "date": "2027-01-02", "k": "bread", "price": 4800 },
  { "id": "2027-01-02-honey", "date": "2027-01-02", "k": "honey", "new": { "name": "Honey", "unit": "jar", "pack": 1, "packName": "500 g jar", "cat": 0 }, "price": 9000, "qty": 1 }
] }
```
`k`: the item's key in `data.js`. `price`: for one full pack as the app counts it (goat 1 kg, eggs a tray of 30). `paid`: money spent; without `qty` the amount is worked out from it. `qty`: amount in the item's unit (kg, L, eggs, bottles). `left`: sets what is at home instead of adding. `list: true`: puts it on the shopping list. `food: false`: keeps it out of food money. Only a `price`: changes just the price. `cat`: position in `CATS`.
