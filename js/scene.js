'use strict';
/* ---------- the place: one small square that every city's weather plays over ---------- */
const ISLAND = 9, SOIL = 2.4;
const HOUSE = { x0: -8.4, x1: -2.6, y0: -8.4, y1: -3.6, h: 4.4 };
const BED = { x0: 2.2, x1: 8.4, y0: -8.4, y1: -2.2 };
const TREE = { x: 5.3, y: -5.3 };
const LAMP_AT = { x: -1.3, y: -2.5, z: 3.75 };
const CHIMNEY = { x: -3.8, y: -6.8, top: 7.2 };
const SNOWMAN = { x: .6, y: 7.9 };
const WALK_LOOP = [[-6.8, .2], [2.6, .2], [2.6, 6.4], [-6.8, 6.4]];
// where life happens on the generic square; a city scene brings its own layout with the same fields
const GENERIC_LAYOUT = {
  lift: 18, lamps: [{ x: -1.3, y: -2.5, z: 3.75, base: 0 }], cafe: { x: -5, y: -2.4 }, chimney: CHIMNEY,
  snowman: SNOWMAN, kid: { x: .8, y: 3.6 }, sitter: { x: -5.95, y: -2.2 }, cup: { x: -5.15, y: -2.25 },
  pigeons: [[3.9, -.5, 0], [4.7, -.2, 1.7], [3.3, .3, 3.1]], inside: (x, y) => Math.abs(x) < ISLAND && Math.abs(y) < ISLAND,
  paths: [{ pts: WALK_LOOP, closed: true, lanes: 1.8, share: 1 }],
};
let SC = GENERIC_LAYOUT;
const PAVE = [200, 188, 168], CURB = [176, 168, 156], EARTH = [132, 100, 72], PLASTER = [228, 208, 178], PLINTH = [150, 138, 124];
const TILE = [176, 88, 62], FRAME = rgb(78, 64, 56), GLASS = rgb(58, 62, 74), DOOR = rgb(92, 64, 48), IRON = [58, 58, 64];
const WOOD = [150, 108, 72], AWNING = [[196, 74, 62], [240, 228, 206]], PLANT = [92, 128, 72], POT = [178, 98, 66];
const CAFE_WINDOW = 1, LAMP_GLASS = 2; // emit ids; upper windows count up from 10
const SEASON_LEAVES = {
  spring: [[92, 130, 74], [150, 178, 96], [244, 196, 206]],
  summer: [[58, 84, 62], [100, 126, 78], [146, 162, 112]],
  autumn: [[150, 70, 40], [206, 120, 48], [236, 182, 72]],
  winter: [[118, 90, 64], [140, 104, 70], [160, 120, 80]],
  sakura: [[214, 136, 160], [238, 174, 196], [252, 214, 226]],
};
const PALM_BARK = [128, 104, 80], PALM_RING = [96, 76, 60], PALM = [[38, 88, 58], [70, 128, 62], [132, 168, 72]];

const noShadowPix = new Uint32Array(W * H), shadowPix = new Uint32Array(W * H);
const flood = new Uint8Array(W * H), up = new Uint8Array(W * H), emit = new Uint8Array(W * H), puddle = new Float32Array(W * H), lampPool = new Float32Array(W * H), cafePool = new Float32Array(W * H);
const st = () => .45 / S;
const level = (ramp, v, ix, iy) => ramp[clamp(Math.floor(v + (bayerAt(ix, iy) - .5) * .7), 0, 4)];
let look = { season: 'autumn', tropical: false, city: 'generic' }; // what the bake was made for

/* ---------- city scenes: the same square, dressed for the place ---------- */
const PROP_WARM = 3, NEON = 4, VENDING = 5, KIND_WATER = 4;
const emitZ = new Float32Array(W * H);
const GENERIC = { wall: 'plaster', wallColor: PLASTER, roof: 'gable', roofColor: TILE, awning: AWNING, bed: 'grass', tree: { x: 5.3, y: -5.3, scale: .95 } };
// every hand-drawn city lives in its own file in js/cities/ and registers itself with one call at the end.
// A searched place within 60 km of a registered city gets that city's scene; anywhere else gets the generic square.
const CITY_STYLES = {}, QUICK = [], NATIVE = {};
function registerCity(id, { name, country, at, native, layout, ...style }) {
  CITY_STYLES[id] = { ...style, at, layout };
  QUICK.push({ name, country, latitude: at[0], longitude: at[1] });
  if (native) NATIVE[id] = native;
}
let currentStyle = GENERIC;
const sceneStyle = () => currentStyle;
function km(place, [lat, lon]) {
  const r = Math.PI / 180, a = Math.sin((lat - place.latitude) * r / 2) ** 2 + Math.cos(lat * r) * Math.cos(place.latitude * r) * Math.sin((lon - place.longitude) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
// a searched place gets a city's scene when it lies within reach of that city
function cityFor(place) {
  let best = 'generic', bestKm = 60;
  if (place) for (const [id, s] of Object.entries(CITY_STYLES)) {
    const d = km(place, s.at);
    if (d < bestKm) { best = id; bestKm = d; }
  }
  return best;
}
