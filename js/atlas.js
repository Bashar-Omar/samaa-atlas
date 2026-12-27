'use strict';
const zones = {
  cairo:'Africa/Cairo', mostar:'Europe/Sarajevo', london:'Europe/London',
  reykjavik:'Atlantic/Reykjavik', newyork:'America/New_York', tokyo:'Asia/Tokyo',
  dubai:'Asia/Dubai', singapore:'Asia/Singapore', sydney:'Australia/Sydney'
};
const atlasIndex = document.getElementById('stations');
const plateId = n => String(n + 1).padStart(2, '0');
const stations = QUICK.map((place, i) => {
  const id = cityFor(place);
  const button = document.createElement('button');
  button.type = 'button';
  const clock = document.createElement('time');
  const label = document.createElement('span');
  label.textContent = place.name;
  const number = document.createElement('small');
  number.textContent = plateId(i);
  button.append(number, label, clock);
  button.addEventListener('click', () => nodes.quick.children[i].click());
  atlasIndex.append(button);
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone:zones[id], hour:'2-digit', minute:'2-digit' });
  return { button, clock, id, fmt };
});
function selectStation(place) {
  const city = cityFor(place);
  const index = stations.findIndex(s => s.id === city);
  stations.forEach(({button}, i) => button.setAttribute('aria-pressed', String(i === index)));
  document.getElementById('edition').textContent = index < 0 ? 'World series' : 'Plate ' + plateId(index);
}
function updateClocks() {
  const now = new Date();
  for (const {clock,fmt} of stations) clock.textContent = fmt.format(now);
}
if (!document.body.classList.contains('embed')) {
  updateClocks();
  setInterval(updateClocks, 15000);
}
const ambient = document.getElementById('ambient');
ambient.addEventListener('click', async () => {
  try {
    ensureAudio();
    if (audio.state === 'suspended') await audio.resume();
    muted = !muted;
    ambient.setAttribute('aria-pressed', String(!muted));
    document.getElementById('toggle').textContent = muted ? 'Off' : 'On';
  } catch {
    document.getElementById('toggle').textContent = 'Unavailable';
  }
});
