// Optional README preview. Run from the project root with @napi-rs/canvas and FFmpeg.
const {createCanvas}=require('@napi-rs/canvas');
const {readFileSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const vm=require('node:vm');
const {animation}=require('../lib/terminal.cjs');
const catalog=require('../data/terminal.json');
const ui={};
vm.runInNewContext(readFileSync('js/terminal.js','utf8'),ui);
const {base,frames,width,height}=animation(catalog.jerusalem,{
  label:'Clear',night:true,info:'20:35   /   Clear  18 C',sun:'Sunrise 06:17    Sunset 18:56',
  wind:'Wind  9 km/h',next:'21:00 17 C   00:00 15 C   03:00 14 C'
},true);
const canvas=createCanvas(1,1),paint=ui.terminalPainter(canvas,width,height);
const input=Buffer.concat([base,...frames.slice(0,-1)].map(f=>{
  paint(f);
  return Buffer.from(canvas.data());
}));
const result=spawnSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba',
  '-s',canvas.width+'x'+canvas.height,'-r','20/3','-i','-','-filter_complex',
  '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
  '-loop','0','media/terminal.gif'],{input});
if(result.status!==0)throw Error(result.stderr.toString());
