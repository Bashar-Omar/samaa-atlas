'use strict';
let toastTimer,activeTrigger;
function toast(message){
  const el=byId('announce');el.textContent=message;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',2400);
}
function closeSheets(){
  for(const el of document.querySelectorAll('.sheet'))el.hidden=true;
  activeTrigger?.setAttribute('aria-expanded','false');
  document.body.removeAttribute('data-panel');
}
for(const button of document.querySelectorAll('[data-sheet]')){
  button.onclick=()=>{
    const sheet=byId('sheet-'+button.dataset.sheet),open=sheet.hidden;
    closeSheets();if(!open)return;
    activeTrigger=button;button.setAttribute('aria-expanded','true');
    sheet.hidden=false;document.body.dataset.panel=button.dataset.sheet;
    if(button.dataset.sheet==='city'){places.render();nodes.q.focus();}
    if(button.dataset.sheet==='week')renderDays();
    if(button.dataset.sheet==='terminal')renderCommand();
    if(button.dataset.sheet==='wall')byId('full').href=wallURL();
  };
}
for(const close of document.querySelectorAll('.close'))close.onclick=()=>{closeSheets();activeTrigger?.focus();};
addEventListener('keydown',e=>{if(e.key==='Escape'){closeSheets();activeTrigger?.focus();}});
addEventListener('pointerdown',e=>{if(!e.target.closest('.sheet,[data-sheet]'))closeSheets();});
byId('live-chip').onclick=()=>{timeline.select(null);closeSheets();};
function choice(id,key,options,defaultValue,handler){
  const safe=value=>options.some(o=>o[0]===value);
  const initial=safe(query.get(key))?query.get(key):prefs.read(key);
  const container=byId(id);
  function select(value){
    for(const child of container.children)child.setAttribute('aria-pressed',String(child.dataset.choice===value));
    handler(value);
  }
  for(const [value,en,ar] of options){
    const b=document.createElement('button');
    b.className='chip';b.dataset.choice=value;b.textContent=tr(en,ar);
    b.onclick=()=>{select(value);prefs.write(key,value);};container.append(b);
  }
  select(safe(initial)?initial:defaultValue);
}
choice('typefaces','font',[['classic','Editorial','كلاسيكي'],['modern','Modern','حديث'],['mono','Mono','رقمي']],'classic',value=>{document.body.dataset.font=value;requestAnimationFrame(fitBig);});
choice('details','detail',[['full','Full','كاملة'],['minimal','Minimal','مختصرة']],'full',value=>{nodes.poster.classList.toggle('minimal',value==='minimal');framing.apply();});
byId('lang').onclick=()=>{
  prefs.write('lang',tr('ar','en'));
  const link=new URL(sceneURL());
  link.searchParams.set('lang',tr('ar','en'));location.assign(link.href);
};
let installer;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;byId('install').hidden=false;});
byId('install').onclick=async()=>{if(installer)await installer.prompt();installer=null;byId('install').hidden=true;};
if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('./sw.js').catch(()=>{});
async function autoCity(manual=false,suggestOnly=false){
  const ticket=requestId;
  try{
    const res=await fetch('/api/location',{cache:'no-store',signal:AbortSignal.timeout(3500)});
    if(res.status!==200)throw Error('unknown');
    const geo=await res.json();
    if(!geo.name||!Number.isFinite(geo.latitude)||!Number.isFinite(geo.longitude))throw Error('invalid');
    const place=places.identify(geo,true);
    places.setHome(place);
    if(suggestOnly||requestId!==ticket)return;
    if(manual){builder.exit();WX.lab=WX.labTime=null;closeSheets();}
    loadPlace({...place,auto:!manual});
    toast(tr('Approximate city · ','المدينة التقريبية · ')+cityName(place.name));
  }catch{
    if(suggestOnly||ticket!==requestId)return;
    if(manual)byId('where').textContent=tr('City unavailable. Search above.','تعذر تحديد المدينة. استخدم البحث.');
    else loadPlace({...QUICK[0],auto:true});
  }
}
byId('near').onclick=()=>autoCity(true);

function renderCommand(){
  const place=WX.place||QUICK[0],id=cityFor(place);
  const known=CITY_STYLES[id]?.at;
  const exact=known && known[0]===place.latitude && known[1]===place.longitude;
  const target=exact?id:[id,place.latitude.toFixed(3),place.longitude.toFixed(3)].join(',');
  const link=location.origin+'/api/sky?city='+target;
  const select=platform=>{
    const curl=platform==='unix'?'curl':'curl.exe';
    byId('term-code').textContent=curl+' -sS "'+link+'"';
    byId('term-open').href=link;
    for(const b of byId('platforms').children)b.setAttribute('aria-pressed',String(b.dataset.platform===platform));
  };
  const options=[['cmd','Windows CMD / PowerShell'],['unix','macOS / Linux']];
  byId('platforms').replaceChildren(...options.map(([platform,label])=>{
    const b=document.createElement('button');b.className='chip';b.dataset.platform=platform;b.textContent=label;
    b.onclick=()=>select(platform);return b;
  }));
  select('cmd');
}
byId('term-copy').onclick=e=>copy(byId('term-code').textContent,e.currentTarget,copied);

// Follow the highlight on the glass, without positioning work in the render loop.
if(!matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce)').matches){
  for(const surface of document.querySelectorAll('.glass,.sheet')){
    surface.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const bounds=surface.getBoundingClientRect();
      surface.style.setProperty('--glint-x',(e.clientX-bounds.left)+'px');
      surface.style.setProperty('--glint-y',(e.clientY-bounds.top)+'px');
    });
    surface.addEventListener('pointerleave',()=>{
      surface.style.removeProperty('--glint-x');surface.style.removeProperty('--glint-y');
    });
  }
}
