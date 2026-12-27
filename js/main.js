'use strict';
/* ---------- boot ---------- */
// url parameters: ?city=Tokyo or ?name=Paris&lat=48.85&lon=2.35, then &w=rain&t=dusk&format=story&embed=1
const params = new URLSearchParams(location.search);
// wallpaper=1: the poster fills the whole screen at any shape, for live wallpapers and home-screen apps
const wallpaper = !!params.get('wallpaper');
const embedded = !!params.get('embed') || wallpaper;
if (embedded) document.body.classList.add('embed');
if (wallpaper) document.body.classList.add('wallpaper');
if (params.get('clock') === '0') document.body.classList.add('noclock');
if (PEOPLE_MODES.includes(params.get('people'))) people = params.get('people');
if (!embedded) {
  if (Object.hasOwn(LAB,params.get('w'))) WX.lab = params.get('w');
  if (Object.hasOwn(LAB_TIMES,params.get('t'))) WX.labTime = LAB_TIMES[params.get('t')];
}
let savedFormat = null;
try { savedFormat = localStorage.getItem('samaa-atlas:format'); } catch { /* a convenience only */ }
setFormat(params.get('format') || (embedded ? 'poster' : savedFormat) || 'poster');
if (wallpaper) { fitWallpaper(); addEventListener('resize', fitWallpaper); }
syncLab();
addEventListener('resize', fitBig);
document.fonts.ready.then(fitBig);
bake();
setTargets();
updateSun();
Object.assign(V, T);
const askedLat = parseFloat(params.get('lat')), askedLon = parseFloat(params.get('lon'));
const asked = isFinite(askedLat) && isFinite(askedLon) && Math.abs(askedLat) <= 90 && Math.abs(askedLon) <= 180
  ? { name: (params.get('name') || 'Here').slice(0, 60), country: (params.get('country') || '').slice(0, 60), latitude: askedLat, longitude: askedLon }
  : places.find(params.get('city')==='Mecca'?'Makkah':params.get('city'));
const savedPlace=recall();
if(asked || (embedded && !wallpaper) || params.has('city'))loadPlace({...(asked||QUICK[0]),fromLink:true});
else if(savedPlace?.name && Number.isFinite(savedPlace.latitude) && Number.isFinite(savedPlace.longitude))loadPlace(savedPlace);
else autoCity();
if(WX.place && !embedded)autoCity(false,true);
setInterval(() => {
  if(!recording&&!weatherRequest&&!retries&&WX.place&&Date.now()-WX.fetchedAt>10*60e3)loadPlace(WX.place);
  renderReadout();
},30000);
let last = performance.now();
function frame(now) {
  if (now-last < (STILL && !recording ? 100 : 32)) return requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  ease1(dt);
  updateLife(dt);
  updateAudio();
  draw();
  if (recording) paintPoster(recording.ctx, recording.w);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__wx = { WX, T, V, L, setLab(w, t) { WX.lab = w; WX.labTime = t; syncLab(); setTargets(); updateSun(); renderReadout(); Object.assign(V, T); }, bake, draw };
