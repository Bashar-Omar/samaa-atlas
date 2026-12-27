'use strict';
// Keep the real text selectable and accessible. Enhance known phrases only when
// the corresponding image has decoded. Local fonts cover free-form names.
const lettering=(()=>{
  const images={}, decorated=new WeakMap();
  function apply(el,key='labels'){
    if(!el||!arabic||!images[key])return;
    const map=letterMap[key],text=el.textContent.trim();
    const rect=Object.hasOwn(map.rects,text)?map.rects[text]:null;
    if(!rect){
      if(decorated.has(el)){delete el.dataset.ink;decorated.delete(el);}
      return;
    }
    if(decorated.get(el)?.rect===rect)return;
    const [x,y,w,h]=rect;
    const em=key==='titles'?Math.max(map.size,h/1.01):map.size*.94;
    el.style.setProperty('--iw',w/em+'em');
    el.style.setProperty('--ih',h/em+'em');
    el.style.setProperty('--area',map.width/w*100+'% '+map.height/h*100+'%');
    el.style.setProperty('--pos',x/(map.width-w)*100+'% '+y/(map.height-h)*100+'%');
    el.dataset.ink=key;decorated.set(el,{key,rect});
  }
  function title(){
    if(document.body.dataset.font==='mono'){
      delete nodes.bigname.dataset.ink;
      decorated.delete(nodes.bigname);return;
    }
    apply(nodes.bigname,document.body.dataset.font==='modern'?'labels':'titles');
  }
  function reading(){
    apply(nodes.cond);apply(byId('edition'));apply(byId('dock-city'));
  }
  function refresh(){
    if(!arabic)return;
    title();reading();
    for(const el of document.querySelectorAll('#dock .pill span, .sheet h2, #grid dt, .bar.top [data-ar], #global-cities .destination span, #local-title, #sheet-share b, #sheet-format .label, label[for=city-scale], .quick>.label'))apply(el);
  }
  function paint(el,ctx,pr){
    const spec=decorated.get(el);
    if(!spec)return false;
    const box=el.getBoundingClientRect();
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(images[spec.key],...spec.rect,box.left-pr.left,box.top-pr.top,box.width,box.height);
    ctx.restore();return true;
  }
  if(arabic && window.Image && window.CSS?.supports('mask-image','url("a")')){
    for(const key of ['titles','labels']){
      const image=new Image();
      image.onload=()=>{images[key]=image;refresh();fitBig();};
      image.src='icons/'+key+'.webp';
    }
  }
  return {refresh,reading,title,paint};
})();
