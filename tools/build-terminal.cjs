// Sample the real islands once per release. No browser or scene code runs on the API.
const {deflateRawSync}=require('node:zlib');
const {writeFileSync}=require('node:fs');
const studio=require('./scene-runtime.cjs')();

function raster({pix,emit,water,depth,groundZ},w,h){
  let left=360,right=0,top=280,bottom=0;
  for(let i=0;i<pix.length;i++){
    if(!pix[i])continue;
    const x=i%360,y=Math.floor(i/360);
    left=Math.min(x,left);right=Math.max(x,right);
    top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  const step=Math.max((right-left+1)/(w-4),(bottom-top+1)/(h-2));
  const x0=(left+right+1-step*w)/2,y0=(top+bottom+1-step*h)/2;
  const buf=Buffer.alloc(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let n=0,r=0,g=0,b=0,river=0,lit=0;
    for(let j=Math.round(y0+y*step);j<Math.round(y0+(y+1)*step);j++){
      for(let k=Math.round(x0+x*step);k<Math.round(x0+(x+1)*step);k++){
        const i=j*360+k,c=pix[i];
        if(k<0||k>=360||!c)continue;
        r+=c&255;g+=c>>8&255;b+=c>>16&255;n++;
        if(emit[i])lit++;
        if(water[i]===4&&depth[i]===groundZ[i])river++;
      }
    }
    if(n<step*step*.18)continue;
    const j=(y*w+x)*4;
    const tone=v=>Math.max(0,Math.min(255,Math.round((v/n*1.14-15)/4)*4));
    buf[j]=tone(r);buf[j+1]=tone(g);buf[j+2]=tone(b);
    buf[j+3]=river>n*.5?2:lit?3:1;
  }
  // Restore architectural edges softened by area averaging, without outlining open sky.
  const source=Buffer.from(buf);
  for(let j=0;j<buf.length;j+=4){
    if(!source[j+3])continue;
    const around=[j-4,j+4,j-w*4,j+w*4].filter(k=>source[k+3]);
    if(!around.length)continue;
    for(let c=0;c<3;c++){
      const mean=around.reduce((sum,k)=>sum+source[k+c],0)/around.length;
      buf[j+c]=Math.max(0,Math.min(255,Math.round(source[j+c]*1.85-mean*.85)));
    }
  }
  return deflateRawSync(buf,{level:9}).toString('base64');
}
const out={};
for(const p of studio.cities){
  const id=studio.select(p),frame=studio.frame(780,.03);
  if(out[id])throw Error('Duplicate city ID '+id);
  out[id]={...p,name:p.name.normalize('NFD').replace(/[^ -~]/g,''),small:raster(frame,78,38),large:raster(frame,116,64)};
}
writeFileSync('data/terminal.json',JSON.stringify(out,null,1)+'\n');
