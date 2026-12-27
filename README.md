# Samaa Atlas

![Samaa Atlas with Cairo Tower and a felucca on the Nile](og.png)

A weather postcard studio with nine illustrated cities. The opening scene looks across the Nile towards Cairo Tower. Pick a place from the atlas, search by name, or preview a different sky and light. Export a PNG or a six-second clip, or use the live view as a wallpaper.

## Run locally

Run `node serve.mjs` with Node.js 18 or newer. Open [the studio](http://127.0.0.1:5302/). No package installation or build step is needed.

- [Cairo at dusk](http://127.0.0.1:5302/?city=Cairo&t=dusk&format=poster)
- [Tokyo in rain](http://127.0.0.1:5302/?city=Tokyo&w=rain&format=square)
- [London wallpaper](http://127.0.0.1:5302/?city=London&wallpaper=1)

## Studio

Select the city name to search worldwide. A city without a nearby illustration uses a shared town square. The time in the atlas is local to each city. Preview settings only affect the illustration and simulated readings. Return both selectors to Live and Now for current conditions.

The format menu offers poster, square, story and banner. Share links point to the current host. Local links only work on the device running the server.

## Development

- `js/atlas.js` controls navigation and local clocks. `css/atlas.css` styles the studio.
- `js/cities/` holds individual landscapes. Copy the template and register the new script before the bake step in `index.html`. Add its time zone to the atlas and its name to the optional wallpaper renderer.
- `js/weather.js` converts readings into scene parameters. `js/main.js` refreshes data after ten minutes.
- `js/share.js` paints the export independently of the studio controls.

This is a private development build. Automated publication is disabled. Review licensing, credits, hosting and usage terms before distribution.

Weather and search data from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free API is for non-commercial use. Keep the provider credit on exports.
