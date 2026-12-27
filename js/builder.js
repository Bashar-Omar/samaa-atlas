'use strict';
// User designs are compact, validated tile maps. Rendering reuses the weather engine's materials.
const builder=(()=>{
  const blank='0'.repeat(20), key='city-v1', history=[];
  const valid=s=>typeof s==='string' && /^[0-7]{20}$/.test(s);
  const fromLink=query.get('map'),saved=prefs.read(key);
  let map=valid(fromLink)?fromLink:valid(saved)?saved:'13254012045002560060';
  let enabled=valid(fromLink),tool=1;
  const tools=[['×','Erase','مسح'],['⌂','Home','منزل'],['▥','Tower','برج'],['♣','Tree','شجرة'],['≈','Water','مياه'],['♧','Palm','نخلة'],['✧','Light','مصباح'],['▰','Plaza','ساحة']];
  const lamps=[];
  const layouts={scale:10,lift:32,lamps,inside:islandInside(11.2,9),kid:{x:1,y:.08},pigeons:[],paths:[{pts:[[-9,0],[9,0]],lanes:1,share:1}],
    ground(x,y,ix,iy,i) {
      if(!onIsland(x,y,ix,iy,11.2,9))return 0;
      if(Math.abs(y)<.84)return asphalt(x,y,ix,iy);
      const col=Math.floor((x+10)/4),row=Math.floor((y+8-Math.sign(y)*.84)/4);
      const type=col>=0&&col<5&&row>=0&&row<4?map[row*5+col]:'0';
      if(type==='4'){kinds[i]=KIND_WATER;return rgb(44,136+Math.round(noise(x,y)*28),166);}
      if('035'.includes(type)){kinds[i]=KIND_GRASS;return rgb(117,154,92);}
      return slabs(x,y,ix,iy,[212,190,154]);
    },
    build(){
      lamps.length=0;
      [...map].forEach((piece,i)=>{
        const x=i%5*4-8, y=Math.floor(i/5)*4-6+(i<10?-.84:.84);
        if(piece==='1'||piece==='2'){
          const home=piece==='1',h=home?3.1:7.8;
          block(x-1.5,y-1.4,x+1.5,y+1.4,h,home?[229,194,150]:[91,135,165],{id:i*23,seed:i});
          if(home)box(x-1.6,y-1.5,h,x+1.6,y+1.5,h+.44,[174,76,48]);
        }else if(piece==='3')growSeasonTree(x,y,.84,look.season,i+75);
        else if(piece==='5')growPalm(x,y,1,i+110);
        else if(piece==='6'){const l={x,y,z:3.65,base:0};lamps.push(l);streetLamp(l,0);}
        else if(piece==='7'){drumFountain(x,y);}
      });
    }
  };
  function drumFountain(x,y){
    box(x-1,y-1,0,x+1,y+1,.38,[216,207,191]);
    box(x-.86,y-.86,.38,x+.86,y+.86,.45,[56,147,175]);
    sphere(x,y,.65,.3,[217,209,182],'solid');
  }
  CITY_STYLES.studio={layout:layouts,tree:null,landmark:tr('My town','مدينتي')};
  function refresh(){
    const mode=byId('build-mode');
    mode.textContent=enabled?tr('Show atlas','عرض الأطلس'):tr('Show my town','عرض مدينتي');
    mode.setAttribute('aria-pressed',String(enabled));
    byId('undo').disabled=!history.length;
    [...byId('lots').children].forEach((b,i)=>{
      const item=tools[+map[i]];
      b.textContent=item[0]==='×'?'·':item[0]; b.title=tr(item[1],item[2]);
      b.setAttribute('aria-label',(i+1)+' · '+b.title);
    });
    [...byId('tools').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(tool===i)));
  }
  function redraw(){
    refresh();resetLights();
    const previous=look.city;setTargets();
    if(previous===look.city)bake();
  }
  function edit(next,undo=false){
    if(!undo)history.push(map);
    if(history.length>50)history.shift();
    map=next;enabled=true;
    if(!prefs.write(key,map))byId('build-status').textContent=tr('Storage unavailable. Copy a link to keep this scene.','الحفظ غير متاح. انسخ رابط المشهد للاحتفاظ به.');
    redraw();
  }
  tools.forEach(([icon,en,ar],i)=>{
    const b=document.createElement('button');b.className='chip';b.textContent=icon+' '+tr(en,ar);
    b.onclick=()=>{tool=i;refresh();};byId('tools').append(b);
  });
  for(let i=0;i<20;i++){
    const b=document.createElement('button');
    b.onclick=()=>edit(map.slice(0,i)+tool+map.slice(i+1));byId('lots').append(b);
  }
  byId('undo').onclick=()=>{if(history.length)edit(history.pop(),true);};
  byId('clear').onclick=()=>edit(blank);
  byId('build-mode').onclick=()=>{enabled=!enabled;redraw();};
  refresh();
  return {get enabled(){return enabled;},get map(){return map;},exit(){enabled=false;refresh();}};
})();
