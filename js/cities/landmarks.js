'use strict';
// Landmark silhouettes are built in the same projection as windows, trees and rain.
(()=>{
  const stone=[228,216,187],sand=[222,182,118],white=[245,238,221],iron=[92,76,70],gold=[243,191,75],blue=[51,125,162];
  function beam(a,b,r,color) {
    const steps=Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))*12);
    for(let n=0;n<=steps;n++) {
      const [x,y,z]=a.map((v,i)=>lerp(v,b[i],n/steps));
      box(x-r,y-r,z,x+r,y+r,z+r*1.5,color);
    }
  }
  function pin(x,y,z,h){
    box(x-.085,y-.085,z,x+.085,y+.085,z+h,gold);
    sphere(x,y,z+h,.19,gold,'solid');
    plotLit(x,y,z+h+.16,rgb(...gold),PROP_WARM);
  }
  function street(xs){
    xs.forEach(([x,y,h],i)=>{
      block(x-1.32,y-1.25,x+1.32,y+1.25,h,i%2?stone:white,{seed:i,id:30*i});
      box(x-1.42,y-1.35,h,x+1.42,y+1.35,h+.37,iron);
    });
  }
  function paris(){
    const x=-2,y=-2;
    const tiers=[[0,3.2],[4,1.61],[7,1.03],[13.2,.35]];
    for(const a of [-1,1])for(const b of [-1,1]){
      const leg=(r,z)=>[x+a*r,y+b*r,z];
      for(let i=1;i<tiers.length;i++){
        const [z,r]=tiers[i-1],[top,t]=tiers[i];
        beam(leg(r,z),leg(t,top),.29/i,iron);
        const n=i===1?1:3;
        for(let j=0;j<n;j++){
          const low=leg(lerp(r,t,j/n),lerp(z,top,j/n));
          const high=leg(lerp(r,t,(j+1)/n),lerp(z,top,(j+1)/n));
          if(i===1){low[2]=3;low[0]=x+a*1.96;low[1]=y+b*1.96;}
          if(b===1)beam(low,[2*x-high[0],high[1],high[2]],.078,iron);
          if(a===1)beam(low,[high[0],2*y-high[1],high[2]],.078,iron);
        }
      }
    }
    for(const [z,r] of tiers.slice(1)){
      box(x-r-.48,y-r-.48,z-.22,x+r+.48,y+r+.48,z+.2,iron);
      for(let i=-r;i<=r;i+=.38)plotLit(x+i,y+r+.5,z,rgb(...gold),PROP_WARM);
    }
    pin(x,y,13.4,1.85);
    street([[5,-4,4.9],[8,-4,4.3],[7,-.8,3.6],[-8,-4,3.25]]);
  }
  function makkah(){
    const black=[40,39,44],trim=[201,161,77];
    box(-3.6,-3.6,0,2.2,2.2,.26,white);
    box(-3.3,-3.3,.26,1.9,1.9,6.1,black);
    for(const [z,d] of [[4.62,.43],[4.38,.1],[5.96,.11]])box(-3.34,-3.34,z,1.94,1.94,z+d,trim);
    box(-1.98,1.94,1.14,-.82,2,3.6,gold);
    box(-2.13,1.96,3.58,-.67,2.03,4,trim);
    for(let i=-2.8;i<=1.8;i+=.65){
      plot(i,1.96,4.06,rgb(...trim));plot(1.96,i,4.06,rgb(...trim));
    }
    for(const x of [-7.55,6.55]){
      const y=-4.5;
      for(const [z,w,h,c] of [[0,.75,3,stone],[3,.47,6.8,white],[5,.86,.37,stone],[7.9,.75,.35,stone],[9.5,.59,.31,stone],[9.8,.32,.82,white]])box(x-w,y-w,z,x+w,y+w,z+h,c);
      for(const z of [5.2,8.1,9.67]){
        const half=z<6 ? .84 : z<9 ? .73 : .57;
        for(let k=-half;k<=half;k+=.065){
          plotLit(x+k,y+half+.045,z,rgb(255,224,164),PROP_WARM);
          plotLit(x+half+.045,y+k,z,rgb(255,224,164),PROP_WARM);
        }
      }
      pin(x,y,10.6,1);
    }
    for(let x=-7;x<7;x+=1.45){
      box(x,-6.3,0,x+.24,-5.4,2.6,stone);
      sphere(x+.7,-5.86,2.7,.68,white,'solid');
    }
    box(-7.3,-6.4,2.15,7.3,-5.34,2.6,white);
    for(let i=0;i<40;i++){
      const angle=i*.157,r=5.4+hash(i,4)*1.35,x=r*Math.cos(angle)-.7,y=r*.79*Math.sin(angle)-.7;
      box(x-.116,y-.116,0,x+.116,y+.116,.48,white);
      sphere(x,y,.55,.12,iron,'solid');
    }
  }
  function pyramid(x,y,r){
    for(let i=0;i<45;i++){
      const w=r*(1-i/45),z=i*r*1.28/45;
      box(x-w,y-w,z,x+w,y+w,z+r*1.28/45,i%5?sand:[212,172,114]);
    }
  }
  function giza(){pyramid(-3,-2,4.68);pyramid(4.95,-2.9,3.15);pyramid(5.7,3.4,2.14);}
  function luxor(){
    for(const x of [-4.8,1.15])for(let i=0;i<42;i++){
      const k=i*.013;
      box(x-2.46+k,-5+k,i*.15,x+2.46-k,-1-k,i*.15+.16,sand);
    }
    box(-3,-4.5,4.58,2,-2.5,5.5,stone);
    for(const x of [-6.6,-4,2.3,4.9])for(const y of [.3,3.35]){
      box(x-.48,y-.48,0,x+.48,y+.48,3.7,sand);
      box(x-.7,y-.7,3.7,x+.7,y+.7,4.2,stone);
    }
    box(-.8,1,0,-.05,1.75,7.8,stone);
  }
  function aswan(){
    for(let row=0;row<2;row++)for(let i=0;i<5;i++){
      const x=i*3.38-7,y=row*3.24-4,h=(row?2.15:3.48)+hash(i,row);
      const c=[blue,white,[192,106,53],sand,[69,169,172]][(row+i)%5];
      block(x-1.55,y-1.52,x+1.55,y+1.48,h,c,{id:i*16});
      sphere(x,y,h-.16,1.29,c,'solid');
    }
  }
  function port(){
    street([[-6,-3,3.7],[-3,-3,4.1],[5,-3,2.8],[8,-3,3.3]]);
    for(let i=0;i<40;i++){
      const r=1.28-i*.018;
      box(-r,-r,i*.22,r,r,i*.22+.225,stone);
    }
    box(-1,-1,8.8,1,1,9.1,iron);box(-.6,-.6,9.1,.6,.6,10.2,gold);
    box(-.93,-.93,10.2,.93,.93,10.5,iron);pin(0,0,10.5,.84);
  }
  const entries=[
    ['paris','Paris','France',48.8566,2.3522,'باريس','Eiffel Tower','برج إيفل',paris,true],
    ['makkah','Makkah','Saudi Arabia',21.4225,39.8262,'مكة المكرمة','Kaaba','الكعبة المشرفة',makkah,false],
    ['giza','Giza','Egypt',29.9792,31.1342,'الجيزة','Giza pyramids','أهرامات الجيزة',giza,false],
    ['luxor','Luxor','Egypt',25.6872,32.6396,'الأقصر','Luxor Temple','معبد الأقصر',luxor,true],
    ['aswan','Aswan','Egypt',24.0889,32.8998,'أسوان','Nubian village','قرية نوبية',aswan,true],
    ['portsaid','Port Said','Egypt',31.2653,32.3019,'بورسعيد','Port Said Lighthouse','فنار بورسعيد',port,true]
  ];
  for(const [id,name,country,lat,lon,native,en,ar,build,water] of entries){
    cityNames[name]=native;
    const marble=id==='makkah',desert=id==='giza';
    const lamps=marble||desert?[]:[-8.2,8.2].map(x=>({x,y:2.88,z:3.3,base:0}));
    registerCity(id,{name,country,at:[lat,lon],native,landmark:tr(en,ar),tree:null,layout:{
      scale:9.9,lift:32,lamps,floodlight:marble ? .84 : 0,inside:islandInside(12,8.5),
      ground(x,y,ix,iy,i){
        if(!onIsland(x,y,ix,iy,12,8.5))return 0;
        if(water&&y>4.4){kinds[i]=KIND_WATER;return tone4([[24,90,120],[34,120,151],[54,157,175],[138,198,195]],.25+noise(x*.4,y*2)*.5,ix,iy);}
        return slabs(x,y,ix,iy,marble?white:desert?sand:stone,desert?12:1.4);
      },
      build(){
        build();
        for(const l of lamps)streetLamp(l,0);
        if(!marble)for(const x of [-9,9]){
          if(id==='paris')growSeasonTree(x,1,.87,look.season,56+x);
          else growPalm(x,1.9,.95,77+x);
        }
      },
      kid:marble?null:{x:3,y:3.2},pigeons:[],paths:[{pts:[[-7,marble?5.7:2.9],[7,marble?5.7:2.9]],lanes:1,share:1}]
    }});
  }
})();
