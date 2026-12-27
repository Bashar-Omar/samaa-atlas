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
function bedColor(bed, x, y, ix, iy, i) {
  if (bed === 'sand') return level(rampOf([226, 200, 154]), 2.7 + Math.sin((x + y * .4) * 3.2 + noise(x, y) * 2) * .5, ix, iy);
  if (bed === 'gravel') {
    const raked = ((y * 3.2 + Math.sin(x * .6) * .4) % 1 + 1) % 1 < .3;
    return level(rampOf([210, 208, 200]), 2.8 + (raked ? -.7 : 0) + (hash(ix, iy) - .5) * .6, ix, iy);
  }
  if (bed === 'lava') {
    if (noise(x * .9, y * .9) > .56) { kinds[i] = KIND_GRASS; return level(rampOf([104, 128, 72]), 2.4 + noise(x * 3, y * 3), ix, iy); }
    return level(rampOf([78, 70, 68]), 2 + hash(ix, iy) * 1.4, ix, iy);
  }
  if (bed === 'water') {
    kinds[i] = KIND_WATER;
    return level(rampOf([66, 118, 156]), 2.3 + noise(x * .8 + y * .3, y * 1.6) * 1.2, ix, iy);
  }
  return 0;
}
function plotLit(x, y, z, c, id) {
  const p = project(x, y, z), ix = p.sx | 0, iy = p.sy | 0;
  if (ix < 0 || iy < 0 || ix >= W || iy >= H || p.d <= zb[iy * W + ix]) return;
  plot(x, y, z, c);
  emit[iy * W + ix] = id;
  emitZ[iy * W + ix] = p.d;
}
function onFace(face, a, z) { return face.axis === 'x' ? [face.at, a, z] : [a, face.at, z]; }
// walls carry the city's material: brick courses, rubble stone, corrugated iron or plain plaster
function wallTone(a, z, base, ix, iy) {
  const s = sceneStyle(), ramp = rampOf(s.wallColor);
  if (s.wall === 'brick') {
    const row = Math.floor(z / .22), fa = a / .5 + (row % 2) * .5, col = Math.floor(fa);
    if (z / .22 - row < .17 || fa - col < .09) return rampOf(s.mortar || [196, 188, 176])[clamp(Math.round(base), 0, 4)];
    return level(ramp, base + (hash(col, row) - .5) * .9, ix, iy);
  }
  if (s.wall === 'stone') {
    const row = Math.floor(z / .36), fa = a / (.55 + hash(row, 3) * .35) + hash(row, 1), col = Math.floor(fa);
    const mortar = z / .36 - row < .11 || fa - col < .07;
    return level(ramp, base - (mortar ? 1.2 : 0) + (hash(col, row) - .5) * 1.2, ix, iy);
  }
  if (s.wall === 'corrugated') {
    const rib = ((a * 5) % 1 + 1) % 1;
    return level(ramp, base + (rib < .3 ? .6 : rib < .45 ? -.7 : 0), ix, iy);
  }
  return level(ramp, base + (hash(a * 9 | 0, z * 9 | 0) > .93 ? -.6 : 0), ix, iy);
}
function faceWall(face, a0, a1, z0, zTop, base) {
  for (let a = a0; a <= a1; a += st()) {
    const top = typeof zTop === 'function' ? zTop(a) : zTop;
    for (let z = z0; z <= top; z += st()) {
      const [x, y] = onFace(face, a, z), p = project(x, y, z);
      plot(x, y, z, wallTone(a, z, base, p.sx | 0, p.sy | 0));
    }
  }
}
// round things: shaded so the +y side reads like a box's front face and the +x side like its side face
function cylinder(x, y, z0, z1, r, color, bands = 0) {
  const ramp = rampOf(color);
  for (let a = 0; a < 6.283; a += st() / r) for (let z = z0; z <= z1; z += st()) {
    const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, p = project(X, Y, z);
    const band = bands && ((z - z0) / bands) % 1 < .14;
    plot(X, Y, z, level(ramp, 2 + .7 * Math.sin(a) - .5 * Math.cos(a) - (band ? .8 : 0), p.sx | 0, p.sy | 0));
  }
}
function disc(x, y, z, r, color, lvl = 3.3) {
  const ramp = rampOf(color);
  for (let a = 0; a < 6.283; a += st() / Math.max(r, .1)) for (let q = 0; q <= r; q += st()) {
    const X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q, p = project(X, Y, z);
    plot(X, Y, z, level(ramp, lvl - (q > r - .06 ? .8 : 0), p.sx | 0, p.sy | 0));
  }
}
function shadowColumn(x, y, z1, r) { for (let z = .3; z < z1; z += .4) castShadow(x, y, z, r, 1, .2); }

