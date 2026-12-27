# Draw a city for Samaa Atlas

## من الفكرة لطلب الدمج

اختار معلم يميّز مدينتك حتى لو الرسمة صغيرة. انسخ قالب المدينة، غيّر الاسم والإحداثيات، وسجّل الملف في الصفحة. جرّب المشهد بالعربي والإنجليزي وفي الليل والنهار. ابعت طلب دمج فيه صورتين ووصف بسيط للمعلم، واذكر أي مواد مستخدمة ومصدرها وتصريح استخدامها.

## 1. Sketch the silhouette

Fork the repository, clone your fork and create a branch such as `city/lisbon`. Run `node serve.mjs` in the project root.

Copy [the template](js/cities/_template.js) to `js/cities/lisbon.js`. Rename every shared identifier, including `TPL`, `TPL_TRAFFIC`, `TEMPLATE_LAYOUT`, `templateGround` and `templateBuild`. Each file is a classic browser script in the same scope.

- Keep the landmark large. The island spans roughly −12 to 12 along x and −8 to 8 along y. Height is z.
- Paint pavement, water and grass in the ground function. Assign the surface kind so weather and reflections interact with it.
- Build static geometry once. Keep moving elements in the layout's extra callback. See [shared drawing helpers](js/cities/shared.js) and [Cairo](js/cities/cairo.js).
- Adjust scale and lift until the complete island fits both a vertical story and a desktop wallpaper.

## 2. Register the scene

Replace the template registration at the bottom of the file. Use a unique lowercase ID of 2–18 ASCII letters.

```js
registerCity('lisbon', {
  name: 'Lisbon', country: 'Portugal', at: [38.7223, -9.1393],
  native: 'Lisboa', layout: LISBON_LAYOUT
});
```

1. Load the script in [index.html](index.html) after the other cities and before `js/builder.js`.
2. Add the Arabic city and country labels in [js/locales.js](js/locales.js). Update the country mapping and suggestions in [js/places.js](js/places.js) where needed.
3. Include the city in the wallpaper list in [tools/render-now.mjs](tools/render-now.mjs).
4. Run `node tools/build-terminal.cjs` and commit the regenerated `data/terminal.json`. Check the city count in the README and the count assertion in [the terminal tests](tools/terminal.test.mjs). The shared fallback counts as one extra entry.
5. Optional lettering uses `node tools/lettering.cjs "/path/to/typeface"` with Sharp installed separately. Obtain the fonts from [thmanyah](https://font.thmanyah.com/) and check usage permissions. Never commit font files.

## 3. Check and submit

- Open [the example scene](http://127.0.0.1:5302/?city=Lisbon&t=noon) and try `lang=ar` and `lang=en`. Inspect dawn, night, rain and snow, the seven-day slider and the Live button.
- Check compact and HD terminal previews, city framing on mobile and desktop, and a PNG export.
- Run `node --test tools/atlas.test.mjs tools/terminal.test.mjs`.
- Push your branch and [open a pull request](https://github.com/Bashar-Omar/samaa-atlas/compare) against `main`. Include the city name, landmark, daylight and night screenshots, test results and permissions for contributed material. Use a city link without personal coordinates.

## Contribution terms

Submit only material you can share under the [MIT License](LICENSE). If you have an idea without a drawing, [suggest a city](https://github.com/Bashar-Omar/samaa-atlas/issues/new?template=city.md) and describe its most recognizable landmark.

## Rebuild the README previews

With FFmpeg and `@napi-rs/canvas` available locally, run `node tools/render-cover.cjs` and `node tools/render-terminal.cjs` from the repository root. These optional tools are separate from the runtime.
