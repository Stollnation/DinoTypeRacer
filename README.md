# Dino Type Racer

Dino Type Racer is an original desktop-browser typing game. A new player completes a 60-second calibration, then races deterministic AI runners tuned around that saved WPM. Its Bible championship contains 10 levels of five races, with Straight and Random verse ordering, adaptive five-race pace progression, retry/next controls, and a replaceable top-three podium. It also includes Adaptive, Personal Best, and Fixed Difficulty modes plus a local passage editor with TXT import/export.

## Run locally

```powershell
npm run dev
```

Open `http://127.0.0.1:4174`. Use `npm test` for logic checks and `npm run build` to create the deployable `dist` folder. See `GITHUB_PLAY.md` for the GitHub Pages / downloaded-folder play notes.

## Netlify

This repo is ready for Netlify as a static site. Use `npm run build` as the build command and `dist` as the publish directory.

## Data

The player profile, calibration, settings, custom passages, Championship records and best replay use browser local storage under `typing-race:v1`. Uploaded racers and Adventure progress use IndexedDB. Creator’s camp can export a portable backup of all three. Completed Daily Challenges can post to the public Challenge leaderboard.

## Adventure

Save a nickname in Race Setup and choose **Adventure**. The 15-stop trail has three dinosaur encounters. Open **Field guide** for seven more catches, starting with Pebbleclub at level 1. Beat the named dinosaur over 60 seconds and meet its accuracy goal. Field races keep your place on the trail.

Choose **Saddle & ride** after a catch, or visit the **Sanctuary → Saddlery** to change riders or remove the saddle. You can equip any captured ability separately. On the track, a notice identifies each ability activation. After a typing slip, **Adrenaline Boost** restores lost strides.

The map remembers fork choices, typing mode and difficulty. Encounter retries reuse the same text and pace. Optional placement unlocks harder tiers without moving the player past a capture. After the summit, a rematch keeps the collection and buildings. The local classroom pilot is described in [Race of the Day](docs/RACE_OF_THE_DAY.md).

## Project map

- `assets/manifest.json` registers standard runners and tracks. `src/adventure.js` defines expedition stops, named captures and abilities. See [the Adventure pilot and its playable checkpoints](docs/ADVENTURE_PILOT.md).
- `assets/characters/<id>/` contains one replaceable file per animation state.
- `assets/tracks/<id>/` contains replaceable scene layers.
- `src/typing.js` owns typing measurement.
- `src/ai.js` owns deterministic AI movement.
- `src/renderer.js` draws the race.
- `src/passages.js` validates and imports/exports passage packs.

See `ASSET_GUIDE.md` before replacing artwork.
