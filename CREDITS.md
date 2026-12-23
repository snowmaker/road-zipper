# Credits

Road Zipper (in game: ZIPPER) was built with Astra 6.3. The truck, traffic, bridge, landscape, drivers, passengers and birds were modeled in code for this game. So were its procedural materials, lettering, music and sound effects. The driver portraits are renders of the in-game models. The machine's look draws on public photos and videos of the real barrier-transfer trucks. None of those references are included here.

## Libraries

| Component | Files | Source | License |
| --- | --- | --- | --- |
| three.js r180 (core, RoundedBoxGeometry, BufferGeometryUtils) | `web/vendor/` | https://github.com/mrdoob/three.js | MIT ([text](web/vendor/THREE-LICENSE.txt)) |

## Fonts

| Font | Files | Source | License |
| --- | --- | --- | --- |
| Outfit (variable, Latin) | `web/assets/fonts/outfit-latin-wght-normal.woff2` | The Outfit Project Authors, https://github.com/Outfitio/Outfit-Fonts (subset via Fontsource) | SIL OFL 1.1 ([text](web/assets/fonts/OFL-Outfit.txt)) |
| Barlow Condensed 700 and 900 italic (Latin) | `web/assets/fonts/barlow-condensed-*.woff2` | The Barlow Project Authors, https://github.com/jpt/barlow (subset via Fontsource) | SIL OFL 1.1 ([text](web/assets/fonts/OFL-Barlow.txt)) |

## Data

| Data | Use | Source | License |
| --- | --- | --- | --- |
| USGS 3D Elevation Program, 1/3 arc-second DEM, tile n38w123 | Simplified terrain around the Golden Gate, baked into the source | https://data.usgs.gov/datacatalog/data/USGS%3A3a81321b-c153-416f-98b7-cc8e5f0e17c3 | Public domain (U.S. Government work) |
| Golden Gate Bridge design statistics | Bridge dimensions (facts only, no content copied) | https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/ | n/a |

## Music and sound

- *Marin by Eight*: an original 64-bar lo-fi loop at 80 BPM, synthesized for this game (`scripts/audio/score.py`). CC BY 4.0.
- All sound effects (diesel, hydraulic pump, block clacks, expansion joints, tires, horns, wipers, wind, rain, water, gulls, the foghorn) were synthesized for this game (`scripts/audio/`). CC BY 4.0.

## Removed from this repository

- The live site also offers a licensed song as an optional music track. That recording is third-party copyrighted material, so it isn't included here, and this version's music menu offers only **Lo-fi** and **Off**.

Road Zipper is an independent game, not affiliated with the Golden Gate Bridge, Highway and Transportation District or the equipment manufacturer.
