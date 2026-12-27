'use strict';
// Compose the silhouettes in world coordinates so rain, shadows and lighting use the same depth buffer.
(() => {
  const sand=[219,181,126], lime=[231,215,184], gold=[244,178,59], clay=[172,91,60], blue=[55,121,151], glass=[95,145,170], black=[52,56,64];
  function drum(x,y,z,h,r,color,top=r) {
    const palette=rampOf(color);
    for(let t=0;t<=h;t+=.055) {
      const radius=lerp(r,top,t/h);
      for(let a=0;a<6.29;a+=.08/Math.max(radius,.1))
        plot(x+radius*Math.cos(a),y+radius*Math.sin(a),z+t,palette[Math.round(2-Math.cos(a))]);
    }
    for(let a=-top;a<=top;a+=.06)for(let b=-top;b<=top;b+=.06)
      if(a*a+b*b<=top*top)plot(x+a,y+b,z+h,palette[3]);
  }
  function dome(x,y,z,r,c) {
    sphere(x,y,z,r,c,'solid');
    drum(x,y,z-.65*r,.7*r,r*1.04,lime);
    drum(x,y,z+r,.9,.08,gold,.03);
    sphere(x,y,z+r+.68,.16,gold,'solid');
  }
  function minaret(x,y,h,c){
    drum(x,y,0,h,.53,lime,.35);
    for(const k of [.6,.78])drum(x,y,h*k,.3,.67,sand);
    drum(x,y,h,1.9,.53,c,.03);
    plotLit(x,y,h+1.9,rgb(254,195,94),PROP_WARM);
  }
  function homes(xs,colors,roof=false) {
    xs.forEach(([x,y,h,w=3],i)=>{
      block(x-w/2,y-1.4,x+w/2,y+1.4,h,colors[i%colors.length],{id:60+i*8,seed:40+i,ww:.18,gap:.65,wh:.43});
      if(roof)for(let j=0;j<6;j++)box(x-w/2+j*.18,y-1.45+j*.18,h+j*.17,x+w/2-j*.18,y+1.45-j*.18,h+j*.17+.18,clay,250);
      else box(x-w/2-.1,y-1.5,h,x+w/2+.1,y+1.5,h+.16,lime);
    });
  }
  function crenels(x,y,z,w,c){
    for(let a=0;a<w;a+=.65)box(x+a,y,z,x+a+.35,y+.38,z+.6,c);
  }
  const cities=[
    ['aleppo','Aleppo','Syria',36.2021,37.1343,'حلب','Citadel of Aleppo','قلعة حلب',false,()=>{
      drum(-2,-2,0,3.3,6,sand,4.8);
      drum(-2,-2,3.2,2.5,4.8,lime);
      for(let k=0;k<36;k++){
        const a=k*Math.PI/18;
        drum(-2+4.55*Math.cos(a),-2+4.55*Math.sin(a),5.65,.5,.23,lime);
      }
      block(-3,-1,.4,2.9,8.4,sand,{brick:false,ww:.09});
      crenels(-3,2.6,8.4,3.4,sand);
      box(-2,2.9,2.65,-.6,3,5.05,black);
      sphere(-1.3,3,5,.68,black,'solid');
      for(let k=0;k<7;k++){
        const y=3+k*.68,z=2.85-k*.38;
        box(-2.2,y,z-.28,-.38,y+.7,z,lime);
        box(-2,y,0,-.58,y+.34,z,sand);
      }
      minaret(-4,-4,9,sand);
      homes([[5,-4,2.7],[8.4,-4,3.5],[7,-.5,2.8],[-8,-2,2.6]],[sand,lime]);
    }],
    ['damascus','Damascus','Syria',33.511,36.306,'دمشق','Umayyad Mosque','الجامع الأموي',false,()=>{
      block(-7,-6,4,.8,3.4,lime,{ww:.14,brick:false});
      for(let x=-6.5;x<4;x+=1.1){
        box(x,.82,.2,x+.65,.92,2,black);sphere(x+.33,.93,2,.34,black,'solid');
      }
      for(let k=0;k<8;k++)box(-7,-5.95+k*.38,3.4+k*.17,4,.85-k*.38,3.6+k*.17,[107,116,116]);
      drum(-2,-2,4,2,1.96,lime);
      dome(-2,-2,6,1.8,[103,139,142]);
      minaret(-6,-.5,8.8,[70,124,101]);minaret(3.5,-5,9.9,[70,124,101]);
      homes([[7,-3,3],[-9,.4,2.3],[8,.5,2.5]],[sand,lime],true);
      drum(1,4.5,0,.38,1.5,lime);drum(1,4.5,.39,.05,1.33,blue);drum(1,4.5,.42,.83,.24,sand);
    }],
    ['baghdad','Baghdad','Iraq',33.3152,44.3661,'بغداد','Al-Shaheed Monument','نصب الشهيد',true,()=>{
      drum(-2,-2,0,.72,5.2,lime);
      for(const dir of [-1,1])for(let z=0;z<7;z+=.055){
        const r=3.72*Math.sqrt(1-(z/7)**2);
        for(let a=-1.57;a<=1.57;a+=.016){
          const x=-2+dir*(.85+r*Math.cos(a)),y=-2+dir*.88+r*Math.sin(a);
          plot(x,y,z+.7,level(rampOf(blue),2.55-dir*Math.cos(a)+.4*Math.sin(a),x*10|0,z*10|0));
        }
      }
      homes([[5,-4,4],[8.5,-4,3],[7,0,2.9]],[sand,clay]);
    }],
    ['riyadh','Riyadh','Saudi Arabia',24.7136,46.6753,'الرياض','Kingdom Centre','برج المملكة',false,()=>{
      block(-6,-5,-.8,-2,9.9,glass,{floor:.52,wh:.12,ww:.2,gap:.53});
      for(let i=0;i<40;i++){
        const k=i/40,z=9.9+k*5,w=2.6-2.28*Math.sqrt(k);
        for(const x of [-6,-.8-w])box(x,-5,z,x+w,-2,z+.13,glass,77);
      }
      box(-6,-5,14.9,-.8,-2,15.35,lime);
      homes([[2,-5,5],[5.3,-5,8],[8.8,-4,4],[-8,.2,3],[-4,.5,2.5],[6,.5,3.6]],[sand,lime,glass]);
      for(let i=0;i<4;i++)box(-9,3+i*.4,0,10,3.14+i*.4,.07,[182,138,94]);
    }],
    ['beirut','Beirut','Lebanon',33.8938,35.5018,'بيروت','Mohammad Al-Amin Mosque','جامع محمد الأمين',true,()=>{
      block(-5,-5,1,.5,3.7,sand,{brick:false});
      dome(-2,-2,4.4,2.3,[48,116,187]);
      for(const x of [-5,1])for(const y of [-5,.5])minaret(x,y,8,blue);
      homes([[4,-4,4.5],[7.6,-4,5],[6,.2,3],[-8,-3,4]],[lime,[229,172,152],sand],true);
    }],
    ['jerusalem','Jerusalem','Palestine',31.778,35.235,'القدس','Dome of the Rock','قبة الصخرة',false,()=>{
      drum(-2,-2,0,.65,5.8,lime);
      drum(-2,-2,.65,2.45,4.25,sand);
      drum(-2,-2,3.1,1.6,4.25,blue);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,x=-2+4.23*Math.cos(a),y=-2+4.23*Math.sin(a);
        drum(x,y,.7,3.65,.11,lime);
      }
      drum(-2,-2,4.7,.42,4.3,lime);drum(-2,-2,5.1,1.25,2.85,blue);
      dome(-2,-2,6.35,2.75,gold);
      homes([[5,-5,2],[8.4,-4,3],[7,.4,2]],[lime,sand]);
      for(const x of [-9,-7,5,8])drum(x,3.8,0,4,.8,[64,98,67],.08);
    }],
    ['alexandria','Alexandria','Egypt',31.2,29.9187,'الإسكندرية','Citadel of Qaitbay','قلعة قايتباي',true,()=>{
      block(-6,-5,2,1.6,6.1,lime,{ww:.1,wh:.56,gap:1.55,brick:false});
      crenels(-6,1.3,6.1,8,lime);
      box(-3,1.61,0,-1.3,1.68,2.1,black);
      for(const x of [-6,2])for(const y of [-5,1.6]){
        drum(x,y,0,6.8,.97,sand);drum(x,y,6.7,.6,1.18,lime);
        for(let k=0;k<8;k++)drum(x+Math.cos(k*.785),y+Math.sin(k*.785),7.25,.44,.21,lime);
      }
      box(-2,-2,6,-1.9,-1.9,10,black);
      for(let k=0;k<3;k++)box(-2,-2,9+k*.3,-.25,-1.92,9.3+k*.3,[black,lime,clay][k]);
      homes([[5,-3,2.3],[8.6,-3,1.8]],[sand,lime]);
    }]
  ];
  for(const [id,name,country,lat,lon,native,en,ar,water,build] of cities){
    const lamps=[-7.7,7.7].map(x=>({x,y:3.16,z:3.3,base:0}));
    const paving=id==='riyadh'?[221,179,123]:[213,197,168];
    const sea=[[24,90,120],[34,120,151],[54,157,175],[138,198,195]];
    registerCity(id,{name,country,at:[lat,lon],native,landmark:tr(en,ar),tree:null,layout:{
      scale:9.15,lift:32,lamps,inside:islandInside(12.4,8.4),
      ground(x,y,ix,iy,i){
        if(!onIsland(x,y,ix,iy,12.4,8.4))return 0;
        if(water && y>4.3){kinds[i]=KIND_WATER;return tone4(sea,.22+noise(x*.5,y*2)*.5,ix,iy);}
        return slabs(x,y,ix,iy,paving,1.32);
      },
      build(){
        build();
        for(const l of lamps)streetLamp(l,0);
        for(const x of [-9.5,9.6]) {
          if(['riyadh','baghdad','alexandria'].includes(id))growPalm(x,1.6,.98,21+(x>0));
          else growSeasonTree(x,1.6,.63,look.season,74+(x>0));
        }
      },
      kid:{x:4.1,y:3},pigeons:[[3,2.7,1],[3.6,3,.5]],paths:[{pts:[[-9,2.6],[9,2.6]],lanes:1,share:1}]
    }});
  }
})();
