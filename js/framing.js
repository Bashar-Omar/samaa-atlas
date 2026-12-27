'use strict';
// Fit only the painted silhouette, not the transparent margins or the moving sky.
// DOM hit testing and the export painter both read the resulting canvas rectangle.
function cityFrame(bounds,frame,layer,requested) {
  const w=bounds.right-bounds.left, h=bounds.bottom-bounds.top;
  const fit=Math.min(frame.width/(w*layer.width),frame.height/(h*layer.height));
  const base=Math.min(1,fit*.91);
  const max=Math.min(155,Math.floor(fit/base*100));
  const value=Math.min(max,Math.max(75,Math.round(Number(requested)||100)));
  const scale=base*value/100;
  const dx=frame.x+frame.width/2-layer.x-layer.width/2-(bounds.left+w/2-.5)*layer.width*scale;
  const dy=frame.y+frame.height/2-layer.y-layer.height/2-(bounds.top+h/2-.5)*layer.height*scale;
  return {value,max,scale,dx,dy};
}
const framing=(()=>{
  const slider=byId('city-scale'),label=byId('scale-value');
  let bounds,request=Number(query.get('zoom'))||100,scene;
  const key=()=>'zoom:'+look.city;
  function measure(){
    if(scene!==look.city){
      scene=look.city;
      if(!query.has('zoom')||WX.place&&WX.place!==firstPlace&&firstPlace)request=Number(prefs.read(key()))||100;
      if(WX.place&&!firstPlace)firstPlace=WX.place;
    }
    let l=W,t=H,r=0,b=0;
    for(let i=0;i<noShadowPix.length;i++){
      if(!noShadowPix[i])continue;
      const x=i%W,y=Math.floor(i/W);
      l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);
    }
    if(l>=r||t>=b)return;
    bounds={left:(l-4)/W,right:(r+4)/W,top:(t-4)/H,bottom:(b+4)/H};
    apply();
  }
  let firstPlace=null;
  function apply(){
    if(!bounds||!nodes.poster.clientWidth)return;
    const p=nodes.poster,c=nodes.c,w=p.clientWidth,h=p.clientHeight;
    const banner=p.dataset.format==='banner',square=p.dataset.format==='square';
    const minimal=p.classList.contains('minimal');
    const header=byId(square||minimal?'big':'names');
    const top=banner?h*.08:header.offsetTop+header.offsetHeight+w*.012;
    const bottom=banner?h*.96:byId('readout').offsetTop-w*.012;
    if(bottom<=top||!c.offsetWidth)return;
    const frame={x:banner?w*.46:w*.014,y:top,width:w*(banner ? .53 : .972),height:bottom-top};
    const layer={x:c.offsetLeft,y:c.offsetTop,width:c.offsetWidth,height:c.offsetHeight};
    const result=cityFrame(bounds,frame,layer,request);
    c.style.transform='translate('+result.dx+'px,'+result.dy+'px) scale('+result.scale+')';
    slider.max=result.max;slider.value=result.value;
    label.textContent=result.value+'%';
    slider.setAttribute('aria-valuetext',label.textContent);
  }
  function set(value){
    request=value;apply();prefs.write(key(),slider.value);
  }
  slider.oninput=()=>set(Number(slider.value));
  byId('scale-reset').onclick=()=>set(100);
  if(window.ResizeObserver){
    const observer=new ResizeObserver(apply);
    for(const el of [nodes.poster,nodes.big,byId('readout'),byId('names')])observer.observe(el);
  }
  return {measure,apply,get value(){return +slider.value||100;}};
})();
