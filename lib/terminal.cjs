'use strict';
const {inflateRawSync}=require('node:zlib');
const esc='\x1b[', reset=esc+'0m';
const frames=32;
const rgb=(r,g,b)=>Math.round(r)*65536+Math.round(g)*256+Math.round(b);
const channels=c=>[c>>16,c>>8&255,c&255];
const mix=(a,b,t)=>rgb(...channels(a).map((v,k)=>v*(1-t)+channels(b)[k]*t));
const tint=(slot,c)=>esc+slot+';2;'+channels(c).join(';')+'m';
const at=(x,y)=>esc+(y+1)+';'+(x+1)+'H';

function landscape(place,weather,large){
  const w=large?116:78,h=large?64:38;
  const tile=inflateRawSync(Buffer.from(large?place.large:place.small,'base64'));
  const night=weather.night,wet=['Rain','Thunderstorms','Drizzle'].includes(weather.label);
  const snow=weather.label==='Snow',grey=wet||snow||['Overcast','Fog'].includes(weather.label);
  const from=night?0x0a102a:grey?0x364766:0x1969a6;
  const to=night?0x674e78:grey?0x9db1ba:0xffdca6;
  const sky=new Uint32Array(w*h),town=new Uint32Array(w*h),water=[],lights=[];
  for(let y=0;y<h;y++){
    const color=mix(from,to,y/h);
    sky.fill(color,y*w,(y+1)*w);
    for(let i=y*w;i<(y+1)*w;i++){
      const j=i*4,type=tile[j+3];
      if(!type)continue;
      let c=rgb(tile[j],tile[j+1],tile[j+2]);
      if(night)c=rgb(18+tile[j]*.52,23+tile[j+1]*.62,45+tile[j+2]*.71);
      if(type===2)water.push(i);
      if(type===3&&night){lights.push(i);c=(i*13%17)<6?0xffca75:mix(c,0xffac49,.29);}
      town[i]=c||1;
    }
  }
  function draw(t){
    const p=sky.slice(),phase=t*2*Math.PI/frames;
    const put=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)p[y*w+x]=c;};
    if(night&&!grey)for(let k=0;k<32;k++){
      put((k*37+13)%w,(k*7+2)%Math.floor(h*.6),Math.cos(phase+5*k)>.72?0xffeed1:0x7584aa);
    }
    if(!grey){
      const cx=Math.floor(w*.82),cy=Math.floor(h*.24),r=large?6:4;
      for(let y=-r-2;y<=r+2;y++)for(let x=-r-2;x<=r+2;x++){
        const d=Math.hypot(x,y);
        if(d>r+2)continue;
        const i=(cy+y)*w+cx+x;
        if(night&&Math.hypot(x-2,y+1)<r-.3)continue;
        p[i]=d<=r?(night?0xfff4d2:0xffdf89):mix(p[i],0xffe8a2,.12);
      }
    }
    // A repeating band of clouds drifts continuously across the loop boundary.
    const stride=large?30:24;
    for(let layer=0;layer<(grey?3:1);layer++){
      const y=Math.floor(h*(.29+layer*.13));
      for(let x=0;x<w;x++){
        const u=(x+Math.floor(stride*t/frames)+layer*9)%stride;
        if(u>13)continue;
        const top=u<3?1:u<8?3:u<11?2:0;
        for(let j=-top;j<=0;j++){
          const i=(y+j)*w+x;
          p[i]=mix(p[i],night?0x929bbc:0xfafcff,j===0?.26:night?.34:.68);
        }
      }
    }
    for(let i=0;i<town.length;i++)if(town[i])p[i]=town[i];
    for(const i of water)if(((i%w+3*Math.floor(i/w)+Math.floor(t/2))%8)===0)p[i]=mix(p[i],night?0xffb657:0xa6fdfb,.48);
    for(const i of lights)if(i*13%17<7&&(i+Math.floor(t/4))%8===0)p[i]=0xfff3bc;
    if(snow||wet){
      for(let k=0;k<w;k++){
        const y=(k*17+k*k*23%97+Math.floor(t*h*(snow?1:2)/frames))%h;
        const x=(k*43+k*k*61%139+Math.round(2*Math.sin(phase+k))-Math.floor(y/5)+w)%w;
        p[y*w+x]=mix(p[y*w+x],0xf3fbff,snow?.94:.64);
        if(wet&&y>0)p[(y-1)*w+x]=mix(p[(y-1)*w+x],0xd2eeff,.37);
      }
    }else{
      for(let k=0;k<3;k++){
        const x=Math.floor((w+18)*t/frames)-k*6,y=4+k*2+Math.round(Math.sin(phase*2+k));
        const color=night?0xb4bdd5:0x192b44;
        put(x,y,color);
        for(const dx of [-1,1])put(x+dx,y+((t+k)%6<3?-1:0),color);
      }
    }
    return p;
  }
  return {w,h,draw};
}

// One upper half block carries two RGB pixels. Skip unchanged runs on subsequent frames.
function encode(frame,prev,w){
  let out='';
  for(let row=0;row<frame.length/(2*w);row++){
    let gap=true,fg=-1,bg=-1;
    for(let x=0;x<w;x++){
      const i=row*2*w+x,a=frame[i],b=frame[i+w];
      if(prev&&a===prev[i]&&b===prev[i+w]){gap=true;continue;}
      if(gap){out+=at(x,row+1);gap=false;}
      if(bg!==b){bg=b;out+=tint(48,b);}
      if(a!==b&&fg!==a){fg=a;out+=tint(38,a);}
      out+=a===b?' ':'▀';
    }
  }
  return out+reset;
}
function animation(place,weather,large=false){
  const {w,h,draw}=landscape(place,weather,large);
  const line=(y,l,r)=>at(0,y)+tint(48,0x0b1829)+tint(38,0xffda99)+'  '+l+
    tint(38,0xc2ede7)+r.padStart(w-4-l.length)+'  '+reset;
  const first=draw(0),bottom=h/2+1;
  const base=esc+'2J'+line(0,'SAMAA  /  '+place.name.toUpperCase(),weather.info)+encode(first,null,w)
    +line(bottom,weather.sun,weather.wind)+line(bottom+1,weather.next,'Open-Meteo   /   Ctrl+C');
  const patches=[];
  let prev=first;
  for(let t=1;t<=frames;t++){
    const next=t===frames?first:draw(t);
    patches.push(encode(next,prev,w));
    prev=next;
  }
  return {base,frames:patches,width:w,height:bottom+2};
}
module.exports={animation,landscape};
