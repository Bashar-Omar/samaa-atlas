# Samaa Atlas

A bilingual weather studio with animated isometric scenes, a seven-day forecast and a small city builder. [Open the studio](https://samaa-atlas.vercel.app/) or [preview Aleppo at dusk in Arabic](https://samaa-atlas.vercel.app/?city=Aleppo&t=dusk&lang=ar).

## Run locally

Run `node serve.mjs` on Node 18+ and open [localhost](http://127.0.0.1:5302/). The app uses plain browser scripts without a build step. The local static server has no city headers and defaults to Cairo. Vercel provides the optional serverless location route.

## Studio

- Choose from 16 illustrated cities or search worldwide. Places outside illustrated areas use a shared scene. A city in the URL takes priority over a remembered selection. On first use the app requests a network-based city estimate without GPS. Coordinates go to the weather service. Sharing a scene or wallpaper includes the selected city or its coordinates.
- Choose a day and slide the local hour. The live button restores current weather. Preview produces simulated conditions. Forecast links fall back to live weather when their timestamp leaves the seven-day window.
- Tap a lit facade or water. Choose a tool and a lot in the builder. Edits are saved in this browser. Copy a scene link to include the 20-tile design.
- Pick a typeface, detail level and aspect ratio. The story preset is 1080 × 1920. Save a PNG or a 6, 10 or 15 second video. Keep the tab visible while recording. MP4 and WebM availability depends on browser codecs. Optional ambient audio comes from Web Audio without microphone access.
- The desktop menu offers installation when supported. Paste its wallpaper URL into a web wallpaper host such as Lively on Windows. The PWA itself cannot change the operating system wallpaper.

## Development

- Register new landscapes in `js/cities/` before baking. The engine populates the atlas from those registrations.
- `js/forecast.js` owns live and hourly data. `js/weather.js` maps readings to targets. `js/environment.js` handles the page palette and scene interaction.
- `js/builder.js` validates shared maps. `js/sound.js` mixes ambient effects. `js/share.js` paints the export without controls.
- `sw.js` caches the public shell. Weather, location and search require network access. Verify on a fresh profile and with a saved city before releasing.

Weather and search data from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep provider credit on exports. Review licensing and service terms before commercial distribution.

Run the location and forecast regression tests with `node --test tools/atlas.test.mjs`.
