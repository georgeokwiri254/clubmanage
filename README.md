# Floodlight

A football club manager for your phone. Build your XI, play league matches in a live 2D engine,
and climb five tiers from Sunday League to Legends. Dark neon look, installs as an app (PWA), works offline.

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
- `js/engine.js`: club data, Team Strength, league, promotion and relegation, match simulation (no DOM)
- `js/app.js`: screens (Home, Edit Team, Players, Standings, Schedule, Match)
- `js/art.js`: vector art (crests, trophy, tiles)
- `css/app.css`: the neon theme
- `sw.js`, `manifest.webmanifest`: offline support and installing

Optional: put a stadium photo at `img/stadium.jpg` and it shows behind every screen. Images there are not committed.
