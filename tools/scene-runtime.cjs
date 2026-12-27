// Run the checked-out renderer offline. Only project scripts are compiled, never a request or URL.
const fs = require('node:fs');
const {compileFunction} = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');

function studio(){
  const files=[...read('index.html').matchAll(/<script src="(js\/[\w./-]+\.js)"/g)]
    .map(m=>m[1]).filter(p=>p.startsWith('js/cities/') ||
      ['engine','scene','bake','weather','life','environment','draw'].includes(path.basename(p,'.js')));
  const context={
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}
  };
  function element(){
    return {style:{setProperty(){}},dataset:{},append(){},addEventListener(){},getContext:()=>context};
  }
  const document={body:element(),createElement:element,getElementById:element,querySelectorAll:()=>[],querySelector:()=>null};
  const source=[
    `'use strict';
    const window={ATLAS_SCENE:{originY:18,scale:11,shadowX:1.15,shadowY:-.3}};
    const matchMedia=()=>({matches:false}),tr=en=>en,cityNames={},timeline={stamp:'2026-09-10T12:00'};
    const framing={measure(){}}, builder={enabled:false},sound=()=>{};
    let skyStops;
    `,
    ...files.map(read),
    `return {
      cities:[...QUICK,{name:'Atlas',latitude:0,longitude:0}],
      select(place){
        WX.place=place;
        WX.data={current:{temperature_2m:21,weather_code:1,wind_speed_10m:4,wind_direction_10m:200},daily:{sunrise:['2026-09-10T06:00'],sunset:['2026-09-10T18:00']}};
        const previous=look;setTargets();if(previous===look)bake();
        Object.assign(V,T);
        return look.city;
      },
      frame(minutes,dt,weather={}){
        timeline.stamp='2026-09-10T'+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(Math.floor(minutes%60)).padStart(2,'0');
        updateSun();Object.assign(V,T,weather);
        updateLife(dt);draw();
        return {pix,skyPix,emit,water:kinds,depth:bakedZ,groundZ,night:V.night,golden:V.golden};
      }
    };`
  ].join('\n');
  return compileFunction(source,['document'])(document);
}
module.exports=studio;
