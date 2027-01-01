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
