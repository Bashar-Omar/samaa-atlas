// Run from the repository root with @napi-rs/canvas and FFmpeg installed.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const studio=require('./scene-runtime.cjs')();

async function main(){
  const logo=await loadImage('icons/horizon.svg');
  const width=848,height=352;
  const page=createCanvas(width,height),c=page.getContext('2d');
  const layer=createCanvas(360,280),p=layer.getContext('2d'),im=p.createImageData(360,280);
  const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r','6','-i','-',
    '-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle','-loop','0','media/cairo.gif'],{stdio:['pipe','ignore','inherit']});
  studio.select(studio.cities.find(city=>city.name==='Cairo'));
  const frames=48;
  const field=(text,x,y,font,color='#fff8e9')=>{c.fillStyle=color;c.font=font;c.fillText(text,x,y);};
  for(let j=0;j<frames;j++){
    const t=j/frames,minutes=(16*60+Math.floor(t*1440))%1440;
    const frame=studio.frame(minutes,22/.84/frames,{cloud:.23});
    const {night,golden}=frame;
    const tone=(a,b,d)=>'rgb('+a.map((v,k)=>Math.floor((v*(1-golden)+b[k]*golden)*(1-night)+d[k]*night)).join(',')+')';
    const gradient=c.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,tone([37,97,137],[80,64,107],[12,22,45]));
    gradient.addColorStop(1,tone([108,185,190],[224,136,103],[48,61,104]));
    c.fillStyle=gradient;c.fillRect(0,0,width,height);
    const shade=c.createLinearGradient(0,0,550,0);
    shade.addColorStop(0,'#0d223bdd');shade.addColorStop(1,'#10243e00');
    c.fillStyle=shade;c.fillRect(0,0,550,height);
    c.fillStyle='#d8fbff0f';
    for(let x=18;x<width;x+=44)c.fillRect(x,0,1,height);
    for(let y=0;y<height;y+=44)c.fillRect(0,y,width,1);
    c.drawImage(logo,48,43,38,38);
    field('W E A T H E R    /    A T L A S',100,67,'bold 11px DejaVu Sans Mono','#b2efde');
    field('Samaa',45,157,'bold 63px DejaVu Serif');
    field('Atlas',302,157,'italic 60px DejaVu Serif');
    field('City weather in motion',50,201,'21px DejaVu Sans','#e1ecf5');
    c.fillStyle='#ffffff55';c.fillRect(50,254,325,1);
    const time=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    field('CAIRO   /   EG',50,285,'bold 14px DejaVu Sans Mono');
    field(time+'   LOCAL',265,285,'14px DejaVu Sans Mono','#ffe4bd');
    c.imageSmoothingEnabled=false;
    for(const pixels of [frame.skyPix,frame.pix]){
      im.data.set(new Uint8ClampedArray(pixels.buffer));p.putImageData(im,0,0);
      c.drawImage(layer,403,15,432,336);
    }
    if(!encoder.stdin.write(page.data()))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  if((await once(encoder,'exit'))[0])throw Error('Could not write animation');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
