# FunGames — Mobile Arcade

A fast, zero-build, touch-friendly multi-game website built with pure HTML, CSS, and JavaScript, ready to host on **GitHub Pages** and install on your phone as a PWA.

## Included Games

- **Crossover Arena** ([`crossover-arena.html`](crossover-arena.html)) — Standalone single-file mobile-first 1v1 tournament bracket and gacha simulator with custom rosters, Awakening dupe boosts, turn-based combat with passives, history tracking, and JSON export/import.
- **Iron Tempo** ([`realtime-deckbuilder.html`](realtime-deckbuilder.html)) — Standalone single-file real-time Warrior deckbuilder with dual timers (1.5s energy / 3.0s dummy attack), expiring shields, Draw/Played/Discarded pile rules, 5-card starter deck, full 16-card reward pool, and test sliders.

## Features

- **Mobile-first dark neon UI** with safe-area padding for notched phones
- **Works offline** via a lightweight Service Worker (`sw.js`) & Web App Manifest (`manifest.json`)
- **Built-in sound effects** using Web Audio API (no external audio files) with a mute toggle
- **Persistent best scores** saved in `localStorage`
- **Hash routing** (`#2048`, `#snake`, `#tictactoe`, `#memory`) so the phone's back button returns cleanly to the hub

## Host on GitHub Pages

1. Commit and push these files to the `main` branch of `DPTDM/FunGames`.
2. Open the repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. After a minute, your arcade will be live at:
   `https://dptdm.github.io/FunGames/`
6. Open it on your mobile browser and tap **Add to Home Screen** for full-screen offline play.

## Adding a New Game

1. Create a file in `games/your-game.js` and call `window.FunGames.register({ id, title, subtitle, description, icon, accent, getBestLabel, mount })`.
2. Add `<script src="./games/your-game.js"></script>` in `index.html`.
3. Add `'./games/your-game.js'` to `ASSETS` in `sw.js` and bump `CACHE_NAME`.
