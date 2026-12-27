'use strict';
// A shared ambient bus feeds both the speakers and an optional recording track. No microphone.
let audio=null, muted=true, bus, noiseBuffer, rainGain, windGain, streetGain, nextBird=0;
async function ensureAudio(){
  if(!audio){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)throw Error('audio unsupported');
    audio=new AC();
    bus=audio.createGain();bus.gain.value=.82;bus.connect(audio.destination);
    noiseBuffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    function bed(type,hz){
      const src=audio.createBufferSource(),filter=audio.createBiquadFilter(), gain=audio.createGain();
      src.buffer=noiseBuffer;src.loop=true;filter.type=type;filter.frequency.value=hz;
      gain.gain.value=0;src.connect(filter).connect(gain).connect(bus);src.start(0,Math.random()*3);
      return gain.gain;
    }
    rainGain=bed('highpass',1500);windGain=bed('lowpass',380);streetGain=bed('bandpass',140);
  }
  if(audio.state==='suspended')await audio.resume();
}
function chirp(at){
  for(let i=0;i<3;i++){
    const t=at+i*.15,src=audio.createOscillator(),g=audio.createGain(),base=2200+Math.random()*820;
    src.frequency.setValueAtTime(base,t);src.frequency.exponentialRampToValueAtTime(base*1.33,t+.055);
    src.frequency.exponentialRampToValueAtTime(base*.87,t+.11);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.009,t+.025);g.gain.linearRampToValueAtTime(0,t+.11);
    src.connect(g).connect(bus);src.start(t);src.stop(t+.12);
  }
}
function updateAudio(){
  if(!audio)return;
  const t=audio.currentTime;
  const set=(gain,value)=>gain.setTargetAtTime(muted?0:value,t,.2);
  set(rainGain,V.rain*.084+V.drizzle*.04);
  set(windGain,clamp(V.wind/14,0,1)*.18*(.68+.3*Math.sin(t*.8)));
  set(streetGain,(.042+.11*Math.pow(.5+.5*Math.cos(t*.59),5))*(1-.66*V.night)*(1-.45*V.snow));
  if(!muted && t>nextBird && V.night<.35 && V.rain+V.snow<.16 && V.wind<10){
    chirp(t+.03);nextBird=t+4+Math.random()*7;
  }
}
function sound(kind){
  if(!audio||muted||kind!=='thunder')return;
  const t=audio.currentTime+.35,src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();
  src.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=180;
  g.gain.setValueAtTime(.55,t);g.gain.exponentialRampToValueAtTime(.001,t+2);
  src.connect(f).connect(g).connect(bus);src.start(t,0,2.1);
}
async function setAudio(on){
  if(on)await ensureAudio();
  muted=!on;
  if(bus)bus.gain.setTargetAtTime(on ? .82 : 0,audio.currentTime,.025);
  byId('ambient').setAttribute('aria-pressed',String(on));
  byId('with-audio').checked=on;
  showVideoType();
  updateAudio();
}
byId('ambient').onclick=()=>setAudio(muted).catch(()=>toast(tr('Audio unavailable','الصوت غير متاح')));
