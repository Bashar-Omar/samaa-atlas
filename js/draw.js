'use strict';
/* ---------- drawing ---------- */
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const css = c => 'rgb(' + c.map(v => Math.round(clamp(v, 0, 255))).join(',') + ')';
// the sky colours come from the same few numbers that grade the square, so the page and the picture always agree
function skyColors() {
  let top = mix3([126, 176, 222], [168, 176, 188], V.cloud), low = mix3([212, 230, 240], [204, 208, 212], V.cloud);
  top = mix3(top, [98, 104, 120], V.storm * .8 + V.rain * .25); low = mix3(low, [144, 148, 158], V.storm * .7 + V.rain * .25);
  top = mix3(top, [120, 132, 196], V.golden * .55); low = mix3(low, [250, 196, 150], V.golden * .8);
  top = mix3(top, [12, 16, 38], V.night); low = mix3(low, [40, 44, 80], V.night);
  const fog = fogColor();
  top = mix3(top, fog, V.fog * .75); low = mix3(low, fog, V.fog * .9);
  return { top, low };
}
const fogColor = () => mix3([216, 218, 220], [56, 60, 84], V.night);
let lastSky = '';
// WCAG contrast: every text zone picks the ink that reads best on the sky behind it, and when neither ink
// reaches the target the sky itself is pushed lighter or darker until it does
const lin = v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const DARK_INK = [16, 16, 18], LIGHT_INK = [246, 242, 232];
function inkFor(bg, need = 7, only = null) {
  let back = bg, ink = DARK_INK;
  for (let k = 0; k < 20; k++) {
    const dark = contrast(DARK_INK, back), light = contrast(LIGHT_INK, back);
    ink = only || (dark >= light ? DARK_INK : LIGHT_INK);
    if (contrast(ink, back) >= need) break;
    back = mix3(back, ink === DARK_INK ? [255, 255, 255] : [0, 0, 0], .07);
  }
  // muted text keeps at least 4.5:1, hairlines at least 3:1
  let mutedK = .45;
  while (mutedK > 0 && contrast(mix3(ink, back, mutedK), back) < 4.5) mutedK -= .03;
  let ruleK = .6;
  while (ruleK > 0 && contrast(mix3(ink, back, ruleK), back) < 3) ruleK -= .03;
  return { back, ink, muted: mix3(ink, back, Math.max(0, mutedK)), rule: mix3(ink, back, Math.max(0, ruleK)) };
}
// the city name is large text: 3:1 is enough, so it can stay a tone of the sky instead of plain ink
function bigFor(back) {
  if (V.night > .5) return [255, 255, 255];
  const dark = contrast(DARK_INK, back) >= contrast(LIGHT_INK, back), toward = dark ? [10, 18, 40] : [255, 238, 214];
  let k = .3;
  while (k < 1 && contrast(mix3(back, toward, k), back) < 3.4) k += .04;
  return mix3(back, toward, k);
}
function paintPage(sky) {
  const flash = L.flash * .5, f = c => mix3(c, [236, 238, 255], flash);
  // one flat colour for the whole poster: a gradient read as washed out behind the scene
  // white ink everywhere; // by day the colour leans to a clear blue, and is deepened only until white reaches 3.3:1
  const base = mix3(mix3(sky.top, sky.low, .2), [86, 150, 220], .4 * (1 - V.night) * (1 - V.storm * .6));
  const top = inkFor(f(base), 3.3, LIGHT_INK), low = top;
  // the head of the poster lifts towards a pale turquoise, then settles into the base colour
  const value = 'linear-gradient(' + css(mix3(top.back, [176, 236, 232], .3)) + ', ' + css(top.back) + ' 55%, ' + css(mix3(top.back, [120, 200, 230], .22)) + ')'; // and brightens again to a clear cyan-blue at the foot
  if (value === lastSky) return;
  lastSky = value;
  const st = nodes.poster.style;
  st.background = value;
  skyStops = [[0, css(mix3(top.back, [176, 236, 232], .3))], [.55, css(top.back)], [1, css(mix3(top.back, [120, 200, 230], .22))]];
  st.setProperty('--ink-t', css(top.ink)); st.setProperty('--muted-t', css(top.muted)); st.setProperty('--rule-t', css(top.rule));
  st.setProperty('--ink-b', css(low.ink)); st.setProperty('--muted-b', css(low.muted)); st.setProperty('--rule-b', css(low.rule));
  st.setProperty('--big', '#fff');
}
const CELLS_W = (W >> 3) + 1, CELLS_H = (H >> 3) + 1, cloudCells = new Float32Array(CELLS_W * CELLS_H);
function gradeAll(sun) {
  const night = V.night, golden = V.golden, cloud = V.cloud, storm = V.storm;
  const sunny = (1 - night) * (1 - cloud * .85) * (1 - V.fog);
  const desat = cloud * .3 + storm * .2 + V.fog * .2, dim = 1 - cloud * .1 - storm * .22 - V.rain * .08;
  const lamps = smooth(.45, .8, Math.max(night, storm * .7 + cloud * .25 + V.fog * .4)), cafeOpen = sun.m > 420 && sun.m < 1380 ? 1 : .15;
  const fog = fogColor(), sky = skyColors(), wet = V.wet, cover = V.cover;
  const puddleAt = 1 - wet * .45, snowRamp = rampOf([236, 240, 248]), hour = Math.floor(sun.m / 60);
  const showClouds = sunny > .05 && cloud > .12 && cloud < .9;
  if (showClouds) for (let cy = 0; cy < CELLS_H; cy++) for (let cx = 0; cx < CELLS_W; cx++) {
    cloudCells[cy * CELLS_W + cx] = noise(cx * .12 - L.windT * .05 * V.windX * 3, cy * .2 + 3 + L.windT * .03);
  }
  const lit = [255, 206, 132];
  for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
    const i = iy * W + ix, d = zb[i];
    if (d < -1e8) { pix[i] = 0; continue; }
    const c = pix[i];
    let r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
    const still = d === bakedZ[i], bay = bayerAt(ix, iy);
    // snow settles on whatever faces the sky
    if (still && up[i] && cover > 0 && kinds[i] !== KIND_WATER && noise(ix * .13, iy * .26) * .75 + bay * .35 < cover * 1.05) {
      const lum = (r + g + b) / 765, s = snowRamp[clamp(Math.floor(lum * 3.2 + 1.6 + (bay - .5) * .6), 1, 4)];
      r = s & 255; g = s >> 8 & 255; b = s >> 16 & 255;
    } else if (wet > 0 && d === groundZ[i] && kinds[i] !== KIND_WATER) {
      // rain darkens the paving and pools in the low spots, which mirror the sky
      const damp = 1 - wet * .26;
      r *= damp; g *= damp; b *= damp * 1.02;
      if (puddle[i] > puddleAt) {
        const ref = mix3(sky.low, sky.top, clamp((puddle[i] - puddleAt) * 4, 0, 1));
        r = lerp(r, ref[0] * .82, .75); g = lerp(g, ref[1] * .82, .75); b = lerp(b, ref[2] * .86, .75);
      }
    } else if (wet > 0 && still && up[i]) { r *= 1 - wet * .14; g *= 1 - wet * .14; b *= 1 - wet * .1; }
    // a window or the lamp glass glows on its own instead of being graded
    const e = still ? emit[i] : 0;
    if (e) {
      const sign = e >= SIGN_PINK && e <= SIGN_RED;
      const on = e === LAMP_GLASS || e === PROP_WARM || e === NEON ? lamps > .5 : e === VENDING ? lamps > .25 : sign ? lamps > .4 : e === CAFE_WINDOW ? lamps * cafeOpen > .3 : night > .5 && hash(e, hour) < .62;
      if (on && e === VENDING) { pix[i] = rgb(r * .7 + 90, g * .7 + 90, b * .7 + 96); continue; }
      if (on && sign) { pix[i] = rgb(r * 1.15 + 34, g * 1.15 + 34, b * 1.15 + 34); continue; }
      if (on && e === NEON) { pix[i] = rgb(214, 136, 236); continue; }
      if (on) {
        const k = e === LAMP_GLASS ? .3 : (iy % 3 === 0 ? .1 : 0) + hash(e, 3) * .2;
        pix[i] = rgb(lerp(lit[0], 255, k), lerp(lit[1], 240, k), lerp(lit[2], 210, k));
        continue;
      }
      if (night < .5) { const k = (1 - night) * .3; r = lerp(r, sky.top[0], k); g = lerp(g, sky.top[1], k); b = lerp(b, sky.top[2], k); }
    }
    // overcast drains colour, golden hour warms it, night pulls it down to blue
    if (desat > 0) { const l = (r + g + b) / 3; r = lerp(r, l, desat); g = lerp(g, l, desat); b = lerp(b, l * 1.04, desat); }
    r *= dim; g *= dim; b *= dim;
    if (showClouds && cloudCells[(iy >> 3) * CELLS_W + (ix >> 3)] + bay * .2 > 1.05 - cloud * .7) { r *= .8; g *= .8; b *= .86; }
    if (golden > 0) { r = lerp(r, r * 1.08 + 14, golden); g = lerp(g, g * .92 + 4, golden); b = lerp(b, b * .74, golden); }
    if (night > 0) { r = lerp(r, r * .24 + 6, night); g = lerp(g, g * .28 + 9, night); b = lerp(b, b * .46 + 24, night); }
    // lamplight, stepped into bands so it stays pixel art
    if (lamps > 0) {
      const pool = Math.max(lampPool[i], cafePool[i] * cafeOpen * .85, still && flood[i] ? .38 : 0);
      if (pool > 0) {
        const band = Math.floor(pool * 4 + bay * .9) / 4 * lamps;
        r += band * 150; g += band * 104; b += band * 46;
      }
    }
    if (V.fog > 0) {
      const f = V.fog * clamp(.3 + (7 - d) / 18 + (noise(ix * .03 + L.windT * .08, iy * .06) - .5) * .35, 0, .92);
      r = lerp(r, fog[0], f); g = lerp(g, fog[1], f); b = lerp(b, fog[2], f);
    }
    pix[i] = rgb(r, g, b);
  }
}
