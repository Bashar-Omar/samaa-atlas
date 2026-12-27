'use strict';
// Preserve the live response while sampling local hours. Select by ISO date, never by a UTC day index.
const observations = 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,snow_depth';
function outlookURL(place) {
  const args=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,current:observations,
    hourly:observations,daily:'sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min',timezone:'auto',forecast_days:7,wind_speed_unit:'ms'});
  return 'https://api.open-meteo.com/v1/forecast?'+args;
}
const timeline={source:null, stamp:null, days:[],
  accept(data) {
    if(!data.current || !data.daily?.time?.length || !data.hourly?.time?.length) throw Error('Invalid forecast');
    this.source=data;
    this.days=data.daily.time.map(date=>data.hourly.time.filter(t=>t.startsWith(date+'T')));
    if(!data.hourly.time.includes(this.stamp))this.stamp=null;
    this.project();
  },
  project() {
    const raw=this.source;
    if(!raw || !this.stamp){WX.data=raw;return;}
    const i=raw.hourly.time.indexOf(this.stamp), d=raw.daily.time.indexOf(this.stamp.slice(0,10));
    const current=Object.fromEntries(Object.entries(raw.hourly).map(([k,v])=>[k,v[i]]));
    WX.data={...raw,current,daily:{...raw.daily,sunrise:[raw.daily.sunrise[d]],sunset:[raw.daily.sunset[d]]}};
  },
  select(stamp) {
    if(stamp && !this.source?.hourly.time.includes(stamp))return;
    this.stamp=stamp;
    WX.lab=WX.labTime=null;
    this.project();syncLab();setTargets();updateSun();renderReadout();renderDays();
  },
  reset(){this.stamp=null;this.source=null;this.days=[];WX.data=null;renderDays();}
};
const pad = n => String(n).padStart(2,'0');
function renderDays(){
  const data=timeline.source, strip=byId('days'), slider=byId('hours');
  byId('waiting').hidden=!!data;
  byId('timeline').hidden=!data;
  if(!data)return;
  const daily=data.daily;
  const selected=timeline.stamp || data.current.time;
  const day=Math.max(0,daily.time.indexOf(selected.slice(0,10)));
  const hour=Number(selected.slice(11,13));
  if(strip.dataset.start!==daily.time[0] || strip.dataset.fetched!==String(WX.fetchedAt)){
    strip.dataset.start=daily.time[0];strip.dataset.fetched=String(WX.fetchedAt);
    strip.replaceChildren(...daily.time.map((date,i)=>{
      const b=document.createElement('button');
      const icon=document.createElement('strong'), temps=document.createElement('small');
      const code=daily.weather_code[i];
      icon.textContent=code>=95?'ϟ':(code>=71&&code<=77)||code>=85?'❄︎':code>=51?'☂︎':code>=45?'≋':code>=2?'☁︎':'☀︎';
      b.title=conditions(code);
      temps.textContent=Math.round(daily.temperature_2m_max[i])+'° / '+Math.round(daily.temperature_2m_min[i])+'°';
      temps.dir='ltr';
      b.append(i?dateLabel(date,true):tr('Today','اليوم'),icon,temps);
      b.setAttribute('aria-label',[i?dateLabel(date):tr('Today','اليوم'),b.title,temps.textContent].join(' · '));
      b.onclick=()=>{const times=timeline.days[i];timeline.select(times.find(t=>t.slice(11,13)===pad(+slider.value))||times[0]);};
      return b;
    }));
  }
  [...strip.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===day)));
  slider.value=hour;
  byId('hour-label').textContent=dateLabel(selected.slice(0,10))+' · '+selected.slice(11,16);
  byId('return-live').setAttribute('aria-pressed',String(!timeline.stamp&&!WX.lab&&!WX.labTime));
}
byId('hours').oninput=e=>{
  const key=timeline.stamp||timeline.source.current.time;
  timeline.select(key.slice(0,11)+pad(e.target.value)+':00');
};
byId('return-live').onclick=()=>timeline.select(null);
