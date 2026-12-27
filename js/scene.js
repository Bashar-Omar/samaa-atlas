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

function minaret(x, y, k = 1) {
  const WHITE = [232, 224, 206], LEAD = [104, 110, 124];
  box(x - .75 * k, y - .75 * k, 0, x + .75 * k, y + .75 * k, 1.3 * k, WHITE, 61);
  cylinder(x, y, 1.3 * k, 6.5 * k, .46 * k, WHITE, 1.1 * k);
  disc(x, y, 6.5 * k, .8 * k, WHITE);
  for (let a = 0; a < 6.283; a += .45) capsule([x + Math.cos(a) * .76 * k, y + Math.sin(a) * .76 * k, 6.5 * k], [x + Math.cos(a) * .76 * k, y + Math.sin(a) * .76 * k, 6.85 * k], .03, .03, () => WHITE, 'solid');
  for (let a = 0; a < 6.283; a += .02) plot(x + Math.cos(a) * .77 * k, y + Math.sin(a) * .77 * k, 6.87 * k, rampOf(WHITE)[3]);
  cylinder(x, y, 6.5 * k, 8.3 * k, .36 * k, WHITE);
  capsule([x, y, 8.3 * k], [x, y, 10.5 * k], .44 * k, .02, () => LEAD, 'solid');
  sphere(x, y, 10.6 * k, .08, [226, 196, 96], 'solid');
  shadowColumn(x, y, 10 * k, .5 * k);
}
function phoneBox(x, y) {
  const RED = [196, 40, 36];
  box(x - .5, y - .5, 0, x + .5, y + .5, 2.35, RED, 71);
  box(x - .57, y - .57, 2.35, x + .57, y + .57, 2.58, RED, 72);
  capsule([x, y, 2.58], [x, y, 2.66], .4, .28, () => RED, 'solid');
  for (const face of [{ axis: 'y', at: y + .52 }, { axis: 'x', at: x + .52 }]) {
    const mid = face.axis === 'y' ? x : y;
    pane(face, mid - .36, mid + .36, .7, 2.0, GLASS, PROP_WARM);
    for (let a = mid - .36; a <= mid + .36; a += st()) for (let z = 2.1; z <= 2.28; z += st()) plotLit(...onFace({ ...face, at: face.at + .01 }, a, z), rgb(240, 236, 226), PROP_WARM);
  }
  shadowColumn(x, y, 2.6, .55);
}
function postBox(x, y) {
  const RED = [196, 40, 36];
  cylinder(x, y, 0, 1.1, .3, RED);
  capsule([x, y, 1.1], [x, y, 1.22], .34, .24, () => RED, 'solid');
  for (let a = -.13; a <= .13; a += st()) for (const z of [.9, .93, .96]) plot(x + a, y + .31, z, rgb(34, 28, 28));
  shadowColumn(x, y, 1.2, .35);
}
function sunVoyager(x, y) {
  const STEEL = [200, 208, 218];
  box(x - 2.7, y - .9, 0, x + 2.7, y + .9, .32, [92, 90, 96], 91);
  const keel = t => [x + t * 2.3, y, .55 + 1.2 * Math.abs(t) ** 3];
  for (let k = 0; k < 20; k++) capsule(keel(-1 + k / 10), keel(-1 + (k + 1) / 10), .07, .07, () => STEEL, 'solid');
  for (let k = -4; k <= 4; k++) {
    const t = k / 5, base = keel(t), h = .7 + (1 - Math.abs(t)) * .35;
    for (const side of [-1, 1]) capsule(base, [base[0] + t * .25, y + side * .55, base[2] + h], .05, .035, () => STEEL, 'solid');
  }
  for (const side of [-1, 1]) capsule(keel(side), [x + side * 2.95, y, 2.7], .05, .02, () => STEEL, 'solid');
  for (let t = -1; t <= 1; t += .1) castShadow(...keel(t), .35, 1, .2);
}
function hydrant(x, y) {
  const RED = [190, 48, 40];
  cylinder(x, y, 0, .7, .17, RED);
  capsule([x, y, .7], [x, y, .82], .2, .1, () => RED, 'solid');
  for (const [dx, dy] of [[.2, 0], [0, .2]]) sphere(x + dx, y + dy, .48, .08, RED, 'solid');
  castShadow(x, y, .4, .22);
}
function waterTower(x, y, z0) {
  const WOODT = [138, 102, 74], IRONT = [70, 70, 76];
  for (const [ox, oy] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) capsule([x + ox, y + oy, z0], [x + ox * .9, y + oy * .9, z0 + 1.3], .06, .06, () => IRONT, 'solid');
  disc(x, y, z0 + 1.3, 1, IRONT, 2);
  cylinder(x, y, z0 + 1.3, z0 + 3, .95, WOODT, .42);
  capsule([x, y, z0 + 3], [x, y, z0 + 3.9], 1.02, .04, () => [92, 86, 84], 'solid');
  sphere(x, y, z0 + 3.95, .08, IRONT, 'solid');
}
function torii(x, y) {
  const RED = [208, 62, 44], BLACK = [36, 34, 38];
  for (const dy of [-1.3, 1.3]) {
    capsule([x, y + dy, .3], [x, y + dy, 3.1], .16, .13, () => RED, 'solid');
    box(x - .2, y + dy - .2, 0, x + .2, y + dy + .2, .32, BLACK, 81);
    shadowColumn(x, y + dy, 3, .2);
  }
  box(x - .12, y - 1.75, 2.4, x + .12, y + 1.75, 2.62, RED, 82);
  box(x - .1, y - .14, 2.62, x + .1, y + .14, 3.02, RED, 83);
  box(x - .22, y - 2.05, 3.02, x + .22, y + 2.05, 3.24, RED, 84);
  for (let s = -2.4; s <= 2.4; s += st()) for (let w = -.3; w <= .3; w += st()) for (let k = 0; k < 3; k++) {
    plot(x + w, y + s, 3.24 + k * .06 + (Math.abs(s) / 2.4) ** 4 * .35, rampOf(BLACK)[w > 0 ? 3 : 1]);
  }
  for (let s = -2.2; s <= 2.2; s += .4) castShadow(x, y + s, 3.2, .35, 1, .2);
}
function vending(x, y, body) {
  box(x - .48, y - .38, 0, x + .48, y + .38, 1.95, body, 85);
  const at = y + .4, cans = [[226, 74, 60], [70, 132, 196], [240, 196, 70], [96, 170, 110], [232, 232, 236]];
  for (let row = 0; row < 3; row++) for (let n = 0; n < 5; n++) {
    const c = rgb(...cans[(row * 2 + n) % 5]), cx = x - .34 + n * .17, cz = 1.15 + row * .24;
    for (let a = -.05; a <= .05; a += st()) for (let z = 0; z <= .15; z += st()) plotLit(cx + a, at, cz + z, c, VENDING);
  }
  for (let a = x - .4; a <= x + .4; a += st()) for (let z = 1.05; z <= 1.9; z += st()) {
    const p = project(a, at - .01, z);
    if (p.sx >= 0 && p.sy >= 0 && p.sx < W && p.sy < H && emit[(p.sy | 0) * W + (p.sx | 0)] !== VENDING) plotLit(a, at - .01, z, rgb(232, 236, 240), VENDING);
  }
  for (let a = x - .25; a <= x + .25; a += st()) for (let z = .25; z <= .45; z += st()) plot(a, at, z, rgb(36, 36, 40));
  shadowColumn(x, y, 1.9, .5);
}
function windTower(x, y, z0) {
  const SANDW = [226, 202, 162];
  box(x - .6, y - .6, z0, x + .6, y + .6, z0 + 2.3, SANDW, 101);
  box(x - .72, y - .72, z0 + 2.3, x + .72, y + .72, z0 + 2.48, SANDW, 102);
  for (const face of [{ axis: 'y', at: y + .62 }, { axis: 'x', at: x + .62 }]) for (const c of [-.32, 0, .32]) {
    const mid = (face.axis === 'y' ? x : y) + c;
    for (let a = mid - .07; a <= mid + .07; a += st()) for (let z = z0 + 1.2; z <= z0 + 2.1; z += st()) plot(...onFace(face, a, z), rgb(84, 66, 54));
  }
  for (let z = z0 + .3; z < z0 + 2.4; z += .4) castShadow(x, y, z, .7, 1, .2);
}
function supertree(x, y) {
  const STEEL = [146, 92, 150], GREEN = [80, 124, 70];
  capsule([x, y, 0], [x, y, 4.4], .5, .34, () => STEEL, 'rough');
  for (let k = 0; k < 90; k++) {
    const z = .3 + hash(k, 4) * 4, a = hash(k, 5) * 6.283, r = lerp(.5, .34, z / 4.4);
    sphere(x + Math.cos(a) * r, y + Math.sin(a) * r, z, .15 + hash(k, 6) * .08, hash(k, 7) > .82 ? [200, 96, 146] : GREEN, 'rough');
  }
  for (let n = 0; n < 16; n++) {
    const a = n / 16 * 6.283;
    capsule([x + Math.cos(a) * .3, y + Math.sin(a) * .3, 4.2], [x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 6.4], .07, .05, () => STEEL, 'solid');
  }
  for (const [z, r] of [[5.25, 1.2], [6.4, 2.2]]) for (let a = 0; a < 6.283; a += .02) {
    const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r;
    plot(X, Y, z, rampOf(STEEL)[2]);
    if (z > 6 && Math.floor(a * 12) % 2 === 0) plotLit(X, Y, z + .06, rgb(200, 130, 220), NEON);
  }
  for (let a = 0; a < 6.283; a += .5) castShadow(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, 6, .45, 1, .3);
  shadowColumn(x, y, 4.4, .45);
}
// one shell of the opera house: two tiled faces meeting at a crisp ridge that rises to a pointed tip,
// with a bronze glass wall closing the mouth under the tip. The faces are shaded apart so the shells
// read as separate forms instead of one white mass.
function shell(bx, by, dir, len, h, w, over) {
  const [dx, dy] = dir, px = -dy, py = dx, white = rampOf([246, 242, 232]);
  const ridge = u => {
    const a = len * u + over * u ** 3;
    return [bx + dx * a, by + dy * a, .6 + h * Math.sin(u * Math.PI / 2) ** .85];
  };
  const foot = (u, side) => {
    // the lower edge sweeps up towards the tip, so each shell is a crescent sail, not a wall
    const a = len * u * .82, s = side * w * Math.pow(u, .55);
    return [bx + dx * a + px * s, by + dy * a + py * s, .6 + h * .62 * u ** 1.7];
  };
  const point = (u, t, side) => {
    const r = ridge(u), g = foot(u, side), bulge = Math.sin(t * Math.PI) * .22 * w * Math.pow(u, .55);
    return [lerp(r[0], g[0], t) + px * side * bulge, lerp(r[1], g[1], t) + py * side * bulge, lerp(r[2], g[2], t) + Math.sin(t * Math.PI) * .12 * h];
  };
  const step = st() * .5;
  for (const side of [-1, 1]) {
    const nx = px * side, ny = py * side; // which way this face looks, for its shade
    for (let u = 0; u <= 1; u += step / (len + h * .6)) {
      const r = ridge(u), g = foot(u, side), n = Math.max(2, Math.ceil(Math.hypot(r[0] - g[0], r[1] - g[1], r[2] - g[2]) / step));
      for (let k = 0; k <= n; k++) {
        const t = k / n, [X, Y, Z] = point(u, t, side);
        const rib = ((u * 8) % 1) < .09 && t > .06;
        // bright at the tip and along the ridge, falling into shadow at the back where the previous shell overlaps
        const shade = t < .05 ? 4.3 : 1.3 + .9 * ny - .7 * nx + .9 * (1 - t) + 1.3 * u - (rib ? .7 : 0);
        plot(X, Y, Z, white[clamp(Math.floor(shade), 0, 4)]); // flat bands: dither turned the white shells to noise
      }
    }
  }
  // bronze glass fills the space under each sail, set back a little, so the white shells stand out against it
  for (const side of [-1, 1]) for (let u = 0; u <= 1; u += step / len) {
    const g = foot(u, side), gx = g[0] - px * side * .12, gy = g[1] - py * side * .12;
    for (let z = .6; z < g[2]; z += step) {
      const mullion = ((u * 10) % 1) < .12;
      plotLit(gx, gy, z, mullion ? rgb(70, 56, 46) : rgb(150, 104, 62), mullion ? 0 : PROP_WARM);
    }
  }
  for (let u = 0; u <= 1; u += .1) { const r = ridge(u); castShadow(r[0], r[1], r[2] * .7, w * .8 * Math.pow(u, .55) + .3, 1, .2); }
}
function opera(x, y, k = 1) {
  // a broad stepped podium of pink granite
  box(x - 2.8 * k, y - 2.6 * k, 0, x + 2.8 * k, y + 2.6 * k, .35, [196, 166, 142], 111);
  box(x - 2.5 * k, y - 2.3 * k, .35, x + 2.5 * k, y + 2.3 * k, .6, [214, 186, 158], 112);
  const d = [Math.SQRT1_2, -Math.SQRT1_2], back = [-d[0], -d[1]], side = [Math.SQRT1_2, Math.SQRT1_2];
  // the big hall: three shells rising towards the harbour end; the small hall beside it faces the other way
  for (const [n, len, h, w] of [[0, 1.7, 2.2, .95], [1, 1.9, 3, 1.1], [2, 2, 3.7, 1.2]]) {
    shell(x + (d[0] * (n * 1.25 - 2.2) + side[0] * .55) * k, y + (d[1] * (n * 1.25 - 2.2) + side[1] * .55) * k, d, len * k, h * k, w * k, .5 * k);
  }
  for (const [n, len, h, w] of [[0, 1.3, 1.7, .7], [1, 1.5, 2.3, .8]]) {
    shell(x + (back[0] * (n - 1.3) - side[0] * 1.35) * k, y + (back[1] * (n - 1.3) - side[1] * 1.35) * k, back, len * k, h * k, w * k, .35 * k);
  }
}

