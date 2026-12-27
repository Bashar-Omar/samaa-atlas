'use strict';
const customLight = new Int8Array(W*H), activeLight = new Uint8Array(W*H);
let waterTap=null;
function resetLights(){customLight.fill(0);activeLight.fill(0);waterTap=null;}
function interact(x,y){
  if(!WX.place)return;
  const i=y*W+x;
  if(!noShadowPix[i] && !emit[i])return;
  if(kinds[i]===KIND_WATER && bakedZ[i]===groundZ[i]){
    waterTap={x,y,time:L.time};return;
  }
  let near=null,dist=34;
  for(let dy=-32;dy<=32;dy++)for(let dx=-32;dx<=32;dx++){
    if(x+dx<0||x+dx>=W)continue;
    const j=i+dy*W+dx;
    if(!emit[j])continue;
    const d=Math.hypot(dx,dy);
    if(d<dist){dist=d;near=j;}
  }
  const label=CITY_STYLES[look.city]?.landmark || (look.city==='cairo'?tr('Cairo Tower','برج القاهرة'):cityName(WX.place.name));
  if(near===null || (dist>12 && bakedZ[i]>groundZ[i]+.4)){
    toast(label);return;
  }
  const light=(customLight[near]||activeLight[near])>0?-1:1;
  for(let dy=-13;dy<=13;dy++)for(let dx=-13;dx<=13;dx++){
    if(near%W+dx<0||near%W+dx>=W)continue;
    const j=near+dy*W+dx;
    if(emit[j])customLight[j]=light;
  }
  toast(light===1?tr('Lights on','أضواء مضاءة'):tr('Lights off','أضواء مطفأة'));
}
canvas.addEventListener('click',e=>{
  const r=canvas.getBoundingClientRect();
  interact(clamp(Math.floor((e.clientX-r.left)*W/r.width),0,W-1),clamp(Math.floor((e.clientY-r.top)*H/r.height),0,H-1));
});
canvas.addEventListener('keydown',e=>{
  if(['Enter',' '].includes(e.key)){e.preventDefault();const i=emit.findIndex(Boolean);interact(i<0?180:i%W,i<0?140:Math.floor(i/W));}
});
function shimmer(x,y){
  const t=STILL?0:L.time;
  const wave=Math.sin(x*.17+y*1.9+t*(1+V.wind*.13))+.5*Math.sin(x*.08-y*2+t*.8);
  let k=wave>1.05?33:wave<-.9?-10:0;
  if(waterTap){
    const age=L.time-waterTap.time;
    if(age>1.6)waterTap=null;
    else if(Math.abs(Math.hypot(x-waterTap.x,(y-waterTap.y)*2)-age*28)<2)k+=110*(1-age/1.6);
  }
  return k;
}
let paletteKey='';
function tintStudio(){
  const night=V.night,over=clamp(V.cloud*.67+V.fog*.6+V.rain*.5+V.storm*.6,0,1),gold=V.golden;
  const key=[night,over,gold,V.snow].map(n=>Math.round(n*30)).join('/');
  if(paletteKey===key)return;
  paletteKey=key;
  const blend=(a,b,c,d)=>mix3(mix3(mix3(a,b,over),c,gold),d,night);
  const top=blend([39,103,158],[53,72,99],[136,87,124],[11,18,46]);
  const bottom=blend([82,155,183],[111,136,151],[212,122,85],[38,55,94]);
  const shine=blend([215,245,255],[174,205,214],[255,198,111],[138,131,221]);
  const colors=[top,bottom,shine].map(c=>css(mix3(c,[139,165,190],V.snow*.28)));
  ['--tone','--haze','--shine'].forEach((key,i)=>document.body.style.setProperty(key,colors[i]));
  skyStops=[[0,colors[0]],[.58,css(mix3(bottom,shine,.2))],[1,css(mix3(bottom,top,.46))]];
  nodes.poster.style.background='linear-gradient('+skyStops.map(([n,c])=>c+' '+n*100+'%').join(',')+')';
}
