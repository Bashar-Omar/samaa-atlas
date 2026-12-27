'use strict';
// Gezira at the river's edge. The lattice rotates around the tower in two directions.
const CAIRO = { X:12.6, Y:8.6 };
function cairoGround(x,y,ix,iy,i) {
  if (!onIsland(x,y,ix,iy,CAIRO.X,CAIRO.Y)) return 0;
  if (y>3.4) {
    kinds[i]=KIND_WATER;
    return tone4([[31,87,105],[47,122,138],[65,152,158],[136,191,179]],noise(x*.6,y*3)*.6+.19,ix,iy);
  }
  if (y>3.1) return rgb(168,130,91);
  if (y<-.55 && y>-2.3) return asphalt(x,y,ix,iy);
  return slabs(x,y,ix,iy,[220,183,132],1);
}
function cairoTower(x,y) {
  const stone=[232,188,134], ivory=[255,227,178], dark=[64,83,86];
  function shaft(a,b,r,s,col) {
    const shade = rampOf(col);
    for(let z=a;z<=b+.001;z+=.05) {
      const radius=r+(s-r)*(z-a)/(b-a);
      for(let i=0;i<120;i++) {
        const t=i*Math.PI/60;
        const c=col===dark && a===12.9 && i%6===0 ? rampOf(stone)[2] : shade[Math.round(2-Math.cos(t))];
        plot(x+radius*Math.cos(t),y+radius*Math.sin(t),z,c);
      }
    }
    if(a>=12) for(let u=-s;u<=s;u+=.05) for(let v=-s;v<=s;v+=.05)
      if(u*u+v*v<=s*s) plot(x+u,y+v,b,shade[3]);
  }
  const width=z=>.56+.011*(z-6)**2;
  box(x-1.35,y-1.35,0,x+1.35,y+1.35,.6,stone,720);
  for(let k=0;k<24;k++) {
    const z=.6+k*.5,h=z+.5;
    shaft(z,h,width(z)-.09,width(h)-.09,dark);
    const at=(v,t)=>[x+width(v)*Math.cos(t),y+width(v)*Math.sin(t),v];
    for(let j=0;j<6;j++) for(const dir of [-1,1]) {
      const a=j*Math.PI/3+dir*k*.48;
      capsule(at(z,a),at(h,a+dir*.48),.046,.046,()=>ivory,'solid');
    }
  }
  shaft(12.6,12.9,1.08,1.24,stone);
  shaft(12.9,13.55,1.12,1.12,dark);
  shaft(13.55,13.8,1.22,1.22,ivory);
  shaft(13.8,14.3,.8,.6,stone);
  shaft(14.3,16,.09,.05,ivory);
  plotLit(x,y,16,rgb(255,103,68),PROP_WARM);
}
function cairoBuild(){
  cairoTower(-5.4,-4.8);
  for(const [i,x,h] of [[0,-1.9,4],[1,1.4,6.1],[2,5,5],[3,8.4,3.1]]) {
    const tint=[[226,176,119],[230,201,158],[198,127,84],[236,195,131]][i];
    block(x,-6.3,x+3,-2.7,h,tint,{id:760+i*16,ww:.32,wh:.47,gap:.78,floor:.92,seed:600+i});
    box(x+.5,-5.5,h,x+1.6,-4,h+.55,tint,768+i*16);
    for(let level=1.2;level<h;level+=1.84)
      box(x-.1,-2.8,level,x+3.1,-2.36,level+.13,[245,216,172],770+i*16);
  }
  for (const x of [-9,-3,3.8,9]) growPalm(x,.2,.87,120+Math.round(x));
  for (const x of [-6,6]) streetLamp({x,y:2.65,z:2.9},0);
}
function nileBoat(){
  const x=L.time*.84%22-11, y=5.8, z=.19+.055*Math.sin(L.time*2);
  if(Math.abs(x)>8.4)return;
  box(x-1.45,y-.45,z,x+1.45,y+.45,z+.34,[126,67,43],896);
  const mast=[x-.64,y,z+3.55];
  capsule([x-.64,y,z],mast,.044,.044,()=>[108,70,48],'solid');
  for(let i=0;i<36;i++){
    const t=i/36;
    capsule([x-.64,y,z+.58+t*2.97],[x+1.4-2.04*t,y,z+.78+t*2.77],.066,.06,()=>[253,237,192],'solid');
  }
}
registerCity('cairo',{name:'Cairo',country:'Egypt',at:[30.0444,31.2357],native:'القاهرة',layout:{
  scale:8.6,lift:30,ground:cairoGround,build:cairoBuild,extra:nileBoat,
  lamps:[-6,6].map(x=>({x,y:2.65,z:2.9,base:0})),
  cafe:null,chimney:null,snowman:null,kid:{x:2,y:1.8},sitter:null,cup:null,
  pigeons:[[-1,2,.8]],tree:null,inside:islandInside(CAIRO.X,CAIRO.Y),
  paths:[{pts:[[-10,1.4],[10,1.4]],lanes:2,share:.78},{pts:[[-10,-1.4],[10,-1.4]],lanes:1,share:.22}]
}});
