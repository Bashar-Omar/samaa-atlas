'use strict';
/* ---------- weather: the live reading, and the look it turns into ---------- */
const CODES = {
  0: ['Clear sky', 'clear', 0], 1: ['Mainly clear', 'clear', .22], 2: ['Partly cloudy', 'cloud', .5], 3: ['Overcast', 'cloud', .95],
  45: ['Fog', 'fog', .85], 48: ['Freezing fog', 'fog', .85],
  51: ['Light drizzle', 'drizzle', .3], 53: ['Drizzle', 'drizzle', .5], 55: ['Dense drizzle', 'drizzle', .75],
  56: ['Freezing drizzle', 'drizzle', .4], 57: ['Freezing drizzle', 'drizzle', .7],
  61: ['Light rain', 'rain', .35], 63: ['Rain', 'rain', .65], 65: ['Heavy rain', 'rain', 1],
  66: ['Freezing rain', 'rain', .45], 67: ['Freezing rain', 'rain', .85],
  71: ['Light snow', 'snow', .35], 73: ['Snow', 'snow', .65], 75: ['Heavy snow', 'snow', 1], 77: ['Snow grains', 'snow', .3],
  80: ['Rain showers', 'rain', .5], 81: ['Rain showers', 'rain', .75], 82: ['Violent showers', 'rain', 1],
  85: ['Snow showers', 'snow', .55], 86: ['Heavy snow showers', 'snow', 1],
  95: ['Thunderstorm', 'storm', .85], 96: ['Thunderstorm, hail', 'storm', 1], 99: ['Thunderstorm, hail', 'storm', 1],
};
const LAB = {
  clear: { code: 0 }, heat: { code: 0, temp: 33 }, cloudy: { code: 2 }, overcast: { code: 3 }, fog: { code: 45 }, drizzle: { code: 53 },
  rain: { code: 63 }, downpour: { code: 65, wind: 9 }, storm: { code: 95, wind: 11 }, snow: { code: 73, temp: -3 }, blizzard: { code: 75, wind: 13, temp: -8 },
};
const LAB_TIMES = { live: null, dawn: 'rise', noon: 'noon', dusk: 'set', night: 'night' };
const WX = { place: null, data: null, lab: null, labTime: null, fetchedAt: 0 };
// T is where the picture is heading; V eases towards it so a change of city or sky dissolves instead of cutting
const T = { cloud: 0, rain: 0, drizzle: 0, snow: 0, fog: 0, storm: 0, wind: 2, windX: 1, windY: 0, temp: 15, night: 0, golden: 0, wet: 0, cover: 0, smoke: 0 };
const V = { ...T };
const minutesOf = iso => { const m = /T(\d\d):(\d\d)/.exec(iso || ''); return m ? +m[1] * 60 + +m[2] : null; };
function localNow() {
  const off = WX.data ? WX.data.utc_offset_seconds : -new Date().getTimezoneOffset() * 60;
  const d = new Date(Date.now() + off * 1000);
  const date = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  return { minutes: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, month: d.getUTCMonth(), date, text: String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') };
}
function sunTimes() {
  const rise = WX.data && minutesOf(WX.data.daily.sunrise[0]), set = WX.data && minutesOf(WX.data.daily.sunset[0]);
  return { rise: rise == null ? 390 : rise, set: set == null ? 1110 : set };
}
function clockMinutes() {
  const { rise, set } = sunTimes();
  const pick = { rise: rise + 10, noon: (rise + set) / 2, set: set - 5, night: (set + 1440 + rise) / 2 % 1440 }[WX.labTime];
  return pick == null ? localNow().minutes : pick;
}
const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
function season(month, lat) {
  const north = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][month];
  if (lat >= 0) return north;
  return { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' }[north];
}
function setTargets() {
  const cur = WX.data ? WX.data.current : { weather_code: 1, temperature_2m: 15, wind_speed_10m: 2, wind_direction_10m: 240, precipitation: 0, snow_depth: 0 };
  const lab = WX.lab && LAB[WX.lab];
  const code = lab ? lab.code : cur.weather_code;
  const [, kind, amount] = CODES[code] || CODES[1];
  const precip = lab ? 0 : cur.precipitation || 0;
  T.temp = lab && lab.temp != null ? lab.temp : cur.temperature_2m;
  T.wind = lab && lab.wind != null ? lab.wind : cur.wind_speed_10m;
  const heading = ((lab ? 250 : cur.wind_direction_10m) + 180) * Math.PI / 180; // the API names where wind comes from
  T.windX = (Math.sin(heading) - Math.cos(heading)) / R2;
  T.windY = (-Math.sin(heading) - Math.cos(heading)) / R2;
  T.cloud = kind === 'clear' || kind === 'cloud' ? amount : kind === 'fog' ? .85 : clamp(.75 + amount * .25, 0, 1);
  if (!lab && cur.cloud_cover != null) T.cloud = kind === 'clear' || kind === 'cloud' ? Math.max(amount * .8, cur.cloud_cover / 100) : Math.max(T.cloud, cur.cloud_cover / 100);
  const rainy = kind === 'rain' || kind === 'storm';
  T.rain = rainy ? Math.max(amount, clamp(precip / 6, 0, 1)) : 0;
  T.drizzle = kind === 'drizzle' ? amount : 0;
  T.snow = kind === 'snow' ? amount : 0;
  T.fog = kind === 'fog' ? amount : kind === 'drizzle' ? .2 : kind === 'snow' ? amount * .25 : 0;
  T.storm = kind === 'storm' ? 1 : 0;
  T.wet = rainy || kind === 'drizzle' ? clamp(.45 + (T.rain + T.drizzle) * .6, 0, 1) : (!lab && precip > 0 ? .5 : 0);
  const depth = lab ? 0 : cur.snow_depth || 0;
  T.cover = kind === 'snow' ? clamp(.45 + amount * .5, 0, 1) : clamp(depth * 12, 0, 1);
  if (T.temp > 4 && kind !== 'snow') T.cover = Math.min(T.cover, clamp(depth * 6, 0, .6));
  T.smoke = T.temp < 14 ? clamp((14 - T.temp) / 12, .25, 1) : 0;
  const lat = WX.place ? WX.place.latitude : 43;
  const next = { season: season(localNow().month, lat), tropical: Math.abs(lat) < 27, city: cityFor(WX.place) };
  if (lab && (lab.code >= 71 && lab.code <= 86) && !next.tropical) next.season = 'winter';
  if (next.season !== look.season || next.tropical !== look.tropical || next.city !== look.city) { look = next; bake(); }
}
function updateSun() {
  const m = clockMinutes(), { rise, set } = sunTimes();
  const day = smooth(rise - 35, rise + 25, m) * (1 - smooth(set - 25, set + 35, m));
  T.night = 1 - day;
  T.golden = Math.max(Math.exp(-(((m - rise - 25) / 55) ** 2)), Math.exp(-(((m - set + 25) / 55) ** 2))) * (1 - T.cloud * .75);
  return { m, rise, set, day };
}
function ease1(dt) {
  const k = 1 - Math.exp(-dt * 1.6);
  for (const key in T) V[key] = key === 'windX' || key === 'windY' ? T[key] : lerp(V[key], T[key], k);
}

