import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import sky from '../api/sky.js';
import terminal from '../lib/terminal.cjs';
import {createRequire} from 'node:module';
const catalog=createRequire(import.meta.url)('../data/terminal.json');
const ui={};
vm.runInNewContext(readFileSync(new URL('../js/terminal.js',import.meta.url),'utf8'),ui);

test('Every scene fits both layouts and animates even without readings',()=>{
  assert.equal(Object.keys(catalog).length,23);
  for(const place of Object.values(catalog))for(const large of [false,true]){
    const {w,h,draw}=terminal.landscape(place,{label:''},large);
    const first=draw(0);
    assert.equal(first.length,w*h);
    assert.ok(new Set(first).size>150,place.name);
    assert.notDeepEqual(draw(8),first);
  }
});
test('ANSI patches restore every cell after a full storm cycle',()=>{
  const {width,height,base,frames}=terminal.animation(catalog.aleppo,{
    label:'Rain',info:'Rain  7 C',night:true,sun:'Sunrise 06:03',wind:'Wind 7 km/h',next:'15:00 9 C'
  },true);
  const cells=new Map();
  const paint=ui.terminalPainter({getContext:()=>({
    fillRect(x,y,w,h){assert.ok(x>=0&&x+w<=width*8&&y>=0&&y+h<=height*16);
      cells.set(x+','+y,this.fillStyle);
      if(h===16)cells.set(x+','+(y+8),this.fillStyle);
    },fillText(){}
  })},width,height);
  paint(base);
  const start=new Map(cells);
  assert.equal(cells.size,width*height*2);
  paint(frames[0]);
  assert.notDeepEqual(cells,start);
  frames.slice(1).forEach(paint);
  assert.deepEqual(cells,start);
});
test('Loop response stays data-only on outages and works with Windows JSON decoding',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')});
  const res={setHeader(k,v){this[k]=v},end(v){this.body=v}};
  await sky({query:{city:'generic,-27.1,20',mode:'loop'}},res);
  assert.match(res['Content-Type'],/application\/json/);
  assert.match(res['Cache-Control'],/no-store/);
  assert.doesNotMatch(res.body,/[^ -~]/);
  const data=JSON.parse(res.body);
  assert.match(data.base,/Weather unavailable/);
  assert.match(data.base,/▀/);
  assert.equal(data.frames.length,32);
  for(const f of [data.base,...data.frames]){
    assert.doesNotMatch(f.replace(/\x1b\[[0-9;]+[HJm]/g,''),/[^ -~▀]/);
  }
});
test('Shell commands encode only validated URLs and stop cleanly',()=>{
  const url='https://samaa-atlas.vercel.app/api/sky?city=cairo&mode=loop&size=small';
  for(const platform of ['cmd','ps','unix']){
    const cmd=ui.terminalCommand(platform,url);
    assert.ok(cmd.includes(url)&&cmd.includes('finally')&&cmd.includes('?25h'));
    assert.doesNotMatch(cmd,/Invoke-Expression|iex |eval\(|exec\(/i);
    assert.throws(()=>ui.terminalCommand(platform,url.replace('cairo',"cairo';dir")));
  }
});
