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

test('City framing keeps the entire silhouette inside its slot at every zoom',()=>{
  const context={};
  const src=readFileSync(new URL('../js/framing.js',import.meta.url),'utf8');
  vm.runInNewContext(src.split('const framing=')[0],context);
  const layer={x:15,y:120,width:380,height:295};
  const bounds={left:.13,right:.87,top:.19,bottom:.85};
  for(const height of [130,220,480]){
    const frame={x:10,y:90,width:410,height};
    for(const request of [-1,75,100,130,200,NaN]){
      const {scale,dx,dy,value,max}=context.cityFrame(bounds,frame,layer,request);
      assert.ok(75<=value && value<=max && max<=155);
      for(const side of [bounds.left,bounds.right]){
        const x=layer.x+dx+layer.width*(.5+(side-.5)*scale);
        assert.ok(x>=frame.x-1e-6 && x<=frame.x+frame.width+1e-6);
      }
      for(const side of [bounds.top,bounds.bottom]){
        const y=layer.y+dy+layer.height*(.5+(side-.5)*scale);
        assert.ok(y>=frame.y-1e-6 && y<=frame.y+frame.height+1e-6);
      }
    }
  }
});
import sky from '../api/sky.js';
async function terminal(city){
  const res={code:200,status(n){this.code=n;return this},setHeader(k,v){this[k]=v},end(body){this.body=body}};
  await sky({query:{city}},res);
  return res;
}
test('Terminal handles time zones and includes only printable text',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(new URL(url).hostname,'api.open-meteo.com');
    return {ok:true,json:async()=>({...forecast(),timezone:'Africa/Cairo',
      current:{temperature_2m:26,weather_code:61,wind_speed_10m:9,time:'2026-12-27T11:15'},
      hourly:{...forecast().hourly,weather_code:Array(168).fill(2)}})};
  });
  const r=await terminal('cairo');
  assert.match(r.body,/CAIRO/);assert.match(r.body,/Rain  26 C/);
  assert.match(r.body,/12:00 +15:00 +18:00 +21:00/);
  assert.doesNotMatch(r.body,/[^\x20-\x7e\n]/);
  assert.match(r['Content-Type'],/text\/plain/);
});
test('Terminal rejects malformed parameters and reports outages without invented readings',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')});
  for(const city of ['constructor','cairo;echo','generic,20,185','cairo\n', ['cairo']]){
    assert.equal((await terminal(city)).code,400);
  }
  assert.equal(globalThis.fetch.mock.callCount(),0);
  assert.match((await terminal('makkah')).body,/Weather unavailable/);
});

test('Cairo metro lookup leaves explicit Giza and manual suburb searches intact',()=>{
  const ctx={Intl,arabic:false,tr:en=>en,countries:{},cityNames:{Cairo:'القاهرة',Giza:'الجيزة'},
    QUICK:[{name:'Cairo',country:'Egypt',latitude:30.0444,longitude:31.2357},
           {name:'Giza',country:'Egypt',latitude:29.9792,longitude:31.1342}]};
  const scene=readFileSync(new URL('../js/scene.js',import.meta.url),'utf8');
  const src=readFileSync(new URL('../js/places.js',import.meta.url),'utf8');
  vm.runInNewContext(scene.slice(scene.indexOf('function km('),scene.indexOf('function cityFor('))+src+'\nthis.identify=places.identify;',ctx);
  const suburb={name:'Shubrā al Khaymah',latitude:30.12,longitude:31.24,countryCode:'EG'};
  assert.equal(ctx.identify(suburb,true).name,'Cairo');
  assert.equal(ctx.identify(suburb).name,suburb.name);
  assert.equal(ctx.identify({...suburb,name:'Giza',latitude:30.01,longitude:31.21},true).name,'Giza');
});
