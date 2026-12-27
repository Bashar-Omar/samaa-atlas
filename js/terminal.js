'use strict';
// The shell loops over display data locally. Nothing returned by the network is evaluated.
function terminalCommand(platform,url){
  if(!/^https?:\/\/[a-z0-9.:-]+\/api\/sky\?city=[a-z0-9.,-]+&mode=loop&size=(small|large)$/.test(url))throw Error('Invalid terminal URL');
  if(platform==='unix')return `python3 -c 'import json,time,urllib.request
def show(s): print(s,end="",flush=True)
try:
 show("\\033[?1049h\\033[?25l")
 while True:
  try:
   with urllib.request.urlopen("${url}",timeout=15) as r: a=json.load(r)
  except (OSError,ValueError):
   show("\\033[HReconnecting...");time.sleep(5);continue
  show(a["base"])
  for f in a["frames"]*12:
   time.sleep(.15);show(f)
except KeyboardInterrupt: pass
finally: show("\\033[0m\\033[?25h\\033[?1049l")'`;
  const body=`$e=[string][char]27;try{[Console]::Write($e+'[?1049h'+$e+'[?25l');while($true){try{$a=Invoke-RestMethod -Uri '${url}' -TimeoutSec 15 -ErrorAction Stop}catch{[Console]::Write($e+'[HReconnecting...');Start-Sleep 5;continue};[Console]::Write([string]$a.base);foreach($i in 1..12){foreach($f in $a.frames){Start-Sleep -Milliseconds 150;[Console]::Write([string]$f)}}}}finally{[Console]::Write($e+'[0m'+$e+'[?25h'+$e+'[?1049l')}`;
  return platform==='cmd'?'powershell.exe -NoLogo -NoProfile -Command "'+body+'"':'& { '+body+' }';
}

// Project the same ANSI cells into a small canvas. Only cursor, RGB and display glyphs are supported.
function terminalPainter(canvas,width,height){
  canvas.width=width*8;canvas.height=height*16;
  const ctx=canvas.getContext('2d');
  ctx.font='13px monospace';ctx.direction='ltr';
  return stream=>{
    let x=0,y=0,fg='#fff',bg='#000';
    for(const part of stream.matchAll(/\x1b\[([0-9;]*)([HmJ])|[▀ -~]/g)){
      if(part[2]){
        const values=part[1].split(';').map(Number);
        if(part[2]==='H'){y=(values[0]-1)*16;x=(values[1]-1)*8;}
        if(part[2]==='m'){
          const color='rgb('+values.slice(2).join(',')+')';
          if(values[0]===38)fg=color;
          if(values[0]===48)bg=color;
        }
      }else{
        ctx.fillStyle=bg;ctx.fillRect(x,y,8,16);ctx.fillStyle=fg;
        if(part[0]==='▀')ctx.fillRect(x,y,8,8);
        else if(part[0]!==' ')ctx.fillText(part[0],x,y+12);
        x+=8;
      }
    }
  };
}
let termRequest,termTimer;
function stopTerminal(){
  termRequest?.abort();clearInterval(termTimer);
}
async function terminalPreview(url){
  stopTerminal();
  const request=termRequest=new AbortController();
  const status=byId('term-status'),canvas=byId('term-preview');
  canvas.width=624;canvas.height=352;
  status.textContent=tr('Loading scene…','جاري تحميل المشهد…');
  try{
    const response=await fetch(url,{signal:request.signal});
    if(!response.ok)throw Error('Preview unavailable');
    const {base,frames,width,height}=await response.json();
    if(request.signal.aborted)return;
    const draw=terminalPainter(canvas,width,height);
    draw(base);status.textContent='';
    let n=0;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      termTimer=setInterval(()=>{if(!document.hidden)draw(frames[n++%frames.length]);},150);
    }
  }catch{
    if(!request.signal.aborted)status.textContent=tr('Preview unavailable. Try again shortly.','المعاينة غير متاحة دلوقتي. جرّب تاني بعد شوية.');
  }
}
function renderCommand(){
  const place=WX.place||QUICK[0],id=cityFor(place),known=CITY_STYLES[id]?.at;
  const exact=known&&known[0]===place.latitude&&known[1]===place.longitude;
  const target=exact?id:[id,place.latitude.toFixed(3),place.longitude.toFixed(3)].join(',');
  const link=location.origin+'/api/sky?city='+target;
  let platform=/Mac|Linux/.test(navigator.platform)?'unix':'cmd',size='small';
  byId('term-open').href=link;
  function refresh(preview){
    const url=link+'&mode=loop&size='+size;
    byId('term-code').textContent=terminalCommand(platform,url);
    if(preview)terminalPreview(url);
  }
  function chips(id,options,current,onChange){
    const el=byId(id);
    el.replaceChildren(...options.map(([key,label])=>{
      const b=document.createElement('button');b.className='chip';b.textContent=label;
      b.setAttribute('aria-pressed',String(key===current));
      b.onclick=()=>{
        for(const other of el.children)other.setAttribute('aria-pressed',String(other===b));
        onChange(key);
      };
      return b;
    }));
  }
  chips('platforms',[['cmd','CMD'],['ps','PowerShell'],['unix','macOS / Linux']],platform,v=>{platform=v;refresh(false);});
  chips('term-sizes',[['small','80 × 24'],['large','120 × 36  ·  HD']],size,v=>{size=v;refresh(true);});
  byId('term-copy').onclick=e=>copy(byId('term-code').textContent,e.currentTarget,copied);
  refresh(true);
}
