import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import locationRoute from '../api/location.js';

function locate(headers) {
  const res = {
    code: 200,
    setHeader(name, value) { this[name] = value; },
    status(code) { this.code = code; return this; },
    end() {},
    json(data) { this.body = data; }
  };
  locationRoute({ headers }, res);
  return res;
}

test('Location requires a valid city and coordinates', () => {
  const city = { 'x-vercel-ip-city': 'Broken%FD', 'x-vercel-ip-latitude':'12', 'x-vercel-ip-longitude':'0' };
  assert.equal(locate({}).code, 204);
  assert.equal(locate(city).code, 204);
  assert.equal(locate({...city, 'x-vercel-ip-city':'Test', 'x-vercel-ip-latitude':'91'}).code, 204);
});

test('Location rounds coordinates and omits client addresses', () => {
  const result = locate({
    'x-vercel-ip-city':'New%20York', 'x-vercel-ip-country':'US',
    'x-vercel-ip-latitude':'40.7128', 'x-vercel-ip-longitude':'-74.006',
    'x-forwarded-for':'192.0.2.1'
  });
  assert.match(result['Cache-Control'], /no-store/);
  assert.deepEqual(result.body, {name:'New York', countryCode:'US', latitude:40.71, longitude:-74.01});
});

const src = readFileSync(new URL('../js/forecast.js', import.meta.url), 'utf8');
function setup(){
  const state = { WX:{lab:'rain',labTime:'set'}, byId:()=>({}), URLSearchParams,
    syncLab(){}, setTargets(){}, updateSun(){}, renderReadout(){} };
  vm.runInNewContext(src+'\nrenderDays=()=>{}; this.model=timeline;',state);
  return state;
}
function forecast(){
  const dates=Array.from({length:7},(_,i)=>new Date(Date.UTC(2026,11,27+i)).toISOString().slice(0,10));
  const hours=dates.flatMap(date=>Array.from({length:24},(_,i)=>date+'T'+String(i).padStart(2,'0')+':00'));
  return {
    current:{time:dates[0]+'T10:15',temperature_2m:17},
    daily:{time:dates,sunrise:dates.map(d=>d+'T06:30'),sunset:dates.map(d=>d+'T17:45')},
    hourly:{time:hours,temperature_2m:hours.map((_,i)=>i%24)}
  };
}
test('The last local hour of day seven retains its own sunrise across a year boundary',()=>{
  const {model,WX}=setup(), sample=forecast();
  model.accept(sample);
  model.select(model.days[6][23]);
  assert.equal(WX.data.current.time,'2027-01-02T23:00');
  assert.equal(WX.data.current.temperature_2m,23);
  assert.equal(WX.data.daily.sunrise[0],'2027-01-02T06:30');
  assert.equal(WX.lab,null);
  assert.equal(WX.labTime,null);
  model.select(null);
  assert.equal(WX.data,sample);
  assert.equal(WX.data.current.temperature_2m,17);
});
test('Stale links cannot select another day and a new city clears the old weather',()=>{
  const {model,WX}=setup();
  model.accept(forecast());
  model.select('2025-12-01T00:00');
  assert.equal(model.stamp,null);
  model.select(model.days[2][6]);
  model.reset();
  assert.equal(model.stamp,null);
  assert.equal(WX.data,null);
  assert.throws(()=>model.accept({}),/Invalid forecast/);
});
