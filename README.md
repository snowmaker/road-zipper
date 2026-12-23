# Road Zipper

Drive the yellow machine that moves the median wall across the Golden Gate Bridge, one 1,500-pound block at a time.

**Play it: https://sfroadzipper.com**

![Road Zipper on the Golden Gate Bridge](media/poster.jpg)

## What it is

Every weekday a yellow "road zipper" truck crawls across the Golden Gate Bridge, lifting a wall of 3,517 hinged concrete blocks, sliding it one lane over and setting it back down while traffic streams past on both sides. This game puts you in the cab. In **Play game** you have about three minutes to cross the bridge. You hold the blue line while every steering error gets baked into the wall behind you, and you manage hinge strain, gusts, bends and passing traffic that likes to clip your mirrors. Fog and rain are the hard modes. **Zen drive** has no way to lose: ride along, flip through 14 cameras (including riding a single block through the conveyor), honk, wave, sound the foghorn and watch the ships go by.

![Practice drive on the bridge](media/screenshot.jpg)

## Controls

**Desktop:** ↑ throttle, ↓ brake, ← → steer (W A S D works too). Release the throttle at about 7 mph to cruise, and brake to cool the hinges. C changes the view, H honks, B toggles the beacons, V waves, F sounds the foghorn, G spooks the gulls, M mutes and Esc pauses. In Zen drive, R toggles autopilot, P opens photo mode and T starts the cinematic camera. The ? button shows everything. Gamepads are supported too.

**Phone and tablet (touch):** works in portrait or landscape. The truck handles the pedals. Drag the yellow grip, tap the blue band or slide sideways on the road to steer, and lift your thumb to hold. In Zen drive, swipe or tap the arrows to change cameras, tap the road to wave, or choose **Tour**. Add `?touch=1` or `?touch=0` to the URL to force touch mode on or off.

## Run locally

The game is plain static files with no build step:

```sh
python3 -m http.server -d web 8000
# or
npx serve web
```

Then open http://localhost:8000. It needs a browser with WebGL 2.

The live site serves a bundled copy (one script, one stylesheet). If you want that, `bun scripts/build.ts` writes it to `dist/`. The sound effects and the lo-fi track *Marin by Eight* were synthesized from scratch by the Python scripts in `scripts/audio/` (numpy, scipy, soundfile, pyloudnorm). `tools/landscape/` rebuilds the terrain from USGS elevation data, and `tools/truck/bake.mjs` regenerates the truck's baked ambient occlusion (`node tools/truck/bake.mjs`).

## How it was made

Road Zipper was built with [Astra 6.3](https://astra-games.ycombinator.com), YC's AI game builder, over 6 prompt turns. The prompts are published, lightly curated, in [prompts/history/](prompts/history/). The sourced research notes behind the brief are in [refs/facts.md](refs/facts.md). Everything else (the truck, the bridge, the terrain, the drivers, the gulls, the music and the sound) was modeled, written or synthesized by the agent in code.

### What it took

- **Model:** gpt-6.3-astra, running in Astra's Persistent mode
- **Turns:** 6 prompts, from the first brief to the phone version
- **Time:** about 11 hours of main-agent time, plus about 11 more hours of parallel helper agents
- **Compute:** about $520 of model usage

## Part of How the Bay Works

Road Zipper is one of a series of games about the jobs that keep the San Francisco Bay Area running: [howthebayworks.com](https://howthebayworks.com).

- [sfroadzipper.com](https://sfroadzipper.com)
- [cargocraneoperator.com](https://cargocraneoperator.com)
- [recyclingsorter.com](https://recyclingsorter.com)
- [cablecardriver.com](https://cablecardriver.com)
- [cargoshipcaptain.com](https://cargoshipcaptain.com)
- [underthestreetsf.com](https://underthestreetsf.com)

## Disclaimer

This is an independent fan project. It is not affiliated with or endorsed by the Golden Gate Bridge, Highway and Transportation District, the barrier-transfer equipment manufacturer, or any other agency or company depicted. The drivers, commuters and other characters are fictional, and the game bends geography and operations for fun.

## License

- **Code:** MIT, see [LICENSE](LICENSE).
- **Original art, models, music and sound** made for this game: CC BY 4.0, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md).
- **Third-party components** (three.js, the Outfit and Barlow Condensed fonts, USGS elevation data) keep their own licenses, listed in [CREDITS.md](CREDITS.md).
