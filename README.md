<p align="center">
  <a href="https://samaa-atlas.vercel.app/?city=Cairo"><img src="media/cairo.gif" width="848" alt="Cairo Tower and the Nile through a full day in Samaa Atlas"></a>
</p>

<p align="center">
  <a href="https://samaa-atlas.vercel.app/?lang=en"><strong>Open the atlas ↗</strong></a>　·　
  <a href="https://samaa-atlas.vercel.app/?lang=ar"><strong>افتح الأطلس بالعربي</strong></a>　·　
  <a href="#terminal">Terminal</a>　·　
  <a href="CONTRIBUTING.md">Draw a city</a>　·　
  <a href="LICENSE">MIT License</a>
</p>

# Samaa Atlas

Watch the light move across the Nile, go back to sunrise in Aleppo or see rain arrive in Tokyo. Samaa turns local time and weather into a small animated city you can explore, edit and share.

**22 illustrated cities**　•　**7 days of hourly forecasts**　•　**English & العربية**　•　**Browser + terminal**

The cover compresses a day in Cairo into eight seconds. Select it to see current conditions.

## Pick a view

| [Cairo · القاهرة](https://samaa-atlas.vercel.app/?city=Cairo&lang=ar) | [Aleppo · حلب](https://samaa-atlas.vercel.app/?city=Aleppo&t=dusk&lang=ar) | [Makkah · مكة](https://samaa-atlas.vercel.app/?city=Makkah&lang=ar) | [Paris](https://samaa-atlas.vercel.app/?city=Paris) |
| --- | --- | --- | --- |
| Watch the Nile | Visit at dusk | Open in Arabic | Explore the forecast |

- **Egypt** — Cairo, Alexandria, Giza, Luxor, Aswan and Port Said.
- **West Asia** — Aleppo, Damascus, Beirut, Jerusalem, Baghdad, Riyadh, Makkah and Dubai.
- **Europe** — Mostar, London, Reykjavík and Paris.
- **Beyond** — New York, Tokyo, Singapore and Sydney.

Search works worldwide. Nearby locations can share an illustration. More distant places use a common scene with their own weather.

## Inside the studio

| Tool | Try it |
| --- | --- |
| Forecast | Pick a day and scrub through its local hours. Select Live to return to the present. Preview controls simulate weather separately. |
| Sound | Turn on ambient effects, then change conditions. The browser synthesizes the sound without a microphone. |
| City builder | Place buildings and trees on 20 lots. Your layout stays in this browser until you share its link. |
| Style | Set a zoom per skyline, choose a typeface and switch between portrait and landscape formats. |
| Stories | Export a PNG or record 6, 10 or 15 seconds. The story preset is 1080 × 1920. Keep the tab visible. Available video formats depend on your browser. |
| Wallpaper | Install the PWA where supported or copy the wallpaper URL into a web wallpaper host such as Lively on Windows. |

## Terminal

[![An animated night in Jerusalem, reconstructed from the HD terminal frames with sample readings](media/terminal.gif)](https://samaa-atlas.vercel.app/?city=Jerusalem)

*Jerusalem at night · HD terminal preview with sample readings*

1. Open a city and select **Terminal** in the toolbar.
2. Choose **CMD**, **PowerShell** or **macOS / Linux**. Choose **80 × 24** for compact windows or **120 × 36** for HD.
3. Select **Copy live command** and paste it into a true-color terminal. On Windows, open CMD inside Windows Terminal. The CMD command launches Windows PowerShell. macOS and Linux use Python 3.
4. Press **Ctrl+C** to exit. The browser can be closed once the command is running.

Each block character holds two RGB pixels. The player fetches a scene, redraws changed cells every 150 ms and requests fresh weather about once a minute. It reads JSON and displays it locally. You can inspect the command before copying. Weather previews and builder edits stay in the studio.

For a one-time text forecast, use `curl.exe` on Windows or `curl` on macOS and Linux.

```sh
curl -fsS "https://samaa-atlas.vercel.app/api/sky?city=cairo"
```

## Run locally

Use Node.js 22 or 24. The app runs without a package install or build step.

```sh
git clone https://github.com/Bashar-Omar/samaa-atlas.git
cd samaa-atlas
node serve.mjs
```

Open [localhost on port 5302](http://127.0.0.1:5302/). The local server handles both API routes. Without hosting location headers the default is Cairo.

```sh
node --test tools/atlas.test.mjs tools/terminal.test.mjs
```

## How it works

| Layer | Implementation |
| --- | --- |
| Scene | Vanilla JavaScript, Canvas 2D, typed pixel and depth buffers. City scripts register landmarks, surfaces, lights and motion before the scene is baked. |
| Weather | The browser requests current conditions, hourly readings and daily sunrise and sunset. It checks for fresh data after ten minutes. Forecast hours use the selected city's time zone. |
| Interface | HTML and CSS with right-to-left layout, dynamic glass panels, local preferences and a service worker for the app shell. |
| Media | Web Audio, Canvas capture and MediaRecorder. The README loops are rendered offline from the scene and terminal code. |
| Terminal | Node.js, precomputed compressed city layers, true-color ANSI and a small frame encoder in [lib/terminal.cjs](lib/terminal.cjs). |
| Hosting | Static files on Vercel with [city detection](api/location.js) and [terminal weather](api/sky.js) functions. |

### Data and privacy

- [Open-Meteo forecasts](https://open-meteo.com/en/docs) and [geocoding](https://open-meteo.com/en/docs/geocoding-api) power the app. Weather readings are rounded and mapped to visual effects. Keep [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) attribution on exports. Review the [service terms](https://open-meteo.com/en/terms) before commercial use.
- On first visit the app can estimate a city from Vercel's network location headers. It does not request GPS. A shared location or saved city can override the selection. Searches and weather requests use the network. Coordinates are sent to the weather provider.
- Custom location links and terminal commands can contain rounded coordinates. Inspect them before sharing.
- Arabic display lettering uses rendered thmanyah artwork. Free-form text uses a local font or system fallback. Font files stay outside the repository.

## Add your city

**Start with one landmark.** Give it a silhouette that still reads from across the room. The engine supplies changing light, weather and motion.

Read the [city guide](CONTRIBUTING.md) and start from the [scene template](js/cities/_template.js). Include a daytime view, a night view and a short description of the landmark in your pull request.

**عايز تضيف مدينتك؟** ابدأ بمعلم معروف، وجرّبه الصبح وبالليل. [دليل المساهمة](CONTRIBUTING.md) فيه خطوات الرسم والتسجيل والاختبار وإرسال التعديل.

## License

Samaa Atlas is available under the [MIT License](LICENSE). You can use, modify and distribute the software with the included license notice. Weather data and third-party typefaces remain subject to their own terms.
