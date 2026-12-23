# Road Zipper: the real prompt history

These are the actual instructions we gave Astra 6.3 (Persistent mode, OpenAI Codex harness), in order. Text is verbatim except where marked ⟦edit: …⟧, which covers local file paths, API-key locations, our private render machines, parts that concern other games, a copyrighted song that was briefly part of the game, and personal details about one driver. Astra's own replies, code and screenshots are not shown here. The result of all these turns is this repository.

**Before turn 1, a research pass.** Jared's AI assistant spent a session collecting references into `refs/`: a sourced `facts.md`, 129 photos, 39 video stills with YouTube timestamps, 3 CC-licensed clips, style target frames and screenshots of exemplar Astra games, and a crude three.js mock of the conveyor math. Most of those references are third-party images and aren't redistributed in this repo. `refs/facts.md` is included.

**Two builds, one winner.** Turn 1 went to two Astra projects at once with the same brief in different art styles: warm animated-feature (this one) vs painterly. The animated build won and got all later turns. "The client" in later turns is Jared, relayed by Jared's AI assistant.

Standing instructions file (AGENTS.md), read by Astra on every turn:

> You are building ZIPPER, a stylized browser game. The brief is BRIEF.md, and the references are in ./refs.
> 1. After every significant change: ⟦edit: our local serve and screenshot commands removed; they serve ./web and save screenshots into ./shots/NN⟧. Open the shots, critique them against refs/style/target_*.jpg, list 3 flaws, fix the worst.
> 2. Expose window.__setCam, window.__cams, window.__mode, window.__setWeather, window.__fps.
> 3. ⟦edit: port numbers and a note about a parallel build in a sibling folder removed⟧
> 4. Keep CHANGELOG.md updated and screenshots in ./shots/NN/.
> 5. SwiftShader screenshots show composition truth, not FPS truth.
> 6. Do not delete files outside this folder.

---

## Turn 1: the brief (Dec 19)
> # ZIPPER: Golden Gate Road Zipper simulator (Astra prompt, Persistent mode)
> 
> Build a browser game about the yellow Road Zipper truck that moves the concrete median wall across the Golden Gate Bridge every weekday. A 58-ft machine lifts 3,517 concrete blocks four inches, slides them ten feet, and sets them down while traffic streams past on both sides. Thousands of people have watched videos of it and found it mesmerizing (one clip has 10M views). I want a game that captures that feeling, with production value way beyond what the subject seems to deserve. The site's top simulation game puts it like this: "the joke is the production value."
> 
> ## Art direction: WARM ANIMATED-FEATURE 3D
> This is one of two parallel builds; another team is doing the same game in a different art style, and the better one ships. Your style is the warm stylized 3D animated-feature look of the Astra games Office Printer (103♥), Until the Sun Sets Twice, Grand Startup Larper and Night Shift (screenshots and play links in refs/style/). Slightly chunky, appealing, simplified proportions that stay recognizable, soft global illumination and warm bounce light, clean simplified textures, a tidy saturated but tasteful palette (safety yellow, International Orange, teal bay, soft blue sky), and gentle rim light. It should look like a frame from a high-end animated film, with charm and personality: little drivers in the cars, characterful gulls, a truck that almost feels alive. Target frames: refs/style/target_hero.jpg and target_chase.jpg.
> 
> ## Two modes, one world
> **Shift (skill game).** A 3-minute arcade run. You drive the zipper from a chase camera (default; cab POV toggle). Time is compressed so one full lane change across the bridge fits in ~3 minutes. Controls: steer, throttle, brake. Your job is to hold the blue line while the wall flows through the machine. Every steering error gets baked into the wall behind you, so a sloppy run leaves a visibly wavy barrier and a clean one leaves a perfect line. Speed, jerky steering and sudden throttle build hinge strain, shown on a gauge; overload it and you lose the run. Add wind gusts on the span, the road's crown and the curves on the approaches. Ambient traffic passes close on both sides; clipping a mirror ("mirror donation") costs points. Score alignment, smoothness, time and clean streaks. End with a satisfying moment: the lane configuration flips (3|3 → 4 SB|2 NB), a sign lights up "4 LANES", and you get a shift report with a grade and local best scores. It should take real skill to get an A.
> **Zen (no losing).** The strangely satisfying version. There's no fail state. The truck can drive itself or you drive at leisure. Lots of cameras: chase, cab, ride a single block through the conveyor, macro close-up of the conveyor wheels gripping the T-tops, drone orbit, tower top, under the deck. You can still interact with the world without worrying: honk, toggle the beacons, wave at drivers, change time and weather, watch ships and sailboats pass under the bridge, set off the foghorn, spook the gulls. Include a photo mode, and an auto-cinematic camera that cuts between beautiful shots so we can screen-record a trailer.
> Both modes start from a title screen and share the same world, truck and wall.
> 
> ## World
> The full Golden Gate as one continuous scene: the bridge at true scale (span, tower height and deck height in refs/facts.md), the toll plaza and approaches, the Presidio edge, Fort Point under the south arch, Vista Point and the Marin Headlands to the north, open water with boats, and the SF skyline and Alcatraz in the distance. Use real geography where it helps (DEM/OSM are fine). Ambient traffic flow. Accuracy matters for the truck, the wall and the bridge, since people will recognize them. Everywhere else, bend reality when it makes the game more fun or prettier. Leave out any crash/fatality history.
> 
> ## Lighting & weather
> The default is a bright sunny day. Golden hour, volumetric fog (Karl the Fog rolling through the towers) and rain are options in both modes, selectable from a menu.
> 
> ## Sound
> Foley: diesel and hydraulic hum, a clack-clack-clack as each block lands, tires on expansion joints, gulls, wind, the foghorn, honks. Add a relaxed lo-fi music track (make it or use CC0) with a volume control. Use Web Audio, spatialized.
> 
> ## Technical
> Three.js in the browser, desktop first, 60 fps on a mid-range laptop GPU. Ship it as a static folder at ./web/ (index.html + assets) that I can host on a CDN. Keep the total under ~80 MB, smaller is better. Expose window.__setCam({pos,look}), window.__cams (named presets: chase, cab, block, macro, drone, tower, under-deck, vista point), window.__mode, window.__setWeather(name) and window.__fps so our screenshot harness works. This machine has 8 CPU cores and no GPU. Headless screenshots use SwiftShader, so judge composition and look from them, not FPS. Blender 5.3.1 is installed for modeling (CPU only). You may use CC0 assets, textures and HDRIs, and Tripo ⟦edit: API-key location removed⟧ for props, but model the zipper truck yourself from the reference frames. It's the star. Spin up subagents to work in parallel.
> 
> ## Process
> Read ./refs first: facts.md, the frames (the cab ride-along and conveyor close-ups are the key references), the photos, and style/style.json. Open the exemplar games in a browser and study how they look and feel. Get something drivable early. After every significant pass, serve ./web ⟦edit: our local serve/screenshot script paths removed⟧. Then look at the screenshots, compare them to style/target_hero.jpg and style/target_chase.jpg, list the 3 worst problems, and fix the worst first. Keep a CHANGELOG.md, and save screenshots of each pass in ./shots/NN/ so I can follow progress.
> 
> Work on this for at least 6 hours and up to 12. Show me a playable build as early as you can, then keep improving the look, the feel of driving, and the satisfaction of the wall moving until it's something people would share.

---

## Turn 2: playtest feedback, ten changes (Dec 20)
The game's trailer was also cut during this turn.

> Great work. The client picked YOUR build (the painterly team is off the project). They played it and sent the gameplay changes below. Make all ten, keep everything else that works, and don't regress the look.
> 
> 1. End of shift: ALWAYS show the full Shift report card automatically at the end of every shift, open by default (as in refs/feedback/shift-report.png: grade, Inspect wall graph, Time, Smoothness, Best streak, Mirrors, points, Next shift / Main menu). It should never be hidden behind a click.
> 2. Karl the Fog = hard mode. Make the fog MUCH more intense: totally socked in, visibility down to a few truck lengths, towers gone, cars appearing out of the murk with only their headlights. Fog should clearly be the game's hard mode (label it that way in the menu, and give a score multiplier for playing in it). The Wall Offset dial/gauge must not be a way to cheat the fog. In fog it should get "foggy" too: delayed, noisy or intermittent readings (e.g. the sensor flickers, lags, or only updates periodically), so you have to drive by feel and the blue line.
> 3. Rain = also hard. Heavy rain should make it genuinely hard to see: rain streaks, a wet windshield/lens with wiper rhythm in cab view, spray from passing cars, glare and reflections, reduced visibility. It's another harder mode with its own multiplier, a step below fog.
> 4. Always-visible controls: show W/S (throttle/brake) and A/D (steer) on screen at all times during play, so nobody has to remember or look anything up. Make it tasteful: small keycap glyphs that match the UI style, that light up when pressed, tucked in a corner, and that don't clutter the view. Also show equivalent touch controls on touch devices.
> 5. Title screen: rename "Start Shift" to "Play game" and keep "Zen drive". Give the two buttons equal visual weight (same size and same prominence, e.g. both styled cards or both buttons with matching treatment). Right now Start Shift is yellow and Zen is grey; equalize them.
> 6. Add a visible button to get back to the main menu at all times during play and in Zen (a small home/menu icon button in a corner). Esc can still work too, but nobody should have to know about it.
> 7. The speed gauge is totally different between Play game and Zen drive. Make it consistent: the same gauge design in both modes. If Zen needs something different (e.g. no strain warning), keep the same base gauge and just hide the extras.
> 8. First-time onboarding: build an effortless automated tutorial that runs only the FIRST time someone plays (store a flag in localStorage, and add a "Replay tutorial" option in the menu). It should take about 20–30 seconds, show rather than tell, and gate each step on the player doing it: (a) "Hold W to roll" → (b) "Steer with A/D to keep the truck on the blue line" (highlight the blue line and the wall coming out behind) → (c) "Watch the wall: your steering is baked into it" → (d) the hinge strain gauge explained by a quick gentle overload → (e) go. No walls of text, one short line at a time.
> 9. More action for replayability. Wind gusts are good. Add 2–4 more challenge events that make runs varied and interesting, layered in by difficulty and randomized so no two shifts are the same. Ideas (use your judgment and pick the best): a tourist car or bus stopping for a photo in the adjacent lane (squeezes you); a Waymo convoy merging tight; a cyclist or jogger on the sidewalk side; an expansion joint or pothole that jolts the steering; a sudden gust right as a semi passes (draft); a seagull landing on the windshield/cab briefly obscuring view; a cone or debris in the lane; a radio call telling you to speed up or slow down (time pressure). Telegraph each event a beat before it hits, so it feels fair and skillful, not random punishment. Show them in the shift report (e.g. "3 gusts, 1 tourist bus survived").
> 10. ⟦edit: a request to add a copyrighted song as an optional music track removed. The song isn't part of this repository.⟧
> 
> Process: same as before. After each change, serve, snapshot, look, and fix. Add automated checks for the new behaviors (report auto-shows, onboarding runs once, fog dims the gauge, menu button exists, equal title buttons). Then rebuild the release package (release/ZIPPER.html, zipper-web.zip, cover). Only re-render the trailer if the visuals changed meaningfully (e.g. new fog/rain look); if you do, keep it ≤ 60 s. Work up to 4 hours, and finish sooner if everything is done and polished. Log the changes in CHANGELOG.md.

---

## Turn 3: ⟦edit: omitted⟧ (Dec 20)
⟦edit: a short follow-up about the song in turn 2, item 10, is left out.⟧

---

## Turn 4: driver picker (Dec 21)
> New feature: a DRIVER PICKER so players can choose who's in the cab. It's a lightly used feature, so keep it low-key.
> 
> Lineup (6 drivers, all in the game's warm animated-feature style, all in the same hi-vis operator vest and safety-yellow District cap/helmet treatment as the current driver, so they feel like real Bridge District operators):
> 1. The current mustached operator stays as the DEFAULT, unchanged.
> 2. ⟦edit: a personal easter-egg driver, described from a private reference photo; details removed⟧
> 3–5. Three more ordinary operators with clearly different appearances (age, gender, build, skin tone, hair), e.g. an older man with a grey beard and glasses, a young woman with a short bob, a tall broad-shouldered guy with a shaved head. Give them simple first names. No gimmicks.
> 6. ONE easter egg: a small T-rex operator in a hi-vis vest, tiny arms barely reaching the wheel. Hide it a bit: e.g. the last slot shows as "?" until you finish one shift, or it unlocks by clicking the cab in the title scene. Your call, keep it simple.
> 
> Picker UX: NOT prominent. A small "Driver" control in the settings/pause menu (and optionally a small portrait chip in a corner of the title screen), never in the main Play game / Zen drive flow. It opens a compact row of portraits with the selected driver previewed waving in the cab. Remember the choice in localStorage. The chosen driver appears everywhere the operator does: chase cam through the cab glass, cab view (hands/arms on the wheel), honk/wave animations, shift report avatar, and the Zen cinema shots. Make sure the head and hair don't clip through the cab roof or windshield.
> 
> Process: same as before. Snapshot close-ups of each driver in the cab (chase cam + a portrait shot) into shots/NN/drivers-*.jpg, ⟦edit: a likeness check for driver 2 against the reference photo removed⟧. Add a test that every driver loads and the choice persists. Then rebuild release/ (ZIPPER.html, zipper-web.zip, cover; no need to re-render the trailer). Keep the build size reasonable. Work up to 2.5 hours, and finish sooner if it's done and polished. Log the changes in CHANGELOG.md.


---

## Turn 5: arrow keys (Dec 21)
> Small change from the client: WASD is unintuitive for regular consumers. Make the ARROW KEYS the primary controls: Up = throttle, Down = brake, Left/Right = steer. WASD keeps working for gamers.
> 
> - The always-visible keycap hint shows arrow keys (↑ Throttle · ↓ Brake · ← → Steer), in the same tasteful style, lighting up when pressed. Mention WASD at most as a tiny secondary "or W A S D" note, or only in the help screen. Don't clutter.
> - Update every text that mentions keys: onboarding tutorial steps, the help/? screen, title hints, pause menu, and any toasts ("Hold ↑ to roll", "Steer with ← →").
> - Arrow keys must not scroll the page, and must work with the canvas focused from the first click (preventDefault on arrow keys while playing). Make sure both mappings work simultaneously and the keycaps light up for either.
> - Update the automated checks (arrow keys drive the truck; WASD still drives the truck; no page scroll), snapshot the HUD and onboarding to confirm, and rebuild release/ (ZIPPER.html, zipper-web.zip). No trailer re-render. This is a small change: work up to 1 hour and finish as soon as it's done. Log it in CHANGELOG.md.

---

## Turn 6: make it work on phones (Dec 23)
This brief was shared by all six games in the series.

> # MOBILE BRIEF — How the Bay Works series (Jared, 2026-12-23)
> 
> You are resuming your own game project. Gameplay and trailer work are done or paused. This is the next job: **make this game genuinely fun on a phone.**
> 
> ## Who it's for
> Very casual players who tap a link on X or howthebayworks.com from their phone and try the game for ~2 minutes. No keyboard, one or two thumbs, often one-handed, often in portrait. Jared tested on a Pixel: graphics render fine, but the controls are unusable because everything is keyboard-driven.
> 
> ## The core principle (most important)
> **Adapt the gameplay to the phone; don't paste a virtual keyboard on top of desktop gameplay.** For every scene/level, ask: "what does this moment become when the input is a thumb?" It is fine — encouraged — to make a touch mode with simpler or different mechanics, fewer simultaneous controls, auto-assists (auto-steer, auto-align, snap, slow-mo, generous tolerances), a shorter first session, or a subset of levels/modes. A mobile player who has fun in 2 minutes beats a faithful port nobody can control. If a mode can't be made fun on touch, hide it on mobile and say so in a friendly way ("Advanced mode is desktop-only").
> 
> ## Orientation
> **Support portrait whenever the gameplay makes it feasible** (Jared's call: portrait is what drive-by users hold). Reframe the camera / FOV / HUD for a tall screen rather than letterboxing. Use landscape only where portrait truly can't work, and then show a clean "rotate your phone" prompt. If you support both, both must be polished. Decide this per scene and record why.
> 
> ## Series-wide conventions (keep the six games consistent)
> - Touch mode activates on `matchMedia('(pointer: coarse)')` / first touch event, NOT user-agent sniffing. `?touch=1` forces it on desktop, `?touch=0` forces it off.
> - **Desktop must be unchanged.** Keyboard/mouse play, existing tests and desktop look are not regressed.
> - Thumb-zone layout: primary controls bottom-left / bottom-right, ≥ 48 CSS px targets, clear of the home-indicator; respect `env(safe-area-inset-*)`.
> - Control vocabulary to reuse: virtual stick, vertical/horizontal slider or lever, hold-to-act button, tap, swipe/flick, drag-to-move, pinch to zoom, two-finger drag to orbit. Prefer direct manipulation (touch the thing) over abstract buttons.
> - On touch, **never show keyboard prompts** ("press Space", "WASD") — every tutorial/coach line must have a touch wording. Grep for key names in UI strings.
> - Kill browser gestures inside the canvas: `touch-action: none`, no pull-to-refresh, no double-tap zoom, no text selection / long-press callout; lock page scroll while playing.
> - Audio unlocks on first tap. Optional light haptics via `navigator.vibrate` (Android) for clunks/collisions.
> - Offer a fullscreen button where supported (Android); iOS Safari has no fullscreen for canvas, so design for the visible viewport (`100dvh`, handle the URL bar resizing).
> - Performance on phones: cap devicePixelRatio (≤ 2, lower if needed), a mobile quality tier (shadows/particles/draw distance), keep GPU memory modest — **iPhone Safari silently reloads the tab when WebGL memory is too high**. Handle `webglcontextlost` gracefully. First interaction within ~10 s on a phone connection; show a loading progress bar.
> - Pause on `visibilitychange`; resize/orientation changes must not break the camera or HUD.
> 
> ## Testing loop (tight, local, free)
> Use Playwright device emulation (browsers already installed; use your project's existing browser wrapper, e.g. scripts/one-browser.sh, and `nice` — the host is shared). Minimum matrix:
> - **Pixel 7** (Chromium) portrait + landscape
> - **iPhone 15** (WebKit engine — this is our iOS Safari proxy; treat WebKit failures as real bugs) portrait + landscape
> - one small phone (iPhone SE / 375×667) portrait
> Use real touch input (`hasTouch`, `page.touchscreen`, CDP touch for multi-touch/drags), not mouse clicks. Write a scripted **touch-only playthrough** of the first-session experience (title → tutorial → first level/shift → completion screen) and run it on every device. Check: no console errors, all controls reachable and ≥ 48 px, nothing under notches/home bar, no keyboard prompts visible, frame time reasonable with the mobile tier.
> Emulation can't measure real phone GPU speed or feel — note anything you suspect needs a real-device check in MOBILE_READY.md. Jared's AI assistant will run real-device spot checks (Jared's Pixel + an iPhone) after you deliver.
> ⟦edit: pointer to our private GPU machines removed⟧
> 
> ## Steps
> 1. **MOBILE_PLAN.md first (short):** per scene/level — orientation, the touch control scheme, and what gameplay changes for mobile (and what is hidden on mobile). Then build it.
> 2. Implement the touch mode + mobile quality tier.
> 3. Run the device matrix; iterate until the touch-only playthrough is clean on all devices and desktop tests still pass.
> 4. Package the release build the same way as your last release (same folder/zip conventions), as the next version.
> 
> ## Deliverables
> - `MOBILE_READY.md` in the project root: orientation decisions, control scheme per scene, gameplay changes, devices tested + results, known issues / needs-real-device notes, path of the release build.
> - `work/mobile/sheet-<device>-<orientation>.jpg` contact sheets from the touch playthroughs.
> - `work/mobile/touch-demo.mp4` — ~20–30 s capture of touch play in portrait (or landscape if that's the decision) with visible touch indicators.
> - Do not remote-publish or touch domains; do not re-render the trailer. Jared's AI assistant reviews and publishes.

> ## Game-specific starting ideas from Jared's AI assistant (you know your game better — override freely)
> - **Road Zipper:** steering + throttle as two thumb controls (or auto-steer along the lane with a single speed lever in portrait); big context button for barrier transfer; hide debug/camera keys.
> 
> ⟦edit: starting ideas for the other five games in the series removed⟧
