// Display data only. No externally supplied strings enter the terminal stream.
const catalog=require('../data/terminal.json');
const {animation}=require('../lib/terminal.cjs');

function resolveCity(value){
  const match=/^([a-z]{2,18})(?:,(-?\d{1,2}(?:\.\d{1,4})?),(-?\d{1,3}(?:\.\d{1,4})?))?$/.exec(value);
  if(!match||!Object.hasOwn(catalog,match[1]))return null;
  const place=catalog[match[1]];
  if(match[2]===undefined)return match[1]==='generic'?null:place;
  const latitude=Number(match[2]),longitude=Number(match[3]);
  if(Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
  return {...place,latitude,longitude,name:latitude.toFixed(2)+', '+longitude.toFixed(2)};
}
function condition(code){
  if(code>=95)return 'Thunderstorms';
  if(code===85||code===86||(code>=71&&code<=77))return 'Snow';
  if(code>=61)return 'Rain';
  if(code>=51)return 'Drizzle';
  if(code>=45)return 'Fog';
  return ['Clear','Mainly clear','Partly cloudy','Overcast'][code]||'--';
}
const temp=n=>Number.isFinite(n)?Math.round(n)+' C':'--';
const clock=s=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)?String(s).slice(11):'--';
function readings({current,daily,hourly,timezone}){
  const now=new Intl.DateTimeFormat('en-GB',{timeZone:timezone,timeStyle:'short',hourCycle:'h23'}).format(new Date());
  const label=condition(current.weather_code);
  const hours=hourly.time.map((hour,i)=>({hour,i})).filter(o=>o.hour>current.time).filter((_,i)=>i%3===0).slice(0,4);
  return {label,night:current.is_day===0,info:now+'   /   '+label+'  '+temp(current.temperature_2m),
    sun:'Sunrise '+clock(daily.sunrise[0])+'    Sunset '+clock(daily.sunset[0]),
    wind:'Wind  '+Math.round(current.wind_speed_10m)+' km/h',
    next:hours.slice(0,3).map(o=>clock(o.hour)+' '+temp(hourly.temperature_2m[o.i])).join('   '),
    columns:[o=>clock(o.hour),o=>temp(hourly.temperature_2m[o.i]),o=>condition(hourly.weather_code[o.i])].map(fn=>hours.map(o=>fn(o).padEnd(15)).join('').trim())};
}
module.exports=async function sky(req,res){
  res.setHeader('Content-Type','text/plain; charset=utf-8');
  res.setHeader('X-Content-Type-Options','nosniff');
  const city=req.query.city??'cairo';
  const place=typeof city==='string'&&resolveCity(city);
  if(!place)return res.status(400).end('Unknown city. Try ?city=cairo or ?city=paris.\n');
  const args=new URLSearchParams({
    latitude:place.latitude,longitude:place.longitude,timezone:'auto',forecast_days:2,
    current:'temperature_2m,weather_code,wind_speed_10m,is_day',hourly:'temperature_2m,weather_code',daily:'sunrise,sunset'
  });
  let weather;
  try{
    const upstream=await fetch('https://api.open-meteo.com/v1/forecast?'+args,{signal:AbortSignal.timeout(6500)});
    if(!upstream.ok)throw Error('weather unavailable');
    weather=readings(await upstream.json());
    res.setHeader('Cache-Control',city.includes(',')?'private, no-store':'public, max-age=15, s-maxage=30');
  }catch{
    weather={label:'',info:'Weather unavailable',sun:'Illustration only',wind:'',next:'',columns:[]};
    res.setHeader('Cache-Control','no-store');
  }
  if(req.query.mode==='loop'){
    res.setHeader('Content-Type','application/json; charset=utf-8');
    // ASCII transport keeps Windows PowerShell 5.x independent of the active code page.
    const result=animation(place,weather,req.query.size==='large');
    return res.end(JSON.stringify(result).replaceAll('▀','\\u2580'));
  }
  const rule='-'.repeat(59);
  res.end([rule,'SAMAA  /  '+place.name.toUpperCase(),weather.info,weather.sun+'   '+weather.wind,rule,
    ...weather.columns,'Local time    /    Forecast by Open-Meteo',''].join('\n'));
};
