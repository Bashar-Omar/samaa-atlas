// Plain, printable ASCII. The response is always display data, never shell code.
const catalog = require('../data/terminal.json');

function resolveCity(value) {
  const match = /^([a-z]{2,18})(?:,(-?\d{1,2}(?:\.\d{1,4})?),(-?\d{1,3}(?:\.\d{1,4})?))?$/.exec(value);
  if (!match || !Object.hasOwn(catalog, match[1])) return null;
  const place = catalog[match[1]];
  if (match[2] === undefined) return match[1] === 'generic' ? null : place;
  const latitude = Number(match[2]), longitude = Number(match[3]);
  if (Math.abs(latitude)>90 || Math.abs(longitude)>180) return null;
  return {...place, latitude, longitude, name: latitude.toFixed(2)+', '+longitude.toFixed(2)};
}
function condition(code) {
  if(code>=95)return 'Thunderstorms';
  if(code>=85 || (code>=71&&code<=77))return 'Snow';
  if(code>=61)return 'Rain';
  if(code>=51)return 'Drizzle';
  if(code>=45)return 'Fog';
  return ['Clear','Mainly clear','Partly cloudy','Overcast'][code] || '--';
}
const temp = n => Number.isFinite(n) ? Math.round(n)+' C' : '--';
function render(place, data) {
  const rule='  '+'-'.repeat(57), title='  SAMAA  /  '+place.name.toUpperCase();
  const lines=[rule,title,rule,...place.art.map(line=>'   '+line),''];
  if(data){
    const {current,daily,hourly}=data;
    const now = new Intl.DateTimeFormat('sv-SE',{timeZone:data.timezone,dateStyle:'short',timeStyle:'short',hourCycle:'h23'}).format(new Date());
    lines.push('  '+now+'  |  '+condition(current.weather_code)+'  '+temp(current.temperature_2m),
      '  Sunrise '+(daily.sunrise[0]?.slice(11)||'--')+'  /  Sunset '+(daily.sunset[0]?.slice(11)||'--')+'  /  '+Math.round(current.wind_speed_10m)+' km/h',rule);
    const next = hourly.time.map((hour,i)=>({hour,i})).filter(o=>o.hour>current.time).filter((_,i)=>i%3===0).slice(0,4);
    const column = fn => '  '+next.map(o=>fn(o).padEnd(14)).join('').trimEnd();
    lines.push(column(o=>o.hour.slice(11)),column(o=>temp(hourly.temperature_2m[o.i])),column(o=>condition(hourly.weather_code[o.i]).slice(0,13)));
  }else lines.push('  Weather unavailable. Try again in a minute.');
  return [...lines,rule,'  Local time    /    Forecast by Open-Meteo',''].join('\n');
}
module.exports=async function sky(req,res){
  res.setHeader('Content-Type','text/plain; charset=utf-8');
  res.setHeader('X-Content-Type-Options','nosniff');
  const city=req.query.city??'cairo';
  const place=typeof city==='string' && resolveCity(city);
  if(!place)return res.status(400).end('Unknown city. Try ?city=cairo or ?city=paris.\n');
  const args=new URLSearchParams({
    latitude:place.latitude,longitude:place.longitude,timezone:'auto',forecast_days:2,
    current:'temperature_2m,weather_code,wind_speed_10m',hourly:'temperature_2m,weather_code',daily:'sunrise,sunset'
  });
  let output;
  try{
    const upstream=await fetch('https://api.open-meteo.com/v1/forecast?'+args,{signal:AbortSignal.timeout(6500)});
    if(!upstream.ok)throw Error('weather unavailable');
    output=render(place,await upstream.json());
    res.setHeader('Cache-Control','public, max-age=20, s-maxage=45');
  }catch{
    output=render(place,null);
    res.setHeader('Cache-Control','no-store');
  }
  res.end(output);
};
