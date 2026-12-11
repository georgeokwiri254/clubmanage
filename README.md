# Floodlight

A football club manager for your phone. Build your XI, play league and cup matches in a live 2D engine,
and climb 25 divisions from Amateur 5 to Superstar 1. Dark neon look, installs as an app (PWA), works offline.

## What's in it
- **Match engine**: live 2D, 5 substitutions, in-match tactics (mentality, pressing), stamina, fouls, yellow/red cards,
  penalties, free kicks, shootouts in the cup, xG and player ratings. Skip lets the AI manage your side.
- **League ladder**: 5 families x 5 levels, top 3 promoted, bottom 3 relegated, season prizes and development report.
- **Floodlight Cup**: 8-team knockout played between league matchdays.
- **Edit Team**: 12 formations, fitness, condition, injuries and suspensions, auto-pick.
- **Players**: detail card with abilities, limits, playing style, traits, career record; recovery kits and limit breaks.
- **Training**: trainer slots, trainer compatibility bonus, results after each match, growth up to each player's limit.
- **Scouting**: six scout tiers with the odds shown before you scout, three-card reveal, scouting list, agent offers.
- **Transfer market**: auctions with reserved funds, refunds when outbid, AI rival bids.
- **My Hometown**: 7 buildings (stadium, training, medical, scouting, academy, office, fan club) with build time.
- **Youth academy**, aging and retirement, Hall of Fame, sponsors, in-game shop (no real money),
  Goal Rush event, inbox, club records, goal and assist rankings, manager level.

Player and club names are made-up or deliberately altered versions of real names. No real photos or likenesses.

## Play on your phone
1. Open the GitHub Pages link for this repo in Chrome (Android) or Safari (iPhone).
2. Android: menu ⋮ → **Add to Home screen / Install app**. iPhone: Share → **Add to Home Screen**.
3. Launch it from the home screen and turn the phone sideways.

## Run locally
```
python -m http.server 8000
```
Open http://localhost:8000.

## Tests
```
node tests/engine.test.mjs
```

## Files
- `js/engine.js`: match simulation, ratings, formations (no DOM)
- `js/club.js`: club, league, cup, training, scouting, market, hometown, economy, seasons (no DOM)
- `js/data.js`: names, playing styles, traits, scout odds, buildings, shop
- `js/ui.js`: save, routing, header, modals
- `js/app.js`: club creation, Home, Edit Team, Match
- `js/screens.js`: every other screen
- `js/art.js`: vector art (crests, trophy, tiles)
- `css/app.css`: the neon theme
- `sw.js`, `manifest.webmanifest`: offline support and installing

Optional: put a stadium photo at `img/stadium.jpg` and it shows behind every screen. Images there are not committed.
